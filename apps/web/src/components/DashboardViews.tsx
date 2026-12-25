'use client';

import { Check, ClipboardCheck, Copy, Plus, Square, Trophy, Zap } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { HostClassicModal } from './HostClassicModal';
import { JoinSessionCard } from './JoinSessionCard';

interface HostedSession {
	id: string;
	title: string;
	mode: 'classic';
	joinCode: string;
	status: 'active' | 'ended';
	questionCount: number;
	startedAt: string;
}

interface JoinedSession {
	submissionId: string;
	sessionId: string;
	joinCode: string;
	title: string;
	score: number;
	maxScore: number;
	questionCount: number;
}

const HOST_MODES = [
	{
		id: 'classic',
		icon: ClipboardCheck,
		color: 'bg-blue-50 text-blue-600',
		title: 'Classic Test',
		description: 'Upload a JSON question file and start an immediately active session.',
		available: true
	},
	{
		id: 'competitive',
		icon: Trophy,
		color: 'bg-indigo-50 text-indigo-600',
		title: 'Live Competition',
		description: 'Host a synchronized session with streaks and a live leaderboard.',
		available: false
	},
	{
		id: 'race',
		icon: Zap,
		color: 'bg-amber-50 text-amber-600',
		title: 'Speed Race',
		description: 'Run fast rounds where the first correct answer wins.',
		available: false
	}
] as const;

type HostModeItem = (typeof HOST_MODES)[number];

function ModeCard({ item, onSelect }: Readonly<{ item: HostModeItem; onSelect: () => void }>) {
	const Icon = item.icon;
	return (
		<button
			type='button'
			disabled={!item.available}
			onClick={item.available ? onSelect : undefined}
			className={`rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition ${
				item.available ? 'cursor-pointer hover:border-indigo-400 hover:shadow-md' : 'cursor-not-allowed opacity-65'
			}`}
		>
			<div className='mb-4 flex items-center justify-between'>
				<span className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${item.color}`}>
					<Icon className='h-5 w-5' />
				</span>
				{item.available ? null : (
					<span className='rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500'>
						Coming soon
					</span>
				)}
			</div>
			<h3 className='text-base font-bold text-slate-900'>{item.title}</h3>
			<p className='mt-1.5 text-sm text-slate-600'>{item.description}</p>
		</button>
	);
}

function HostModesSection({ onOpenClassic }: Readonly<{ onOpenClassic: () => void }>) {
	return (
		<section className='mt-8'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<h2 className='text-lg font-bold text-slate-900'>Host a session</h2>
					<p className='text-sm text-slate-600'>Pick a format to create your own quiz, exam, or live competition.</p>
				</div>
				<button
					type='button'
					onClick={onOpenClassic}
					className='inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700'
				>
					<Plus className='h-4 w-4' />
					<span>New Classic session</span>
				</button>
			</div>
			<div className='mt-4 grid grid-cols-1 gap-5 md:grid-cols-3'>
				{HOST_MODES.map((item) => (
					<ModeCard key={item.id} item={item} onSelect={onOpenClassic} />
				))}
			</div>
		</section>
	);
}

function CopyCodeButton({ code }: Readonly<{ code: string }>) {
	const [copied, setCopied] = useState(false);

	const copyCode = async () => {
		await navigator.clipboard.writeText(code);
		setCopied(true);
		setTimeout(() => setCopied(false), 1500);
	};

	return (
		<button
			type='button'
			onClick={() => void copyCode()}
			className='inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-indigo-700 hover:bg-indigo-50'
		>
			<span>{code}</span>
			{copied ? <Check className='h-3.5 w-3.5 text-emerald-600' /> : <Copy className='h-3.5 w-3.5' />}
		</button>
	);
}

function HostedSessionRow({ session, onEnd }: Readonly<{ session: HostedSession; onEnd: (id: string) => void }>) {
	return (
		<li className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3'>
			<div className='min-w-0 flex-1'>
				<p className='truncate text-sm font-bold text-slate-900'>{session.title}</p>
				<p className='text-xs text-slate-500'>
					Classic · {session.questionCount} {session.questionCount === 1 ? 'question' : 'questions'}
				</p>
			</div>
			<div className='flex items-center gap-2'>
				<CopyCodeButton code={session.joinCode} />
				<span
					className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
						session.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200/70 text-slate-600'
					}`}
				>
					{session.status}
				</span>
				{session.status === 'active' ? (
					<button
						type='button'
						onClick={() => onEnd(session.id)}
						className='inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
					>
						<Square className='h-3 w-3' />
						<span>End</span>
					</button>
				) : null}
			</div>
		</li>
	);
}

function JoinedSessionsCard({ sessions, loading }: Readonly<{ sessions: JoinedSession[]; loading: boolean }>) {
	return (
		<div className='rounded-3xl border border-slate-200 bg-white p-6'>
			<h2 className='text-base font-bold text-slate-900'>Sessions you&apos;ve joined</h2>
			{loading ? (
				<p className='mt-3 text-sm text-slate-500'>Loading attempts…</p>
			) : sessions.length === 0 ? (
				<p className='mt-2 text-sm text-slate-500'>Your past quizzes, competitions, and scores will appear here.</p>
			) : (
				<ul className='mt-4 space-y-2.5'>
					{sessions.map((item) => (
						<li
							key={item.submissionId}
							className='flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3'
						>
							<div className='min-w-0 flex-1'>
								<p className='truncate text-sm font-bold text-slate-900'>{item.title}</p>
								<p className='text-xs text-slate-500'>
									Code {item.joinCode} · {item.questionCount} questions
								</p>
							</div>
							<div className='flex items-center gap-2'>
								<span className='rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700'>
									{item.score} / {item.maxScore}
								</span>
								<Link
									href={`/session/${item.sessionId}`}
									className='rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100'
								>
									Review
								</Link>
							</div>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

function HostedSessionsCard({ sessions, loading, onEnd }: Readonly<{ sessions: HostedSession[]; loading: boolean; onEnd: (id: string) => void }>) {
	return (
		<div className='rounded-3xl border border-slate-200 bg-white p-6'>
			<h2 className='text-base font-bold text-slate-900'>Sessions you&apos;ve hosted</h2>
			{loading ? (
				<p className='mt-3 text-sm text-slate-500'>Loading sessions…</p>
			) : sessions.length === 0 ? (
				<p className='mt-2 text-sm text-slate-500'>Tests and live competitions you create will appear here.</p>
			) : (
				<ul className='mt-4 space-y-2.5'>
					{sessions.map((session) => (
						<HostedSessionRow key={session.id} session={session} onEnd={onEnd} />
					))}
				</ul>
			)}
		</div>
	);
}

function useDashboardSessions() {
	const [hosted, setHosted] = useState<HostedSession[]>([]);
	const [joined, setJoined] = useState<JoinedSession[]>([]);
	const [loading, setLoading] = useState(true);

	const reload = useCallback(async () => {
		try {
			const [hostRes, partRes] = await Promise.all([fetch('/api/v1/sessions'), fetch('/api/v1/participant/sessions')]);
			if (hostRes.ok) {
				const hostData = (await hostRes.json()) as { sessions?: HostedSession[] };
				setHosted(hostData.sessions ?? []);
			}
			if (partRes.ok) {
				const partData = (await partRes.json()) as { sessions?: JoinedSession[] };
				setJoined(partData.sessions ?? []);
			}
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void reload();
	}, [reload]);

	const endSession = async (id: string) => {
		const res = await fetch(`/api/v1/sessions/${id}/end`, { method: 'PATCH' });
		if (res.ok) await reload();
	};

	return { hosted, joined, loading, reload, endSession };
}

export function DashboardContent({ name }: Readonly<{ name: string }>) {
	const [showClassicModal, setShowClassicModal] = useState(false);
	const { hosted, joined, loading, reload, endSession } = useDashboardSessions();

	return (
		<main className='mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-6'>
			<h1 className='text-2xl font-extrabold tracking-tight text-slate-900'>Welcome back, {name}</h1>
			<p className='mt-1 text-sm text-slate-600'>Join a live session with a code or host one of your own.</p>

			<JoinSessionCard />
			<HostModesSection onOpenClassic={() => setShowClassicModal(true)} />

			<section className='mt-8 grid grid-cols-1 gap-5 md:grid-cols-2'>
				<JoinedSessionsCard sessions={joined} loading={loading} />
				<HostedSessionsCard sessions={hosted} loading={loading} onEnd={(id) => void endSession(id)} />
			</section>

			{showClassicModal ? <HostClassicModal onClose={() => setShowClassicModal(false)} onCreated={() => void reload()} /> : null}
		</main>
	);
}
