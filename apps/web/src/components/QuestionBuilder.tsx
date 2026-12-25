'use client';

import { Plus, Trash2 } from 'lucide-react';

export type BuilderQuestionType = 'mcq' | 'short_answer' | 'typing' | 'coding';

export interface DraftQuestion {
	uid: string;
	type: BuilderQuestionType;
	prompt: string;
	options: string[];
	correctIndex: number;
	acceptedAnswer: string;
	passage: string;
	starterCode: string;
	sampleInput: string;
	sampleExpected: string;
	points: number;
}

export function createEmptyQuestion(type: BuilderQuestionType = 'mcq'): DraftQuestion {
	return {
		uid: crypto.randomUUID(),
		type,
		prompt: '',
		options: ['', '', '', ''],
		correctIndex: 0,
		acceptedAnswer: '',
		passage: '',
		starterCode: 'function solve(input) {\n  return input;\n}',
		sampleInput: 'hello',
		sampleExpected: 'hello',
		points: type === 'mcq' || type === 'short_answer' ? 2 : 5
	};
}

export function serializeDraftQuestions(drafts: DraftQuestion[]) {
	return drafts.map((q) => {
		if (q.type === 'short_answer') {
			return {
				type: 'short_answer' as const,
				prompt: q.prompt,
				acceptedAnswers: q.acceptedAnswer
					.split(',')
					.map((s) => s.trim())
					.filter(Boolean),
				points: q.points
			};
		}
		if (q.type === 'typing') {
			return {
				type: 'typing' as const,
				prompt: q.prompt || 'Type the passage accurately.',
				passage: q.passage,
				points: q.points
			};
		}
		if (q.type === 'coding') {
			return {
				type: 'coding' as const,
				prompt: q.prompt,
				language: 'javascript' as const,
				functionName: 'solve',
				starterCode: q.starterCode,
				testCases: [{ input: q.sampleInput, expected: q.sampleExpected }],
				points: q.points
			};
		}
		return {
			type: 'mcq' as const,
			prompt: q.prompt,
			options: q.options.map((o) => o.trim()).filter(Boolean),
			correctIndex: q.correctIndex,
			points: q.points
		};
	});
}

function McqFields({ question, onChange }: Readonly<{ question: DraftQuestion; onChange: (patch: Partial<DraftQuestion>) => void }>) {
	return (
		<div className='mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2'>
			{question.options.map((opt, idx) => (
				<label key={idx} className='flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5'>
					<input
						type='radio'
						name={`correct-${question.uid}`}
						checked={question.correctIndex === idx}
						onChange={() => onChange({ correctIndex: idx })}
					/>
					<input
						type='text'
						value={opt}
						placeholder={`Option ${idx + 1}`}
						onChange={(e) => {
							const next = [...question.options];
							next[idx] = e.target.value;
							onChange({ options: next });
						}}
						className='w-full text-xs text-slate-900 focus:outline-none'
					/>
				</label>
			))}
		</div>
	);
}

function CodingFields({ question, onChange }: Readonly<{ question: DraftQuestion; onChange: (patch: Partial<DraftQuestion>) => void }>) {
	return (
		<div className='mt-3 space-y-2'>
			<textarea
				rows={3}
				value={question.starterCode}
				onChange={(e) => onChange({ starterCode: e.target.value })}
				className='w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none'
			/>
			<div className='grid grid-cols-2 gap-2'>
				<input
					type='text'
					value={question.sampleInput}
					onChange={(e) => onChange({ sampleInput: e.target.value })}
					placeholder='Test input'
					className='rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900'
				/>
				<input
					type='text'
					value={question.sampleExpected}
					onChange={(e) => onChange({ sampleExpected: e.target.value })}
					placeholder='Expected output'
					className='rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900'
				/>
			</div>
		</div>
	);
}

function FormatSpecificFields({ question, onChange }: Readonly<{ question: DraftQuestion; onChange: (patch: Partial<DraftQuestion>) => void }>) {
	if (question.type === 'mcq') return <McqFields question={question} onChange={onChange} />;
	if (question.type === 'short_answer') {
		return (
			<input
				type='text'
				value={question.acceptedAnswer}
				onChange={(e) => onChange({ acceptedAnswer: e.target.value })}
				placeholder='Accepted answers (comma-separated, e.g. 404, 404 Not Found)'
				className='mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none'
			/>
		);
	}
	if (question.type === 'typing') {
		return (
			<textarea
				rows={2}
				value={question.passage}
				onChange={(e) => onChange({ passage: e.target.value })}
				placeholder='Passage for participants to type (min 10 chars)'
				className='mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none'
			/>
		);
	}
	return <CodingFields question={question} onChange={onChange} />;
}

function QuestionDraftCard({
	question,
	index,
	canDelete,
	onChange,
	onRemove
}: Readonly<{
	question: DraftQuestion;
	index: number;
	canDelete: boolean;
	onChange: (patch: Partial<DraftQuestion>) => void;
	onRemove: () => void;
}>) {
	return (
		<div className='rounded-2xl border border-slate-200 bg-slate-50/70 p-4'>
			<div className='flex items-center justify-between gap-2'>
				<span className='text-xs font-bold text-indigo-700'>Question {index + 1}</span>
				<div className='flex items-center gap-2'>
					<select
						value={question.type}
						onChange={(e) => onChange({ type: e.target.value as BuilderQuestionType })}
						className='rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700'
					>
						<option value='mcq'>Multiple Choice</option>
						<option value='short_answer'>Short Answer</option>
						<option value='typing'>Typing</option>
						<option value='coding'>Coding (JS)</option>
					</select>
					{canDelete ? (
						<button
							type='button'
							onClick={onRemove}
							className='cursor-pointer text-slate-400 hover:text-rose-600'
						>
							<Trash2 className='h-4 w-4' />
						</button>
					) : null}
				</div>
			</div>
			<input
				type='text'
				value={question.prompt}
				onChange={(e) => onChange({ prompt: e.target.value })}
				placeholder='Question prompt'
				className='mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none'
			/>
			<FormatSpecificFields question={question} onChange={onChange} />
		</div>
	);
}

export function QuestionBuilder({ questions, onChange }: Readonly<{ questions: DraftQuestion[]; onChange: (next: DraftQuestion[]) => void }>) {
	const updateOne = (uid: string, patch: Partial<DraftQuestion>) => {
		onChange(questions.map((q) => (q.uid === uid ? { ...q, ...patch } : q)));
	};

	return (
		<div className='mt-3 space-y-3'>
			<div className='max-h-64 space-y-3 overflow-y-auto pr-1'>
				{questions.map((q, idx) => (
					<QuestionDraftCard
						key={q.uid}
						question={q}
						index={idx}
						canDelete={questions.length > 1}
						onChange={(patch) => updateOne(q.uid, patch)}
						onRemove={() => onChange(questions.filter((item) => item.uid !== q.uid))}
					/>
				))}
			</div>
			<button
				type='button'
				onClick={() => onChange([...questions, createEmptyQuestion('mcq')])}
				className='inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50'
			>
				<Plus className='h-3.5 w-3.5' />
				<span>Add question</span>
			</button>
		</div>
	);
}
