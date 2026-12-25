import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { JoinCodeBar } from '../components/JoinCodeBar';
import { LiveQuizDemo } from '../components/LiveQuizDemo';
import { Navbar } from '../components/Navbar';
import { BottomCtaAndFooter, FormatsSection, HowItWorksSection, ModesSection } from '../components/ProductSections';

function HeroSection() {
	return (
		<section className='bg-gradient-to-b from-indigo-50/70 via-white to-white pt-12 pb-20 sm:pt-16'>
			<div className='mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 sm:px-6 lg:grid-cols-12'>
				<div className='lg:col-span-6'>
					<JoinCodeBar />
					<h1 className='text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]'>
						Make every quiz, test, and competition come alive.
					</h1>
					<p className='mt-5 text-base leading-7 text-slate-600 sm:text-lg'>
						Host live quizzes, timed exams, coding contests, and speed races in minutes. Participants join with
						one code and compete together in real time.
					</p>
					<div className='mt-8 flex flex-wrap items-center gap-3'>
						<Link
							href='/sign-up'
							className='rounded-full bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700'
						>
							Create a free test
						</Link>
						<Link
							href='/sign-in'
							className='rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50'
						>
							Log in
						</Link>
					</div>
					<p className='mt-4 text-xs text-slate-500'>
						Works on any laptop or phone · Free to start · No downloads needed
					</p>
				</div>

				<div className='lg:col-span-6'>
					<LiveQuizDemo />
				</div>
			</div>
		</section>
	);
}

export default async function HomePage() {
	const { userId } = await auth();

	if (userId) {
		redirect('/dashboard');
	}

	return (
		<div className='flex min-h-dvh flex-col bg-white text-slate-900'>
			<Navbar />
			<main className='flex-1'>
				<HeroSection />
				<ModesSection />
				<FormatsSection />
				<HowItWorksSection />
				<BottomCtaAndFooter />
			</main>
		</div>
	);
}
