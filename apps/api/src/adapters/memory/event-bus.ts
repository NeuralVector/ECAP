import type { SessionEvent, SessionEventBus, SessionEventListener } from '../../ports/realtime.ts';

export function createMemoryEventBus(): SessionEventBus {
	const channels = new Map<string, Set<SessionEventListener>>();

	return {
		publish(sessionId: string, event: SessionEvent) {
			const listeners = channels.get(sessionId);
			if (!listeners) return;
			for (const listener of listeners) {
				listener(event);
			}
		},

		subscribe(sessionId: string, listener: SessionEventListener) {
			const listeners = channels.get(sessionId) ?? new Set<SessionEventListener>();
			listeners.add(listener);
			channels.set(sessionId, listeners);

			return () => {
				listeners.delete(listener);
				if (listeners.size === 0) channels.delete(sessionId);
			};
		}
	};
}
