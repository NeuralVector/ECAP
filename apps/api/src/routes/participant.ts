import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z, ZodError } from 'zod';

import { requireUserId } from '../auth.ts';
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

async function handleJoin(request: FastifyRequest, reply: FastifyReply, participantSessions: ParticipantSessionService) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const { code } = joinBodySchema.parse(request.body);
		const joined = await participantSessions.joinByCode(userId, code);
		return reply.send(joined);
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

async function handleGetSession(request: FastifyRequest, reply: FastifyReply, participantSessions: ParticipantSessionService) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const { id } = sessionIdParamSchema.parse(request.params);
		const view = await participantSessions.getSessionView(userId, id);
		return reply.send(view);
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

async function handleSubmit(request: FastifyRequest, reply: FastifyReply, participantSessions: ParticipantSessionService) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const { id } = sessionIdParamSchema.parse(request.params);
		const result = await participantSessions.submitAnswers(userId, id, request.body);
		return reply.code(201).send(result);
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

export function registerParticipantRoutes(server: FastifyInstance, participantSessions: ParticipantSessionService) {
	server.post('/api/v1/participant/join', (req, reply) => handleJoin(req, reply, participantSessions));
	server.get('/api/v1/participant/sessions/:id', (req, reply) => handleGetSession(req, reply, participantSessions));
	server.post('/api/v1/participant/sessions/:id/submit', (req, reply) => handleSubmit(req, reply, participantSessions));
	server.get('/api/v1/participant/sessions', async (req, reply) => {
		const userId = await requireUserId(req, reply);
		if (!userId) return;
		const sessions = await participantSessions.listParticipantSessions(userId);
		return reply.send({ sessions });
	});
}
