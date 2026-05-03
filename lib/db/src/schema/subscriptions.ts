import { pgTable, serial, timestamp, integer, unique } from "drizzle-orm/pg-core";
import { membersTable } from "./members";
import { projectsTable } from "./projects";

export const projectSubscriptionsTable = pgTable(
  "project_subscriptions",
  {
    id: serial("id").primaryKey(),
    memberId: integer("member_id").notNull().references(() => membersTable.id, { onDelete: "cascade" }),
    projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [unique("member_project_unique").on(t.memberId, t.projectId)],
);

export type ProjectSubscription = typeof projectSubscriptionsTable.$inferSelect;
