'use client';

import { Download, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface SubmissionRow {
	id: string;
	participantName: string;
	score: number;
	maxScore: number;
	tabSwitchCount: number;
	submittedAt: string;
}

export interface QuestionStat {
	questionId: string;
	prompt: string;
	type: string;
	correctCount: number;
	totalAttempts: number;
	accuracyPercent: number;
}

function exportSubmissionsCsv(title: string, rows: SubmissionRow[]) {
	const header = 'Participant,Score,MaxScore,Percent,TabSwitches,SubmittedAt\n';
	const body = rows
		.map((r) => {
			const pct = r.maxScore > 0 ? Math.round((r.score / r.maxScore) * 100) : 0;
			return `"${r.participantName.replaceAll('"', '""')}",${r.score},${r.maxScore},${pct}%,${r.tabSwitchCount},${r.submittedAt}`;
		})
		.join('\n');
	const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = `${title.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '-')}-results.csv`;
	a.click();
	URL.revokeObjectURL(url);
}

export function QuestionStatsCard({ stats }: Readonly<{ stats: QuestionStat[] }>) {
	return (
		<section className='rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<h2 className='text-base font-bold text-slate-900'>Question accuracy</h2>
			<div className='mt-4 space-y-3'>
				{stats.map((q, idx) => (
					<div key={q.questionId}>
						<div className='flex items-center justify-between text-xs'>
							<span className='truncate font-semibold text-slate-700'>
								Q{idx + 1}. {q.prompt}
							</span>
							<span className='ml-3 shrink-0 font-bold text-slate-900'>
								{q.accuracyPercent}% ({q.correctCount}/{q.totalAttempts})
							</span>
						</div>
						<div className='mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100'>
							<div
								className='h-full rounded-full bg-indigo-500'
								style={{ width: `${q.accuracyPercent}%` }}
							/>
						</div>
					</div>
				))}
			</div>
		</section>
	);
}

function SubmissionRowItem({ row }: Readonly<{ row: SubmissionRow }>) {
	return (
		<tr>
			<td className='py-2.5 font-semibold text-slate-900'>{row.participantName}</td>
			<td className='py-2.5 font-mono text-indigo-700'>
				{row.score} / {row.maxScore}
			</td>
			<td className='py-2.5'>
				{row.tabSwitchCount === 0 ? (
					<span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700'>
						<ShieldCheck className='h-3.5 w-3.5' /> Clean
					</span>
				) : (
					<span className='inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700'>
						<ShieldAlert className='h-3.5 w-3.5' /> {row.tabSwitchCount} tab switch(es)
					</span>
				)}
			</td>
		</tr>
	);
}

export function SubmissionsTable({ title, rows }: Readonly<{ title: string; rows: SubmissionRow[] }>) {
	return (
		<section className='mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm'>
			<div className='flex items-center justify-between gap-3'>
				<h2 className='text-base font-bold text-slate-900'>Submissions ({rows.length})</h2>
				{rows.length > 0 ? (
					<button
						type='button'
						onClick={() => exportSubmissionsCsv(title, rows)}
						className='inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50'
					>
						<Download className='h-3.5 w-3.5' />
						<span>Export CSV</span>
					</button>
				) : null}
			</div>
			{rows.length === 0 ? (
				<p className='mt-3 text-sm text-slate-500'>No submissions yet.</p>
			) : (
				<div className='mt-4 overflow-x-auto'>
					<table className='w-full text-left text-sm'>
						<thead className='border-b border-slate-100 text-xs text-slate-500'>
							<tr>
								<th className='pb-2 font-semibold'>Participant</th>
								<th className='pb-2 font-semibold'>Score</th>
								<th className='pb-2 font-semibold'>Integrity</th>
							</tr>
						</thead>
						<tbody className='divide-y divide-slate-100'>
							{rows.map((r) => (
								<SubmissionRowItem key={r.id} row={r} />
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	);
}
