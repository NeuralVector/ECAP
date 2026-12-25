import Fastify from 'fastify';

import { config } from './config.ts';

const server = Fastify({ logger: true });

server.get('/', (_request, reply) => {
	return reply.send({ status: 'ok' });
});

try {
	await server.listen({
		port: config.get('port'),
		host: '::'
	});
} catch (error) {
	server.log.error(error);
	process.exitCode = 1;
}
