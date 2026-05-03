import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useListMembers } from "@workspace/api-client-react";

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
  isAdmin: boolean;
}

interface UserContextValue {
  currentUser: CurrentUser | null;
  setCurrentUser: (user: CurrentUser) => void;
  isLoading: boolean;
}

const UserContext = createContext<UserContextValue>({
  currentUser: null,
  setCurrentUser: () => {},
  isLoading: true,
});

const STORAGE_KEY = "orbit_current_user_id";

export function UserProvider({ children }: { children: ReactNode }) {
  const { data: members, isLoading } = useListMembers();
  const [currentUser, setCurrentUserState] = useState<CurrentUser | null>(null);

  useEffect(() => {
    if (!members || members.length === 0) return;
    const savedId = localStorage.getItem(STORAGE_KEY);
    const found = savedId ? members.find((m) => m.id === Number(savedId)) : members[0];
    const member = found ?? members[0];
    setCurrentUserState({
      id: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
      avatarUrl: member.avatarUrl,
      isAdmin: (member as any).isAdmin ?? false,
    });
  }, [members]);

  const setCurrentUser = (user: CurrentUser) => {
    setCurrentUserState(user);
    localStorage.setItem(STORAGE_KEY, String(user.id));
  };

  return (
    <UserContext.Provider value={{ currentUser, setCurrentUser, isLoading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useCurrentUser() {
  return useContext(UserContext);
}
