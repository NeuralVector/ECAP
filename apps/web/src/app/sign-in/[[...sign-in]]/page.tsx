import { SignIn } from '@clerk/nextjs';
import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

export default function SignInPage() {
	return (
		<div className='flex min-h-dvh flex-col bg-slate-50'>
			<header className='flex h-16 items-center justify-between border-b border-slate-100 bg-white px-6'>
				<Link href='/' className='flex items-center gap-2 text-lg font-extrabold tracking-tight'>
					<span className='flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white'>
						<Sparkles className='h-4 w-4' />
					</span>
					<span className='text-slate-900'>ECAP</span>
				</Link>
				<Link href='/' className='text-sm font-medium text-slate-600 hover:text-indigo-600'>
					Back to home
				</Link>
			</header>
			<main className='grid flex-1 place-items-center px-4 py-12'>
				<Suspense>
					<SignIn fallbackRedirectUrl='/dashboard' />
				</Suspense>
			</main>
		</div>
	);
}
