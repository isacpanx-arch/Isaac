import { useState } from "react";
import { Layout } from "@/components/layout";
import { useRoute } from "wouter";
import {
  useGetProject, useGetProjectProgress, useListTasks, useUpdateTask, useCreateTask, useListMembers,
  useGetRecentActivity,
  useGetProjectSubscribers, useSubscribeToProject, useUnsubscribeFromProject,
  getGetProjectQueryKey, getGetProjectProgressQueryKey, getListTasksQueryKey,
  getGetRecentActivityQueryKey, getGetProjectSubscribersQueryKey,
} from "@workspace/api-client-react";
import { useCurrentUser } from "@/contexts/user-context";
import { useQueryClient } from "@tanstack/react-query";
import {
  DndContext, DragEndEvent, DragOverlay, DragStartEvent,
  PointerSensor, useSensor, useSensors, closestCorners,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { TaskPriorityBadge, TaskStatusBadge, ProjectStatusBadge } from "@/components/badges";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow } from "date-fns";
import {
  Plus, List, Columns, Calendar, User, GripVertical, ChevronLeft,
  Activity, ArrowRight, Tag, UserCheck, Pencil, CheckCircle2, FileText, Bell, BellOff,
} from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

type TaskStatus = "todo" | "in_progress" | "review" | "done";
type TaskPriority = "low" | "medium" | "high" | "urgent";

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: "todo",        label: "To Do",       color: "border-t-slate-400"  },
  { id: "in_progress", label: "In Progress", color: "border-t-blue-500"   },
  { id: "review",      label: "In Review",   color: "border-t-purple-500" },
  { id: "done",        label: "Done",        color: "border-t-green-500"  },
];

const STATUS_LABELS: Record<string, string> = {
  todo: "To Do", in_progress: "In Progress", review: "In Review", done: "Done",
};
const PRIORITY_LABELS: Record<string, string> = {
  low: "Low", medium: "Medium", high: "High", urgent: "Urgent",
};

function activityMeta(action: string, oldValue: string | null, newValue: string | null) {
  switch (action) {
    case "created":
      return {
        icon: <FileText className="w-3.5 h-3.5 text-blue-500" />,
        bg: "bg-blue-50 dark:bg-blue-950/30",
        label: (
          <span>Task <strong className="text-foreground">{newValue}</strong> was created</span>
        ),
      };
    case "status_changed":
      return {
        icon: <ArrowRight className="w-3.5 h-3.5 text-purple-500" />,
        bg: "bg-purple-50 dark:bg-purple-950/30",
        label: (
          <span>
            Status moved from <strong>{STATUS_LABELS[oldValue ?? ""] ?? oldValue}</strong>{" "}
            → <strong className="text-foreground">{STATUS_LABELS[newValue ?? ""] ?? newValue}</strong>
          </span>
        ),
      };
    case "priority_changed":
      return {
        icon: <Tag className="w-3.5 h-3.5 text-orange-500" />,
        bg: "bg-orange-50 dark:bg-orange-950/30",
        label: (
          <span>
            Priority changed from <strong>{PRIORITY_LABELS[oldValue ?? ""] ?? oldValue}</strong>{" "}
            → <strong className="text-foreground">{PRIORITY_LABELS[newValue ?? ""] ?? newValue}</strong>
          </span>
        ),
      };
    case "assignee_changed":
      return {
        icon: <UserCheck className="w-3.5 h-3.5 text-green-500" />,
        bg: "bg-green-50 dark:bg-green-950/30",
        label: <span>Assignee was updated</span>,
      };
    case "renamed":
      return {
        icon: <Pencil className="w-3.5 h-3.5 text-yellow-500" />,
        bg: "bg-yellow-50 dark:bg-yellow-950/30",
        label: (
          <span>
            Renamed to <strong className="text-foreground">{newValue}</strong>
          </span>
        ),
      };
    default:
      return {
        icon: <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground" />,
        bg: "bg-muted/40",
        label: <span className="capitalize">{action.replace(/_/g, " ")}</span>,
      };
  }
}

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const id = Number(params?.id);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: project, isLoading: loadingProject } = useGetProject(id, {
    query: { enabled: !!id, queryKey: getGetProjectQueryKey(id) },
  });
  const { data: progress } = useGetProjectProgress(id, {
    query: { enabled: !!id, queryKey: getGetProjectProgressQueryKey(id) },
  });
  const { data: tasks, isLoading: loadingTasks } = useListTasks(
    { projectId: id },
    { query: { queryKey: getListTasksQueryKey({ projectId: id }) } },
  );
  const { data: members } = useListMembers({ query: { queryKey: ["/api/members"] } });

  const activityParams = { projectId: id, limit: 30 };
  const { data: activity, isLoading: loadingActivity } = useGetRecentActivity(activityParams, {
    query: {
      enabled: !!id,
      queryKey: getGetRecentActivityQueryKey(activityParams),
      refetchInterval: 10000,
    },
  });

  const { currentUser } = useCurrentUser();

  const { data: subscriberIds = [], refetch: refetchSubscribers } = useGetProjectSubscribers(id, {
    query: { enabled: !!id, queryKey: getGetProjectSubscribersQueryKey(id) },
  });
  const subscribeToProject = useSubscribeToProject();
  const unsubscribeFromProject = useUnsubscribeFromProject();

  const isSubscribed = !!currentUser && subscriberIds.includes(currentUser.id);

  function handleToggleSubscribe() {
    if (!currentUser) return;
    if (isSubscribed) {
      unsubscribeFromProject.mutate(
        { id, data: { memberId: currentUser.id } },
        { onSuccess: () => { refetchSubscribers(); toast({ title: "Unsubscribed from project" }); } },
      );
    } else {
      subscribeToProject.mutate(
        { id, data: { memberId: currentUser.id } },
        { onSuccess: () => { refetchSubscribers(); toast({ title: "Subscribed to project", description: "You'll receive notifications for this project." }); } },
      );
    }
  }

  const updateTask = useUpdateTask();
  const createTask = useCreateTask();

  const [view, setView]           = useState<"board" | "list">("board");
  const [showActivity, setShowActivity] = useState(true);
  const [activeId, setActiveId]   = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", priority: "medium",
    deadline: "", assigneeId: "", status: "todo",
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragStart(e: DragStartEvent) { setActiveId(Number(e.active.id)); }

  function handleDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const taskId = Number(active.id);
    const newStatus = over.id as TaskStatus;
    if (!COLUMNS.find(c => c.id === newStatus)) return;
    const task = tasks?.find(t => t.id === taskId);
    if (!task || task.status === newStatus) return;
    updateTask.mutate(
      { id: taskId, data: { status: newStatus } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey({ projectId: id }) });
          qc.invalidateQueries({ queryKey: getGetProjectProgressQueryKey(id) });
          qc.invalidateQueries({ queryKey: getGetRecentActivityQueryKey(activityParams) });
        },
      },
    );
  }

  function handleCreate() {
    if (!form.title) return;
    createTask.mutate(
      {
        title: form.title,
        description: form.description || undefined,
        status: form.status as TaskStatus,
        priority: form.priority as TaskPriority,
        deadline: form.deadline || undefined,
        projectId: id,
        assigneeId: form.assigneeId ? Number(form.assigneeId) : undefined,
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey({ projectId: id }) });
          qc.invalidateQueries({ queryKey: getGetProjectProgressQueryKey(id) });
          qc.invalidateQueries({ queryKey: getGetRecentActivityQueryKey(activityParams) });
          setShowCreate(false);
          setForm({ title: "", description: "", priority: "medium", deadline: "", assigneeId: "", status: "todo" });
          toast({ title: "Task created" });
        },
      },
    );
  }

  const activeTask = activeId ? tasks?.find(t => t.id === activeId) : null;

  if (loadingProject) {
    return (
      <Layout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!project) {
    return (
      <Layout>
        <div className="text-center py-20">
          <p className="text-muted-foreground">Project not found.</p>
          <Link href="/projects"><Button variant="outline" className="mt-4">Back to Projects</Button></Link>
        </div>
      </Layout>
    );
  }

  const completionPct = progress?.completionPercentage ?? 0;

  return (
    <Layout>
      <div className="flex flex-col gap-5">

        {/* Header */}
        <div>
          <Link href="/projects" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3">
            <ChevronLeft className="w-4 h-4" /> All Projects
          </Link>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
                <ProjectStatusBadge status={project.status} />
              </div>
              {project.description && (
                <p className="text-muted-foreground mt-1 text-sm">{project.description}</p>
              )}
              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                {project.ownerName && (
                  <span className="flex items-center gap-1"><User className="w-3 h-3" /> {project.ownerName}</span>
                )}
                {project.deadline && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Due {format(new Date(project.deadline), "MMM d, yyyy")}
                  </span>
                )}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleToggleSubscribe}
                disabled={!currentUser}
                className={cn(isSubscribed && "border-primary text-primary")}
              >
                {isSubscribed ? <BellOff className="w-4 h-4 mr-1.5" /> : <Bell className="w-4 h-4 mr-1.5" />}
                {isSubscribed ? "Unsubscribe" : "Subscribe"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowActivity(v => !v)}
                className={cn(showActivity && "bg-muted")}
              >
                <Activity className="w-4 h-4 mr-1.5" />
                Activity
              </Button>
              <Button onClick={() => setShowCreate(true)} size="sm">
                <Plus className="w-4 h-4 mr-2" /> Add Task
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          {progress && (
            <div className="mt-4 p-4 bg-card border rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Overall Progress</span>
                <span className="text-sm font-bold">{completionPct}%</span>
              </div>
              <Progress value={completionPct} className="h-2" />
              <div className="grid grid-cols-4 gap-3 text-center">
                {[
                  { label: "To Do",       value: progress.todo,       color: "text-slate-500"  },
                  { label: "In Progress", value: progress.inProgress, color: "text-blue-600"   },
                  { label: "In Review",   value: progress.review,     color: "text-purple-600" },
                  { label: "Done",        value: progress.done,       color: "text-green-600"  },
                ].map(s => (
                  <div key={s.label}>
                    <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Main content area: board/list + optional activity panel */}
        <div className={cn("flex gap-5 items-start", showActivity && "lg:flex-row flex-col")}>

          {/* Left: Board / List */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex rounded-lg border overflow-hidden">
                <button
                  onClick={() => setView("board")}
                  className={cn("flex items-center gap-2 px-3 py-1.5 text-sm transition-colors",
                    view === "board" ? "bg-primary text-primary-foreground" : "hover:bg-muted/50")}
                >
                  <Columns className="w-4 h-4" /> Board
                </button>
                <button
                  onClick={() => setView("list")}
                  className={cn("flex items-center gap-2 px-3 py-1.5 text-sm transition-colors",
                    view === "list" ? "bg-primary text-primary-foreground" : "hover:bg-muted/50")}
                >
                  <List className="w-4 h-4" /> List
                </button>
              </div>
              <p className="text-sm text-muted-foreground">{tasks?.length ?? 0} tasks</p>
            </div>

            {/* Kanban Board */}
            {view === "board" && (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <div className={cn(
                  "grid gap-4 items-start",
                  showActivity
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4",
                )}>
                  {COLUMNS.map(col => {
                    const colTasks = tasks?.filter(t => t.status === col.id) ?? [];
                    return (
                      <div key={col.id} className={cn("bg-muted/30 rounded-xl border-t-4 p-3 min-h-[120px]", col.color)}>
                        <div className="flex items-center justify-between mb-3 px-1">
                          <h3 className="text-sm font-semibold">{col.label}</h3>
                          <span className="text-xs bg-muted rounded-full px-2 py-0.5">{colTasks.length}</span>
                        </div>
                        <SortableContext
                          items={colTasks.map(t => t.id)}
                          strategy={verticalListSortingStrategy}
                          id={col.id}
                        >
                          <div className="space-y-2 min-h-[60px]">
                            {colTasks.length === 0 ? (
                              <ColumnDropTarget id={col.id} />
                            ) : (
                              <>
                                {colTasks.map(task => (
                                  <KanbanCard key={task.id} task={task} isDragging={task.id === activeId} />
                                ))}
                                <ColumnDropTarget id={col.id} />
                              </>
                            )}
                          </div>
                        </SortableContext>
                      </div>
                    );
                  })}
                </div>
                <DragOverlay>
                  {activeTask && <KanbanCard task={activeTask} isDragging={false} isOverlay />}
                </DragOverlay>
              </DndContext>
            )}

            {/* List View */}
            {view === "list" && (
              <div className="space-y-2">
                {loadingTasks ? (
                  [1,2,3,4].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)
                ) : tasks?.length === 0 ? (
                  <div className="text-center py-12 border border-dashed rounded-xl text-muted-foreground text-sm">
                    No tasks yet. Add your first task.
                  </div>
                ) : (
                  tasks?.map(task => (
                    <div key={task.id} className="flex items-center gap-3 p-4 bg-card border rounded-lg hover:shadow-sm transition-shadow">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{task.title}</p>
                        {task.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{task.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                        {task.assigneeName && (
                          <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary" title={task.assigneeName}>
                            {task.assigneeName[0]}
                          </div>
                        )}
                        <TaskPriorityBadge priority={task.priority} />
                        <TaskStatusBadge status={task.status} />
                        {task.deadline && (
                          <span className={cn("text-xs", new Date(task.deadline) < new Date() && task.status !== "done" ? "text-destructive font-medium" : "text-muted-foreground")}>
                            {format(new Date(task.deadline), "MMM d")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right: Activity Feed */}
          {showActivity && (
            <div className="w-full lg:w-80 shrink-0 flex flex-col gap-3">
              <Card className="shadow-sm overflow-hidden">
                <CardHeader className="p-4 pb-3 border-b">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4 text-primary" />
                      Activity Feed
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">Live · 10s</span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="max-h-[calc(100vh-24rem)] overflow-y-auto">
                    {loadingActivity ? (
                      <div className="p-4 space-y-3">
                        {[1,2,3,4].map(i => (
                          <div key={i} className="flex gap-3">
                            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
                            <div className="flex-1 space-y-1.5">
                              <Skeleton className="h-3 w-full" />
                              <Skeleton className="h-3 w-3/4" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : !activity || activity.length === 0 ? (
                      <div className="p-8 text-center">
                        <Activity className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
                        <p className="text-sm text-muted-foreground">No activity yet.</p>
                        <p className="text-xs text-muted-foreground mt-1">Actions will appear here as you work.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-border/40">
                        {activity.map((item, idx) => {
                          const meta = activityMeta(item.action, item.oldValue ?? null, item.newValue ?? null);
                          const isFirst = idx === 0;
                          return (
                            <div
                              key={item.id}
                              className={cn(
                                "flex gap-3 p-3 transition-colors",
                                isFirst && "bg-primary/3",
                              )}
                            >
                              <div className={cn(
                                "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                                meta.bg,
                              )}>
                                {meta.icon}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  {meta.label}
                                </p>
                                <p className="text-[11px] font-medium text-foreground/70 mt-0.5 truncate">
                                  {item.taskTitle}
                                </p>
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Create Task Dialog */}
      <Dialog open={showCreate} onOpenChange={v => !v && setShowCreate(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Task to {project.name}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label>Title *</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title" />
            </div>
            <div className="grid gap-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="review">In Review</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Deadline</Label>
                <Input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
              </div>
              <div className="grid gap-1.5">
                <Label>Assignee</Label>
                <Select value={form.assigneeId} onValueChange={v => setForm(f => ({ ...f, assigneeId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    {members?.map(m => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.title || createTask.isPending}>
              {createTask.isPending ? "Creating..." : "Add Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function KanbanCard({ task, isDragging, isOverlay = false }: { task: any; isDragging: boolean; isOverlay?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={isOverlay ? undefined : style}
      className={cn(
        "bg-card border rounded-lg p-3 space-y-2 shadow-sm cursor-grab active:cursor-grabbing select-none",
        isOverlay && "rotate-2 shadow-lg opacity-95",
      )}
    >
      <div className="flex items-start gap-2">
        <div {...attributes} {...listeners} className="mt-0.5 text-muted-foreground/40 hover:text-muted-foreground shrink-0">
          <GripVertical className="w-3.5 h-3.5" />
        </div>
        <p className="text-sm font-medium leading-snug flex-1">{task.title}</p>
      </div>
      <div className="flex items-center justify-between gap-2 pl-5">
        <TaskPriorityBadge priority={task.priority} />
        <div className="flex items-center gap-2">
          {task.deadline && (
            <span className={cn("text-xs", new Date(task.deadline) < new Date() && task.status !== "done" ? "text-destructive" : "text-muted-foreground")}>
              {format(new Date(task.deadline), "MMM d")}
            </span>
          )}
          {task.assigneeName && (
            <div
              className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary"
              title={task.assigneeName}
            >
              {task.assigneeName[0]}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ColumnDropTarget({ id }: { id: string }) {
  const { setNodeRef, isOver } = useSortable({ id: `drop-${id}` });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-lg transition-all duration-150",
        isOver ? "h-14 border-2 border-dashed border-primary/50 bg-primary/5" : "h-2",
      )}
    />
  );
}
