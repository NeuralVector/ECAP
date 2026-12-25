import { UserButton } from '@clerk/nextjs';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ClipboardCheck, Plus, Sparkles, Trophy, Zap } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

const QUICK_ACTIONS = [
	{
		icon: ClipboardCheck,
		color: 'bg-blue-50 text-blue-600',
		title: 'Classic Test',
		description: 'Create a timed exam or quiz with automatic or manual grading.'
	},
	{
		icon: Trophy,
		color: 'bg-indigo-50 text-indigo-600',
		title: 'Live Competition',
		description: 'Host a synchronized session with streaks and a live leaderboard.'
	},
	{
		icon: Zap,
		color: 'bg-amber-50 text-amber-600',
		title: 'Speed Race',
		description: 'Run fast rounds where the first correct answer wins.'
	}
];

function QuickActionGrid() {
	return (
		<div className='mt-8 grid grid-cols-1 gap-5 md:grid-cols-3'>
			{QUICK_ACTIONS.map((item) => {
				const Icon = item.icon;
				return (
					<div key={item.title} className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
						<div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-2xl ${item.color}`}>
							<Icon className='h-5 w-5' />
						</div>
						<h2 className='text-base font-bold text-slate-900'>{item.title}</h2>
						<p className='mt-1.5 text-sm text-slate-600'>{item.description}</p>
					</div>
				);
			})}
		</div>
	);
}

async function DashboardContent() {
	const { userId } = await auth();

	if (!userId) {
		redirect('/sign-in');
	}

	const user = await currentUser();
	const name = user?.firstName ?? user?.username ?? 'there';

	return (
		<main className='mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-6'>
			<div className='flex flex-wrap items-center justify-between gap-4'>
				<div>
					<h1 className='text-2xl font-extrabold tracking-tight text-slate-900'>
						Hi {name}, what would you like to host?
					</h1>
					<p className='mt-1 text-sm text-slate-600'>Start a new quiz, exam, or live competition in seconds.</p>
				</div>
				<button
					type='button'
					disabled
					className='inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white opacity-60'
				>
					<Plus className='h-4 w-4' />
					<span>New test</span>
				</button>
			</div>

			<QuickActionGrid />

			<section className='mt-10 rounded-3xl border border-slate-200 bg-white p-8 text-center'>
				<h2 className='text-base font-bold text-slate-900'>Your recent sessions</h2>
				<p className='mt-1 text-sm text-slate-500'>
					You haven&apos;t hosted any tests yet. Your quizzes and live competitions will appear here.
				</p>
			</section>
		</main>
	);
}

export default function DashboardPage() {
	return (
		<div className='flex min-h-dvh flex-col bg-slate-50 text-slate-900'>
			<header className='border-b border-slate-100 bg-white'>
				<div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6'>
					<Link href='/dashboard' className='flex items-center gap-2 text-lg font-extrabold tracking-tight'>
						<span className='flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white'>
							<Sparkles className='h-4 w-4' />
						</span>
						<span>ECAP</span>
					</Link>
					<Suspense>
						<UserButton />
					</Suspense>
				</div>
			</header>

			<Suspense fallback={<main className='mx-auto max-w-6xl px-6 py-10 text-sm text-slate-500'>Loading your dashboard…</main>}>
				<DashboardContent />
			</Suspense>
		</div>
	);
}
