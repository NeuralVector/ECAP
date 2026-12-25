'use client';

import { ArrowRight, Check, Copy, Download, FileJson, Upload } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { downloadSampleJson, type AssessmentMode } from '../lib/sample-classic';
import { QuestionBuilder, type DraftQuestion } from './QuestionBuilder';

export interface CreatedSessionResult {
	id: string;
	joinCode: string;
	mode: AssessmentMode;
	status: 'lobby' | 'active' | 'ended';
	title: string;
	questionCount: number;
}

export interface ParsedPreview {
	fileName: string;
	payload: Record<string, unknown>;
	title: string;
	questionCount: number;
}

export function ModeAndTabToggle({
	mode,
	tab,
	onModeChange,
	onTabChange
}: Readonly<{
	mode: AssessmentMode;
	tab: 'builder' | 'json';
	onModeChange: (m: AssessmentMode) => void;
	onTabChange: (t: 'builder' | 'json') => void;
}>) {
	return (
		<div className='mt-4 flex flex-wrap items-center justify-between gap-2'>
			<div className='inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold'>
				{(['classic', 'competitive', 'race'] as const).map((m) => (
					<button
						key={m}
						type='button'
						onClick={() => onModeChange(m)}
						className={`cursor-pointer rounded-lg px-3 py-1.5 capitalize transition ${
							mode === m ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
						}`}
					>
						{m}
					</button>
				))}
			</div>
			<div className='inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold'>
				<button
					type='button'
					onClick={() => onTabChange('json')}
					className={`cursor-pointer rounded-lg px-3 py-1.5 ${tab === 'json' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
				>
					Upload JSON
				</button>
				<button
					type='button'
					onClick={() => onTabChange('builder')}
					className={`cursor-pointer rounded-lg px-3 py-1.5 ${tab === 'builder' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
				>
					Build in app
				</button>
			</div>
		</div>
	);
}

export function SessionCreatedView({ created, onClose }: Readonly<{ created: CreatedSessionResult; onClose: () => void }>) {
	const [copied, setCopied] = useState(false);
	const copyCode = async () => {
		await navigator.clipboard.writeText(created.joinCode);
		setCopied(true);
		setTimeout(() => setCopied(false), 1800);
	};

	return (
		<div className='mt-5 text-center'>
			<span className='inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700'>
				{created.status === 'lobby' ? 'Lobby open · Waiting for participants' : 'Session active now'}
			</span>
			<h3 className='mt-3 text-lg font-bold text-slate-900'>{created.title}</h3>
			<p className='mt-1 text-sm text-slate-600'>{created.questionCount} questions · Share this code with participants</p>
			<div className='mt-5 flex items-center justify-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-6 py-5'>
				<span className='font-mono text-3xl font-extrabold tracking-[0.25em] text-indigo-700'>{created.joinCode}</span>
				<button
					type='button'
					onClick={() => void copyCode()}
					className='inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50'
				>
					{copied ? <Check className='h-4 w-4 text-emerald-600' /> : <Copy className='h-4 w-4' />}
					<span>{copied ? 'Copied' : 'Copy'}</span>
				</button>
			</div>
			<div className='mt-6 flex gap-3'>
				<button
					type='button'
					onClick={onClose}
					className='flex-1 cursor-pointer rounded-2xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50'
				>
					Close
				</button>
				<Link
					href={`/host/session/${created.id}`}
					className='inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700'
				>
					<span>{created.status === 'lobby' ? 'Open live lobby' : 'Open host view'}</span>
					<ArrowRight className='h-4 w-4' />
				</Link>
			</div>
		</div>
	);
}

export function JsonUploadPane({
	mode,
	preview,
	onFilePick
}: Readonly<{ mode: AssessmentMode; preview: ParsedPreview | null; onFilePick: (file: File | undefined) => void }>) {
	return (
		<div className='mt-4'>
			<label className='flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30'>
				<Upload className='h-6 w-6 text-indigo-600' />
				<span className='mt-2 text-sm font-bold text-slate-900'>Upload assessment JSON</span>
				<span className='mt-1 text-xs text-slate-500'>Supports MCQ, short answer, typing, and JS coding</span>
				<input
					type='file'
					accept='.json,application/json'
					className='hidden'
					onChange={(event) => onFilePick(event.target.files?.[0])}
				/>
			</label>
			<div className='mt-2.5 flex justify-end'>
				<button
					type='button'
					onClick={() => downloadSampleJson(mode)}
					className='inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700'
				>
					<Download className='h-3.5 w-3.5' />
					<span>Download sample JSON</span>
				</button>
			</div>
			{preview ? (
				<div className='mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3'>
					<FileJson className='h-5 w-5 shrink-0 text-indigo-600' />
					<div className='min-w-0 flex-1'>
						<p className='truncate text-sm font-bold text-slate-900'>{preview.title}</p>
						<p className='truncate text-xs text-slate-500'>
							{preview.fileName} · {preview.questionCount} questions detected
						</p>
					</div>
				</div>
			) : null}
		</div>
	);
}

export function BuilderPane({
	title,
	timeLimit,
	questions,
	onTitleChange,
	onTimeLimitChange,
	onQuestionsChange
}: Readonly<{
	title: string;
	timeLimit: string;
	questions: DraftQuestion[];
	onTitleChange: (v: string) => void;
	onTimeLimitChange: (v: string) => void;
	onQuestionsChange: (v: DraftQuestion[]) => void;
}>) {
	return (
		<div className='mt-4'>
			<div className='grid grid-cols-1 gap-2.5 sm:grid-cols-3'>
				<input
					type='text'
					value={title}
					onChange={(e) => onTitleChange(e.target.value)}
					placeholder='Assessment title'
					className='rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none sm:col-span-2'
				/>
				<input
					type='number'
					min={1}
					max={480}
					value={timeLimit}
					onChange={(e) => onTimeLimitChange(e.target.value)}
					placeholder='Minutes (opt.)'
					className='rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none'
				/>
			</div>
			<QuestionBuilder questions={questions} onChange={onQuestionsChange} />
		</div>
	);
}
