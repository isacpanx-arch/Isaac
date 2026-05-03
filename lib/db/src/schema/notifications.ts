import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { membersTable } from "./members";
import { projectsTable } from "./projects";
import { tasksTable } from "./tasks";

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull().references(() => membersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull().default("info"),
  isRead: boolean("is_read").notNull().default(false),
  relatedProjectId: integer("related_project_id").references(() => projectsTable.id, { onDelete: "cascade" }),
  relatedTaskId: integer("related_task_id").references(() => tasksTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Notification = typeof notificationsTable.$inferSelect;
