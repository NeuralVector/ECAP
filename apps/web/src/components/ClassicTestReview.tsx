'use client';

import { CheckCircle2, Trophy, XCircle } from 'lucide-react';
import Link from 'next/link';

export interface GradedQuestionResult {
	id: string;
	type: 'mcq' | 'short_answer' | 'typing' | 'coding';
	prompt: string;
	options?: string[];
	selectedAnswer: number | string | null;
	correctSummary: string;
	correctIndex?: number;
	isCorrect: boolean;
	points: number;
	earnedPoints: number;
	feedback: string | null;
	explanation: string | null;
}

export interface LeaderboardEntry {
	userId: string;
	displayName: string;
	score: number;
	answeredCount: number;
	streak: number;
	finishedAt?: string | null;
}

export interface SubmittedView {
	state: 'submitted';
	session: { id: string; joinCode: string; mode: 'classic' | 'competitive' | 'race'; status: 'lobby' | 'active' | 'ended' };
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	submission: { score: number; maxScore: number; submittedAt: string };
	results: GradedQuestionResult[];
	leaderboard?: LeaderboardEntry[];
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function ReviewBody({ item }: Readonly<{ item: GradedQuestionResult }>) {
	if (item.type === 'mcq' && item.options) {
		return (
			<div className='mt-4 space-y-2'>
				{item.options.map((option, optIndex) => {
					const isCorrect = optIndex === item.correctIndex;
					const isSelected = optIndex === item.selectedAnswer;
					const style = isCorrect
						? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold'
						: isSelected
							? 'border-rose-300 bg-rose-50 text-rose-950'
							: 'border-slate-100 bg-slate-50/50 text-slate-600';
					return (
						<div
							key={optIndex}
							className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-sm ${style}`}
						>
							<span>
								<strong className='mr-2'>{OPTION_LETTERS[optIndex] ?? optIndex + 1}.</strong>
								{option}
							</span>
							{isCorrect ? <span className='text-xs font-bold text-emerald-700'>Correct</span> : null}
							{!isCorrect && isSelected ? (
								<span className='text-xs font-bold text-rose-700'>Your answer</span>
							) : null}
						</div>
					);
				})}
			</div>
		);
	}

	return (
		<div className='mt-3 space-y-1.5 rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-700'>
			<p>
				<span className='font-bold text-slate-900'>Your answer:</span>{' '}
				<span className='font-mono'>{item.selectedAnswer ?? 'Unanswered'}</span>
			</p>
			<p>
				<span className='font-bold text-slate-900'>Expected:</span> {item.correctSummary}
			</p>
			{item.feedback ? <p className='font-semibold text-indigo-700'>{item.feedback}</p> : null}
		</div>
	);
}

function ReviewQuestionCard({ item, index }: Readonly<{ item: GradedQuestionResult; index: number }>) {
	return (
		<article className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex items-start justify-between gap-3'>
				<h2 className='text-base font-bold text-slate-900'>
					<span className='mr-2 text-indigo-600'>Q{index + 1}.</span>
					{item.prompt}
				</h2>
				<span
					className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
						item.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
					}`}
				>
					{item.isCorrect ? <CheckCircle2 className='h-3.5 w-3.5' /> : <XCircle className='h-3.5 w-3.5' />}
					<span>
						{item.earnedPoints} / {item.points}
					</span>
				</span>
			</div>
			<ReviewBody item={item} />
			{item.explanation ? <p className='mt-3 text-xs text-slate-600'>{item.explanation}</p> : null}
		</article>
	);
}

function FinalLeaderboard({ entries }: Readonly<{ entries: LeaderboardEntry[] }>) {
	return (
		<section className='mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<h2 className='inline-flex items-center gap-2 text-base font-bold text-slate-900'>
				<Trophy className='h-4 w-4 text-amber-500' /> Leaderboard
			</h2>
			<ol className='mt-3 space-y-2'>
				{entries.slice(0, 10).map((entry, idx) => (
					<li
						key={entry.userId}
						className='flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2 text-sm'
					>
						<span className='font-semibold text-slate-900'>
							#{idx + 1} {entry.displayName}
						</span>
						<span className='font-mono font-bold text-indigo-700'>{entry.score} pts</span>
					</li>
				))}
			</ol>
		</section>
	);
}

export function SubmittedResultView({ view }: Readonly<{ view: SubmittedView }>) {
	const percent = view.submission.maxScore > 0 ? Math.round((view.submission.score / view.submission.maxScore) * 100) : 0;

	return (
		<main className='mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-6'>
			<section className='rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8'>
				<div className='flex flex-wrap items-center justify-between gap-4'>
					<div>
						<span className='inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold capitalize text-emerald-700'>
							{view.session.mode} · Submitted · Code {view.session.joinCode}
						</span>
						<h1 className='mt-2 text-2xl font-extrabold tracking-tight text-slate-900'>
							{view.assessment.title}
						</h1>
					</div>
					<div className='rounded-2xl bg-indigo-50 px-5 py-3 text-right'>
						<p className='text-xs font-semibold text-indigo-700'>Final score</p>
						<p className='text-2xl font-extrabold text-indigo-700'>
							{view.session.mode === 'classic'
								? `${view.submission.score} / ${view.submission.maxScore} (${percent}%)`
								: `${view.submission.score} pts`}
						</p>
					</div>
				</div>
			</section>
			{view.session.mode !== 'classic' && view.leaderboard && view.leaderboard.length > 0 ? (
				<FinalLeaderboard entries={view.leaderboard} />
			) : null}
			<div className='mt-6 space-y-4'>
				{view.results.map((item, index) => (
					<ReviewQuestionCard key={item.id} item={item} index={index} />
				))}
			</div>
			<div className='mt-8 flex justify-end'>
				<Link
					href='/dashboard'
					className='rounded-full bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700'
				>
					Back to dashboard
				</Link>
			</div>
		</main>
	);
}
