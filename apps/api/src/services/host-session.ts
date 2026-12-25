import { normalizeClassicUpload, type Assessment, type HostSessionSummary, type Session } from '../domain/assessment.ts';
import type { AssessmentRepository, CodeGenerator, SessionRepository } from '../ports/repositories.ts';

const MAX_CODE_ATTEMPTS = 8;

export class DomainError extends Error {
	readonly statusCode: 403 | 404;

	constructor(statusCode: 403 | 404, message: string) {
		super(message);
		this.name = 'DomainError';
		this.statusCode = statusCode;
	}
}

export interface HostSessionService {
	createClassicAssessment(hostUserId: string, rawUpload: unknown): Promise<Assessment>;
	startClassicSession(hostUserId: string, assessmentId: string): Promise<Session>;
	listHostSessions(hostUserId: string): Promise<HostSessionSummary[]>;
	endSession(hostUserId: string, sessionId: string): Promise<Session>;
}

interface HostSessionDeps {
	assessments: AssessmentRepository;
	sessions: SessionRepository;
	codeGenerator: CodeGenerator;
}

async function generateUniqueJoinCode(sessions: SessionRepository, codeGenerator: CodeGenerator, attemptsLeft = MAX_CODE_ATTEMPTS): Promise<string> {
	if (attemptsLeft <= 0) {
		throw new Error('Could not allocate a unique session join code');
	}
	const code = codeGenerator.generate();
	const existing = await sessions.findActiveByCode(code);
	if (!existing) {
		return code;
	}
	return generateUniqueJoinCode(sessions, codeGenerator, attemptsLeft - 1);
}

export function createHostSessionService(deps: HostSessionDeps): HostSessionService {
	const { assessments, sessions, codeGenerator } = deps;

	return {
		createClassicAssessment(hostUserId: string, rawUpload: unknown): Promise<Assessment> {
			const normalized = normalizeClassicUpload(rawUpload);
			return assessments.create({
				hostUserId,
				mode: 'classic',
				title: normalized.title,
				description: normalized.description,
				timeLimitMinutes: normalized.timeLimitMinutes,
				questions: normalized.questions
			});
		},

		async startClassicSession(hostUserId: string, assessmentId: string): Promise<Session> {
			const assessment = await assessments.findById(assessmentId);
			if (!assessment) {
				throw new DomainError(404, 'Assessment not found');
			}
			if (assessment.hostUserId !== hostUserId) {
				throw new DomainError(403, 'You do not own this assessment');
			}

			const joinCode = await generateUniqueJoinCode(sessions, codeGenerator);
			return sessions.create({
				assessmentId: assessment.id,
				hostUserId,
				mode: assessment.mode,
				joinCode,
				status: 'active'
			});
		},

		listHostSessions(hostUserId: string): Promise<HostSessionSummary[]> {
			return sessions.listByHost(hostUserId);
		},

		async endSession(hostUserId: string, sessionId: string): Promise<Session> {
			const ended = await sessions.endSession(sessionId, hostUserId);
			if (!ended) {
				throw new DomainError(404, 'Active session not found');
			}
			return ended;
		}
	};
}
