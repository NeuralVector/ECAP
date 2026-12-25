import { createClerkClient } from '@clerk/backend';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { config } from './config.ts';

const clerk = createClerkClient({
	secretKey: config.get('clerkSecretKey'),
	publishableKey: config.get('clerkPublishableKey')
});

const nameCache = new Map<string, string>();

function toWebRequest(request: FastifyRequest): Request {
	const proto = request.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
	const host = request.headers.host ?? `${config.get('url')}:${config.get('port')}`;
	const headers = new Headers();

	for (const [key, value] of Object.entries(request.headers)) {
		if (typeof value === 'string') {
			headers.set(key, value);
		} else if (Array.isArray(value)) {
			headers.set(key, value.join(', '));
		}
	}

	return new Request(`${proto}://${host}${request.url}`, {
		method: request.method,
		headers
	});
}

export async function requireUserId(request: FastifyRequest, reply: FastifyReply): Promise<string | null> {
	const state = await clerk.authenticateRequest(toWebRequest(request));
	const userId = state.isAuthenticated ? state.toAuth().userId : null;

	if (!userId) {
		await reply.code(401).send({ error: 'Authentication required' });
		return null;
	}

	return userId;
}

export async function resolveDisplayName(userId: string): Promise<string> {
	const cached = nameCache.get(userId);
	if (cached) return cached;

	try {
		const user = await clerk.users.getUser(userId);
		const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
		const display = fullName || user.username || user.primaryEmailAddress?.emailAddress || 'Participant';
		nameCache.set(userId, display);
		return display;
	} catch {
		return 'Participant';
	}
}
