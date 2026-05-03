import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListMembers, useCreateMember, useUpdateMember, useDeleteMember, useListTasks,
  getListMembersQueryKey, getListTasksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { InitialsAvatar } from "@/components/badges";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit2, Trash2, Mail, Users } from "lucide-react";

export default function Team() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: members, isLoading } = useListMembers({ query: { queryKey: getListMembersQueryKey() } });
  const { data: tasks } = useListTasks({}, { query: { queryKey: getListTasksQueryKey({}) } });
  const createMember = useCreateMember();
  const updateMember = useUpdateMember();
  const deleteMember = useDeleteMember();

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "" });

  function resetForm() { setForm({ name: "", email: "", role: "" }); }

  function handleCreate() {
    createMember.mutate(
      { name: form.name, email: form.email, role: form.role },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListMembersQueryKey() });
          setShowCreate(false);
          resetForm();
          toast({ title: "Member added" });
        }
      }
    );
  }

  function handleUpdate() {
    if (!editing) return;
    updateMember.mutate(
      { id: editing, data: { name: form.name, email: form.email, role: form.role } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListMembersQueryKey() });
          setEditing(null);
          resetForm();
          toast({ title: "Member updated" });
        }
      }
    );
  }

  function handleDelete(id: number) {
    deleteMember.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMembersQueryKey() });
        toast({ title: "Member removed" });
      }
    });
  }

  function openEdit(m: NonNullable<typeof members>[number]) {
    setForm({ name: m.name, email: m.email, role: m.role });
    setEditing(m.id);
  }

  function getTaskCount(memberId: number) {
    return tasks?.filter(t => t.assigneeId === memberId && t.status !== "done").length ?? 0;
  }

  function getDoneCount(memberId: number) {
    return tasks?.filter(t => t.assigneeId === memberId && t.status === "done").length ?? 0;
  }

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Team</h1>
            <p className="text-muted-foreground mt-1">Manage your team members and their workload.</p>
          </div>
          <Button onClick={() => { resetForm(); setShowCreate(true); }} size="sm">
            <Plus className="w-4 h-4 mr-2" /> Add Member
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
          </div>
        ) : members?.length === 0 ? (
          <div className="text-center py-20 border border-dashed rounded-xl text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No team members yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {members?.map(member => {
              const active = getTaskCount(member.id);
              const done = getDoneCount(member.id);
              return (
                <Card key={member.id} className="shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-5 flex flex-col gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                        {member.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{member.name}</h3>
                        <p className="text-xs text-muted-foreground">{member.role}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <Mail className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground truncate">{member.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="text-center p-2 bg-muted/40 rounded-lg">
                        <p className="text-xl font-bold">{active}</p>
                        <p className="text-xs text-muted-foreground">Active Tasks</p>
                      </div>
                      <div className="text-center p-2 bg-green-50 dark:bg-green-950/20 rounded-lg">
                        <p className="text-xl font-bold text-green-600">{done}</p>
                        <p className="text-xs text-muted-foreground">Completed</p>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-1 border-t border-border/50">
                      <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => openEdit(member)}>
                        <Edit2 className="w-3 h-3 mr-1.5" /> Edit
                      </Button>
                      <Button variant="ghost" size="sm" className="px-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(member.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showCreate || editing !== null} onOpenChange={v => { if (!v) { setShowCreate(false); setEditing(null); resetForm(); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing ? "Edit Member" : "Add Team Member"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label>Full Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Jane Nakato" />
            </div>
            <div className="grid gap-1.5">
              <Label>Email *</Label>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@company.com" />
            </div>
            <div className="grid gap-1.5">
              <Label>Role *</Label>
              <Input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="e.g. Frontend Engineer" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowCreate(false); setEditing(null); resetForm(); }}>Cancel</Button>
            <Button
              onClick={editing ? handleUpdate : handleCreate}
              disabled={!form.name || !form.email || !form.role || createMember.isPending || updateMember.isPending}
            >
              {createMember.isPending || updateMember.isPending ? "Saving..." : editing ? "Update" : "Add Member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
