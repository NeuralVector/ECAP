import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z, ZodError } from 'zod';

import { requireUserId } from '../auth.ts';
import type { AssessmentMode } from '../domain/assessment.ts';
import { DomainError } from '../services/errors.ts';
import type { HostSessionService } from '../services/host-session.ts';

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

async function handleCreateAssessment(request: FastifyRequest, reply: FastifyReply, hostSessions: HostSessionService, forcedMode?: AssessmentMode) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const assessment = await hostSessions.createAssessment(userId, request.body, forcedMode);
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

async function handleSessionAction(request: FastifyRequest, reply: FastifyReply, action: (userId: string, sessionId: string) => Promise<unknown>) {
	const userId = await requireUserId(request, reply);
	if (!userId) return;

	try {
		const { id } = sessionIdParamSchema.parse(request.params);
		const data = await action(userId, id);
		return reply.send(data);
	} catch (error) {
		return handleRouteError(error, reply);
	}
}

export function registerHostRoutes(server: FastifyInstance, hostSessions: HostSessionService) {
	server.post('/api/v1/assessments', (req, reply) => handleCreateAssessment(req, reply, hostSessions));
	server.post('/api/v1/assessments/classic', (req, reply) => handleCreateAssessment(req, reply, hostSessions, 'classic'));

	server.post('/api/v1/sessions', async (req, reply) => {
		const userId = await requireUserId(req, reply);
		if (!userId) return;
		try {
			const { assessmentId } = startSessionBodySchema.parse(req.body);
			const session = await hostSessions.startSession(userId, assessmentId);
			return reply.code(201).send({ session });
		} catch (error) {
			return handleRouteError(error, reply);
		}
	});

	server.get('/api/v1/sessions', async (req, reply) => {
		const userId = await requireUserId(req, reply);
		if (!userId) return;
		const sessions = await hostSessions.listHostSessions(userId);
		return reply.send({ sessions });
	});

	server.get('/api/v1/sessions/:id/results', (req, reply) =>
		handleSessionAction(req, reply, (uid, sid) => hostSessions.getSessionAnalytics(uid, sid))
	);
	server.post('/api/v1/sessions/:id/start', (req, reply) =>
		handleSessionAction(req, reply, async (uid, sid) => ({ session: await hostSessions.launchLobbySession(uid, sid) }))
	);
	server.post('/api/v1/sessions/:id/next', (req, reply) =>
		handleSessionAction(req, reply, async (uid, sid) => ({ session: await hostSessions.advanceQuestion(uid, sid) }))
	);
	server.patch('/api/v1/sessions/:id/end', (req, reply) =>
		handleSessionAction(req, reply, async (uid, sid) => ({ session: await hostSessions.endSession(uid, sid) }))
	);
}
