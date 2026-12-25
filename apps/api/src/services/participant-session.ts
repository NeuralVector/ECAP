import {
	gradeClassicSubmission,
	submitAnswersSchema,
	toParticipantQuestions,
	type GradedQuestionResult,
	type ParticipantQuestion,
	type ParticipantSessionSummary,
	type Session,
	type Submission
} from '../domain/assessment.ts';
import type { AssessmentRepository, SessionRepository, SubmissionRepository } from '../ports/repositories.ts';
import { DomainError } from './errors.ts';

export interface JoinedSessionInfo {
	sessionId: string;
	joinCode: string;
	title: string;
	alreadySubmitted: boolean;
}

export interface ActiveParticipantSessionView {
	state: 'taking';
	session: Pick<Session, 'id' | 'joinCode' | 'mode' | 'status' | 'startedAt'>;
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	questions: ParticipantQuestion[];
}

export interface SubmittedParticipantSessionView {
	state: 'submitted';
	session: Pick<Session, 'id' | 'joinCode' | 'mode' | 'status' | 'startedAt'>;
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	submission: Submission;
	results: GradedQuestionResult[];
}

export type ParticipantSessionView = ActiveParticipantSessionView | SubmittedParticipantSessionView;

export interface ParticipantSessionService {
	joinByCode(participantUserId: string, rawCode: string): Promise<JoinedSessionInfo>;
	getSessionView(participantUserId: string, sessionId: string): Promise<ParticipantSessionView>;
	submitAnswers(participantUserId: string, sessionId: string, rawBody: unknown): Promise<SubmittedParticipantSessionView>;
	listParticipantSessions(participantUserId: string): Promise<ParticipantSessionSummary[]>;
}

interface ParticipantDeps {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	submissions: SubmissionRepository;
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

function pickSessionMeta(session: Session) {
	return {
		id: session.id,
		joinCode: session.joinCode,
		mode: session.mode,
		status: session.status,
		startedAt: session.startedAt
	};
}

function buildSubmittedView(
	session: Session,
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null },
	submission: Submission,
	results: GradedQuestionResult[]
): SubmittedParticipantSessionView {
	return {
		state: 'submitted',
		session: pickSessionMeta(session),
		assessment: {
			title: assessment.title,
			description: assessment.description,
			timeLimitMinutes: assessment.timeLimitMinutes
		},
		submission,
		results
	};
}

async function joinByCode(deps: ParticipantDeps, participantUserId: string, rawCode: string): Promise<JoinedSessionInfo> {
	const code = normalizeCode(rawCode);
	const session = await deps.sessions.findActiveByCode(code);
	if (!session) throw new DomainError(404, 'No active session found with that code');

	const assessment = await deps.assessments.findById(session.assessmentId);
	if (!assessment) throw new DomainError(404, 'Assessment not found');

	const existing = await deps.submissions.findBySessionAndParticipant(session.id, participantUserId);
	return {
		sessionId: session.id,
		joinCode: session.joinCode,
		title: assessment.title,
		alreadySubmitted: existing !== null
	};
}

async function getSessionView(deps: ParticipantDeps, participantUserId: string, sessionId: string): Promise<ParticipantSessionView> {
	const { session, assessment } = await loadSessionAndAssessment(deps, sessionId);
	const existing = await deps.submissions.findBySessionAndParticipant(session.id, participantUserId);
	if (existing) {
		const graded = gradeClassicSubmission(assessment.questions, existing.answers);
		return buildSubmittedView(session, assessment, existing, graded.results);
	}
	if (session.status !== 'active') {
		throw new DomainError(410, 'This session has already ended');
	}

	return {
		state: 'taking',
		session: pickSessionMeta(session),
		assessment: {
			title: assessment.title,
			description: assessment.description,
			timeLimitMinutes: assessment.timeLimitMinutes
		},
		questions: toParticipantQuestions(assessment.questions)
	};
}

async function submitAnswers(
	deps: ParticipantDeps,
	participantUserId: string,
	sessionId: string,
	rawBody: unknown
): Promise<SubmittedParticipantSessionView> {
	const { answers } = submitAnswersSchema.parse(rawBody);
	const { session, assessment } = await loadSessionAndAssessment(deps, sessionId);
	if (session.status !== 'active') {
		throw new DomainError(410, 'This session has ended and is no longer accepting submissions');
	}

	const existing = await deps.submissions.findBySessionAndParticipant(session.id, participantUserId);
	if (existing) {
		throw new DomainError(409, 'You have already submitted this assessment');
	}

	const graded = gradeClassicSubmission(assessment.questions, answers);
	const submission = await deps.submissions.create({
		sessionId: session.id,
		participantUserId,
		answers,
		score: graded.score,
		maxScore: graded.maxScore
	});
	return buildSubmittedView(session, assessment, submission, graded.results);
}

export function createParticipantSessionService(deps: ParticipantDeps): ParticipantSessionService {
	return {
		joinByCode: (userId, rawCode) => joinByCode(deps, userId, rawCode),
		getSessionView: (userId, sessionId) => getSessionView(deps, userId, sessionId),
		submitAnswers: (userId, sessionId, rawBody) => submitAnswers(deps, userId, sessionId, rawBody),
		listParticipantSessions: (userId) => deps.submissions.listByParticipant(userId)
	};
}
