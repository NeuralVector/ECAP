'use client';

import { X } from 'lucide-react';
import { useState } from 'react';

import type { AssessmentMode } from '../lib/sample-classic';
import { BuilderPane, JsonUploadPane, ModeAndTabToggle, SessionCreatedView, type CreatedSessionResult, type ParsedPreview } from './HostModalParts';
import { createEmptyQuestion, serializeDraftQuestions, type DraftQuestion } from './QuestionBuilder';

interface ApiErrorPayload {
	error?: string;
	issues?: { path: string; message: string }[];
}

function formatApiError(data: ApiErrorPayload, fallback: string): string {
	const firstIssue = data.issues?.[0];
	if (firstIssue) return firstIssue.path ? `${firstIssue.path}: ${firstIssue.message}` : firstIssue.message;
	return data.error ?? fallback;
}

function extractPreview(fileName: string, parsed: unknown): ParsedPreview {
	const record = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
	const title = typeof record['title'] === 'string' && record['title'].trim() ? record['title'].trim() : 'Untitled assessment';
	const questionCount = Array.isArray(record['questions']) ? record['questions'].length : 0;
	return { fileName, payload: record, title, questionCount };
}

function buildPayload(
	tab: 'builder' | 'json',
	preview: ParsedPreview | null,
	title: string,
	timeLimit: string,
	questions: DraftQuestion[]
): Record<string, unknown> {
	if (tab === 'json') return preview?.payload ?? {};
	const parsedLimit = Math.trunc(Number(timeLimit));
	return {
		schemaVersion: 1,
		title: title.trim(),
		...(Number.isFinite(parsedLimit) && parsedLimit > 0 ? { timeLimitMinutes: parsedLimit } : {}),
		questions: serializeDraftQuestions(questions)
	};
}

async function createAndStartSession(payload: Record<string, unknown>, mode: AssessmentMode): Promise<CreatedSessionResult> {
	const assessmentRes = await fetch('/api/v1/assessments', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ ...payload, mode })
	});
	const assessmentData = (await assessmentRes.json()) as ApiErrorPayload & {
		assessment?: { id: string; title: string; questionCount: number };
	};
	if (!assessmentRes.ok || !assessmentData.assessment) {
		throw new Error(formatApiError(assessmentData, 'Failed to create assessment'));
	}

	const sessionRes = await fetch('/api/v1/sessions', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ assessmentId: assessmentData.assessment.id })
	});
	const sessionData = (await sessionRes.json()) as ApiErrorPayload & {
		session?: { id: string; joinCode: string; status: 'lobby' | 'active' | 'ended' };
	};
	if (!sessionRes.ok || !sessionData.session) {
		throw new Error(formatApiError(sessionData, 'Failed to start session'));
	}

	return {
		id: sessionData.session.id,
		joinCode: sessionData.session.joinCode,
		mode,
		status: sessionData.session.status,
		title: assessmentData.assessment.title,
		questionCount: assessmentData.assessment.questionCount
	};
}

function useBuilderDraft() {
	const [title, setTitle] = useState('');
	const [timeLimit, setTimeLimit] = useState('15');
	const [questions, setQuestions] = useState<DraftQuestion[]>(() => [createEmptyQuestion('mcq')]);
	return { title, setTitle, timeLimit, setTimeLimit, questions, setQuestions };
}

function useHostModalState(initialMode: AssessmentMode, onCreated: () => void) {
	const [mode, setMode] = useState<AssessmentMode>(initialMode);
	const [tab, setTab] = useState<'builder' | 'json'>('json');
	const draft = useBuilderDraft();
	const [preview, setPreview] = useState<ParsedPreview | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [created, setCreated] = useState<CreatedSessionResult | null>(null);

	const handleFilePick = async (file: File | undefined) => {
		if (!file) return;
		setError(null);
		try {
			setPreview(extractPreview(file.name, JSON.parse(await file.text())));
		} catch {
			setPreview(null);
			setError('Could not parse JSON file. Make sure it is valid JSON.');
		}
	};

	const handleSubmit = async () => {
		setSubmitting(true);
		setError(null);
		try {
			const payload = buildPayload(tab, preview, draft.title, draft.timeLimit, draft.questions);
			setCreated(await createAndStartSession(payload, mode));
			onCreated();
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Something went wrong');
		} finally {
			setSubmitting(false);
		}
	};

	return { mode, setMode, tab, setTab, draft, preview, error, submitting, created, handleFilePick, handleSubmit };
}

function HostModalForm({ state }: Readonly<{ state: ReturnType<typeof useHostModalState> }>) {
	return (
		<>
			<ModeAndTabToggle mode={state.mode} tab={state.tab} onModeChange={state.setMode} onTabChange={state.setTab} />
			{state.tab === 'json' ? (
				<JsonUploadPane mode={state.mode} preview={state.preview} onFilePick={(f) => void state.handleFilePick(f)} />
			) : (
				<BuilderPane
					title={state.draft.title}
					timeLimit={state.draft.timeLimit}
					questions={state.draft.questions}
					onTitleChange={state.draft.setTitle}
					onTimeLimitChange={state.draft.setTimeLimit}
					onQuestionsChange={state.draft.setQuestions}
				/>
			)}
			{state.error ? (
				<p className='mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700'>
					{state.error}
				</p>
			) : null}
			<button
				type='button'
				disabled={state.submitting || (state.tab === 'json' && !state.preview)}
				onClick={() => void state.handleSubmit()}
				className='mt-5 w-full cursor-pointer rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50'
			>
				{state.submitting
					? 'Creating session…'
					: state.mode === 'classic'
						? 'Start Classic session'
						: `Open ${state.mode} lobby`}
			</button>
		</>
	);
}

export function HostClassicModal({
	initialMode = 'classic',
	onClose,
	onCreated
}: Readonly<{ initialMode?: AssessmentMode; onClose: () => void; onCreated: () => void }>) {
	const state = useHostModalState(initialMode, onCreated);

	return (
		<div className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs'>
			<div className='w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl'>
				<div className='flex items-start justify-between gap-4'>
					<div>
						<h2 className='text-lg font-extrabold text-slate-900'>Host an Assessment</h2>
						<p className='mt-0.5 text-xs text-slate-500'>
							Choose a mode, add questions, and get a live join code.
						</p>
					</div>
					<button
						type='button'
						onClick={onClose}
						className='cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-slate-100'
					>
						<X className='h-5 w-5' />
					</button>
				</div>
				{state.created ? <SessionCreatedView created={state.created} onClose={onClose} /> : <HostModalForm state={state} />}
			</div>
		</div>
	);
}
