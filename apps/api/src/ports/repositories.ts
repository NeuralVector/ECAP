import type {
	AnswerValue,
	Assessment,
	AssessmentMode,
	AssessmentQuestion,
	HostSessionSummary,
	ParticipantSessionSummary,
	Session,
	SessionParticipant,
	SessionStatus,
	Submission
} from '../domain/assessment.ts';

export interface CreateAssessmentInput {
	hostUserId: string;
	mode: AssessmentMode;
	title: string;
	description: string | null;
	timeLimitMinutes: number | null;
	questions: AssessmentQuestion[];
}

export interface CreateSessionInput {
	assessmentId: string;
	hostUserId: string;
	mode: AssessmentMode;
	joinCode: string;
	status: SessionStatus;
	currentQuestionIndex: number;
	questionStartedAt: Date | null;
}

export interface UpdateSessionLiveStateInput {
	status?: SessionStatus;
	currentQuestionIndex?: number;
	questionStartedAt?: Date | null;
	endedAt?: Date | null;
}

export interface CreateSubmissionInput {
	sessionId: string;
	participantUserId: string;
	participantName: string;
	answers: Record<string, AnswerValue>;
	score: number;
	maxScore: number;
	tabSwitchCount: number;
}

export interface UpsertParticipantInput {
	sessionId: string;
	userId: string;
	displayName: string;
}

export interface UpdateParticipantProgressInput {
	score: number;
	streak: number;
	answeredCount: number;
	answers: Record<string, AnswerValue>;
	tabSwitchCount: number;
	finishedAt: Date | null;
}

export interface AssessmentRepository {
	create(input: CreateAssessmentInput): Promise<Assessment>;
	findById(id: string): Promise<Assessment | null>;
	listByHost(hostUserId: string): Promise<Assessment[]>;
}

export interface SessionRepository {
	create(input: CreateSessionInput): Promise<Session>;
	findById(id: string): Promise<Session | null>;
	findJoinableByCode(code: string): Promise<Session | null>;
	listByHost(hostUserId: string): Promise<HostSessionSummary[]>;
	updateLiveState(id: string, hostUserId: string, patch: UpdateSessionLiveStateInput): Promise<Session | null>;
}

export interface ParticipantRepository {
	upsert(input: UpsertParticipantInput): Promise<SessionParticipant>;
	findBySessionAndUser(sessionId: string, userId: string): Promise<SessionParticipant | null>;
	listBySession(sessionId: string): Promise<SessionParticipant[]>;
	updateProgress(sessionId: string, userId: string, patch: UpdateParticipantProgressInput): Promise<SessionParticipant | null>;
}

export interface SubmissionRepository {
	create(input: CreateSubmissionInput): Promise<Submission>;
	findBySessionAndParticipant(sessionId: string, participantUserId: string): Promise<Submission | null>;
	listByParticipant(participantUserId: string): Promise<ParticipantSessionSummary[]>;
	listBySession(sessionId: string): Promise<Submission[]>;
}

export interface CodeGenerator {
	generate(): string;
}

export interface DataStore {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	participants: ParticipantRepository;
	submissions: SubmissionRepository;
	close(): Promise<void>;
}
