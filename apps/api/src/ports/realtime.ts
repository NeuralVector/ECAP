import type { LeaderboardEntry, SessionStatus } from '../domain/assessment.ts';

export type SessionEvent =
	| { type: 'participant_joined'; participantCount: number; leaderboard: LeaderboardEntry[] }
	| { type: 'session_started'; status: SessionStatus; currentQuestionIndex: number; questionStartedAt: string }
	| { type: 'question_changed'; currentQuestionIndex: number; questionStartedAt: string }
	| { type: 'leaderboard_updated'; leaderboard: LeaderboardEntry[] }
	| { type: 'session_ended'; status: 'ended'; leaderboard: LeaderboardEntry[] };

export type SessionEventListener = (event: SessionEvent) => void;

export interface SessionEventBus {
	publish(sessionId: string, event: SessionEvent): void;
	subscribe(sessionId: string, listener: SessionEventListener): () => void;
}
