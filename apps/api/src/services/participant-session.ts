import { z } from 'zod';

import {
	computeLiveBonus,
	gradeQuestion,
	gradeSubmission,
	submitAnswersSchema,
	toParticipantQuestion,
	toParticipantQuestions,
	type AnswerValue,
	type Assessment,
	type GradedQuestionResult,
	type LeaderboardEntry,
	type Session,
	type SessionParticipant,
	type Submission
} from '../domain/assessment.ts';
import { answerValueSchema } from '../domain/grading.ts';
import type { SessionEventBus } from '../ports/realtime.ts';
import type { AssessmentRepository, ParticipantRepository, SessionRepository, SubmissionRepository } from '../ports/repositories.ts';
import { DomainError } from './errors.ts';
import { toLeaderboard } from './host-session.ts';
import type {
	JoinedSessionInfo,
	LiveAnswerResult,
	ParticipantSessionService,
	ParticipantSessionView,
	SubmittedSessionView
} from './participant-types.ts';

export type { ParticipantSessionService } from './participant-types.ts';

const liveAnswerBodySchema = z.object({
	questionId: z.string().min(1).max(64),
	answer: answerValueSchema,
	tabSwitchCount: z.number().int().nonnegative().max(1000).default(0)
});

interface ParticipantDeps {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	participants: ParticipantRepository;
	submissions: SubmissionRepository;
	eventBus: SessionEventBus;
}

function normalizeCode(rawCode: string): string {
	const cleaned = rawCode.replaceAll(/\s+/gu, '').toUpperCase();
	if (cleaned.length < 4 || cleaned.length > 12) {
		throw new DomainError(400, 'Please enter a valid session code');
	}
	return cleaned;
}

async function loadSessionAndAssessment(deps: ParticipantDeps, sessionId: string) {
	const session = await deps.sessions.findById(sessionId);
	if (!session) throw new DomainError(404, 'Session not found');
	const assessment = await deps.assessments.findById(session.assessmentId);
	if (!assessment) throw new DomainError(404, 'Assessment not found');
	return { session, assessment };
}

function buildSubmittedView(
	session: Session,
	assessment: Assessment,
	submission: Submission,
	results: GradedQuestionResult[],
	leaderboard: LeaderboardEntry[]
): SubmittedSessionView {
	return {
		state: 'submitted',
		session: { id: session.id, joinCode: session.joinCode, mode: session.mode, status: session.status, startedAt: session.startedAt },
		assessment: { title: assessment.title, description: assessment.description, timeLimitMinutes: assessment.timeLimitMinutes },
		submission,
		results,
		leaderboard
	};
}

function buildActiveView(
	session: Session,
	assessment: Assessment,
	participant: SessionParticipant,
	leaderboard: LeaderboardEntry[]
): ParticipantSessionView {
	if (session.mode === 'competitive') {
		const nextIndex = assessment.questions.findIndex((q) => !Object.hasOwn(participant.answers, q.id));
		const resolvedIndex = nextIndex === -1 ? assessment.questions.length - 1 : nextIndex;
		const current = assessment.questions[resolvedIndex];
		if (!current) throw new DomainError(404, 'Question not found');
		return {
			state: 'live_question',
			session: {
				id: session.id,
				joinCode: session.joinCode,
				mode: session.mode,
				status: session.status,
				currentQuestionIndex: resolvedIndex,
				questionStartedAt: session.questionStartedAt
			},
			assessment: { title: assessment.title, description: assessment.description, questionCount: assessment.questions.length },
			question: toParticipantQuestion(current),
			alreadyAnswered: nextIndex === -1,
			myScore: participant.score,
			myStreak: participant.streak,
			leaderboard
		};
	}

	return {
		state: 'taking',
		session: { id: session.id, joinCode: session.joinCode, mode: session.mode, status: session.status, startedAt: session.startedAt },
		assessment: { title: assessment.title, description: assessment.description, timeLimitMinutes: assessment.timeLimitMinutes },
		questions: toParticipantQuestions(assessment.questions),
		leaderboard,
		myScore: participant.score,
		myAnswers: participant.answers
	};
}

async function joinByCodeImpl(deps: ParticipantDeps, userId: string, displayName: string, rawCode: string): Promise<JoinedSessionInfo> {
	const session = await deps.sessions.findJoinableByCode(normalizeCode(rawCode));
	if (!session) throw new DomainError(404, 'No active session found with that code');

	const assessment = await deps.assessments.findById(session.assessmentId);
	if (!assessment) throw new DomainError(404, 'Assessment not found');

	await deps.participants.upsert({ sessionId: session.id, userId, displayName });
	const participants = await deps.participants.listBySession(session.id);
	deps.eventBus.publish(session.id, {
		type: 'participant_joined',
		participantCount: participants.length,
		leaderboard: toLeaderboard(participants)
	});

	const existing = await deps.submissions.findBySessionAndParticipant(session.id, userId);
	return {
		sessionId: session.id,
		joinCode: session.joinCode,
		mode: session.mode,
		status: session.status,
		title: assessment.title,
		alreadySubmitted: existing !== null
	};
}

async function getSessionViewImpl(deps: ParticipantDeps, userId: string, displayName: string, sessionId: string): Promise<ParticipantSessionView> {
	const { session, assessment } = await loadSessionAndAssessment(deps, sessionId);
	const leaderboard = toLeaderboard(await deps.participants.listBySession(session.id));

	const existingSub = await deps.submissions.findBySessionAndParticipant(session.id, userId);
	if (existingSub) {
		const graded = gradeSubmission(assessment.questions, existingSub.answers);
		return buildSubmittedView(session, assessment, existingSub, graded.results, leaderboard);
	}
	if (session.status === 'ended') throw new DomainError(410, 'This session has already ended');

	const participant = await deps.participants.upsert({ sessionId: session.id, userId, displayName });
	if (session.status === 'lobby') {
		const refreshed = toLeaderboard(await deps.participants.listBySession(session.id));
		return {
			state: 'lobby',
			session: {
				id: session.id,
				joinCode: session.joinCode,
				mode: session.mode,
				status: session.status,
				startedAt: session.startedAt
			},
			assessment: { title: assessment.title, description: assessment.description, questionCount: assessment.questions.length },
			leaderboard: refreshed
		};
	}
	return buildActiveView(session, assessment, participant, leaderboard);
}

async function persistLiveProgress(
	deps: ParticipantDeps,
	args: {
		session: Session;
		assessment: Assessment;
		userId: string;
		displayName: string;
		answers: Record<string, AnswerValue>;
		totalScore: number;
		streak: number;
		tabs: number;
		finished: boolean;
	}
) {
	await deps.participants.updateProgress(args.session.id, args.userId, {
		score: args.totalScore,
		streak: args.streak,
		answeredCount: Object.keys(args.answers).length,
		answers: args.answers,
		tabSwitchCount: args.tabs,
		finishedAt: args.finished ? new Date() : null
	});
	if (args.finished) {
		const maxScore = args.assessment.questions.reduce((acc, q) => acc + q.points, 0);
		await deps.submissions.create({
			sessionId: args.session.id,
			participantUserId: args.userId,
			participantName: args.displayName,
			answers: args.answers,
			score: args.totalScore,
			maxScore,
			tabSwitchCount: args.tabs
		});
	}
}

async function submitLiveAnswerImpl(
	deps: ParticipantDeps,
	userId: string,
	displayName: string,
	sessionId: string,
	rawBody: unknown
): Promise<LiveAnswerResult> {
	const { questionId, answer, tabSwitchCount } = liveAnswerBodySchema.parse(rawBody);
	const { session, assessment } = await loadSessionAndAssessment(deps, sessionId);
	if (session.status !== 'active') throw new DomainError(410, 'Session is not active');

	const question = assessment.questions.find((q) => q.id === questionId);
	if (!question) throw new DomainError(404, 'Question not found');

	const participant = await deps.participants.upsert({ sessionId: session.id, userId, displayName });
	if (Object.hasOwn(participant.answers, questionId)) throw new DomainError(409, 'You already answered this question');

	const graded = gradeQuestion(question, answer);
	const streak = graded.isCorrect ? participant.streak + 1 : 0;
	const elapsedMs = session.questionStartedAt ? Date.now() - session.questionStartedAt.getTime() : 0;
	const pointsAwarded =
		session.mode === 'classic'
			? graded.earnedPoints
			: computeLiveBonus(graded.earnedPoints, graded.isCorrect, elapsedMs, question.timeLimitSeconds ?? 30, streak);

	const answers = { ...participant.answers, [questionId]: answer };
	const totalScore = participant.score + pointsAwarded;
	const tabs = Math.max(participant.tabSwitchCount, tabSwitchCount);
	const finished = session.mode !== 'classic' && Object.keys(answers).length >= assessment.questions.length;

	await persistLiveProgress(deps, { session, assessment, userId, displayName, answers, totalScore, streak, tabs, finished });
	const leaderboard = toLeaderboard(await deps.participants.listBySession(session.id));
	deps.eventBus.publish(session.id, { type: 'leaderboard_updated', leaderboard });
	return { graded, pointsAwarded, totalScore, streak, leaderboard, finished };
}

async function submitAnswersImpl(
	deps: ParticipantDeps,
	userId: string,
	displayName: string,
	sessionId: string,
	rawBody: unknown
): Promise<SubmittedSessionView> {
	const { answers, tabSwitchCount } = submitAnswersSchema.parse(rawBody);
	const { session, assessment } = await loadSessionAndAssessment(deps, sessionId);
	if (session.status !== 'active') throw new DomainError(410, 'This session has ended and is no longer accepting submissions');

	const existing = await deps.submissions.findBySessionAndParticipant(session.id, userId);
	if (existing) throw new DomainError(409, 'You have already submitted this assessment');

	const graded = gradeSubmission(assessment.questions, answers);
	const submission = await deps.submissions.create({
		sessionId: session.id,
		participantUserId: userId,
		participantName: displayName,
		answers,
		score: graded.score,
		maxScore: graded.maxScore,
		tabSwitchCount
	});
	await deps.participants.upsert({ sessionId: session.id, userId, displayName });
	await deps.participants.updateProgress(session.id, userId, {
		score: graded.score,
		streak: 0,
		answeredCount: Object.keys(answers).length,
		answers,
		tabSwitchCount,
		finishedAt: new Date()
	});

	const leaderboard = toLeaderboard(await deps.participants.listBySession(session.id));
	deps.eventBus.publish(session.id, { type: 'leaderboard_updated', leaderboard });
	return buildSubmittedView(session, assessment, submission, graded.results, leaderboard);
}

export function createParticipantSessionService(deps: ParticipantDeps): ParticipantSessionService {
	return {
		joinByCode: (userId, name, code) => joinByCodeImpl(deps, userId, name, code),
		getSessionView: (userId, name, id) => getSessionViewImpl(deps, userId, name, id),
		submitLiveAnswer: (userId, name, id, body) => submitLiveAnswerImpl(deps, userId, name, id, body),
		submitAnswers: (userId, name, id, body) => submitAnswersImpl(deps, userId, name, id, body),
		listParticipantSessions: (userId) => deps.submissions.listByParticipant(userId)
	};
}
