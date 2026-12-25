import convict from 'convict';

export const config = convict({
	env: {
		doc: 'The application environment.',
		format: ['production', 'development', 'test'],
		default: 'development',
		env: 'NODE_ENV'
	},
	url: {
		doc: 'The URL/host to bind the server to.',
		format: String,
		default: 'localhost',
		env: 'URL',
		arg: 'url'
	},
	port: {
		doc: 'The port to bind the server to.',
		format: 'port',
		default: 3000,
		env: 'PORT',
		arg: 'port'
	}
});

config.validate({ allowed: 'strict' });
