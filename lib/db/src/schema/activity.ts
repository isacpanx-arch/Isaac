import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { tasksTable } from "./tasks";
import { projectsTable } from "./projects";
import { membersTable } from "./members";

export const activityTable = pgTable("activity", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").notNull().references(() => tasksTable.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  memberId: integer("member_id").references(() => membersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Activity = typeof activityTable.$inferSelect;
