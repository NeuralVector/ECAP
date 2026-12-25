'use client';

import { ArrowRight } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

function useJoinByCode() {
	const router = useRouter();
	const params = useSearchParams();
	const [code, setCode] = useState(() => (params.get('join') ?? '').toUpperCase());
	const [joining, setJoining] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const trimmed = code.trim().toUpperCase();
		if (!trimmed) return;
		setJoining(true);
		setError(null);
		try {
			const res = await fetch('/api/v1/participant/join', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code: trimmed })
			});
			const data = (await res.json()) as { sessionId?: string; error?: string };
			if (!res.ok || !data.sessionId) {
				setError(data.error ?? 'Could not join session');
				return;
			}
			router.push(`/session/${data.sessionId}`);
		} catch {
			setError('Could not join session');
		} finally {
			setJoining(false);
		}
	};

	return { code, setCode, joining, error, submit };
}

export function JoinSessionCard() {
	const { code, setCode, joining, error, submit } = useJoinByCode();

	return (
		<section className='mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
				<div>
					<h2 className='text-base font-bold text-slate-900'>Join a session</h2>
					<p className='mt-0.5 text-sm text-slate-600'>Enter the code shared by a host to jump right in.</p>
				</div>
				<form onSubmit={(event) => void submit(event)} className='flex w-full gap-2.5 sm:w-auto'>
					<input
						aria-label='Session join code'
						type='text'
						maxLength={10}
						value={code}
						onChange={(event) => setCode(event.target.value.toUpperCase())}
						placeholder='Enter code (e.g. K7M9P2)'
						className='min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-sm font-semibold uppercase tracking-wider text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-56'
					/>
					<button
						type='submit'
						disabled={joining || !code.trim()}
						className='inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50'
					>
						<span>{joining ? 'Joining…' : 'Join'}</span>
						<ArrowRight className='h-4 w-4' />
					</button>
				</form>
			</div>
			{error ? <p className='mt-3 text-xs font-semibold text-rose-600'>{error}</p> : null}
		</section>
	);
}
