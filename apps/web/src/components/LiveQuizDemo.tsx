'use client';

import { Flame, Trophy, Users } from 'lucide-react';
import { useState } from 'react';

const ANSWERS = [
	{ id: 'jupiter', label: 'Jupiter', color: 'bg-rose-500 hover:bg-rose-600', correct: false },
	{ id: 'saturn', label: 'Saturn', color: 'bg-blue-500 hover:bg-blue-600', correct: true },
	{ id: 'uranus', label: 'Uranus', color: 'bg-amber-500 hover:bg-amber-600', correct: false },
	{ id: 'neptune', label: 'Neptune', color: 'bg-emerald-500 hover:bg-emerald-600', correct: false }
];

function MiniLeaderboard({ won }: Readonly<{ won: boolean }>) {
	const players = won
		? [
				{ rank: '1st', name: 'You', score: '2,850 pts', highlight: true },
				{ rank: '2nd', name: 'Maya', score: '2,410 pts', highlight: false },
				{ rank: '3rd', name: 'Liam', score: '2,190 pts', highlight: false }
			]
		: [
				{ rank: '1st', name: 'Maya', score: '2,410 pts', highlight: false },
				{ rank: '2nd', name: 'Liam', score: '2,190 pts', highlight: false },
				{ rank: '3rd', name: 'You', score: '1,900 pts', highlight: true }
			];

	return (
		<div className='mt-5 rounded-2xl bg-slate-50 p-3.5'>
			<div className='mb-2 flex items-center justify-between text-xs font-semibold text-slate-500'>
				<span className='inline-flex items-center gap-1.5 text-slate-700'>
					<Trophy className='h-3.5 w-3.5 text-amber-500' />
					Live Leaderboard
				</span>
				<span>Updated instantly</span>
			</div>
			<div className='space-y-1.5'>
				{players.map((player) => (
					<div
						key={player.name}
						className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold ${
							player.highlight ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-slate-700'
						}`}
					>
						<span>
							{player.rank} · {player.name}
						</span>
						<span>{player.score}</span>
					</div>
				))}
			</div>
		</div>
	);
}

function AnswerFeedback({ isCorrect, onReset }: Readonly<{ isCorrect: boolean; onReset: () => void }>) {
	return (
		<div
			className={`mt-4 flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-semibold ${
				isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
			}`}
		>
			<span className='inline-flex items-center gap-1.5'>
				{isCorrect && <Flame className='h-4 w-4 text-amber-500' />}
				{isCorrect ? 'Spot on! +950 pts · 3x streak bonus' : 'Almost! Saturn takes the lead here.'}
			</span>
			<button type='button' onClick={onReset} className='underline underline-offset-2'>
				Reset
			</button>
		</div>
	);
}

export function LiveQuizDemo() {
	const [picked, setPicked] = useState<string | null>(null);
	const isCorrect = ANSWERS.find((item) => item.id === picked)?.correct ?? false;

	return (
		<div className='rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xl shadow-indigo-950/5 sm:p-6'>
			<div className='flex items-center justify-between text-xs font-semibold text-slate-500'>
				<span className='rounded-full bg-indigo-50 px-3 py-1 text-indigo-700'>Question 3 of 10</span>
				<div className='flex items-center gap-3'>
					<span className='inline-flex items-center gap-1'>
						<Users className='h-3.5 w-3.5' />
						32 playing
					</span>
					<span className='rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700'>14s</span>
				</div>
			</div>

			<h2 className='mt-4 text-lg font-bold leading-snug text-slate-900 sm:text-xl'>
				Which planet has the most moons in our solar system?
			</h2>

			<div className='mt-4 grid grid-cols-2 gap-2.5'>
				{ANSWERS.map((option) => (
					<button
						key={option.id}
						type='button'
						onClick={() => setPicked(option.id)}
						className={`rounded-2xl px-4 py-3.5 text-left text-sm font-bold text-white shadow-sm transition ${
							option.color
						} ${picked && picked !== option.id ? 'opacity-55' : 'opacity-100'} ${
							picked === option.id ? 'ring-2 ring-slate-900 ring-offset-2' : ''
						}`}
					>
						{option.label}
					</button>
				))}
			</div>

			{picked && <AnswerFeedback isCorrect={isCorrect} onReset={() => setPicked(null)} />}
			<MiniLeaderboard won={isCorrect} />
		</div>
	);
}
