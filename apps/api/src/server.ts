import path from 'node:path';

import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import next from 'next';

import { config } from './config.ts';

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

const forwardToNext = async (request: FastifyRequest, reply: FastifyReply) => {
	reply.hijack();
	await handleNextRequest(request.raw, reply.raw);
};

server.get('/', forwardToNext);
server.all('/_next/*', forwardToNext);
server.all('/__clerk/*', forwardToNext);
server.all('/dashboard', forwardToNext);
server.all('/dashboard/*', forwardToNext);
server.all('/sign-in', forwardToNext);
server.all('/sign-in/*', forwardToNext);
server.all('/sign-up', forwardToNext);
server.all('/sign-up/*', forwardToNext);

server.addHook('onClose', async () => {
	await nextApp.close();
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
