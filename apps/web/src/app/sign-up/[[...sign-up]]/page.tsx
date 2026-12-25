import { SignUp } from '@clerk/nextjs';
import { Suspense } from 'react';

export default function SignUpPage() {
	return (
		<main>
			<Suspense>
				<SignUp />
			</Suspense>
		</main>
	);
}
