import { Layout } from "@/components/layout";
import { useGetDashboardSummary, useGetRecentActivity, useGetOverdueTasks } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, FolderKanban, ListTodo } from "lucide-react";
import { Link } from "wouter";
import { TaskStatusBadge, TaskPriorityBadge, InitialsAvatar } from "@/components/badges";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: ["/api/dashboard/summary"] } });
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity({ limit: 5 }, { query: { queryKey: ["/api/dashboard/activity"] } });
  const { data: overdue, isLoading: isLoadingOverdue } = useGetOverdueTasks({ query: { queryKey: ["/api/dashboard/overdue"] } });

  return (
    <Layout>
      <div className="flex flex-col gap-8 pb-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Here's what's happening in your workspace today.</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Projects" 
            value={summary?.totalProjects} 
            icon={FolderKanban} 
            loading={isLoadingSummary} 
            subtitle={`${summary?.activeProjects || 0} active`}
          />
          <StatCard 
            title="Total Tasks" 
            value={summary?.totalTasks} 
            icon={ListTodo} 
            loading={isLoadingSummary} 
            subtitle={`${summary?.doneTasks || 0} completed`}
          />
          <StatCard 
            title="Overdue Tasks" 
            value={summary?.overdueTasks} 
            icon={Clock} 
            loading={isLoadingSummary} 
            className={summary?.overdueTasks && summary.overdueTasks > 0 ? "text-destructive" : ""}
          />
          <StatCard 
            title="Completion Rate" 
            value={summary?.totalTasks ? Math.round((summary.doneTasks / summary.totalTasks) * 100) + "%" : "0%"} 
            icon={CheckCircle2} 
            loading={isLoadingSummary} 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Overdue Tasks */}
          <Card className="col-span-1 lg:col-span-2 shadow-sm">
            <CardHeader>
              <CardTitle>Overdue Tasks</CardTitle>
              <CardDescription>Tasks that need immediate attention.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingOverdue ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : overdue?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-lg border border-dashed">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-3 text-green-500 opacity-50" />
                  <p>All caught up! No overdue tasks.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {overdue?.slice(0, 5).map(task => (
                    <div key={task.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <div className="flex flex-col gap-1 min-w-0">
                        <Link href={`/projects/${task.projectId}`} className="font-medium hover:underline truncate">
                          {task.title}
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="truncate">{task.projectName}</span>
                          <span>•</span>
                          <span className="text-destructive font-medium">Due {format(new Date(task.deadline!), 'MMM d')}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <TaskStatusBadge status={task.status} />
                        <TaskPriorityBadge priority={task.priority} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates across projects.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : activity?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No recent activity found.
                </div>
              ) : (
                <div className="space-y-6">
                  {activity?.map(item => (
                    <div key={item.id} className="flex gap-3">
                      <div className="shrink-0 mt-0.5">
                        <InitialsAvatar name={item.memberName || "Unknown"} />
                      </div>
                      <div className="flex flex-col gap-1 min-w-0">
                        <p className="text-sm text-foreground">
                          <span className="font-medium">{item.memberName}</span>{" "}
                          <span className="text-muted-foreground">{getActionText(item.action)}</span>{" "}
                          <span className="font-medium truncate inline-block max-w-[150px] align-bottom">{item.taskTitle}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(item.createdAt), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, icon: Icon, loading, subtitle, className = "" }: any) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <h2 className={`text-3xl font-bold tracking-tight ${className}`}>{value ?? 0}</h2>
          )}
        </div>
        {subtitle && !loading && (
          <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

function getActionText(action: string) {
  switch (action) {
    case "created": return "created task";
    case "updated_status": return "updated status on";
    case "updated_priority": return "updated priority on";
    case "assigned": return "assigned";
    default: return "updated";
  }
}
