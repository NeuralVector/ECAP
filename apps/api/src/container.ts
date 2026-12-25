import { AlphanumericCodeGenerator } from './adapters/code-generator.ts';
import { createMemoryEventBus } from './adapters/memory/event-bus.ts';
import { createMemoryDataStore } from './adapters/memory/repositories.ts';
import { createPostgresDataStore } from './adapters/postgres/repositories.ts';
import { config } from './config.ts';
import type { SessionEventBus } from './ports/realtime.ts';
import type { DataStore } from './ports/repositories.ts';
import { createHostSessionService, type HostSessionService } from './services/host-session.ts';
import { createParticipantSessionService, type ParticipantSessionService } from './services/participant-session.ts';

export interface AppContainer {
	dataStore: DataStore;
	eventBus: SessionEventBus;
	hostSessions: HostSessionService;
	participantSessions: ParticipantSessionService;
}

function buildDataStore(): DataStore {
	const driver = config.get('storageDriver');
	if (driver === 'memory') return createMemoryDataStore();

	const databaseUrl = config.get('databaseUrl');
	if (!databaseUrl) {
		throw new Error('DATABASE_URL is required when STORAGE_DRIVER is postgres');
	}
	return createPostgresDataStore(databaseUrl);
}

export function createContainer(): AppContainer {
	const dataStore = buildDataStore();
	const eventBus = createMemoryEventBus();
	const codeGenerator = new AlphanumericCodeGenerator();

	const hostSessions = createHostSessionService({
		assessments: dataStore.assessments,
		sessions: dataStore.sessions,
		participants: dataStore.participants,
		submissions: dataStore.submissions,
		codeGenerator,
		eventBus
	});
	const participantSessions = createParticipantSessionService({
		assessments: dataStore.assessments,
		sessions: dataStore.sessions,
		participants: dataStore.participants,
		submissions: dataStore.submissions,
		eventBus
	});

	return { dataStore, eventBus, hostSessions, participantSessions };
}
