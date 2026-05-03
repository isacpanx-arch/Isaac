import { Layout } from "@/components/layout";
import { useListProjects } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ProjectStatusBadge } from "@/components/badges";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";

export default function Projects() {
  const { data: projects, isLoading } = useListProjects({}, { query: { queryKey: ["/api/projects"] } });

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="text-muted-foreground mt-1">Manage and track your team's initiatives.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
          </div>
        ) : projects?.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground border rounded-xl bg-card border-dashed">
            <p>No projects found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects?.map(project => {
              const progress = project.taskCount > 0 ? Math.round((project.completedTaskCount / project.taskCount) * 100) : 0;
              
              return (
                <Link key={project.id} href={`/projects/${project.id}`}>
                  <Card className="h-full hover:border-primary/50 transition-colors shadow-sm hover:shadow-md cursor-pointer group">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start gap-4">
                        <CardTitle className="text-lg font-semibold group-hover:text-primary transition-colors">
                          {project.name}
                        </CardTitle>
                        <ProjectStatusBadge status={project.status} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px]">
                        {project.description || "No description provided."}
                      </p>
                      
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-muted-foreground font-medium">
                          <span>Progress</span>
                          <span>{progress}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/50">
                        <div className="flex items-center gap-1.5">
                          <span>{project.taskCount} tasks</span>
                        </div>
                        {project.deadline && (
                          <div>Due {format(new Date(project.deadline), 'MMM d, yyyy')}</div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
