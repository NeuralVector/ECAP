import path from 'node:path';

import Fastify from 'fastify';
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

server.get('/', async (request, reply) => {
	reply.hijack();
	await handleNextRequest(request.raw, reply.raw);
});

server.all('/_next/*', async (request, reply) => {
	reply.hijack();
	await handleNextRequest(request.raw, reply.raw);
});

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
