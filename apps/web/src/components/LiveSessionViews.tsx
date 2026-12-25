'use client';

import { Flame, Send, Trophy, Users } from 'lucide-react';
import { useState } from 'react';

import type { LeaderboardEntry } from './ClassicTestReview';
import { QuestionInput, type AnswerValue, type ParticipantQuestion } from './QuestionInput';

export interface LobbyViewData {
	state: 'lobby';
	session: { id: string; joinCode: string; mode: 'classic' | 'competitive' | 'race'; status: 'lobby' };
	assessment: { title: string; description: string | null; questionCount: number };
	leaderboard: LeaderboardEntry[];
}

export interface LiveQuestionViewData {
	state: 'live_question';
	session: { id: string; joinCode: string; mode: 'competitive'; currentQuestionIndex: number };
	assessment: { title: string; questionCount: number };
	question: ParticipantQuestion;
	alreadyAnswered: boolean;
	myScore: number;
	myStreak: number;
	leaderboard: LeaderboardEntry[];
}

export interface LiveAnswerFeedback {
	isCorrect: boolean;
	pointsAwarded: number;
	feedback: string | null;
}

export async function postSingleAnswer(
	sessionId: string,
	questionId: string,
	answer: AnswerValue,
	tabSwitchCount: number
): Promise<LiveAnswerFeedback | null> {
	const res = await fetch(`/api/v1/participant/sessions/${sessionId}/answer`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ questionId, answer, tabSwitchCount })
	});
	if (!res.ok) return null;
	const data = (await res.json()) as { graded: { isCorrect: boolean; feedback: string | null }; pointsAwarded: number };
	return { isCorrect: data.graded.isCorrect, pointsAwarded: data.pointsAwarded, feedback: data.graded.feedback };
}

export function LobbyWaitingView({ view }: Readonly<{ view: LobbyViewData }>) {
	return (
		<main className='mx-auto w-full max-w-2xl flex-1 px-5 py-12 sm:px-6'>
			<section className='rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm'>
				<span className='inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold capitalize text-indigo-700'>
					{view.session.mode} lobby · Code {view.session.joinCode}
				</span>
				<h1 className='mt-3 text-2xl font-extrabold text-slate-900'>{view.assessment.title}</h1>
				<p className='mt-2 text-sm text-slate-600'>
					You&apos;re in! Waiting for the host to start ({view.assessment.questionCount} questions).
				</p>
				<div className='mt-6 rounded-2xl bg-slate-50 p-4 text-left'>
					<p className='inline-flex items-center gap-1.5 text-xs font-bold text-slate-600'>
						<Users className='h-4 w-4 text-indigo-600' />
						{view.leaderboard.length} participant(s) in lobby
					</p>
					<div className='mt-3 flex flex-wrap gap-2'>
						{view.leaderboard.map((entry) => (
							<span
								key={entry.userId}
								className='rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800'
							>
								{entry.displayName}
							</span>
						))}
					</div>
				</div>
			</section>
		</main>
	);
}

function MiniLeaderboard({ entries }: Readonly<{ entries: LeaderboardEntry[] }>) {
	return (
		<section className='mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm'>
			<h2 className='inline-flex items-center gap-2 text-sm font-bold text-slate-900'>
				<Trophy className='h-4 w-4 text-amber-500' /> Live Standings
			</h2>
			<ol className='mt-3 space-y-1.5'>
				{entries.slice(0, 5).map((entry, idx) => (
					<li key={entry.userId} className='flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs'>
						<span className='inline-flex items-center gap-2 font-semibold text-slate-900'>
							#{idx + 1} {entry.displayName}
							{entry.finishedAt ? (
								<span className='rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700'>
									Finished
								</span>
							) : null}
						</span>
						<span className='font-mono font-bold text-indigo-700'>{entry.score} pts</span>
					</li>
				))}
			</ol>
		</section>
	);
}

function CompetitiveHeader({ view }: Readonly<{ view: LiveQuestionViewData }>) {
	return (
		<div className='flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600'>
			<span className='rounded-full bg-indigo-50 px-3 py-1 text-indigo-700'>
				Question {view.session.currentQuestionIndex + 1} / {view.assessment.questionCount}
			</span>
			<div className='flex items-center gap-3'>
				<span className='inline-flex items-center gap-1 text-amber-600'>
					<Flame className='h-4 w-4' /> Streak {view.myStreak}
				</span>
				<span className='font-mono text-indigo-700'>{view.myScore} pts</span>
			</div>
		</div>
	);
}

export function LiveCompetitiveView({
	view,
	onAnswer
}: Readonly<{
	view: LiveQuestionViewData;
	onAnswer: (questionId: string, value: AnswerValue) => Promise<LiveAnswerFeedback | null>;
}>) {
	const [draft, setDraft] = useState<AnswerValue | undefined>(view.question.type === 'coding' ? view.question.starterCode : undefined);
	const [submitting, setSubmitting] = useState(false);
	const isLastQuestion = view.session.currentQuestionIndex + 1 >= view.assessment.questionCount;

	const handleSubmit = async () => {
		if (draft === undefined) return;
		setSubmitting(true);
		await onAnswer(view.question.id, draft);
		setSubmitting(false);
	};

	return (
		<main className='mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:px-6'>
			<CompetitiveHeader view={view} />
			<article className='mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
				<h1 className='text-lg font-extrabold text-slate-900'>{view.question.prompt}</h1>
				<QuestionInput question={view.question} value={draft} disabled={submitting} onChange={setDraft} />
				<button
					type='button'
					disabled={draft === undefined || submitting}
					onClick={() => void handleSubmit()}
					className='mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50'
				>
					<Send className='h-4 w-4' />
					<span>{submitting ? 'Saving…' : isLastQuestion ? 'Submit & Finish' : 'Submit & Next question'}</span>
				</button>
			</article>
			<MiniLeaderboard entries={view.leaderboard} />
		</main>
	);
}
