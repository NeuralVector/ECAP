import { UserButton } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { Suspense } from 'react';

async function AuthStatus() {
	const { userId } = await auth();

	if (userId) {
		return (
			<section>
				<p>Signed in ({userId})</p>
				<UserButton />
			</section>
		);
	}

	return (
		<section>
			<p>Not signed in</p>
			<nav>
				<Link href='/sign-in'>Sign in</Link> <Link href='/sign-up'>Sign up</Link>
			</nav>
		</section>
	);
}

export default function HomePage() {
	return (
		<main>
			<h1>ECAP</h1>
			<Suspense fallback={<p>Checking authentication...</p>}>
				<AuthStatus />
			</Suspense>
		</main>
	);
}
