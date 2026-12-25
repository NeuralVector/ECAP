import { SignIn } from '@clerk/nextjs';
import { Suspense } from 'react';

export default function SignInPage() {
	return (
		<main>
			<Suspense>
				<SignIn />
			</Suspense>
		</main>
	);
}
