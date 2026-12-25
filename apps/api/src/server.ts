import path from 'node:path';

import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import next from 'next';

import { config } from './config.ts';
import { createContainer } from './container.ts';
import { registerHostRoutes } from './routes/host.ts';
import { registerParticipantRoutes } from './routes/participant.ts';
import { registerRealtimeRoutes } from './routes/realtime.ts';

const dev = config.get('env') !== 'production';
const webDir = path.resolve(import.meta.dirname, '../../web');

const createNextServer = next as unknown as typeof next.default;
const nextApp = createNextServer({
	dev,
	turbopack: dev,
	dir: webDir,
	hostname: config.get('url'),
	port: config.get('port')
});

const handleNextRequest = nextApp.getRequestHandler();

const server = Fastify({
	logger: {
		level: config.get('logLevel')
	}
});

const container = createContainer();
registerHostRoutes(server, container.hostSessions);
registerParticipantRoutes(server, container.participantSessions);
registerRealtimeRoutes(server, container.eventBus);

const forwardToNext = async (request: FastifyRequest, reply: FastifyReply) => {
	reply.hijack();
	await handleNextRequest(request.raw, reply.raw);
};

server.register((instance, _opts, done) => {
	instance.removeAllContentTypeParsers();
	instance.addContentTypeParser('*', (_request, _payload, parseDone) => {
		parseDone(null);
	});

	instance.all('/', forwardToNext);
	instance.all('/_next/*', forwardToNext);
	instance.all('/__clerk/*', forwardToNext);
	instance.all('/dashboard', forwardToNext);
	instance.all('/dashboard/*', forwardToNext);
	instance.all('/host', forwardToNext);
	instance.all('/host/*', forwardToNext);
	instance.all('/session', forwardToNext);
	instance.all('/session/*', forwardToNext);
	instance.all('/sign-in', forwardToNext);
	instance.all('/sign-in/*', forwardToNext);
	instance.all('/sign-up', forwardToNext);
	instance.all('/sign-up/*', forwardToNext);

	done();
});

server.addHook('onClose', async () => {
	await nextApp.close();
	await container.dataStore.close();
});

const shutdown = async () => {
	await server.close();
	process.exit(0);
};

process.once('SIGINT', () => {
	void shutdown();
});
process.once('SIGTERM', () => {
	void shutdown();
});

try {
	await nextApp.prepare();

	if (dev) {
		const handleNextUpgrade = nextApp.getUpgradeHandler();
		server.server.on('upgrade', (request, socket, head) => {
			if (request.url?.startsWith('/_next/')) {
				void handleNextUpgrade(request, socket, head);
			}
		});
	}

	await server.listen({
		port: config.get('port'),
		host: '::'
	});
} catch (error) {
	server.log.error(error);
	process.exitCode = 1;
}
