import vm from 'node:vm';

import { z } from 'zod';

import type { AssessmentQuestion, CodingQuestion, McqQuestion, ShortAnswerQuestion, TypingQuestion } from './questions.ts';

export type AnswerValue = number | string;

export const answerValueSchema = z.union([z.number().int().nonnegative(), z.string().max(8000)]);

export const submitAnswersSchema = z.object({
	answers: z.record(z.string(), answerValueSchema),
	tabSwitchCount: z.number().int().nonnegative().max(1000).default(0)
});

export interface GradedQuestionResult {
	id: string;
	type: AssessmentQuestion['type'];
	prompt: string;
	options?: string[];
	selectedAnswer: AnswerValue | null;
	correctSummary: string;
	correctIndex?: number;
	isCorrect: boolean;
	points: number;
	earnedPoints: number;
	feedback: string | null;
	explanation: string | null;
}

function gradeMcq(q: McqQuestion, raw: AnswerValue | undefined): GradedQuestionResult {
	const idx = typeof raw === 'number' && raw >= 0 && raw < q.options.length ? raw : null;
	const isCorrect = idx === q.correctIndex;
	return {
		id: q.id,
		type: 'mcq',
		prompt: q.prompt,
		options: q.options,
		selectedAnswer: idx,
		correctSummary: q.options[q.correctIndex] ?? '',
		correctIndex: q.correctIndex,
		isCorrect,
		points: q.points,
		earnedPoints: isCorrect ? q.points : 0,
		feedback: null,
		explanation: q.explanation
	};
}

function gradeShortAnswer(q: ShortAnswerQuestion, raw: AnswerValue | undefined): GradedQuestionResult {
	const text = typeof raw === 'string' ? raw.trim() : '';
	const normalized = text.toLowerCase();
	const isCorrect = normalized.length > 0 && q.acceptedAnswers.some((ans) => ans.trim().toLowerCase() === normalized);

	return {
		id: q.id,
		type: 'short_answer',
		prompt: q.prompt,
		selectedAnswer: text || null,
		correctSummary: q.acceptedAnswers.join(' / '),
		isCorrect,
		points: q.points,
		earnedPoints: isCorrect ? q.points : 0,
		feedback: null,
		explanation: q.explanation
	};
}

function gradeTyping(q: TypingQuestion, raw: AnswerValue | undefined): GradedQuestionResult {
	const typed = typeof raw === 'string' ? raw : '';
	const target = q.passage;
	let matches = 0;
	for (let i = 0; i < Math.min(typed.length, target.length); i += 1) {
		if (typed[i] === target[i]) matches += 1;
	}
	const denominator = Math.max(target.length, typed.length, 1);
	const accuracy = Math.round((matches / denominator) * 100);
	const earnedPoints = Math.round((accuracy / 100) * q.points);
	const isCorrect = accuracy >= 90;

	return {
		id: q.id,
		type: 'typing',
		prompt: q.prompt,
		selectedAnswer: typed || null,
		correctSummary: target,
		isCorrect,
		points: q.points,
		earnedPoints,
		feedback: `Typing accuracy: ${accuracy}%`,
		explanation: q.explanation
	};
}

function runCodingTestCase(code: string, functionName: string, input: string): string {
	const context = vm.createContext(Object.create(null) as Record<string, unknown>);
	const script = new vm.Script(`${code}\n;String(${functionName}(${JSON.stringify(input)}));`);
	const result: unknown = script.runInContext(context, { timeout: 250 });
	return typeof result === 'string' ? result.trim() : String(result);
}

function gradeCoding(q: CodingQuestion, raw: AnswerValue | undefined): GradedQuestionResult {
	const code = typeof raw === 'string' ? raw : '';
	if (!code.trim()) {
		return {
			id: q.id,
			type: 'coding',
			prompt: q.prompt,
			selectedAnswer: null,
			correctSummary: `${q.testCases.length} test case(s)`,
			isCorrect: false,
			points: q.points,
			earnedPoints: 0,
			feedback: 'No code submitted',
			explanation: q.explanation
		};
	}

	let passed = 0;
	let runtimeError: string | null = null;
	for (const testCase of q.testCases) {
		try {
			const actual = runCodingTestCase(code, q.functionName, testCase.input);
			if (actual === testCase.expected.trim()) passed += 1;
		} catch (error) {
			runtimeError = error instanceof Error ? error.message : 'Execution error';
			break;
		}
	}

	const total = q.testCases.length;
	const isCorrect = passed === total && runtimeError === null;
	const earnedPoints = runtimeError ? 0 : Math.round((passed / total) * q.points);
	const feedback = runtimeError ? `Runtime error: ${runtimeError}` : `Passed ${passed} / ${total} test cases`;

	return {
		id: q.id,
		type: 'coding',
		prompt: q.prompt,
		selectedAnswer: code,
		correctSummary: `${total} / ${total} test cases`,
		isCorrect,
		points: q.points,
		earnedPoints,
		feedback,
		explanation: q.explanation
	};
}

export function gradeQuestion(question: AssessmentQuestion, raw: AnswerValue | undefined): GradedQuestionResult {
	if (question.type === 'short_answer') return gradeShortAnswer(question, raw);
	if (question.type === 'typing') return gradeTyping(question, raw);
	if (question.type === 'coding') return gradeCoding(question, raw);
	return gradeMcq(question, raw);
}

export function gradeSubmission(questions: AssessmentQuestion[], answers: Record<string, AnswerValue>) {
	let score = 0;
	let maxScore = 0;
	const results = questions.map((question) => {
		maxScore += question.points;
		const graded = gradeQuestion(question, answers[question.id]);
		score += graded.earnedPoints;
		return graded;
	});
	return { score, maxScore, results };
}

export function computeLiveBonus(baseEarned: number, isCorrect: boolean, elapsedMs: number, limitSeconds: number, streak: number): number {
	if (!isCorrect || baseEarned <= 0) return 0;
	const limitMs = Math.max(limitSeconds * 1000, 5000);
	const speedRatio = Math.max(0, Math.min(1, 1 - elapsedMs / limitMs));
	const speedBonus = Math.round(baseEarned * 100 * (0.5 + 0.5 * speedRatio));
	const streakBonus = Math.min(streak, 5) * 25;
	return speedBonus + streakBonus;
}
