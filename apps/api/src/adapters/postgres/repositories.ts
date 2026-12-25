import { and, desc, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import type { Assessment, HostSessionSummary, ParticipantSessionSummary, Session, Submission } from '../../domain/assessment.ts';
import type {
	AssessmentRepository,
	CreateAssessmentInput,
	CreateSessionInput,
	CreateSubmissionInput,
	DataStore,
	SessionRepository,
	SubmissionRepository
} from '../../ports/repositories.ts';
import { assessments, sessions, submissions } from './schema.ts';

type DrizzleDb = ReturnType<typeof drizzle>;

function toSummary(session: Session, title: string, questionCount: number, timeLimitMinutes: number | null): HostSessionSummary {
	return {
		id: session.id,
		assessmentId: session.assessmentId,
		hostUserId: session.hostUserId,
		mode: session.mode,
		joinCode: session.joinCode,
		status: session.status,
		startedAt: session.startedAt,
		endedAt: session.endedAt,
		title,
		questionCount,
		timeLimitMinutes
	};
}

function createPostgresAssessmentRepository(db: DrizzleDb): AssessmentRepository {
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

		listByHost(hostUserId: string): Promise<Assessment[]> {
			return db.select().from(assessments).where(eq(assessments.hostUserId, hostUserId)).orderBy(desc(assessments.createdAt));
		}
	};
}

function createPostgresSessionRepository(db: DrizzleDb): SessionRepository {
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

		async findActiveByCode(code: string): Promise<Session | null> {
			const [row] = await db
				.select()
				.from(sessions)
				.where(and(eq(sessions.joinCode, code), eq(sessions.status, 'active')))
				.limit(1);
			return row ?? null;
		},

		async listByHost(hostUserId: string): Promise<HostSessionSummary[]> {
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
		},

		async endSession(id: string, hostUserId: string): Promise<Session | null> {
			const [row] = await db
				.update(sessions)
				.set({ status: 'ended', endedAt: new Date() })
				.where(and(eq(sessions.id, id), eq(sessions.hostUserId, hostUserId), eq(sessions.status, 'active')))
				.returning();
			return row ?? null;
		}
	};
}

function createPostgresSubmissionRepository(db: DrizzleDb): SubmissionRepository {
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

		async listByParticipant(participantUserId: string): Promise<ParticipantSessionSummary[]> {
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
	};
}

export function createPostgresDataStore(databaseUrl: string): DataStore {
	const client = postgres(databaseUrl);
	const db = drizzle(client);

	return {
		assessments: createPostgresAssessmentRepository(db),
		sessions: createPostgresSessionRepository(db),
		submissions: createPostgresSubmissionRepository(db),
		async close() {
			await client.end();
		}
	};
}
