import { randomUUID } from 'node:crypto';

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

function toSummary(session: Session, assessment: Assessment | undefined): HostSessionSummary {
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
		title: assessment?.title ?? 'Untitled assessment',
		questionCount: assessment?.questions.length ?? 0,
		timeLimitMinutes: assessment?.timeLimitMinutes ?? null
	};
}

function createAssessmentRepo(store: Map<string, Assessment>): AssessmentRepository {
	return {
		create(input: CreateAssessmentInput): Promise<Assessment> {
			const row: Assessment = { id: randomUUID(), ...input, createdAt: new Date() };
			store.set(row.id, row);
			return Promise.resolve(row);
		},
		findById: (id) => Promise.resolve(store.get(id) ?? null),
		listByHost: (hostUserId) =>
			Promise.resolve(
				[...store.values()]
					.filter((item) => item.hostUserId === hostUserId)
					.toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
			)
	};
}

function createSessionRepo(assessmentStore: Map<string, Assessment>, sessionStore: Map<string, Session>): SessionRepository {
	return {
		create(input: CreateSessionInput): Promise<Session> {
			const row: Session = { id: randomUUID(), ...input, startedAt: new Date(), endedAt: null };
			sessionStore.set(row.id, row);
			return Promise.resolve(row);
		},
		findById: (id) => Promise.resolve(sessionStore.get(id) ?? null),
		findJoinableByCode(code: string): Promise<Session | null> {
			for (const s of sessionStore.values()) {
				if (s.joinCode === code && (s.status === 'lobby' || s.status === 'active')) {
					return Promise.resolve(s);
				}
			}
			return Promise.resolve(null);
		},
		listByHost(hostUserId: string): Promise<HostSessionSummary[]> {
			const list = [...sessionStore.values()]
				.filter((item) => item.hostUserId === hostUserId)
				.toSorted((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
				.map((s) => toSummary(s, assessmentStore.get(s.assessmentId)));
			return Promise.resolve(list);
		},
		updateLiveState(id: string, hostUserId: string, patch: UpdateSessionLiveStateInput): Promise<Session | null> {
			const existing = sessionStore.get(id);
			if (!existing || existing.hostUserId !== hostUserId) return Promise.resolve(null);
			const updated: Session = {
				...existing,
				status: patch.status ?? existing.status,
				currentQuestionIndex: patch.currentQuestionIndex ?? existing.currentQuestionIndex,
				questionStartedAt: patch.questionStartedAt === undefined ? existing.questionStartedAt : patch.questionStartedAt,
				endedAt: patch.endedAt === undefined ? existing.endedAt : patch.endedAt
			};
			sessionStore.set(id, updated);
			return Promise.resolve(updated);
		}
	};
}

function participantKey(sessionId: string, userId: string): string {
	return `${sessionId}:${userId}`;
}

function createParticipantRepo(store: Map<string, SessionParticipant>): ParticipantRepository {
	return {
		upsert(input: UpsertParticipantInput): Promise<SessionParticipant> {
			const key = participantKey(input.sessionId, input.userId);
			const existing = store.get(key);
			if (existing) return Promise.resolve(existing);
			const created: SessionParticipant = {
				id: randomUUID(),
				sessionId: input.sessionId,
				userId: input.userId,
				displayName: input.displayName,
				score: 0,
				streak: 0,
				answeredCount: 0,
				answers: {},
				tabSwitchCount: 0,
				joinedAt: new Date(),
				finishedAt: null
			};
			store.set(key, created);
			return Promise.resolve(created);
		},
		findBySessionAndUser: (sessionId, userId) => Promise.resolve(store.get(participantKey(sessionId, userId)) ?? null),
		listBySession(sessionId: string): Promise<SessionParticipant[]> {
			return Promise.resolve(
				[...store.values()]
					.filter((p) => p.sessionId === sessionId)
					.toSorted((a, b) => b.score - a.score || a.joinedAt.getTime() - b.joinedAt.getTime())
			);
		},
		updateProgress(sessionId: string, userId: string, patch: UpdateParticipantProgressInput): Promise<SessionParticipant | null> {
			const key = participantKey(sessionId, userId);
			const existing = store.get(key);
			if (!existing) return Promise.resolve(null);
			const updated: SessionParticipant = { ...existing, ...patch };
			store.set(key, updated);
			return Promise.resolve(updated);
		}
	};
}

function createSubmissionRepo(
	assessmentStore: Map<string, Assessment>,
	sessionStore: Map<string, Session>,
	submissionStore: Map<string, Submission>
): SubmissionRepository {
	return {
		create(input: CreateSubmissionInput): Promise<Submission> {
			const row: Submission = { id: randomUUID(), ...input, submittedAt: new Date() };
			submissionStore.set(row.id, row);
			return Promise.resolve(row);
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
				.map((sub) => {
					const session = sessionStore.get(sub.sessionId);
					const assessment = session ? assessmentStore.get(session.assessmentId) : undefined;
					return {
						submissionId: sub.id,
						sessionId: sub.sessionId,
						joinCode: session?.joinCode ?? '',
						title: assessment?.title ?? 'Untitled assessment',
						mode: session?.mode ?? 'classic',
						score: sub.score,
						maxScore: sub.maxScore,
						questionCount: assessment?.questions.length ?? 0,
						submittedAt: sub.submittedAt
					};
				});
			return Promise.resolve(list);
		},
		listBySession(sessionId: string): Promise<Submission[]> {
			return Promise.resolve(
				[...submissionStore.values()].filter((item) => item.sessionId === sessionId).toSorted((a, b) => b.score - a.score)
			);
		}
	};
}

export function createMemoryDataStore(): DataStore {
	const assessmentStore = new Map<string, Assessment>();
	const sessionStore = new Map<string, Session>();
	const participantStore = new Map<string, SessionParticipant>();
	const submissionStore = new Map<string, Submission>();

	return {
		assessments: createAssessmentRepo(assessmentStore),
		sessions: createSessionRepo(assessmentStore, sessionStore),
		participants: createParticipantRepo(participantStore),
		submissions: createSubmissionRepo(assessmentStore, sessionStore, submissionStore),
		close() {
			assessmentStore.clear();
			sessionStore.clear();
			participantStore.clear();
			submissionStore.clear();
			return Promise.resolve();
		}
	};
}
