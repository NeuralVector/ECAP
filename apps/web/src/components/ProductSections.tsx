import { CheckCircle2, ClipboardCheck, Code2, Keyboard, LayoutGrid, Sparkles, Trophy, Zap } from 'lucide-react';
import Link from 'next/link';

const MODES = [
	{
		icon: ClipboardCheck,
		accent: 'bg-blue-50 text-blue-600',
		title: 'Classic Tests',
		description: 'Run calm, focused exams and homework quizzes. Show results immediately or release grades once you finish reviewing.'
	},
	{
		icon: Trophy,
		accent: 'bg-indigo-50 text-indigo-600',
		title: 'Live Competitions',
		description: 'Everyone starts at the exact same second with live countdowns, streak bonuses, and an updating leaderboard.'
	},
	{
		icon: Zap,
		accent: 'bg-amber-50 text-amber-600',
		title: 'Speed Races',
		description: 'Fast head-to-head rounds where the first player to submit the right answer wins the round.'
	}
];

const FORMATS = [
	{
		icon: CheckCircle2,
		title: 'Quizzes & MCQs',
		description: 'Instant auto-grading, shuffled choices, timers, and answer explanations.'
	},
	{
		icon: Code2,
		title: 'Coding Contests',
		description: 'Write, run, and test real code right in the browser with automatic scoring.'
	},
	{
		icon: Keyboard,
		title: 'Typing Races',
		description: 'Measure words-per-minute and accuracy live against classmates or teammates.'
	},
	{
		icon: LayoutGrid,
		title: 'Interactive Tasks',
		description: 'Run hands-on simulations, diagrams, or add new test formats whenever you need them.'
	}
];

const STEPS = [
	{
		num: '1',
		title: 'Create in minutes',
		description: 'Build questions from scratch, import an existing sheet, or let AI draft a full quiz from any topic or PDF.'
	},
	{
		num: '2',
		title: 'Share one join code',
		description: 'Participants join from any phone or laptop, hang out in the waiting room, and start together on your cue.'
	},
	{
		num: '3',
		title: 'See results live',
		description: 'Watch scores climb in real time, review fair-play flags if needed, and share final rankings with one click.'
	}
];

export function ModesSection() {
	return (
		<section id='modes' className='bg-slate-50 py-20'>
			<div className='mx-auto max-w-6xl px-5 sm:px-6'>
				<div className='mx-auto max-w-2xl text-center'>
					<h2 className='text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl'>
						Three ways to play and test
					</h2>
					<p className='mt-3 text-base text-slate-600'>
						Switch between relaxed exams, energetic group competitions, and rapid-fire races—all in one place.
					</p>
				</div>

				<div className='mt-12 grid grid-cols-1 gap-6 md:grid-cols-3'>
					{MODES.map((mode) => {
						const Icon = mode.icon;
						return (
							<div
								key={mode.title}
								className='rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm'
							>
								<div
									className={`mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl ${mode.accent}`}
								>
									<Icon className='h-5 w-5' />
								</div>
								<h3 className='text-lg font-bold text-slate-900'>{mode.title}</h3>
								<p className='mt-2 text-sm leading-6 text-slate-600'>{mode.description}</p>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}

export function FormatsSection() {
	return (
		<section id='formats' className='py-20'>
			<div className='mx-auto max-w-6xl px-5 sm:px-6'>
				<div className='mx-auto max-w-2xl text-center'>
					<h2 className='text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl'>
						Way more than multiple choice
					</h2>
					<p className='mt-3 text-base text-slate-600'>
						Mix any game mode with the activity that fits your classroom, workshop, or event.
					</p>
				</div>

				<div className='mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4'>
					{FORMATS.map((format) => {
						const Icon = format.icon;
						return (
							<div
								key={format.title}
								className='rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-950/5'
							>
								<Icon className='mb-4 h-5 w-5 text-indigo-600' />
								<h3 className='text-base font-bold text-slate-900'>{format.title}</h3>
								<p className='mt-2 text-sm leading-6 text-slate-600'>{format.description}</p>
							</div>
						);
					})}
				</div>

				<div className='mt-8 flex items-center justify-center gap-2 text-center text-sm text-slate-600'>
					<Sparkles className='h-4 w-4 text-indigo-600' />
					<span>Short on time? Generate a complete quiz from your notes or topic with AI.</span>
				</div>
			</div>
		</section>
	);
}

export function HowItWorksSection() {
	return (
		<section id='how-it-works' className='bg-slate-50 py-20'>
			<div className='mx-auto max-w-6xl px-5 sm:px-6'>
				<div className='mx-auto max-w-2xl text-center'>
					<h2 className='text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl'>
						Ready to go in 3 simple steps
					</h2>
					<p className='mt-3 text-base text-slate-600'>
						No complicated setup. Go from an idea to a live session in under two minutes.
					</p>
				</div>

				<div className='mt-12 grid grid-cols-1 gap-8 md:grid-cols-3'>
					{STEPS.map((step) => (
						<div key={step.num} className='text-center'>
							<div className='mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-base font-extrabold text-white shadow-sm'>
								{step.num}
							</div>
							<h3 className='text-lg font-bold text-slate-900'>{step.title}</h3>
							<p className='mt-2 text-sm leading-6 text-slate-600'>{step.description}</p>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}

function FooterBar() {
	return (
		<footer className='border-t border-slate-100 bg-white'>
			<div className='mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500 sm:px-6'>
				<span className='font-semibold text-slate-700'>ECAP</span>
				<div className='flex items-center gap-6'>
					<a href='#modes' className='hover:text-indigo-600'>
						Game Modes
					</a>
					<a href='#formats' className='hover:text-indigo-600'>
						Test Formats
					</a>
					<a href='#how-it-works' className='hover:text-indigo-600'>
						How it works
					</a>
					<Link href='/sign-in' className='hover:text-indigo-600'>
						Log in
					</Link>
				</div>
			</div>
		</footer>
	);
}

export function BottomCtaAndFooter() {
	return (
		<>
			<section className='py-20'>
				<div className='mx-auto max-w-4xl px-5 sm:px-6'>
					<div className='rounded-3xl bg-indigo-600 px-8 py-14 text-center text-white shadow-lg shadow-indigo-600/20 sm:px-12'>
						<h2 className='text-3xl font-extrabold tracking-tight sm:text-4xl'>
							Host your first live session today
						</h2>
						<p className='mx-auto mt-3 max-w-xl text-base text-indigo-100'>
							Free to get started. Create quizzes, timed exams, and live competitions your audience will
							actually enjoy.
						</p>
						<div className='mt-8 flex flex-wrap items-center justify-center gap-3'>
							<Link
								href='/sign-up'
								className='rounded-full bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50'
							>
								Sign up free
							</Link>
							<Link
								href='/sign-in'
								className='rounded-full border border-indigo-400 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-500'
							>
								Log in
							</Link>
						</div>
					</div>
				</div>
			</section>
			<FooterBar />
		</>
	);
}
