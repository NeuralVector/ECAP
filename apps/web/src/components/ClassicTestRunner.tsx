'use client';

import { Clock, Send, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import { SubmittedResultView, type LeaderboardEntry, type SubmittedView } from './ClassicTestReview';
import { LiveCompetitiveView, LobbyWaitingView, type LiveAnswerFeedback, type LiveQuestionViewData, type LobbyViewData } from './LiveSessionViews';
import { QuestionInput, type AnswerValue, type ParticipantQuestion } from './QuestionInput';

interface TakingView {
	state: 'taking';
	session: { id: string; joinCode: string; mode: 'classic' | 'race'; status: 'active' };
	assessment: { title: string; description: string | null; timeLimitMinutes: number | null };
	questions: ParticipantQuestion[];
	leaderboard: LeaderboardEntry[];
	myScore: number;
	myAnswers: Record<string, AnswerValue>;
}

type SessionView = LobbyViewData | LiveQuestionViewData | TakingView | SubmittedView;

function formatTimer(seconds: number): string {
	const mins = Math.floor(seconds / 60);
	const secs = seconds % 60;
	return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

async function postFullSubmission(
	sessionId: string,
	answers: Record<string, AnswerValue>,
	tabSwitchCount: number
): Promise<{ data?: SubmittedView; error?: string }> {
	const res = await fetch(`/api/v1/participant/sessions/${sessionId}/submit`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ answers, tabSwitchCount })
	});
	const data = (await res.json()) as SubmittedView & { error?: string };
	return res.ok ? { data } : { error: data.error ?? 'Failed to submit answers' };
}

async function postSingleAnswer(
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

function TakingHeader({ view, answeredCount, secondsLeft }: Readonly<{ view: TakingView; answeredCount: number; secondsLeft: number | null }>) {
	return (
		<section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<span className='rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-indigo-700'>
						{view.session.mode} · Code {view.session.joinCode}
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
					{secondsLeft === null ? null : (
						<span
							className={`inline-flex items-center gap-1 font-mono text-sm font-bold ${secondsLeft < 60 ? 'text-rose-600' : 'text-indigo-600'}`}
						>
							<Clock className='h-4 w-4' />
							{formatTimer(secondsLeft)}
						</span>
					)}
				</div>
			</div>
		</section>
	);
}

function QuestionCard({
	question,
	index,
	value,
	onChange
}: Readonly<{ question: ParticipantQuestion; index: number; value: AnswerValue | undefined; onChange: (val: AnswerValue) => void }>) {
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
			<QuestionInput question={question} value={value} onChange={onChange} />
		</article>
	);
}

function SubmitFooter({
	answeredCount,
	totalCount,
	submitting,
	submitError,
	onSubmit
}: Readonly<{ answeredCount: number; totalCount: number; submitting: boolean; submitError: string | null; onSubmit: () => void }>) {
	return (
		<>
			{submitError ? (
				<p className='mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700'>
					{submitError}
				</p>
			) : null}
			<div className='mt-8 flex items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm'>
				<p className='text-sm text-slate-600'>
					{answeredCount === totalCount ? 'All questions answered.' : `${totalCount - answeredCount} unanswered.`}
				</p>
				<button
					type='button'
					disabled={submitting}
					onClick={onSubmit}
					className='inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50'
				>
					<Send className='h-4 w-4' />
					<span>{submitting ? 'Submitting…' : 'Submit test'}</span>
				</button>
			</div>
		</>
	);
}

function useTabSwitchCounter() {
	const countRef = useRef(0);
	useEffect(() => {
		const onVisibility = () => {
			if (document.hidden) countRef.current += 1;
		};
		document.addEventListener('visibilitychange', onVisibility);
		return () => document.removeEventListener('visibilitychange', onVisibility);
	}, []);
	return countRef;
}

function useSessionRunner(sessionId: string) {
	const [view, setView] = useState<SessionView | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const tabSwitches = useTabSwitchCounter();

	const reload = useCallback(async () => {
		try {
			const res = await fetch(`/api/v1/participant/sessions/${sessionId}`);
			const data = (await res.json()) as SessionView & { error?: string };
			if (res.ok) setView(data);
			else setLoadError(data.error ?? 'Could not load session');
		} catch {
			setLoadError('Could not load session');
		}
	}, [sessionId]);

	useEffect(() => {
		void reload();
		const stream = new EventSource(`/api/v1/sessions/${sessionId}/stream`);
		const onMessage = () => void reload();
		stream.addEventListener('message', onMessage);
		return () => {
			stream.removeEventListener('message', onMessage);
			stream.close();
		};
	}, [reload, sessionId]);

	const submitFull = useCallback(async () => {
		setSubmitting(true);
		setSubmitError(null);
		const result = await postFullSubmission(sessionId, answers, tabSwitches.current);
		if (result.error) setSubmitError(result.error);
		else if (result.data) setView(result.data);
		setSubmitting(false);
	}, [answers, sessionId, tabSwitches]);

	const submitSingle = async (questionId: string, answer: AnswerValue) => {
		const feedback = await postSingleAnswer(sessionId, questionId, answer, tabSwitches.current);
		if (feedback) await reload();
		return feedback;
	};

	return { view, loadError, answers, setAnswers, submitting, submitError, submitFull, submitSingle };
}

function useCountdownTimer(timeLimitMinutes: number | null, submitting: boolean, onExpire: () => void) {
	const [secondsLeft, setSecondsLeft] = useState<number | null>(timeLimitMinutes ? timeLimitMinutes * 60 : null);

	useEffect(() => {
		if (secondsLeft === null || secondsLeft <= 0) return;
		const id = setInterval(() => setSecondsLeft((prev) => (prev && prev > 0 ? prev - 1 : 0)), 1000);
		return () => clearInterval(id);
	}, [secondsLeft]);

	useEffect(() => {
		if (secondsLeft === 0 && !submitting) onExpire();
	}, [secondsLeft, submitting, onExpire]);

	return secondsLeft;
}

interface TakingProps {
	view: TakingView;
	answers: Record<string, AnswerValue>;
	submitting: boolean;
	submitError: string | null;
	onSelect: (questionId: string, val: AnswerValue) => void;
	onSubmit: () => void;
}

function TakingClassicOrRace({ view, answers, submitting, submitError, onSelect, onSubmit }: Readonly<TakingProps>) {
	const secondsLeft = useCountdownTimer(view.assessment.timeLimitMinutes, submitting, onSubmit);
	const answeredCount = Object.keys(answers).length;

	return (
		<main className='mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-6'>
			<TakingHeader view={view} answeredCount={answeredCount} secondsLeft={secondsLeft} />
			{view.session.mode === 'race' && view.leaderboard.length > 0 ? (
				<section className='mt-5 rounded-3xl border border-amber-200 bg-amber-50/60 p-4'>
					<p className='inline-flex items-center gap-1.5 text-xs font-bold text-amber-800'>
						<Trophy className='h-4 w-4' /> Race Standings:{' '}
						{view.leaderboard
							.slice(0, 3)
							.map((e, i) => `#${i + 1} ${e.displayName} (${e.score})`)
							.join(' · ')}
					</p>
				</section>
			) : null}
			<div className='mt-6 space-y-4'>
				{view.questions.map((question, index) => (
					<QuestionCard
						key={question.id}
						question={question}
						index={index}
						value={answers[question.id]}
						onChange={(val) => onSelect(question.id, val)}
					/>
				))}
			</div>
			<SubmitFooter
				answeredCount={answeredCount}
				totalCount={view.questions.length}
				submitting={submitting}
				submitError={submitError}
				onSubmit={onSubmit}
			/>
		</main>
	);
}

export function ClassicTestRunner({ sessionId }: Readonly<{ sessionId: string }>) {
	const { view, loadError, answers, setAnswers, submitting, submitError, submitFull, submitSingle } = useSessionRunner(sessionId);

	if (loadError) {
		return (
			<main className='mx-auto max-w-2xl px-5 py-16 text-center'>
				<p className='rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700'>
					{loadError}
				</p>
				<Link href='/dashboard' className='mt-6 inline-block text-sm font-bold text-indigo-600'>
					Return to dashboard
				</Link>
			</main>
		);
	}
	if (!view) return <main className='mx-auto max-w-4xl px-6 py-12 text-sm text-slate-500'>Loading session…</main>;
	if (view.state === 'lobby') return <LobbyWaitingView view={view} />;
	if (view.state === 'live_question') {
		return <LiveCompetitiveView key={view.question.id} view={view} onAnswer={submitSingle} />;
	}
	if (view.state === 'submitted') return <SubmittedResultView view={view} />;

	return (
		<TakingClassicOrRace
			view={view}
			answers={answers}
			submitting={submitting}
			submitError={submitError}
			onSelect={(qid, val) => setAnswers((prev) => ({ ...prev, [qid]: val }))}
			onSubmit={() => void submitFull()}
		/>
	);
}
