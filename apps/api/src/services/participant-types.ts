import type {
	AnswerValue,
	GradedQuestionResult,
	LeaderboardEntry,
	ParticipantQuestion,
	ParticipantSessionSummary,
	Session,
	Submission
} from '../domain/assessment.ts';

export interface JoinedSessionInfo {
	sessionId: string;
	joinCode: string;
	mode: Session['mode'];
	status: Session['status'];
	title: string;
	alreadySubmitted: boolean;
}

export interface LobbySessionView {
	state: 'lobby';
	session: Pick<Session, 'id' | 'joinCode' | 'mode' | 'status' | 'startedAt'>;
	assessment: { title: string; description: string | null; questionCount: number };
	leaderboard: LeaderboardEntry[];
}

export interface TakingSessionView {
	state: 'taking';
	session: Pick<Session, 'id' | 'joinCode' | 'mode' | 'status' | 'startedAt'>;
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	questions: ParticipantQuestion[];
	leaderboard: LeaderboardEntry[];
	myScore: number;
	myAnswers: Record<string, AnswerValue>;
}

export interface LiveQuestionSessionView {
	state: 'live_question';
	session: Pick<Session, 'id' | 'joinCode' | 'mode' | 'status' | 'currentQuestionIndex' | 'questionStartedAt'>;
	assessment: { title: string; description: string | null; questionCount: number };
	question: ParticipantQuestion;
	alreadyAnswered: boolean;
	myScore: number;
	myStreak: number;
	leaderboard: LeaderboardEntry[];
}

export interface SubmittedSessionView {
	state: 'submitted';
	session: Pick<Session, 'id' | 'joinCode' | 'mode' | 'status' | 'startedAt'>;
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	submission: Submission;
	results: GradedQuestionResult[];
	leaderboard: LeaderboardEntry[];
}

export type ParticipantSessionView = LobbySessionView | TakingSessionView | LiveQuestionSessionView | SubmittedSessionView;

export interface LiveAnswerResult {
	graded: GradedQuestionResult;
	pointsAwarded: number;
	totalScore: number;
	streak: number;
	leaderboard: LeaderboardEntry[];
	finished: boolean;
}

export interface ParticipantSessionService {
	joinByCode(userId: string, displayName: string, rawCode: string): Promise<JoinedSessionInfo>;
	getSessionView(userId: string, displayName: string, sessionId: string): Promise<ParticipantSessionView>;
	submitLiveAnswer(userId: string, displayName: string, sessionId: string, rawBody: unknown): Promise<LiveAnswerResult>;
	submitAnswers(userId: string, displayName: string, sessionId: string, rawBody: unknown): Promise<SubmittedSessionView>;
	listParticipantSessions(userId: string): Promise<ParticipantSessionSummary[]>;
}
