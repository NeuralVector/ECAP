import path from 'node:path';

import Fastify from 'fastify';
import next from 'next';

import { config } from './config.ts';

const dev = config.get('env') !== 'production';
const webDir = path.resolve(import.meta.dirname, '../../web');

const createNextServer = next as unknown as typeof next.default;
const nextApp = createNextServer({
	dev,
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

try {
	await nextApp.prepare();
	await server.listen({
		port: config.get('port'),
		host: '::'
	});
} catch (error) {
	server.log.error(error);
	process.exitCode = 1;
}
