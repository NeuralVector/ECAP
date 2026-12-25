import { z } from 'zod';

export type AssessmentMode = 'classic';
export type SessionStatus = 'active' | 'ended';

export const mcqQuestionSchema = z
	.object({
		id: z.string().trim().min(1).max(64).optional(),
		type: z.literal('mcq').default('mcq'),
		prompt: z.string().trim().min(1).max(2000),
		options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
		correctIndex: z.number().int().nonnegative(),
		points: z.number().int().positive().max(1000).default(1),
		explanation: z.string().trim().max(2000).optional()
	})
	.refine((question) => question.correctIndex < question.options.length, {
		message: 'correctIndex must refer to an existing option',
		path: ['correctIndex']
	});

export const classicAssessmentUploadSchema = z.object({
	schemaVersion: z.literal(1).default(1),
	title: z.string().trim().min(1).max(140),
	description: z.string().trim().max(1000).optional(),
	timeLimitMinutes: z.number().int().positive().max(480).optional(),
	questions: z.array(mcqQuestionSchema).min(1).max(200)
});

export interface McqQuestion {
	id: string;
	type: 'mcq';
	prompt: string;
	options: string[];
	correctIndex: number;
	points: number;
	explanation: string | null;
}

export interface Assessment {
	id: string;
	hostUserId: string;
	mode: AssessmentMode;
	title: string;
	description: string | null;
	timeLimitMinutes: number | null;
	questions: McqQuestion[];
	createdAt: Date;
}

export interface Session {
	id: string;
	assessmentId: string;
	hostUserId: string;
	mode: AssessmentMode;
	joinCode: string;
	status: SessionStatus;
	startedAt: Date;
	endedAt: Date | null;
}

export interface HostSessionSummary extends Session {
	title: string;
	questionCount: number;
	timeLimitMinutes: number | null;
}

export function normalizeClassicUpload(raw: unknown) {
	const parsed = classicAssessmentUploadSchema.parse(raw);
	const questions: McqQuestion[] = parsed.questions.map((item, index) => ({
		id: item.id ?? `q-${index + 1}`,
		type: 'mcq',
		prompt: item.prompt,
		options: item.options,
		correctIndex: item.correctIndex,
		points: item.points,
		explanation: item.explanation ?? null
	}));

	return {
		title: parsed.title,
		description: parsed.description ?? null,
		timeLimitMinutes: parsed.timeLimitMinutes ?? null,
		questions
	};
}
