'use client';

export type ParticipantQuestion =
	| { id: string; type: 'mcq'; prompt: string; options: string[]; points: number; timeLimitSeconds: number | null }
	| { id: string; type: 'short_answer'; prompt: string; points: number; timeLimitSeconds: number | null }
	| { id: string; type: 'typing'; prompt: string; passage: string; points: number; timeLimitSeconds: number | null }
	| {
			id: string;
			type: 'coding';
			prompt: string;
			language: 'javascript';
			functionName: string;
			starterCode: string;
			sampleInput: string;
			sampleExpected: string;
			points: number;
			timeLimitSeconds: number | null;
	  };

export type AnswerValue = number | string;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function McqInput({
	options,
	value,
	disabled,
	onChange
}: Readonly<{ options: string[]; value: AnswerValue | undefined; disabled?: boolean; onChange: (v: number) => void }>) {
	return (
		<div className='mt-4 space-y-2.5'>
			{options.map((option, optIndex) => {
				const active = value === optIndex;
				return (
					<button
						key={optIndex}
						type='button'
						disabled={disabled}
						onClick={() => onChange(optIndex)}
						className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition disabled:cursor-not-allowed ${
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
							{OPTION_LETTERS[optIndex] ?? optIndex + 1}
						</span>
						<span>{option}</span>
					</button>
				);
			})}
		</div>
	);
}

function TypingInput({
	passage,
	value,
	disabled,
	onChange
}: Readonly<{ passage: string; value: string; disabled?: boolean; onChange: (v: string) => void }>) {
	let matches = 0;
	for (let i = 0; i < Math.min(value.length, passage.length); i += 1) {
		if (value[i] === passage[i]) matches += 1;
	}
	const pct = value.length > 0 ? Math.round((matches / Math.max(value.length, 1)) * 100) : 100;

	return (
		<div className='mt-4 space-y-3'>
			<div className='select-none rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm leading-relaxed text-slate-800'>
				{passage}
			</div>
			<textarea
				rows={3}
				disabled={disabled}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder='Type the passage above…'
				className='w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-50'
			/>
			<div className='flex justify-between text-xs font-semibold text-slate-500'>
				<span>
					{value.length} / {passage.length} chars
				</span>
				<span className={pct >= 90 ? 'text-emerald-600' : 'text-amber-600'}>Accuracy: {pct}%</span>
			</div>
		</div>
	);
}

function CodingInput({
	question,
	value,
	disabled,
	onChange
}: Readonly<{
	question: Extract<ParticipantQuestion, { type: 'coding' }>;
	value: AnswerValue | undefined;
	disabled: boolean;
	onChange: (val: string) => void;
}>) {
	return (
		<div className='mt-4 space-y-2.5'>
			<p className='rounded-xl bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700'>
				Example: {question.functionName}({JSON.stringify(question.sampleInput)}) → {JSON.stringify(question.sampleExpected)}
			</p>
			<textarea
				rows={6}
				disabled={disabled}
				value={typeof value === 'string' ? value : question.starterCode}
				onChange={(e) => onChange(e.target.value)}
				className='w-full rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-indigo-500 focus:outline-none'
			/>
		</div>
	);
}

export function QuestionInput({
	question,
	value,
	disabled = false,
	onChange
}: Readonly<{
	question: ParticipantQuestion;
	value: AnswerValue | undefined;
	disabled?: boolean;
	onChange: (val: AnswerValue) => void;
}>) {
	if (question.type === 'mcq') {
		return <McqInput options={question.options} value={value} disabled={disabled} onChange={onChange} />;
	}
	if (question.type === 'short_answer') {
		return (
			<input
				type='text'
				disabled={disabled}
				value={typeof value === 'string' ? value : ''}
				onChange={(e) => onChange(e.target.value)}
				placeholder='Type your answer…'
				className='mt-4 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-50'
			/>
		);
	}
	if (question.type === 'typing') {
		return (
			<TypingInput
				passage={question.passage}
				value={typeof value === 'string' ? value : ''}
				disabled={disabled}
				onChange={onChange}
			/>
		);
	}
	return <CodingInput question={question} value={value} disabled={disabled} onChange={onChange} />;
}
