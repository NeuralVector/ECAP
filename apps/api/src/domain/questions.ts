import { z } from 'zod';

export type AssessmentMode = 'classic' | 'competitive' | 'race';
export type QuestionType = 'mcq' | 'short_answer' | 'typing' | 'coding';

export const mcqQuestionSchema = z
	.object({
		id: z.string().trim().min(1).max(64).optional(),
		type: z.literal('mcq').default('mcq'),
		prompt: z.string().trim().min(1).max(2000),
		options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
		correctIndex: z.number().int().nonnegative(),
		points: z.number().int().positive().max(1000).default(1),
		timeLimitSeconds: z.number().int().positive().max(600).optional(),
		explanation: z.string().trim().max(2000).optional()
	})
	.refine((q) => q.correctIndex < q.options.length, {
		message: 'correctIndex must refer to an existing option',
		path: ['correctIndex']
	});

export const shortAnswerQuestionSchema = z.object({
	id: z.string().trim().min(1).max(64).optional(),
	type: z.literal('short_answer'),
	prompt: z.string().trim().min(1).max(2000),
	acceptedAnswers: z.array(z.string().trim().min(1).max(200)).min(1).max(10),
	points: z.number().int().positive().max(1000).default(1),
	timeLimitSeconds: z.number().int().positive().max(600).optional(),
	explanation: z.string().trim().max(2000).optional()
});

export const typingQuestionSchema = z.object({
	id: z.string().trim().min(1).max(64).optional(),
	type: z.literal('typing'),
	prompt: z.string().trim().min(1).max(500).default('Type the passage accurately as fast as you can.'),
	passage: z.string().trim().min(10).max(2000),
	points: z.number().int().positive().max(1000).default(5),
	timeLimitSeconds: z.number().int().positive().max(600).optional(),
	explanation: z.string().trim().max(2000).optional()
});

export const codingTestCaseSchema = z.object({
	input: z.string().max(1000),
	expected: z.string().max(1000)
});

export const codingQuestionSchema = z.object({
	id: z.string().trim().min(1).max(64).optional(),
	type: z.literal('coding'),
	prompt: z.string().trim().min(1).max(2000),
	language: z.literal('javascript').default('javascript'),
	functionName: z.string().trim().min(1).max(64).default('solve'),
	starterCode: z.string().max(4000).default('function solve(input) {\n  return input;\n}'),
	testCases: z.array(codingTestCaseSchema).min(1).max(15),
	points: z.number().int().positive().max(1000).default(5),
	timeLimitSeconds: z.number().int().positive().max(600).optional(),
	explanation: z.string().trim().max(2000).optional()
});

export const questionInputSchema = z.union([shortAnswerQuestionSchema, typingQuestionSchema, codingQuestionSchema, mcqQuestionSchema]);

export const assessmentUploadSchema = z.object({
	schemaVersion: z.literal(1).default(1),
	mode: z.enum(['classic', 'competitive', 'race']).default('classic'),
	title: z.string().trim().min(1).max(140),
	description: z.string().trim().max(1000).optional(),
	timeLimitMinutes: z.number().int().positive().max(480).optional(),
	questions: z.array(questionInputSchema).min(1).max(200)
});

export interface McqQuestion {
	id: string;
	type: 'mcq';
	prompt: string;
	options: string[];
	correctIndex: number;
	points: number;
	timeLimitSeconds: number | null;
	explanation: string | null;
}

export interface ShortAnswerQuestion {
	id: string;
	type: 'short_answer';
	prompt: string;
	acceptedAnswers: string[];
	points: number;
	timeLimitSeconds: number | null;
	explanation: string | null;
}

export interface TypingQuestion {
	id: string;
	type: 'typing';
	prompt: string;
	passage: string;
	points: number;
	timeLimitSeconds: number | null;
	explanation: string | null;
}

export interface CodingTestCase {
	input: string;
	expected: string;
}

export interface CodingQuestion {
	id: string;
	type: 'coding';
	prompt: string;
	language: 'javascript';
	functionName: string;
	starterCode: string;
	testCases: CodingTestCase[];
	points: number;
	timeLimitSeconds: number | null;
	explanation: string | null;
}

export type AssessmentQuestion = McqQuestion | ShortAnswerQuestion | TypingQuestion | CodingQuestion;

export type ParticipantQuestion =
	| { id: string; type: 'mcq'; prompt: string; options: string[]; points: number; timeLimitSeconds: number | null }
	| { id: string; type: 'short_answer'; prompt: string; points: number; timeLimitSeconds: number | null }
	| { id: string; type: 'typing'; prompt: string; passage: string; points: number; timeLimitSeconds: number | null }
	| {
			id: string;
			type: 'coding';
			prompt: string;
			language: 'javascript';
			functionName: string;
			starterCode: string;
			sampleInput: string;
			sampleExpected: string;
			points: number;
			timeLimitSeconds: number | null;
	  };

function normalizeQuestion(item: z.infer<typeof questionInputSchema>, index: number): AssessmentQuestion {
	const id = item.id ?? `q-${index + 1}`;
	const base = {
		id,
		prompt: item.prompt,
		points: item.points,
		timeLimitSeconds: item.timeLimitSeconds ?? null,
		explanation: item.explanation ?? null
	};

	if (item.type === 'short_answer') {
		return { ...base, type: 'short_answer', acceptedAnswers: item.acceptedAnswers };
	}
	if (item.type === 'typing') {
		return { ...base, type: 'typing', passage: item.passage };
	}
	if (item.type === 'coding') {
		return {
			...base,
			type: 'coding',
			language: item.language,
			functionName: item.functionName,
			starterCode: item.starterCode,
			testCases: item.testCases
		};
	}
	return { ...base, type: 'mcq', options: item.options, correctIndex: item.correctIndex };
}

export function normalizeAssessmentUpload(raw: unknown, forcedMode?: AssessmentMode) {
	const parsed = assessmentUploadSchema.parse(raw);
	return {
		mode: forcedMode ?? parsed.mode,
		title: parsed.title,
		description: parsed.description ?? null,
		timeLimitMinutes: parsed.timeLimitMinutes ?? null,
		questions: parsed.questions.map((item, idx) => normalizeQuestion(item, idx))
	};
}

export function toParticipantQuestion(q: AssessmentQuestion): ParticipantQuestion {
	if (q.type === 'short_answer') {
		return { id: q.id, type: 'short_answer', prompt: q.prompt, points: q.points, timeLimitSeconds: q.timeLimitSeconds };
	}
	if (q.type === 'typing') {
		return {
			id: q.id,
			type: 'typing',
			prompt: q.prompt,
			passage: q.passage,
			points: q.points,
			timeLimitSeconds: q.timeLimitSeconds
		};
	}
	if (q.type === 'coding') {
		const sample = q.testCases[0];
		return {
			id: q.id,
			type: 'coding',
			prompt: q.prompt,
			language: q.language,
			functionName: q.functionName,
			starterCode: q.starterCode,
			sampleInput: sample?.input ?? '',
			sampleExpected: sample?.expected ?? '',
			points: q.points,
			timeLimitSeconds: q.timeLimitSeconds
		};
	}
	return {
		id: q.id,
		type: 'mcq',
		prompt: q.prompt,
		options: q.options,
		points: q.points,
		timeLimitSeconds: q.timeLimitSeconds
	};
}

export function toParticipantQuestions(questions: AssessmentQuestion[]): ParticipantQuestion[] {
	return questions.map((item) => toParticipantQuestion(item));
}
