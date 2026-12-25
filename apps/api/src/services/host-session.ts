import {
	gradeQuestion,
	normalizeAssessmentUpload,
	type Assessment,
	type AssessmentMode,
	type HostSessionAnalytics,
	type HostSessionSummary,
	type LeaderboardEntry,
	type QuestionAccuracyStat,
	type Session,
	type SessionParticipant,
	type Submission
} from '../domain/assessment.ts';
import type { SessionEventBus } from '../ports/realtime.ts';
import type { AssessmentRepository, CodeGenerator, ParticipantRepository, SessionRepository, SubmissionRepository } from '../ports/repositories.ts';
import { DomainError } from './errors.ts';

const MAX_CODE_ATTEMPTS = 8;

export interface HostSessionService {
	createAssessment(hostUserId: string, rawUpload: unknown, forcedMode?: AssessmentMode): Promise<Assessment>;
	startSession(hostUserId: string, assessmentId: string): Promise<Session>;
	launchLobbySession(hostUserId: string, sessionId: string): Promise<Session>;
	advanceQuestion(hostUserId: string, sessionId: string): Promise<Session>;
	listHostSessions(hostUserId: string): Promise<HostSessionSummary[]>;
	getSessionAnalytics(hostUserId: string, sessionId: string): Promise<HostSessionAnalytics>;
	endSession(hostUserId: string, sessionId: string): Promise<Session>;
}

interface HostSessionDeps {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	participants: ParticipantRepository;
	submissions: SubmissionRepository;
	codeGenerator: CodeGenerator;
	eventBus: SessionEventBus;
}

function compareParticipants(a: SessionParticipant, b: SessionParticipant): number {
	if (b.score !== a.score) return b.score - a.score;
	if (a.finishedAt && b.finishedAt) return a.finishedAt.getTime() - b.finishedAt.getTime();
	if (a.finishedAt) return -1;
	if (b.finishedAt) return 1;
	if (b.answeredCount !== a.answeredCount) return b.answeredCount - a.answeredCount;
	return a.joinedAt.getTime() - b.joinedAt.getTime();
}

export function toLeaderboard(participants: SessionParticipant[]): LeaderboardEntry[] {
	return participants.toSorted(compareParticipants).map((p) => ({
		userId: p.userId,
		displayName: p.displayName,
		score: p.score,
		answeredCount: p.answeredCount,
		streak: p.streak,
		finishedAt: p.finishedAt
	}));
}

async function generateUniqueJoinCode(sessions: SessionRepository, codeGenerator: CodeGenerator, attemptsLeft = MAX_CODE_ATTEMPTS): Promise<string> {
	if (attemptsLeft <= 0) throw new Error('Could not allocate a unique session join code');
	const code = codeGenerator.generate();
	const existing = await sessions.findJoinableByCode(code);
	if (!existing) return code;
	return generateUniqueJoinCode(sessions, codeGenerator, attemptsLeft - 1);
}

function buildQuestionStats(assessment: Assessment, submissions: Submission[]): QuestionAccuracyStat[] {
	return assessment.questions.map((question) => {
		let correctCount = 0;
		for (const sub of submissions) {
			if (gradeQuestion(question, sub.answers[question.id]).isCorrect) {
				correctCount += 1;
			}
		}
		const totalAttempts = submissions.length;
		const accuracyPercent = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
		return {
			questionId: question.id,
			prompt: question.prompt,
			type: question.type,
			correctCount,
			totalAttempts,
			accuracyPercent
		};
	});
}

async function requireOwnedSession(deps: HostSessionDeps, hostUserId: string, sessionId: string) {
	const session = await deps.sessions.findById(sessionId);
	if (!session) throw new DomainError(404, 'Session not found');
	if (session.hostUserId !== hostUserId) throw new DomainError(403, 'You do not own this session');

	const assessment = await deps.assessments.findById(session.assessmentId);
	if (!assessment) throw new DomainError(404, 'Assessment not found');
	return { session, assessment };
}

async function finalizeLiveSubmissions(deps: HostSessionDeps, session: Session, assessment: Assessment) {
	const participants = await deps.participants.listBySession(session.id);
	const maxScore = assessment.questions.reduce((acc, q) => acc + q.points, 0);

	await Promise.all(
		participants.map(async (participant) => {
			const existing = await deps.submissions.findBySessionAndParticipant(session.id, participant.userId);
			if (existing) return;
			await deps.submissions.create({
				sessionId: session.id,
				participantUserId: participant.userId,
				participantName: participant.displayName,
				answers: participant.answers,
				score: participant.score,
				maxScore,
				tabSwitchCount: participant.tabSwitchCount
			});
		})
	);
}

async function startSessionImpl(deps: HostSessionDeps, hostUserId: string, assessmentId: string): Promise<Session> {
	const assessment = await deps.assessments.findById(assessmentId);
	if (!assessment) throw new DomainError(404, 'Assessment not found');
	if (assessment.hostUserId !== hostUserId) throw new DomainError(403, 'You do not own this assessment');

	const joinCode = await generateUniqueJoinCode(deps.sessions, deps.codeGenerator);
	const isClassic = assessment.mode === 'classic';
	return deps.sessions.create({
		assessmentId: assessment.id,
		hostUserId,
		mode: assessment.mode,
		joinCode,
		status: isClassic ? 'active' : 'lobby',
		currentQuestionIndex: 0,
		questionStartedAt: isClassic ? new Date() : null
	});
}

async function launchLobbyImpl(deps: HostSessionDeps, hostUserId: string, sessionId: string): Promise<Session> {
	const { session } = await requireOwnedSession(deps, hostUserId, sessionId);
	if (session.status !== 'lobby') throw new DomainError(400, 'Session is not in lobby state');

	const now = new Date();
	const updated = await deps.sessions.updateLiveState(session.id, hostUserId, {
		status: 'active',
		currentQuestionIndex: 0,
		questionStartedAt: now
	});
	if (!updated) throw new DomainError(404, 'Session not found');

	deps.eventBus.publish(session.id, {
		type: 'session_started',
		status: 'active',
		currentQuestionIndex: 0,
		questionStartedAt: now.toISOString()
	});
	return updated;
}

async function endSessionImpl(deps: HostSessionDeps, hostUserId: string, sessionId: string): Promise<Session> {
	const { session, assessment } = await requireOwnedSession(deps, hostUserId, sessionId);
	if (session.status === 'ended') return session;

	if (session.mode !== 'classic') {
		await finalizeLiveSubmissions(deps, session, assessment);
	}
	const updated = await deps.sessions.updateLiveState(session.id, hostUserId, {
		status: 'ended',
		endedAt: new Date()
	});
	if (!updated) throw new DomainError(404, 'Session not found');

	const participants = await deps.participants.listBySession(session.id);
	deps.eventBus.publish(session.id, {
		type: 'session_ended',
		status: 'ended',
		leaderboard: toLeaderboard(participants)
	});
	return updated;
}

async function advanceQuestionImpl(deps: HostSessionDeps, hostUserId: string, sessionId: string): Promise<Session> {
	const { session, assessment } = await requireOwnedSession(deps, hostUserId, sessionId);
	if (session.status !== 'active') throw new DomainError(400, 'Session is not active');

	const nextIndex = session.currentQuestionIndex + 1;
	if (nextIndex >= assessment.questions.length) {
		return endSessionImpl(deps, hostUserId, sessionId);
	}

	const now = new Date();
	const updated = await deps.sessions.updateLiveState(session.id, hostUserId, {
		currentQuestionIndex: nextIndex,
		questionStartedAt: now
	});
	if (!updated) throw new DomainError(404, 'Session not found');

	deps.eventBus.publish(session.id, {
		type: 'question_changed',
		currentQuestionIndex: nextIndex,
		questionStartedAt: now.toISOString()
	});
	return updated;
}

async function getAnalyticsImpl(deps: HostSessionDeps, hostUserId: string, sessionId: string): Promise<HostSessionAnalytics> {
	const { session, assessment } = await requireOwnedSession(deps, hostUserId, sessionId);
	const [participants, submissions] = await Promise.all([
		deps.participants.listBySession(session.id),
		deps.submissions.listBySession(session.id)
	]);

	const avgPercent =
		submissions.length > 0
			? Math.round(
					(submissions.reduce((sum, s) => sum + (s.maxScore > 0 ? s.score / s.maxScore : 0), 0) / submissions.length) *
						100
				)
			: 0;

	return {
		session,
		assessment: {
			id: assessment.id,
			title: assessment.title,
			description: assessment.description,
			timeLimitMinutes: assessment.timeLimitMinutes,
			questionCount: assessment.questions.length
		},
		leaderboard: toLeaderboard(participants),
		submissions,
		questionStats: buildQuestionStats(assessment, submissions),
		averageScorePercent: avgPercent
	};
}

export function createHostSessionService(deps: HostSessionDeps): HostSessionService {
	return {
		createAssessment(hostUserId, rawUpload, forcedMode) {
			const normalized = normalizeAssessmentUpload(rawUpload, forcedMode);
			return deps.assessments.create({
				hostUserId,
				mode: normalized.mode,
				title: normalized.title,
				description: normalized.description,
				timeLimitMinutes: normalized.timeLimitMinutes,
				questions: normalized.questions
			});
		},
		startSession: (hostUserId, assessmentId) => startSessionImpl(deps, hostUserId, assessmentId),
		launchLobbySession: (hostUserId, sessionId) => launchLobbyImpl(deps, hostUserId, sessionId),
		advanceQuestion: (hostUserId, sessionId) => advanceQuestionImpl(deps, hostUserId, sessionId),
		listHostSessions: (hostUserId) => deps.sessions.listByHost(hostUserId),
		getSessionAnalytics: (hostUserId, sessionId) => getAnalyticsImpl(deps, hostUserId, sessionId),
		endSession: (hostUserId, sessionId) => endSessionImpl(deps, hostUserId, sessionId)
	};
}
