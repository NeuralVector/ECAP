import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

const jakarta = Plus_Jakarta_Sans({
	subsets: ['latin'],
	weight: ['400', '500', '600', '700', '800'],
	variable: '--font-jakarta'
});

export const metadata: Metadata = {
	title: 'ECAP — Live Quizzes, Tests & Competitions',
	description: 'Host live quizzes, timed exams, coding contests, and speed races. Join with a code and compete together in real time.'
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
	return (
		<html lang='en' className={jakarta.variable}>
			<body className='bg-white font-sans text-slate-900 antialiased selection:bg-indigo-600 selection:text-white'>
				<ClerkProvider>{children}</ClerkProvider>
			</body>
		</html>
	);
}
