'use client';

import { Clock, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { SubmittedResultView, type SubmittedView } from './ClassicTestReview';

interface ParticipantQuestion {
	id: string;
	prompt: string;
	options: string[];
	points: number;
}

interface TakingView {
	state: 'taking';
	session: { id: string; joinCode: string; status: 'active' | 'ended' };
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	questions: ParticipantQuestion[];
}

type SessionView = TakingView | SubmittedView;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function OptionButton({ label, option, active, onClick }: Readonly<{ label: string; option: string; active: boolean; onClick: () => void }>) {
	return (
		<button
			type='button'
			onClick={onClick}
			className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition ${
				active
					? 'border-indigo-500 bg-indigo-50/70 font-semibold text-indigo-950'
					: 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
			}`}
		>
			<span
				className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
					active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
				}`}
			>
				{label}
			</span>
			<span>{option}</span>
		</button>
	);
}

function QuestionCard({
	question,
	index,
	selected,
	onSelect
}: Readonly<{
	question: ParticipantQuestion;
	index: number;
	selected: number | undefined;
	onSelect: (optionIndex: number) => void;
}>) {
	return (
		<article className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex items-start justify-between gap-3'>
				<h2 className='text-base font-bold text-slate-900'>
					<span className='mr-2 text-indigo-600'>Q{index + 1}.</span>
					{question.prompt}
				</h2>
				<span className='shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600'>
					{question.points} {question.points === 1 ? 'pt' : 'pts'}
				</span>
			</div>
			<div className='mt-4 space-y-2.5'>
				{question.options.map((option, optIndex) => (
					<OptionButton
						key={`${question.id}-${optIndex}`}
						label={OPTION_LETTERS[optIndex] ?? String(optIndex + 1)}
						option={option}
						active={selected === optIndex}
						onClick={() => onSelect(optIndex)}
					/>
				))}
			</div>
		</article>
	);
}

function TestHeaderCard({ view, answeredCount }: Readonly<{ view: TakingView; answeredCount: number }>) {
	return (
		<section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<span className='rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700'>
						Code {view.session.joinCode}
					</span>
					<h1 className='mt-2 text-2xl font-extrabold tracking-tight text-slate-900'>{view.assessment.title}</h1>
					{view.assessment.description ? (
						<p className='mt-1 text-sm text-slate-600'>{view.assessment.description}</p>
					) : null}
				</div>
				<div className='flex flex-col items-end gap-1 text-xs font-semibold text-slate-600'>
					<span>
						Answered {answeredCount} / {view.questions.length}
					</span>
					{view.assessment.timeLimitMinutes ? (
						<span className='inline-flex items-center gap-1 text-indigo-600'>
							<Clock className='h-3.5 w-3.5' />
							{view.assessment.timeLimitMinutes} min limit
						</span>
					) : null}
				</div>
			</div>
		</section>
	);
}

function SubmitBar({
	answeredCount,
	total,
	submitting,
	onSubmit
}: Readonly<{ answeredCount: number; total: number; submitting: boolean; onSubmit: () => void }>) {
	return (
		<div className='mt-8 flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm'>
			<p className='text-sm text-slate-600'>
				{answeredCount === total
					? 'All questions answered. Ready to submit.'
					: `${total - answeredCount} question(s) still unanswered.`}
			</p>
			<button
				type='button'
				disabled={submitting}
				onClick={onSubmit}
				className='inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50'
			>
				<Send className='h-4 w-4' />
				<span>{submitting ? 'Submitting…' : 'Submit test'}</span>
			</button>
		</div>
	);
}

async function fetchSessionView(sessionId: string): Promise<{ view?: SessionView; error?: string }> {
	try {
		const res = await fetch(`/api/v1/participant/sessions/${sessionId}`);
		const data = (await res.json()) as SessionView & { error?: string };
		if (!res.ok) return { error: data.error ?? 'Could not load session' };
		return { view: data };
	} catch {
		return { error: 'Could not load session' };
	}
}

async function postAnswers(sessionId: string, answers: Record<string, number>): Promise<{ view?: SubmittedView; error?: string }> {
	try {
		const res = await fetch(`/api/v1/participant/sessions/${sessionId}/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ answers })
		});
		const data = (await res.json()) as SubmittedView & { error?: string };
		if (!res.ok) return { error: data.error ?? 'Failed to submit answers' };
		return { view: data };
	} catch {
		return { error: 'Failed to submit answers' };
	}
}

function useSessionRunner(sessionId: string) {
	const [view, setView] = useState<SessionView | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [answers, setAnswers] = useState<Record<string, number>>({});
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		const load = async () => {
			const res = await fetchSessionView(sessionId);
			if (cancelled) return;
			if (res.error) setLoadError(res.error);
			if (res.view) setView(res.view);
		};
		void load();
		return () => {
			cancelled = true;
		};
	}, [sessionId]);

	const selectAnswer = (questionId: string, optionIndex: number) => {
		setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
	};

	const submit = async () => {
		setSubmitting(true);
		setSubmitError(null);
		const res = await postAnswers(sessionId, answers);
		if (res.error) setSubmitError(res.error);
		if (res.view) setView(res.view);
		setSubmitting(false);
	};

	return { view, loadError, answers, submitting, submitError, selectAnswer, submit };
}

function LoadErrorView({ message }: Readonly<{ message: string }>) {
	return (
		<main className='mx-auto max-w-2xl px-5 py-16 text-center'>
			<p className='rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700'>{message}</p>
			<Link href='/dashboard' className='mt-6 inline-block text-sm font-bold text-indigo-600 hover:text-indigo-700'>
				Return to dashboard
			</Link>
		</main>
	);
}

export function ClassicTestRunner({ sessionId }: Readonly<{ sessionId: string }>) {
	const { view, loadError, answers, submitting, submitError, selectAnswer, submit } = useSessionRunner(sessionId);

	if (loadError) return <LoadErrorView message={loadError} />;
	if (!view) return <main className='mx-auto max-w-4xl px-6 py-12 text-sm text-slate-500'>Loading assessment…</main>;
	if (view.state === 'submitted') return <SubmittedResultView view={view} />;

	const answeredCount = Object.keys(answers).length;
	return (
		<main className='mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-6'>
			<TestHeaderCard view={view} answeredCount={answeredCount} />
			<div className='mt-6 space-y-4'>
				{view.questions.map((question, index) => (
					<QuestionCard
						key={question.id}
						question={question}
						index={index}
						selected={answers[question.id]}
						onSelect={(optIndex) => selectAnswer(question.id, optIndex)}
					/>
				))}
			</div>
			{submitError ? (
				<p className='mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700'>
					{submitError}
				</p>
			) : null}
			<SubmitBar
				answeredCount={answeredCount}
				total={view.questions.length}
				submitting={submitting}
				onSubmit={() => void submit()}
			/>
		</main>
	);
}
