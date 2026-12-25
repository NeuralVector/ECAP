import { randomUUID } from 'node:crypto';

import type { Assessment, HostSessionSummary, Session } from '../../domain/assessment.ts';
import type { AssessmentRepository, CreateAssessmentInput, CreateSessionInput, DataStore, SessionRepository } from '../../ports/repositories.ts';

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

export function createMemoryDataStore(): DataStore {
	const assessmentStore = new Map<string, Assessment>();
	const sessionStore = new Map<string, Session>();

	return {
		assessments: createMemoryAssessmentRepository(assessmentStore),
		sessions: createMemorySessionRepository(assessmentStore, sessionStore),
		close() {
			assessmentStore.clear();
			sessionStore.clear();
			return Promise.resolve();
		}
	};
}
