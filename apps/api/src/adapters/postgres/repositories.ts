import { and, desc, eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import type { Assessment, HostSessionSummary, ParticipantSessionSummary, Session, SessionParticipant, Submission } from '../../domain/assessment.ts';
import type {
	AssessmentRepository,
	CreateAssessmentInput,
	CreateSessionInput,
	CreateSubmissionInput,
	DataStore,
	ParticipantRepository,
	SessionRepository,
	SubmissionRepository,
	UpdateParticipantProgressInput,
	UpdateSessionLiveStateInput,
	UpsertParticipantInput
} from '../../ports/repositories.ts';
import { assessments, sessionParticipants, sessions, submissions } from './schema.ts';

type DrizzleDb = ReturnType<typeof drizzle>;

function toSummary(session: Session, title: string, questionCount: number, timeLimitMinutes: number | null): HostSessionSummary {
	return {
		id: session.id,
		assessmentId: session.assessmentId,
		hostUserId: session.hostUserId,
		mode: session.mode,
		joinCode: session.joinCode,
		status: session.status,
		currentQuestionIndex: session.currentQuestionIndex,
		questionStartedAt: session.questionStartedAt,
		startedAt: session.startedAt,
		endedAt: session.endedAt,
		title,
		questionCount,
		timeLimitMinutes
	};
}

async function listHostSessionsQuery(db: DrizzleDb, hostUserId: string): Promise<HostSessionSummary[]> {
	const rows = await db
		.select({
			session: sessions,
			title: assessments.title,
			questions: assessments.questions,
			timeLimitMinutes: assessments.timeLimitMinutes
		})
		.from(sessions)
		.innerJoin(assessments, eq(sessions.assessmentId, assessments.id))
		.where(eq(sessions.hostUserId, hostUserId))
		.orderBy(desc(sessions.startedAt));

	return rows.map((row) => toSummary(row.session, row.title, row.questions.length, row.timeLimitMinutes));
}

async function listParticipantSubmissionsQuery(db: DrizzleDb, participantUserId: string): Promise<ParticipantSessionSummary[]> {
	const rows = await db
		.select({
			submission: submissions,
			session: sessions,
			title: assessments.title,
			questions: assessments.questions
		})
		.from(submissions)
		.innerJoin(sessions, eq(submissions.sessionId, sessions.id))
		.innerJoin(assessments, eq(sessions.assessmentId, assessments.id))
		.where(eq(submissions.participantUserId, participantUserId))
		.orderBy(desc(submissions.submittedAt));

	return rows.map((row) => ({
		submissionId: row.submission.id,
		sessionId: row.session.id,
		joinCode: row.session.joinCode,
		title: row.title,
		mode: row.session.mode,
		score: row.submission.score,
		maxScore: row.submission.maxScore,
		questionCount: row.questions.length,
		submittedAt: row.submission.submittedAt
	}));
}

function createAssessmentRepo(db: DrizzleDb): AssessmentRepository {
	return {
		async create(input: CreateAssessmentInput): Promise<Assessment> {
			const [row] = await db.insert(assessments).values(input).returning();
			if (!row) throw new Error('Failed to create assessment');
			return row;
		},
		async findById(id: string): Promise<Assessment | null> {
			const [row] = await db.select().from(assessments).where(eq(assessments.id, id)).limit(1);
			return row ?? null;
		},
		listByHost: (hostUserId) =>
			db.select().from(assessments).where(eq(assessments.hostUserId, hostUserId)).orderBy(desc(assessments.createdAt))
	};
}

function createSessionRepo(db: DrizzleDb): SessionRepository {
	return {
		async create(input: CreateSessionInput): Promise<Session> {
			const [row] = await db.insert(sessions).values(input).returning();
			if (!row) throw new Error('Failed to create session');
			return row;
		},
		async findById(id: string): Promise<Session | null> {
			const [row] = await db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
			return row ?? null;
		},
		async findJoinableByCode(code: string): Promise<Session | null> {
			const [row] = await db
				.select()
				.from(sessions)
				.where(and(eq(sessions.joinCode, code), inArray(sessions.status, ['lobby', 'active'])))
				.limit(1);
			return row ?? null;
		},
		listByHost: (hostUserId) => listHostSessionsQuery(db, hostUserId),
		async updateLiveState(id: string, hostUserId: string, patch: UpdateSessionLiveStateInput): Promise<Session | null> {
			const [row] = await db
				.update(sessions)
				.set(patch)
				.where(and(eq(sessions.id, id), eq(sessions.hostUserId, hostUserId)))
				.returning();
			return row ?? null;
		}
	};
}

function createParticipantRepo(db: DrizzleDb): ParticipantRepository {
	return {
		async upsert(input: UpsertParticipantInput): Promise<SessionParticipant> {
			const [existing] = await db
				.select()
				.from(sessionParticipants)
				.where(and(eq(sessionParticipants.sessionId, input.sessionId), eq(sessionParticipants.userId, input.userId)))
				.limit(1);
			if (existing) return existing;
			const [row] = await db.insert(sessionParticipants).values(input).returning();
			if (!row) throw new Error('Failed to register participant');
			return row;
		},
		async findBySessionAndUser(sessionId: string, userId: string): Promise<SessionParticipant | null> {
			const [row] = await db
				.select()
				.from(sessionParticipants)
				.where(and(eq(sessionParticipants.sessionId, sessionId), eq(sessionParticipants.userId, userId)))
				.limit(1);
			return row ?? null;
		},
		listBySession: (sessionId) =>
			db
				.select()
				.from(sessionParticipants)
				.where(eq(sessionParticipants.sessionId, sessionId))
				.orderBy(desc(sessionParticipants.score), sessionParticipants.joinedAt),
		async updateProgress(sessionId: string, userId: string, patch: UpdateParticipantProgressInput): Promise<SessionParticipant | null> {
			const [row] = await db
				.update(sessionParticipants)
				.set(patch)
				.where(and(eq(sessionParticipants.sessionId, sessionId), eq(sessionParticipants.userId, userId)))
				.returning();
			return row ?? null;
		}
	};
}

function createSubmissionRepo(db: DrizzleDb): SubmissionRepository {
	return {
		async create(input: CreateSubmissionInput): Promise<Submission> {
			const [row] = await db.insert(submissions).values(input).returning();
			if (!row) throw new Error('Failed to save submission');
			return row;
		},
		async findBySessionAndParticipant(sessionId: string, participantUserId: string): Promise<Submission | null> {
			const [row] = await db
				.select()
				.from(submissions)
				.where(and(eq(submissions.sessionId, sessionId), eq(submissions.participantUserId, participantUserId)))
				.limit(1);
			return row ?? null;
		},
		listByParticipant: (userId) => listParticipantSubmissionsQuery(db, userId),
		listBySession: (sessionId) =>
			db
				.select()
				.from(submissions)
				.where(eq(submissions.sessionId, sessionId))
				.orderBy(desc(submissions.score), submissions.submittedAt)
	};
}

export function createPostgresDataStore(databaseUrl: string): DataStore {
	const client = postgres(databaseUrl);
	const db = drizzle(client);

	return {
		assessments: createAssessmentRepo(db),
		sessions: createSessionRepo(db),
		participants: createParticipantRepo(db),
		submissions: createSubmissionRepo(db),
		async close() {
			await client.end();
		}
	};
}
