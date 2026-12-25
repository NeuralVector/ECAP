import { randomUUID } from 'node:crypto';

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

function toSummary(session: Session, assessment: Assessment | undefined): HostSessionSummary {
	return {
		id: session.id,
		assessmentId: session.assessmentId,
		hostUserId: session.hostUserId,
		mode: session.mode,
		joinCode: session.joinCode,
		status: session.status,
		startedAt: session.startedAt,
		endedAt: session.endedAt,
		title: assessment?.title ?? 'Untitled assessment',
		questionCount: assessment?.questions.length ?? 0,
		timeLimitMinutes: assessment?.timeLimitMinutes ?? null
	};
}

function createMemoryAssessmentRepository(store: Map<string, Assessment>): AssessmentRepository {
	return {
		create(input: CreateAssessmentInput): Promise<Assessment> {
			const assessment: Assessment = { id: randomUUID(), ...input, createdAt: new Date() };
			store.set(assessment.id, assessment);
			return Promise.resolve(assessment);
		},

		findById(id: string): Promise<Assessment | null> {
			return Promise.resolve(store.get(id) ?? null);
		},

		listByHost(hostUserId: string): Promise<Assessment[]> {
			const list = [...store.values()]
				.filter((item) => item.hostUserId === hostUserId)
				.toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
			return Promise.resolve(list);
		}
	};
}

function createMemorySessionRepository(assessmentStore: Map<string, Assessment>, sessionStore: Map<string, Session>): SessionRepository {
	return {
		create(input: CreateSessionInput): Promise<Session> {
			const session: Session = { id: randomUUID(), ...input, startedAt: new Date(), endedAt: null };
			sessionStore.set(session.id, session);
			return Promise.resolve(session);
		},

		findById(id: string): Promise<Session | null> {
			return Promise.resolve(sessionStore.get(id) ?? null);
		},

		findActiveByCode(code: string): Promise<Session | null> {
			for (const session of sessionStore.values()) {
				if (session.joinCode === code && session.status === 'active') {
					return Promise.resolve(session);
				}
			}
			return Promise.resolve(null);
		},

		listByHost(hostUserId: string): Promise<HostSessionSummary[]> {
			const list = [...sessionStore.values()]
				.filter((item) => item.hostUserId === hostUserId)
				.toSorted((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
				.map((session) => toSummary(session, assessmentStore.get(session.assessmentId)));
			return Promise.resolve(list);
		},

		endSession(id: string, hostUserId: string): Promise<Session | null> {
			const existing = sessionStore.get(id);
			if (!existing || existing.hostUserId !== hostUserId || existing.status !== 'active') {
				return Promise.resolve(null);
			}
			const updated: Session = { ...existing, status: 'ended', endedAt: new Date() };
			sessionStore.set(id, updated);
			return Promise.resolve(updated);
		}
	};
}

function createMemorySubmissionRepository(
	assessmentStore: Map<string, Assessment>,
	sessionStore: Map<string, Session>,
	submissionStore: Map<string, Submission>
): SubmissionRepository {
	return {
		create(input: CreateSubmissionInput): Promise<Submission> {
			const submission: Submission = { id: randomUUID(), ...input, submittedAt: new Date() };
			submissionStore.set(submission.id, submission);
			return Promise.resolve(submission);
		},

		findBySessionAndParticipant(sessionId: string, participantUserId: string): Promise<Submission | null> {
			for (const item of submissionStore.values()) {
				if (item.sessionId === sessionId && item.participantUserId === participantUserId) {
					return Promise.resolve(item);
				}
			}
			return Promise.resolve(null);
		},

		listByParticipant(participantUserId: string): Promise<ParticipantSessionSummary[]> {
			const list = [...submissionStore.values()]
				.filter((item) => item.participantUserId === participantUserId)
				.toSorted((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
				.map((submission) => {
					const session = sessionStore.get(submission.sessionId);
					const assessment = session ? assessmentStore.get(session.assessmentId) : undefined;
					return {
						submissionId: submission.id,
						sessionId: submission.sessionId,
						joinCode: session?.joinCode ?? '',
						title: assessment?.title ?? 'Untitled assessment',
						mode: session?.mode ?? 'classic',
						score: submission.score,
						maxScore: submission.maxScore,
						questionCount: assessment?.questions.length ?? 0,
						submittedAt: submission.submittedAt
					};
				});
			return Promise.resolve(list);
		}
	};
}

export function createMemoryDataStore(): DataStore {
	const assessmentStore = new Map<string, Assessment>();
	const sessionStore = new Map<string, Session>();
	const submissionStore = new Map<string, Submission>();

	return {
		assessments: createMemoryAssessmentRepository(assessmentStore),
		sessions: createMemorySessionRepository(assessmentStore, sessionStore),
		submissions: createMemorySubmissionRepository(assessmentStore, sessionStore, submissionStore),
		close() {
			assessmentStore.clear();
			sessionStore.clear();
			submissionStore.clear();
			return Promise.resolve();
		}
	};
}
