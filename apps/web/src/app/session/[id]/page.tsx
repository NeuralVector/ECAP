import { auth } from '@clerk/nextjs/server';
import { ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { ClassicTestRunner } from '../../../components/ClassicTestRunner';

export default async function SessionPage({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
	const { userId } = await auth();
	if (!userId) {
		redirect('/sign-in');
	}

	const { id } = await params;

	return (
		<div className='flex min-h-dvh flex-col bg-slate-50 text-slate-900'>
			<header className='border-b border-slate-100 bg-white'>
				<div className='mx-auto flex h-16 max-w-4xl items-center justify-between px-5 sm:px-6'>
					<Link href='/dashboard' className='flex items-center gap-2 text-lg font-extrabold tracking-tight'>
						<span className='flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white'>
							<Sparkles className='h-4 w-4' />
						</span>
						<span>ECAP</span>
					</Link>
					<Link
						href='/dashboard'
						className='inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600'
					>
						<ArrowLeft className='h-4 w-4' />
						<span>Back to dashboard</span>
					</Link>
				</div>
			</header>

			<ClassicTestRunner sessionId={id} />
		</div>
	);
}
