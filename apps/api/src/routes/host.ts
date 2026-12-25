import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z, ZodError } from 'zod';

import { requireUserId } from '../auth.ts';
import { DomainError, type HostSessionService } from '../services/host-session.ts';

const startSessionBodySchema = z.object({
	assessmentId: z.string().uuid()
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

async function handleCreateClassic(request: FastifyRequest, reply: FastifyReply, hostSessions: HostSessionService) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const assessment = await hostSessions.createClassicAssessment(userId, request.body);
		return reply.code(201).send({
			assessment: {
				id: assessment.id,
				mode: assessment.mode,
				title: assessment.title,
				description: assessment.description,
				timeLimitMinutes: assessment.timeLimitMinutes,
				questionCount: assessment.questions.length,
				createdAt: assessment.createdAt
			}
		});
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

async function handleStartSession(request: FastifyRequest, reply: FastifyReply, hostSessions: HostSessionService) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const { assessmentId } = startSessionBodySchema.parse(request.body);
		const session = await hostSessions.startClassicSession(userId, assessmentId);
		return reply.code(201).send({ session });
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

async function handleEndSession(request: FastifyRequest, reply: FastifyReply, hostSessions: HostSessionService) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const { id } = sessionIdParamSchema.parse(request.params);
		const session = await hostSessions.endSession(userId, id);
		return reply.send({ session });
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

export function registerHostRoutes(server: FastifyInstance, hostSessions: HostSessionService) {
	server.post('/api/v1/assessments/classic', (req, reply) => handleCreateClassic(req, reply, hostSessions));
	server.post('/api/v1/sessions', (req, reply) => handleStartSession(req, reply, hostSessions));
	server.patch('/api/v1/sessions/:id/end', (req, reply) => handleEndSession(req, reply, hostSessions));
	server.get('/api/v1/sessions', async (req, reply) => {
		const userId = await requireUserId(req, reply);
		if (!userId) return;
		const sessions = await hostSessions.listHostSessions(userId);
		return reply.send({ sessions });
	});
}
