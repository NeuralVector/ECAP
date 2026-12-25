import type {
	Assessment,
	AssessmentMode,
	HostSessionSummary,
	McqQuestion,
	ParticipantSessionSummary,
	Session,
	SessionStatus,
	Submission
} from '../domain/assessment.ts';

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

export interface CreateSubmissionInput {
	sessionId: string;
	participantUserId: string;
	answers: Record<string, number>;
	score: number;
	maxScore: number;
}

export interface AssessmentRepository {
	create(input: CreateAssessmentInput): Promise<Assessment>;
	findById(id: string): Promise<Assessment | null>;
	listByHost(hostUserId: string): Promise<Assessment[]>;
}

export interface SessionRepository {
	create(input: CreateSessionInput): Promise<Session>;
	findById(id: string): Promise<Session | null>;
	findActiveByCode(code: string): Promise<Session | null>;
	listByHost(hostUserId: string): Promise<HostSessionSummary[]>;
	endSession(id: string, hostUserId: string): Promise<Session | null>;
}

export interface SubmissionRepository {
	create(input: CreateSubmissionInput): Promise<Submission>;
	findBySessionAndParticipant(sessionId: string, participantUserId: string): Promise<Submission | null>;
	listByParticipant(participantUserId: string): Promise<ParticipantSessionSummary[]>;
}

export interface CodeGenerator {
	generate(): string;
}

export interface DataStore {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	submissions: SubmissionRepository;
	close(): Promise<void>;
}
