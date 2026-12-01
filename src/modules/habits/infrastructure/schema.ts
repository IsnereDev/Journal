import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/modules/identity/infrastructure/auth-schema";
import { auditColumns, primaryId } from "@/shared/db/columns";

export const habitEntrySource = pgEnum("habit_entry_source", [
  "manual",
  "language",
]);

export const habit = pgTable(
  "habit",
  {
    id: primaryId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    icon: text("icon"),
    color: text("color"),
    position: integer("position").notNull().default(0),
    ...auditColumns,
  },
  (table) => [
    index("habit_user_idx").on(table.userId),
    check("habit_name_not_blank", sql`length(trim(${table.name})) > 0`),
  ],
);

export const habitActivePeriod = pgTable(
  "habit_active_period",
  {
    id: primaryId(),
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habit.id, { onDelete: "cascade" }),
    startedOn: date("started_on", { mode: "string" }).notNull(),
    archivedOn: date("archived_on", { mode: "string" }),
    ...auditColumns,
  },
  (table) => [
    index("habit_active_period_habit_idx").on(table.habitId, table.startedOn),
    check(
      "habit_active_period_order",
      sql`${table.archivedOn} is null or ${table.archivedOn} >= ${table.startedOn}`,
    ),
  ],
);

export const habitSchedule = pgTable(
  "habit_schedule",
  {
    id: primaryId(),
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habit.id, { onDelete: "cascade" }),
    weekdays: smallint("weekdays").array().notNull(),
    effectiveFrom: date("effective_from", { mode: "string" }).notNull(),
    replacedOn: date("replaced_on", { mode: "string" }),
    ...auditColumns,
  },
  (table) => [
    index("habit_schedule_habit_idx").on(table.habitId, table.effectiveFrom),
    check(
      "habit_schedule_weekdays_valid",
      sql`cardinality(${table.weekdays}) between 1 and 7 and ${table.weekdays} <@ array[1,2,3,4,5,6,7]::smallint[]`,
    ),
    check(
      "habit_schedule_order",
      sql`${table.replacedOn} is null or ${table.replacedOn} >= ${table.effectiveFrom}`,
    ),
  ],
);

export const habitEntry = pgTable(
  "habit_entry",
  {
    habitId: uuid("habit_id")
      .notNull()
      .references(() => habit.id, { onDelete: "cascade" }),
    entryDate: date("entry_date", { mode: "string" }).notNull(),
    source: habitEntrySource("source").notNull().default("manual"),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.habitId, table.entryDate] })],
);
