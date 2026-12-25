import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z, ZodError } from 'zod';

import { requireUserId, resolveDisplayName } from '../auth.ts';
import { DomainError } from '../services/errors.ts';
import type { ParticipantSessionService } from '../services/participant-session.ts';

const joinBodySchema = z.object({
	code: z.string().trim().min(1)
});

const sessionIdParamSchema = z.object({
	id: z.string().uuid()
});

function handleRouteError(error: unknown, reply: FastifyReply) {
	if (error instanceof ZodError) {
		return reply.code(400).send({
			error: 'Validation failed',
			issues: error.issues.map((issue) => ({
				path: issue.path.join('.'),
				message: issue.message
			}))
		});
	}
	if (error instanceof DomainError) {
		return reply.code(error.statusCode).send({ error: error.message });
	}
	throw error;
}

async function runAuthed<T>(request: FastifyRequest, reply: FastifyReply, fn: (userId: string, displayName: string) => Promise<T>, statusCode = 200) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const displayName = await resolveDisplayName(userId);
		const result = await fn(userId, displayName);
		return reply.code(statusCode).send(result);
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

export function registerParticipantRoutes(server: FastifyInstance, participantSessions: ParticipantSessionService) {
	server.post('/api/v1/participant/join', (req, reply) =>
		runAuthed(req, reply, (uid, name) => {
			const { code } = joinBodySchema.parse(req.body);
			return participantSessions.joinByCode(uid, name, code);
		})
	);

	server.get('/api/v1/participant/sessions/:id', (req, reply) =>
		runAuthed(req, reply, (uid, name) => {
			const { id } = sessionIdParamSchema.parse(req.params);
			return participantSessions.getSessionView(uid, name, id);
		})
	);

	server.post('/api/v1/participant/sessions/:id/answer', (req, reply) =>
		runAuthed(req, reply, (uid, name) => {
			const { id } = sessionIdParamSchema.parse(req.params);
			return participantSessions.submitLiveAnswer(uid, name, id, req.body);
		})
	);

	server.post('/api/v1/participant/sessions/:id/submit', (req, reply) =>
		runAuthed(
			req,
			reply,
			(uid, name) => {
				const { id } = sessionIdParamSchema.parse(req.params);
				return participantSessions.submitAnswers(uid, name, id, req.body);
			},
			201
		)
	);

	server.get('/api/v1/participant/sessions', async (req, reply) => {
		const userId = await requireUserId(req, reply);
		if (!userId) return;
		const sessions = await participantSessions.listParticipantSessions(userId);
		return reply.send({ sessions });
	});
}
