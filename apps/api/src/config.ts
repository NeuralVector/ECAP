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
	},
	logLevel: {
		doc: 'The Pino log level.',
		format: ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'],
		default: process.env['NODE_ENV'] === 'production' ? 'warn' : 'info',
		env: 'LOG_LEVEL'
	},
	storageDriver: {
		doc: 'Persistence backend driver.',
		format: ['postgres', 'memory'],
		default: 'postgres',
		env: 'STORAGE_DRIVER'
	},
	databaseUrl: {
		doc: 'PostgreSQL connection string.',
		format: String,
		default: '',
		env: 'DATABASE_URL',
		sensitive: true
	},
	clerkSecretKey: {
		doc: 'Clerk secret key for backend request verification.',
		format: String,
		default: '',
		env: 'CLERK_SECRET_KEY',
		sensitive: true
	},
	clerkPublishableKey: {
		doc: 'Clerk publishable key.',
		format: String,
		default: '',
		env: 'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'
	}
});

config.validate({ allowed: 'strict' });
