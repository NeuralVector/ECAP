import type { Assessment, AssessmentMode, HostSessionSummary, McqQuestion, Session, SessionStatus } from '../domain/assessment.ts';

export interface CreateAssessmentInput {
	hostUserId: string;
	mode: AssessmentMode;
	title: string;
	description: string | null;
	timeLimitMinutes: number | null;
	questions: McqQuestion[];
}

export interface CreateSessionInput {
	assessmentId: string;
	hostUserId: string;
	mode: AssessmentMode;
	joinCode: string;
	status: SessionStatus;
}

export interface AssessmentRepository {
	create(input: CreateAssessmentInput): Promise<Assessment>;
	findById(id: string): Promise<Assessment | null>;
	listByHost(hostUserId: string): Promise<Assessment[]>;
}

export interface SessionRepository {
	create(input: CreateSessionInput): Promise<Session>;
	findActiveByCode(code: string): Promise<Session | null>;
	listByHost(hostUserId: string): Promise<HostSessionSummary[]>;
	endSession(id: string, hostUserId: string): Promise<Session | null>;
}

export interface CodeGenerator {
	generate(): string;
}

export interface DataStore {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	close(): Promise<void>;
}
