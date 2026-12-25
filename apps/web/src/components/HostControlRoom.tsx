'use client';

import { Check, Copy, Play, SkipForward, Square, Trophy, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { QuestionStatsCard, SubmissionsTable, type QuestionStat, type SubmissionRow } from './HostAnalyticsPanels';

interface LeaderboardEntry {
	userId: string;
	displayName: string;
	score: number;
	answeredCount: number;
	streak: number;
}

interface HostAnalytics {
	session: {
		id: string;
		mode: 'classic' | 'competitive' | 'race';
		joinCode: string;
		status: 'lobby' | 'active' | 'ended';
		currentQuestionIndex: number;
	};
	assessment: { title: string; description: string | null; questionCount: number };
	leaderboard: LeaderboardEntry[];
	submissions: SubmissionRow[];
	questionStats: QuestionStat[];
	averageScorePercent: number;
}

interface ControlActionsProps {
	data: HostAnalytics;
	busy: boolean;
	copied: boolean;
	onCopy: () => void;
	onAction: (action: 'start' | 'next' | 'end') => void;
}

function ControlActions({ data, busy, copied, onCopy, onAction }: Readonly<ControlActionsProps>) {
	const { session, assessment } = data;
	return (
		<div className='flex flex-wrap items-center gap-2.5'>
			<button
				type='button'
				onClick={onCopy}
				className='inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 font-mono text-lg font-extrabold tracking-[0.2em] text-indigo-700 hover:bg-indigo-100'
			>
				<span>{session.joinCode}</span>
				{copied ? <Check className='h-4 w-4 text-emerald-600' /> : <Copy className='h-4 w-4' />}
			</button>
			{session.status === 'lobby' ? (
				<button
					type='button'
					disabled={busy}
					onClick={() => onAction('start')}
					className='inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50'
				>
					<Play className='h-4 w-4' /> Start session
				</button>
			) : null}
			{session.status === 'active' && session.mode === 'competitive' ? (
				<button
					type='button'
					disabled={busy}
					onClick={() => onAction('next')}
					className='inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50'
				>
					<SkipForward className='h-4 w-4' />
					{session.currentQuestionIndex + 1 >= assessment.questionCount ? 'Finish' : 'Next question'}
				</button>
			) : null}
			{session.status === 'ended' ? null : (
				<button
					type='button'
					disabled={busy}
					onClick={() => onAction('end')}
					className='inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50'
				>
					<Square className='h-3.5 w-3.5' /> End
				</button>
			)}
		</div>
	);
}

function ControlHeader({
	data,
	busy,
	onAction
}: Readonly<{
	data: HostAnalytics;
	busy: boolean;
	onAction: (action: 'start' | 'next' | 'end') => void;
}>) {
	const [copied, setCopied] = useState(false);
	const { session, assessment } = data;
	const copyCode = async () => {
		await navigator.clipboard.writeText(session.joinCode);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex flex-wrap items-center justify-between gap-4'>
				<div>
					<div className='flex items-center gap-2'>
						<span className='rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold capitalize text-indigo-700'>
							{session.mode}
						</span>
						<span className='rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold capitalize text-emerald-700'>
							{session.status}
						</span>
						{session.mode === 'competitive' && session.status === 'active' ? (
							<span className='text-xs font-semibold text-slate-500'>
								Question {session.currentQuestionIndex + 1} / {assessment.questionCount}
							</span>
						) : null}
					</div>
					<h1 className='mt-2 text-2xl font-extrabold tracking-tight text-slate-900'>{assessment.title}</h1>
				</div>
				<ControlActions data={data} busy={busy} copied={copied} onCopy={() => void copyCode()} onAction={onAction} />
			</div>
		</section>
	);
}

function LeaderboardCard({ entries, totalQuestions }: Readonly<{ entries: LeaderboardEntry[]; totalQuestions: number }>) {
	return (
		<section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex items-center justify-between'>
				<h2 className='inline-flex items-center gap-2 text-base font-bold text-slate-900'>
					<Trophy className='h-4 w-4 text-amber-500' />
					<span>Live Leaderboard</span>
				</h2>
				<span className='inline-flex items-center gap-1 text-xs font-semibold text-slate-500'>
					<Users className='h-3.5 w-3.5' />
					{entries.length} joined
				</span>
			</div>
			{entries.length === 0 ? (
				<p className='mt-4 text-sm text-slate-500'>Waiting for participants to join with the session code…</p>
			) : (
				<ol className='mt-4 space-y-2'>
					{entries.map((entry, idx) => (
						<li
							key={entry.userId}
							className='flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-sm'
						>
							<div className='flex items-center gap-3'>
								<span className='flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-700'>
									{idx + 1}
								</span>
								<span className='font-semibold text-slate-900'>{entry.displayName}</span>
								<span className='text-xs text-slate-500'>
									{entry.answeredCount}/{totalQuestions} answered
								</span>
							</div>
							<span className='font-mono font-extrabold text-indigo-700'>{entry.score} pts</span>
						</li>
					))}
				</ol>
			)}
		</section>
	);
}

function useHostRoom(sessionId: string) {
	const [data, setData] = useState<HostAnalytics | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const reload = useCallback(async () => {
		const res = await fetch(`/api/v1/sessions/${sessionId}/results`);
		const body = (await res.json()) as HostAnalytics & { error?: string };
		if (!res.ok) {
			setError(body.error ?? 'Could not load session');
			return;
		}
		setData(body);
	}, [sessionId]);

	useEffect(() => {
		void reload();
		const stream = new EventSource(`/api/v1/sessions/${sessionId}/stream`);
		const onMessage = () => {
			void reload();
		};
		stream.addEventListener('message', onMessage);
		return () => {
			stream.removeEventListener('message', onMessage);
			stream.close();
		};
	}, [reload, sessionId]);

	const runAction = async (action: 'start' | 'next' | 'end') => {
		setBusy(true);
		const method = action === 'end' ? 'PATCH' : 'POST';
		await fetch(`/api/v1/sessions/${sessionId}/${action}`, { method });
		await reload();
		setBusy(false);
	};

	return { data, error, busy, runAction };
}

export function HostControlRoom({ sessionId }: Readonly<{ sessionId: string }>) {
	const { data, error, busy, runAction } = useHostRoom(sessionId);

	if (error) {
		return <main className='mx-auto max-w-2xl px-6 py-16 text-center text-sm font-semibold text-rose-600'>{error}</main>;
	}
	if (!data) {
		return <main className='mx-auto max-w-6xl px-6 py-12 text-sm text-slate-500'>Loading host control room…</main>;
	}

	return (
		<main className='mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-6'>
			<ControlHeader data={data} busy={busy} onAction={(a) => void runAction(a)} />
			<div className='mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2'>
				<LeaderboardCard entries={data.leaderboard} totalQuestions={data.assessment.questionCount} />
				<QuestionStatsCard stats={data.questionStats} />
			</div>
			<SubmissionsTable title={data.assessment.title} rows={data.submissions} />
		</main>
	);
}
