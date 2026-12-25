import { ArrowRight, ClipboardCheck, Plus, Trophy, Zap } from 'lucide-react';

const HOST_MODES = [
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

function JoinSessionCard() {
	return (
		<section className='mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
				<div>
					<h2 className='text-base font-bold text-slate-900'>Join a session</h2>
					<p className='mt-0.5 text-sm text-slate-600'>Enter the code shared by a host to jump right in.</p>
				</div>
				<div className='flex w-full gap-2.5 sm:w-auto'>
					<input
						aria-label='Session join code'
						type='text'
						inputMode='numeric'
						maxLength={10}
						placeholder='Enter code (e.g. 482 910)'
						className='min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-56'
					/>
					<button
						type='button'
						disabled
						className='inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white opacity-60'
					>
						<span>Join</span>
						<ArrowRight className='h-4 w-4' />
					</button>
				</div>
			</div>
		</section>
	);
}

function HostModesSection() {
	return (
		<section className='mt-8'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div>
					<h2 className='text-lg font-bold text-slate-900'>Host a session</h2>
					<p className='text-sm text-slate-600'>Pick a format to create your own quiz, exam, or live competition.</p>
				</div>
				<button
					type='button'
					disabled
					className='inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white opacity-60'
				>
					<Plus className='h-4 w-4' />
					<span>New session</span>
				</button>
			</div>
			<div className='mt-4 grid grid-cols-1 gap-5 md:grid-cols-3'>
				{HOST_MODES.map((item) => {
					const Icon = item.icon;
					return (
						<div key={item.title} className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
							<div
								className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-2xl ${item.color}`}
							>
								<Icon className='h-5 w-5' />
							</div>
							<h3 className='text-base font-bold text-slate-900'>{item.title}</h3>
							<p className='mt-1.5 text-sm text-slate-600'>{item.description}</p>
						</div>
					);
				})}
			</div>
		</section>
	);
}

export function DashboardContent({ name }: Readonly<{ name: string }>) {
	return (
		<main className='mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-6'>
			<h1 className='text-2xl font-extrabold tracking-tight text-slate-900'>Welcome back, {name}</h1>
			<p className='mt-1 text-sm text-slate-600'>Join a live session with a code or host one of your own.</p>

			<JoinSessionCard />
			<HostModesSection />

			<section className='mt-8 grid grid-cols-1 gap-5 md:grid-cols-2'>
				<div className='rounded-3xl border border-slate-200 bg-white p-6 text-center'>
					<h2 className='text-base font-bold text-slate-900'>Sessions you&apos;ve joined</h2>
					<p className='mt-1 text-sm text-slate-500'>Your past quizzes, competitions, and scores will appear here.</p>
				</div>
				<div className='rounded-3xl border border-slate-200 bg-white p-6 text-center'>
					<h2 className='text-base font-bold text-slate-900'>Sessions you&apos;ve hosted</h2>
					<p className='mt-1 text-sm text-slate-500'>Tests and live competitions you create will appear here.</p>
				</div>
			</section>
		</main>
	);
}
