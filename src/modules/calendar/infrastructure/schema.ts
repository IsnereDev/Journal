import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/modules/identity/infrastructure/auth-schema";
import { auditColumns, primaryId } from "@/shared/db/columns";
import { ACTIVITY_COLORS, CALENDAR_KINDS } from "../domain/activity-style";

export const activityImportance = pgEnum("activity_importance", [
  "important",
  "normal",
  "low",
]);

export const activityCalendar = pgEnum("activity_calendar", CALENDAR_KINDS);

export const activityColor = pgEnum("activity_color", ACTIVITY_COLORS);

export const activitySeries = pgTable(
  "activity_series",
  {
    id: primaryId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    calendar: activityCalendar("calendar").notNull().default("personal"),
    title: text("title").notNull(),
    icon: text("icon"),
    color: activityColor("color"),
    notes: text("notes"),
    importance: activityImportance("importance"),
    startTime: time("start_time"),
    endTime: time("end_time"),
    rrule: text("rrule").notNull(),
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    endsOn: date("ends_on", { mode: "string" }),
    previousSeriesId: uuid("previous_series_id").references(
      (): AnyPgColumn => activitySeries.id,
      { onDelete: "set null" },
    ),
    ...auditColumns,
  },
  (table) => [
    index("activity_series_user_idx").on(
      table.userId,
      table.calendar,
      table.startsOn,
    ),
    check(
      "activity_series_title_not_blank",
      sql`length(trim(${table.title})) > 0`,
    ),
    check(
      "activity_series_time_order",
      sql`${table.endTime} is null or (${table.startTime} is not null and ${table.endTime} > ${table.startTime})`,
    ),
  ],
);

export const activitySeriesSubtask = pgTable(
  "activity_series_subtask",
  {
    id: primaryId(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => activitySeries.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull().default(0),
    ...auditColumns,
  },
  (table) => [index("activity_series_subtask_series_idx").on(table.seriesId)],
);

export const activityColumn = pgTable(
  "activity_column",
  {
    id: primaryId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    calendar: activityCalendar("calendar").notNull(),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
    ...auditColumns,
  },
  (table) => [
    index("activity_column_user_idx").on(table.userId, table.calendar),
    check(
      "activity_column_name_not_blank",
      sql`length(trim(${table.name})) > 0`,
    ),
  ],
);

export const activity = pgTable(
  "activity",
  {
    id: primaryId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    calendar: activityCalendar("calendar").notNull().default("personal"),
    title: text("title").notNull(),
    icon: text("icon"),
    color: activityColor("color"),
    notes: text("notes"),
    importance: activityImportance("importance"),
    scheduledDate: date("scheduled_date", { mode: "string" }),
    startTime: time("start_time"),
    endTime: time("end_time"),
    position: integer("position"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    seriesId: uuid("series_id").references(() => activitySeries.id, {
      onDelete: "cascade",
    }),
    occurrenceDate: date("occurrence_date", { mode: "string" }),
    cancelled: boolean("cancelled").notNull().default(false),
    columnId: uuid("column_id").references(() => activityColumn.id, {
      onDelete: "set null",
    }),
    ...auditColumns,
  },
  (table) => [
    index("activity_user_date_idx").on(
      table.userId,
      table.calendar,
      table.scheduledDate,
    ),
    index("activity_overdue_idx")
      .on(table.userId, table.calendar, table.scheduledDate)
      .where(sql`${table.completedAt} is null and ${table.seriesId} is null`),
    unique("activity_series_occurrence_unique").on(
      table.seriesId,
      table.occurrenceDate,
    ),
    check("activity_title_not_blank", sql`length(trim(${table.title})) > 0`),
    check(
      "activity_occurrence_consistent",
      sql`(${table.seriesId} is null) = (${table.occurrenceDate} is null)`,
    ),
    check(
      "activity_time_order",
      sql`${table.endTime} is null or (${table.startTime} is not null and ${table.endTime} > ${table.startTime})`,
    ),
  ],
);

export const activitySubtask = pgTable(
  "activity_subtask",
  {
    id: primaryId(),
    activityId: uuid("activity_id")
      .notNull()
      .references(() => activity.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...auditColumns,
  },
  (table) => [index("activity_subtask_activity_idx").on(table.activityId)],
);
