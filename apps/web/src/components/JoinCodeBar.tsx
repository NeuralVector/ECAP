'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';

export function JoinCodeBar() {
	const [code, setCode] = useState('');
	const [submitted, setSubmitted] = useState<string | null>(null);

	const onSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const cleaned = code.trim();
		if (cleaned) setSubmitted(cleaned);
	};

	return (
		<div className='mb-8 inline-flex max-w-full flex-col gap-2'>
			<form
				onSubmit={onSubmit}
				className='flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pl-4 shadow-sm'
			>
				<span className='text-xs font-semibold text-slate-500'>Joining a session?</span>
				<input
					type='text'
					inputMode='numeric'
					maxLength={10}
					value={code}
					onChange={(event) => {
						setCode(event.target.value);
						setSubmitted(null);
					}}
					placeholder='Enter join code'
					aria-label='Session join code'
					className='w-32 bg-transparent text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none'
				/>
				<button
					type='submit'
					className='inline-flex items-center gap-1 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800'
				>
					<span>Join</span>
					<ArrowRight className='h-3.5 w-3.5' />
				</button>
			</form>
			{submitted && (
				<p className='pl-4 text-xs text-slate-600'>
					Ready to join <span className='font-semibold text-slate-900'>#{submitted}</span> —{' '}
					<Link href='/sign-in' className='font-semibold text-indigo-600 hover:underline'>
						log in to enter the waiting room
					</Link>
					.
				</p>
			)}
		</div>
	);
}
