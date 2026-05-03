import React from "react";
import { Badge } from "@/components/ui/badge";
import { ProjectStatus, TaskStatus, TaskPriority } from "@workspace/api-client-react";

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const map: Record<ProjectStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    active: { label: "Active", variant: "default" },
    completed: { label: "Completed", variant: "secondary" },
    on_hold: { label: "On Hold", variant: "outline" },
    archived: { label: "Archived", variant: "outline" }
  };
  const config = map[status] || { label: status, variant: "outline" };
  
  return (
    <Badge variant={config.variant} className={status === 'active' ? 'bg-primary text-primary-foreground' : ''}>
      {config.label}
    </Badge>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const map: Record<TaskStatus, { label: string; className: string }> = {
    todo: { label: "To Do", className: "bg-muted text-muted-foreground" },
    in_progress: { label: "In Progress", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    review: { label: "In Review", className: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
    done: { label: "Done", className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" }
  };
  const config = map[status] || { label: status, className: "bg-muted" };

  return (
    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${config.className}`}>
      {config.label}
    </span>
  );
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const map: Record<TaskPriority, { label: string; className: string }> = {
    low: { label: "Low", className: "text-muted-foreground" },
    medium: { label: "Medium", className: "text-blue-600 dark:text-blue-400" },
    high: { label: "High", className: "text-orange-600 dark:text-orange-400" },
    urgent: { label: "Urgent", className: "text-red-600 dark:text-red-400 font-semibold" }
  };
  const config = map[priority] || { label: priority, className: "" };

  return (
    <span className={`text-xs ${config.className}`}>
      {config.label}
    </span>
  );
}

export function InitialsAvatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
    
  return (
    <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold border border-primary/20">
      {initials}
    </div>
  );
}
