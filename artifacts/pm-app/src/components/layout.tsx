import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, FolderKanban, CheckSquare, Users, Settings,
  ShoppingBag, ShieldCheck, ChevronDown, WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/notification-bell";
import { useCurrentUser } from "@/contexts/user-context";
import { useListMembers } from "@workspace/api-client-react";
import { useOnline } from "@/hooks/use-online";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const online = useOnline();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {!online && <OfflineBanner />}
        <Header />
        <div className="flex-1 overflow-auto p-6 md:p-8">
          <div className="mx-auto max-w-6xl">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function OfflineBanner() {
  return (
    <div className="flex items-center gap-2 px-6 py-2 bg-amber-50 border-b border-amber-200 text-amber-800 text-sm shrink-0">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span className="font-medium">You're offline.</span>
      <span className="text-amber-700">Showing cached data — changes won't be saved until you reconnect.</span>
    </div>
  );
}

function Header() {
  return (
    <div className="h-14 border-b flex items-center justify-end px-6 gap-2 shrink-0">
      <NotificationBell />
      <UserSwitcher />
    </div>
  );
}

function UserSwitcher() {
  const { currentUser, setCurrentUser } = useCurrentUser();
  const { data: members = [] } = useListMembers();

  if (!currentUser) return null;

  const initials = currentUser.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50 transition-colors">
          <Avatar className="h-7 w-7">
            <AvatarImage src={currentUser.avatarUrl ?? undefined} />
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium leading-none">{currentUser.name}</p>
            <p className="text-[10px] text-muted-foreground">{currentUser.isAdmin ? "Admin" : currentUser.role}</p>
          </div>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Switch user</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {members.map((m) => {
          const mi = m.name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
          return (
            <DropdownMenuItem
              key={m.id}
              onClick={() =>
                setCurrentUser({
                  id: m.id,
                  name: m.name,
                  email: m.email,
                  role: m.role,
                  avatarUrl: m.avatarUrl,
                  isAdmin: (m as any).isAdmin ?? false,
                })
              }
              className={cn("gap-2", currentUser.id === m.id && "bg-muted")}
            >
              <Avatar className="h-6 w-6">
                <AvatarImage src={m.avatarUrl ?? undefined} />
                <AvatarFallback className="text-[10px]">{mi}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{m.name}</p>
                {(m as any).isAdmin && (
                  <p className="text-[10px] text-muted-foreground">Admin</p>
                )}
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Sidebar() {
  const [location] = useLocation();
  const { currentUser } = useCurrentUser();

  const navigation = [
    { name: "Store", href: "/shop", icon: ShoppingBag },
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Projects", href: "/projects", icon: FolderKanban },
    { name: "Tasks", href: "/tasks", icon: CheckSquare },
    { name: "Team", href: "/team", icon: Users },
  ];

  const adminNav = [
    { name: "Admin", href: "/admin", icon: ShieldCheck },
  ];

  const bottomNav = [
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const NavLink = ({ item }: { item: { name: string; href: string; icon: React.FC<any> } }) => {
    const isActive = location === item.href || location.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.name}
        href={item.href}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
          isActive
            ? "bg-sidebar-primary text-sidebar-primary-foreground"
            : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent",
        )}
      >
        <item.icon className="w-4 h-4" />
        {item.name}
      </Link>
    );
  };

  return (
    <div className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border text-sidebar-foreground">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
            O
          </div>
          Orbit Store
        </div>
      </div>

      <div className="flex-1 py-6 px-4 space-y-1 overflow-y-auto">
        <div className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-4 px-2">
          Store
        </div>
        {navigation.map((item) => <NavLink key={item.name} item={item} />)}

        {currentUser?.isAdmin && (
          <>
            <div className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mt-6 mb-2 px-2">
              Admin
            </div>
            {adminNav.map((item) => <NavLink key={item.name} item={item} />)}
          </>
        )}
      </div>

      <div className="p-4 border-t border-sidebar-border">
        {bottomNav.map((item) => <NavLink key={item.name} item={item} />)}
      </div>
    </div>
  );
}
