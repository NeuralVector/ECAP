import type { AnswerValue } from './grading.ts';
import type { AssessmentMode, AssessmentQuestion } from './questions.ts';

export type { AnswerValue, GradedQuestionResult } from './grading.ts';
export { computeLiveBonus, gradeQuestion, gradeSubmission, submitAnswersSchema } from './grading.ts';
export type {
	AssessmentMode,
	AssessmentQuestion,
	CodingQuestion,
	McqQuestion,
	ParticipantQuestion,
	QuestionType,
	ShortAnswerQuestion,
	TypingQuestion
} from './questions.ts';
export { assessmentUploadSchema, normalizeAssessmentUpload, toParticipantQuestion, toParticipantQuestions } from './questions.ts';

export type SessionStatus = 'lobby' | 'active' | 'ended';

export interface Assessment {
	id: string;
	hostUserId: string;
	mode: AssessmentMode;
	title: string;
	description: string | null;
	timeLimitMinutes: number | null;
	questions: AssessmentQuestion[];
	createdAt: Date;
}

export interface Session {
	id: string;
	assessmentId: string;
	hostUserId: string;
	mode: AssessmentMode;
	joinCode: string;
	status: SessionStatus;
	currentQuestionIndex: number;
	questionStartedAt: Date | null;
	startedAt: Date;
	endedAt: Date | null;
}

export interface HostSessionSummary extends Session {
	title: string;
	questionCount: number;
	timeLimitMinutes: number | null;
}

export interface SessionParticipant {
	id: string;
	sessionId: string;
	userId: string;
	displayName: string;
	score: number;
	streak: number;
	answeredCount: number;
	answers: Record<string, AnswerValue>;
	tabSwitchCount: number;
	joinedAt: Date;
	finishedAt: Date | null;
}

export interface Submission {
	id: string;
	sessionId: string;
	participantUserId: string;
	participantName: string;
	answers: Record<string, AnswerValue>;
	score: number;
	maxScore: number;
	tabSwitchCount: number;
	submittedAt: Date;
}

export interface ParticipantSessionSummary {
	submissionId: string;
	sessionId: string;
	joinCode: string;
	title: string;
	mode: AssessmentMode;
	score: number;
	maxScore: number;
	questionCount: number;
	submittedAt: Date;
}

export interface LeaderboardEntry {
	userId: string;
	displayName: string;
	score: number;
	answeredCount: number;
	streak: number;
	finishedAt: Date | null;
}

export interface QuestionAccuracyStat {
	questionId: string;
	prompt: string;
	type: AssessmentQuestion['type'];
	correctCount: number;
	totalAttempts: number;
	accuracyPercent: number;
}

export interface HostSessionAnalytics {
	session: Session;
	assessment: {
		id: string;
		title: string;
		description: string | null;
		timeLimitMinutes: number | null;
		questionCount: number;
	};
	leaderboard: LeaderboardEntry[];
	submissions: Submission[];
	questionStats: QuestionAccuracyStat[];
	averageScorePercent: number;
}
