'use client';

import { Check, Copy, Download, FileJson, Upload, X } from 'lucide-react';
import { useState } from 'react';

import { downloadSampleClassicJson } from '../lib/sample-classic';

export interface CreatedSessionResult {
	id: string;
	joinCode: string;
	title: string;
	questionCount: number;
}

interface ParsedPreview {
	fileName: string;
	payload: unknown;
	title: string;
	questionCount: number;
}

interface ApiErrorPayload {
	error?: string;
	issues?: { path: string; message: string }[];
}

function formatApiError(data: ApiErrorPayload, fallback: string): string {
	const firstIssue = data.issues?.[0];
	if (firstIssue) {
		return firstIssue.path ? `${firstIssue.path}: ${firstIssue.message}` : firstIssue.message;
	}
	return data.error ?? fallback;
}

function extractPreview(fileName: string, parsed: unknown): ParsedPreview {
	const record = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
	const title = typeof record['title'] === 'string' && record['title'].trim() ? record['title'].trim() : 'Untitled assessment';
	const questionCount = Array.isArray(record['questions']) ? record['questions'].length : 0;
	return { fileName, payload: parsed, title, questionCount };
}

async function createAndStartClassic(payload: unknown): Promise<CreatedSessionResult> {
	const assessmentRes = await fetch('/api/v1/assessments/classic', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload)
	});
	const assessmentData = (await assessmentRes.json()) as ApiErrorPayload & {
		assessment?: { id: string; title: string; questionCount: number };
	};
	if (!assessmentRes.ok || !assessmentData.assessment) {
		throw new Error(formatApiError(assessmentData, 'Failed to upload assessment'));
	}

	const sessionRes = await fetch('/api/v1/sessions', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ assessmentId: assessmentData.assessment.id })
	});
	const sessionData = (await sessionRes.json()) as ApiErrorPayload & {
		session?: { id: string; joinCode: string };
	};
	if (!sessionRes.ok || !sessionData.session) {
		throw new Error(formatApiError(sessionData, 'Failed to start session'));
	}

	return {
		id: sessionData.session.id,
		joinCode: sessionData.session.joinCode,
		title: assessmentData.assessment.title,
		questionCount: assessmentData.assessment.questionCount
	};
}

function SessionCreatedView({ created, onClose }: Readonly<{ created: CreatedSessionResult; onClose: () => void }>) {
	const [copied, setCopied] = useState(false);

	const copyCode = async () => {
		await navigator.clipboard.writeText(created.joinCode);
		setCopied(true);
		setTimeout(() => setCopied(false), 1800);
	};

	return (
		<div className='mt-5 text-center'>
			<span className='inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700'>
				Session active now
			</span>
			<h3 className='mt-3 text-lg font-bold text-slate-900'>{created.title}</h3>
			<p className='mt-1 text-sm text-slate-600'>
				{created.questionCount} {created.questionCount === 1 ? 'question' : 'questions'} · Share this code with participants
			</p>
			<div className='mt-5 flex items-center justify-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-6 py-5'>
				<span className='font-mono text-3xl font-extrabold tracking-[0.25em] text-indigo-700'>{created.joinCode}</span>
				<button
					type='button'
					onClick={() => void copyCode()}
					className='inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50'
				>
					{copied ? <Check className='h-4 w-4 text-emerald-600' /> : <Copy className='h-4 w-4' />}
					<span>{copied ? 'Copied' : 'Copy'}</span>
				</button>
			</div>
			<button
				type='button'
				onClick={onClose}
				className='mt-6 w-full cursor-pointer rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700'
			>
				Done
			</button>
		</div>
	);
}

function FileDropzone({ onFilePick }: Readonly<{ onFilePick: (file: File | undefined) => void }>) {
	return (
		<>
			<label className='flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30'>
				<Upload className='h-7 w-7 text-indigo-600' />
				<span className='mt-3 text-sm font-bold text-slate-900'>Upload Classic assessment JSON</span>
				<span className='mt-1 text-xs text-slate-500'>Choose a .json file containing your questions</span>
				<input
					type='file'
					accept='.json,application/json'
					className='hidden'
					onChange={(event) => onFilePick(event.target.files?.[0])}
				/>
			</label>
			<div className='mt-3 flex justify-end'>
				<button
					type='button'
					onClick={downloadSampleClassicJson}
					className='inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700'
				>
					<Download className='h-3.5 w-3.5' />
					<span>Download sample JSON</span>
				</button>
			</div>
		</>
	);
}

function UploadStepView({
	preview,
	error,
	submitting,
	onFilePick,
	onStart
}: Readonly<{
	preview: ParsedPreview | null;
	error: string | null;
	submitting: boolean;
	onFilePick: (file: File | undefined) => void;
	onStart: () => void;
}>) {
	return (
		<div className='mt-5'>
			<FileDropzone onFilePick={onFilePick} />
			{preview ? (
				<div className='mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3'>
					<FileJson className='h-5 w-5 shrink-0 text-indigo-600' />
					<div className='min-w-0 flex-1'>
						<p className='truncate text-sm font-bold text-slate-900'>{preview.title}</p>
						<p className='truncate text-xs text-slate-500'>
							{preview.fileName} · {preview.questionCount} questions detected
						</p>
					</div>
				</div>
			) : null}
			{error ? (
				<p className='mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700'>
					{error}
				</p>
			) : null}
			<button
				type='button'
				disabled={!preview || submitting}
				onClick={onStart}
				className='mt-5 w-full cursor-pointer rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50'
			>
				{submitting ? 'Starting session…' : 'Start Classic session'}
			</button>
		</div>
	);
}

function ModalHeader({ onClose }: Readonly<{ onClose: () => void }>) {
	return (
		<div className='flex items-start justify-between gap-4'>
			<div>
				<h2 className='text-lg font-extrabold text-slate-900'>Host Classic Test</h2>
				<p className='mt-0.5 text-xs text-slate-500'>Upload a JSON question file to start an immediately active session.</p>
			</div>
			<button
				type='button'
				aria-label='Close modal'
				onClick={onClose}
				className='cursor-pointer rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700'
			>
				<X className='h-5 w-5' />
			</button>
		</div>
	);
}

function useClassicHostModal(onCreated: () => void) {
	const [preview, setPreview] = useState<ParsedPreview | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [created, setCreated] = useState<CreatedSessionResult | null>(null);

	const handleFilePick = async (file: File | undefined) => {
		if (!file) return;
		setError(null);
		try {
			const parsed: unknown = JSON.parse(await file.text());
			setPreview(extractPreview(file.name, parsed));
		} catch {
			setPreview(null);
			setError('Could not parse JSON file. Make sure it is valid JSON.');
		}
	};

	const handleStart = async () => {
		if (!preview) return;
		setSubmitting(true);
		setError(null);
		try {
			const result = await createAndStartClassic(preview.payload);
			setCreated(result);
			onCreated();
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Something went wrong');
		} finally {
			setSubmitting(false);
		}
	};

	return { preview, error, submitting, created, handleFilePick, handleStart };
}

export function HostClassicModal({ onClose, onCreated }: Readonly<{ onClose: () => void; onCreated: () => void }>) {
	const { preview, error, submitting, created, handleFilePick, handleStart } = useClassicHostModal(onCreated);

	return (
		<div className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs'>
			<div className='w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl'>
				<ModalHeader onClose={onClose} />
				{created ? (
					<SessionCreatedView created={created} onClose={onClose} />
				) : (
					<UploadStepView
						preview={preview}
						error={error}
						submitting={submitting}
						onFilePick={(file) => void handleFilePick(file)}
						onStart={() => void handleStart()}
					/>
				)}
			</div>
		</div>
	);
}
