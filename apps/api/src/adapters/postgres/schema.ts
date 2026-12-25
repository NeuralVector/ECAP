import { sql } from 'drizzle-orm';
import { integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

import type { AssessmentMode, McqQuestion, SessionStatus } from '../../domain/assessment.ts';

export const assessments = pgTable('assessments', {
	id: uuid('id').defaultRandom().primaryKey(),
	hostUserId: text('host_user_id').notNull(),
	mode: text('mode').$type<AssessmentMode>().notNull(),
	title: text('title').notNull(),
	description: text('description'),
	timeLimitMinutes: integer('time_limit_minutes'),
	questions: jsonb('questions').$type<McqQuestion[]>().notNull(),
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
		startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
		endedAt: timestamp('ended_at', { withTimezone: true })
	},
	(table) => [
		uniqueIndex('sessions_active_join_code_idx')
			.on(table.joinCode)
			.where(sql`${table.status} = 'active'`)
	]
);
