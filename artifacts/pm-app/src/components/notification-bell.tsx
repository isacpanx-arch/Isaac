import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  useListNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@workspace/api-client-react";
import { useCurrentUser } from "@/contexts/user-context";
import { useQueryClient } from "@tanstack/react-query";
import { getListNotificationsQueryKey } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";

const TYPE_COLORS: Record<string, string> = {
  task_assigned: "bg-blue-500",
  task_created: "bg-green-500",
  status_changed: "bg-amber-500",
  info: "bg-slate-400",
};

export function NotificationBell() {
  const { currentUser } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const { data: notifications = [] } = useListNotifications(
    { memberId: currentUser?.id ?? 0 },
    { query: { enabled: !!currentUser, refetchInterval: 15000 } },
  );

  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead } = useMarkAllNotificationsRead();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const invalidate = () => {
    if (currentUser) {
      qc.invalidateQueries({ queryKey: getListNotificationsQueryKey({ memberId: currentUser.id }) });
    }
  };

  const handleMarkRead = (id: number) => {
    markRead({ id }, { onSuccess: invalidate });
  };

  const handleMarkAll = () => {
    if (!currentUser) return;
    markAllRead({ data: { memberId: currentUser.id } }, { onSuccess: invalidate });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white font-bold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h4 className="text-sm font-semibold">Notifications</h4>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" className="text-xs h-7" onClick={handleMarkAll}>
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center text-sm text-muted-foreground gap-2">
              <Bell className="w-8 h-8 opacity-30" />
              <p>No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => !n.isRead && handleMarkRead(n.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors block",
                    !n.isRead && "bg-muted/20",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-1.5 shrink-0 h-2 w-2 rounded-full",
                        TYPE_COLORS[n.type] ?? "bg-slate-400",
                        n.isRead && "opacity-30",
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm font-medium leading-snug", n.isRead && "text-muted-foreground")}>
                        {n.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{n.body}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    {!n.isRead && <Badge variant="secondary" className="text-[10px] shrink-0 px-1 py-0">New</Badge>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
