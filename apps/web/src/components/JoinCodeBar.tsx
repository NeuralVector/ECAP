'use client';

import { ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';

export function JoinCodeBar() {
	const router = useRouter();
	const [code, setCode] = useState('');

	const onSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const cleaned = code.trim().toUpperCase();
		if (!cleaned) return;
		const redirectTarget = encodeURIComponent(`/dashboard?join=${encodeURIComponent(cleaned)}`);
		router.push(`/sign-in?redirect_url=${redirectTarget}`);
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
					maxLength={10}
					value={code}
					onChange={(event) => setCode(event.target.value.toUpperCase())}
					placeholder='Enter join code'
					aria-label='Session join code'
					className='w-36 bg-transparent font-mono text-sm font-semibold uppercase tracking-wider text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none'
				/>
				<button
					type='submit'
					disabled={!code.trim()}
					className='inline-flex cursor-pointer items-center gap-1 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50'
				>
					<span>Join</span>
					<ArrowRight className='h-3.5 w-3.5' />
				</button>
			</form>
		</div>
	);
}
