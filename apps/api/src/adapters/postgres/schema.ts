import { sql } from 'drizzle-orm';
import { integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import type { AnswerValue, AssessmentMode, AssessmentQuestion, SessionStatus } from '../../domain/assessment.ts';

export const assessments = pgTable('assessments', {
	id: uuid('id').defaultRandom().primaryKey(),
	hostUserId: text('host_user_id').notNull(),
	mode: text('mode').$type<AssessmentMode>().notNull(),
	title: text('title').notNull(),
	description: text('description'),
	timeLimitMinutes: integer('time_limit_minutes'),
	questions: jsonb('questions').$type<AssessmentQuestion[]>().notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const sessions = pgTable(
	'sessions',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		assessmentId: uuid('assessment_id')
			.notNull()
			.references(() => assessments.id, { onDelete: 'cascade' }),
		hostUserId: text('host_user_id').notNull(),
		mode: text('mode').$type<AssessmentMode>().notNull(),
		joinCode: varchar('join_code', { length: 12 }).notNull(),
		status: text('status').$type<SessionStatus>().notNull(),
		currentQuestionIndex: integer('current_question_index').default(0).notNull(),
		questionStartedAt: timestamp('question_started_at', { withTimezone: true }),
		startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
		endedAt: timestamp('ended_at', { withTimezone: true })
	},
	(table) => [
		uniqueIndex('sessions_active_join_code_idx')
			.on(table.joinCode)
			.where(sql`${table.status} IN ('lobby', 'active')`)
	]
);

export const sessionParticipants = pgTable(
	'session_participants',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		sessionId: uuid('session_id')
			.notNull()
			.references(() => sessions.id, { onDelete: 'cascade' }),
		userId: text('user_id').notNull(),
		displayName: text('display_name').notNull(),
		score: integer('score').default(0).notNull(),
		streak: integer('streak').default(0).notNull(),
		answeredCount: integer('answered_count').default(0).notNull(),
		answers: jsonb('answers').$type<Record<string, AnswerValue>>().default({}).notNull(),
		tabSwitchCount: integer('tab_switch_count').default(0).notNull(),
		joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
		finishedAt: timestamp('finished_at', { withTimezone: true })
	},
	(table) => [uniqueIndex('session_participants_unique_idx').on(table.sessionId, table.userId)]
);

export const submissions = pgTable(
	'submissions',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		sessionId: uuid('session_id')
			.notNull()
			.references(() => sessions.id, { onDelete: 'cascade' }),
		participantUserId: text('participant_user_id').notNull(),
		participantName: text('participant_name').default('Participant').notNull(),
		answers: jsonb('answers').$type<Record<string, AnswerValue>>().notNull(),
		score: integer('score').notNull(),
		maxScore: integer('max_score').notNull(),
		tabSwitchCount: integer('tab_switch_count').default(0).notNull(),
		submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [uniqueIndex('submissions_session_participant_idx').on(table.sessionId, table.participantUserId)]
);
