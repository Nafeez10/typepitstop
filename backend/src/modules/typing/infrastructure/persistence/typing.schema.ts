import { desc, sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from '../../../auth/infrastructure/persistence/auth.schema';

export interface WpmTimelinePoint {
  second: number;
  wpm: number;
  rawWpm: number;
  errors: number;
}

export interface PersonalBestEntry {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  achievedAt: string;
}

export type PersonalBestsMap = Record<string, PersonalBestEntry>;

export const typingResults = pgTable(
  'typing_results',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    raceId: uuid('race_id'),
    mode: varchar('mode', { length: 16 }).notNull(),
    modeValue: integer('mode_value').notNull(),
    punctuation: boolean('punctuation').notNull().default(false),
    numbers: boolean('numbers').notNull().default(false),
    wpm: numeric('wpm', { precision: 6, scale: 2 }).notNull(),
    rawWpm: numeric('raw_wpm', { precision: 6, scale: 2 }).notNull(),
    accuracy: numeric('accuracy', { precision: 5, scale: 2 }).notNull(),
    consistency: numeric('consistency', { precision: 5, scale: 2 }).notNull(),
    charCorrect: integer('char_correct').notNull(),
    charIncorrect: integer('char_incorrect').notNull(),
    charExtra: integer('char_extra').notNull(),
    charMissed: integer('char_missed').notNull(),
    durationMs: integer('duration_ms').notNull(),
    wpmTimeline: jsonb('wpm_timeline').$type<WpmTimelinePoint[]>().notNull().default([]),
    isPersonalBest: boolean('is_personal_best').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('typing_results_user_created_idx').on(table.userId, desc(table.createdAt)),
    uniqueIndex('typing_results_race_user_uidx')
      .on(table.raceId, table.userId)
      .where(sql`${table.raceId} IS NOT NULL`),
    check(
      'typing_results_metrics_chk',
      sql`${table.wpm} >= 0 AND ${table.accuracy} >= 0 AND ${table.accuracy} <= 100 AND ${table.durationMs} > 0`,
    ),
  ],
);

export const userStatsSummary = pgTable('user_stats_summary', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  testsStarted: integer('tests_started').notNull().default(0),
  testsCompleted: integer('tests_completed').notNull().default(0),
  racesPlayed: integer('races_played').notNull().default(0),
  racesWon: integer('races_won').notNull().default(0),
  totalTimeTypingMs: bigint('total_time_typing_ms', { mode: 'number' }).notNull().default(0),
  avgWpm: numeric('avg_wpm', { precision: 6, scale: 2 }).notNull().default('0'),
  bestWpm: numeric('best_wpm', { precision: 6, scale: 2 }).notNull().default('0'),
  avgAccuracy: numeric('avg_accuracy', { precision: 5, scale: 2 }).notNull().default('0'),
  personalBests: jsonb('personal_bests').$type<PersonalBestsMap>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
