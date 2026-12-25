import { SignOutButton, UserButton } from '@clerk/nextjs';
import { auth, currentUser } from '@clerk/nextjs/server';
import { LogOut, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { DashboardContent } from '../../components/DashboardViews';

function DashboardHeader() {
	return (
		<header className='border-b border-slate-100 bg-white'>
			<div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6'>
				<Link href='/dashboard' className='flex items-center gap-2 text-lg font-extrabold tracking-tight'>
					<span className='flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white'>
						<Sparkles className='h-4 w-4' />
					</span>
					<span>ECAP</span>
				</Link>
				<div className='flex items-center gap-3'>
					<SignOutButton redirectUrl='/'>
						<button
							type='button'
							className='inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900'
						>
							<LogOut className='h-4 w-4' />
							<span>Log out</span>
						</button>
					</SignOutButton>
					<UserButton />
				</div>
			</div>
		</header>
	);
}

async function AuthenticatedDashboard() {
	const { userId } = await auth();
	if (!userId) {
		redirect('/sign-in');
	}

	const user = await currentUser();
	const name = user?.firstName ?? user?.username ?? 'there';

	return (
		<>
			<DashboardHeader />
			<DashboardContent name={name} />
		</>
	);
}

export default function DashboardPage() {
	return (
		<div className='flex min-h-dvh flex-col bg-slate-50 text-slate-900'>
			<Suspense fallback={<main className='mx-auto max-w-6xl px-6 py-10 text-sm text-slate-500'>Loading your dashboard…</main>}>
				<AuthenticatedDashboard />
			</Suspense>
		</div>
	);
}
