import { Sparkles } from 'lucide-react';
import Link from 'next/link';

export function Navbar() {
	return (
		<header className='sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-md'>
			<div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6'>
				<div className='flex items-center gap-8'>
					<Link href='/' className='flex items-center gap-2 text-lg font-extrabold tracking-tight'>
						<span className='flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm'>
							<Sparkles className='h-4 w-4' />
						</span>
						<span className='text-slate-900'>ECAP</span>
					</Link>

					<nav className='hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex' aria-label='Primary'>
						<a href='#modes' className='transition hover:text-indigo-600'>
							Game Modes
						</a>
						<a href='#formats' className='transition hover:text-indigo-600'>
							Test Formats
						</a>
						<a href='#how-it-works' className='transition hover:text-indigo-600'>
							How it works
						</a>
					</nav>
				</div>

				<div className='flex items-center gap-2.5'>
					<Link
						href='/sign-in'
						className='rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100'
					>
						Log in
					</Link>
					<Link
						href='/sign-up'
						className='rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700'
					>
						Sign up free
					</Link>
				</div>
			</div>
		</header>
	);
}
