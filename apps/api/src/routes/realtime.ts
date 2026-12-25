import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { requireUserId } from '../auth.ts';
import type { SessionEventBus } from '../ports/realtime.ts';

const paramsSchema = z.object({
	id: z.string().uuid()
});

export function registerRealtimeRoutes(server: FastifyInstance, eventBus: SessionEventBus) {
	server.get('/api/v1/sessions/:id/stream', async (request, reply) => {
		const userId = await requireUserId(request, reply);
		if (!userId) return;

		const parsed = paramsSchema.safeParse(request.params);
		if (!parsed.success) {
			return reply.code(400).send({ error: 'Invalid session ID' });
		}

		reply.hijack();
		const res = reply.raw;
		res.writeHead(200, {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache, no-transform',
			Connection: 'keep-alive'
		});
		res.write('event: connected\ndata: {}\n\n');

		const unsubscribe = eventBus.subscribe(parsed.data.id, (event) => {
			res.write(`data: ${JSON.stringify(event)}\n\n`);
		});
		const heartbeat = setInterval(() => {
			res.write(': ping\n\n');
		}, 20_000);

		request.raw.once('close', () => {
			clearInterval(heartbeat);
			unsubscribe();
		});
	});
}
