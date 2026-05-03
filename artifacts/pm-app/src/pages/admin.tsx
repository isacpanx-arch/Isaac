import { useEffect, useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { useGetAdminTransactions, useGetAdminStats } from "@workspace/api-client-react";
import { useCurrentUser } from "@/contexts/user-context";
import { ShieldAlert, TrendingUp, Users, Package, ArrowUpCircle, CheckCircle2, Activity, Lock, Eye } from "lucide-react";
import { format } from "date-fns";
import { Redirect } from "wouter";
import { useToast } from "@/hooks/use-toast";

const ADMIN_GATE_STORAGE_KEY = "orbit_admin_gate_unlocked";
const ADMIN_GATE_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD ?? "isac-admin-2026";

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-green-100 text-green-800",
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  failed: "bg-red-100 text-red-800",
};

export default function Admin() {
  const { currentUser, isLoading: userLoading } = useCurrentUser();
  const { toast } = useToast();
  const [gatePassword, setGatePassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState<"orders" | "withdrawals" | "activity">("orders");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNetwork, setWithdrawNetwork] = useState("mtn");
  const [withdrawMobile, setWithdrawMobile] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");

  const { data: transactions } = useGetAdminTransactions({ type: "all" });
  const { data: stats } = useGetAdminStats();

  useEffect(() => {
    setUnlocked(localStorage.getItem(ADMIN_GATE_STORAGE_KEY) === "true");
  }, []);

  if (userLoading || !currentUser) return null;
  if (!currentUser.isAdmin) {
    return <Redirect to="/dashboard" />;
  }

  if (!unlocked) {
    return (
      <Layout>
        <div className="max-w-md mx-auto py-16">
          <Card>
            <CardHeader>
              <CardTitle>Admin Access</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Enter admin password</Label>
                <Input type="password" value={gatePassword} onChange={(e) => setGatePassword(e.target.value)} placeholder="Password" />
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  if (gatePassword === ADMIN_GATE_PASSWORD) {
                    localStorage.setItem(ADMIN_GATE_STORAGE_KEY, "true");
                    setUnlocked(true);
                    toast({ title: "Admin access granted" });
                    return;
                  }
                  toast({ title: "Wrong password", variant: "destructive" });
                }}
              >
                Unlock Admin
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  const orders = transactions?.orders ?? [];
  const withdrawals = transactions?.withdrawals ?? [];

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Panel</h1>
            <p className="text-muted-foreground mt-0.5">System-wide overview, secure withdrawals, and activity monitoring.</p>
          </div>
        </div>

        <Card className="border-destructive/20 bg-destructive/5">
          <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-destructive" />
              <div>
                <p className="font-medium">Admin-only security</p>
                <p className="text-sm text-muted-foreground">Access is limited to admin accounts already in the system.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Eye className="w-4 h-4" />
              Protected withdrawals and activity logs enabled
            </div>
          </CardContent>
        </Card>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={TrendingUp}
              label="Total Revenue"
              value={`$${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              sub={`${stats.totalOrders} orders`}
              color="text-green-600"
            />
            <StatCard
              icon={ArrowUpCircle}
              label="Total Withdrawn"
              value={`$${stats.totalWithdrawn.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              sub={`${stats.totalWithdrawals} withdrawals`}
              color="text-blue-600"
            />
            <StatCard
              icon={Users}
              label="Members"
              value={String(stats.totalMembers)}
              sub={`${stats.adminMembers} admin${stats.adminMembers !== 1 ? "s" : ""}`}
              color="text-purple-600"
            />
            <StatCard
              icon={CheckCircle2}
              label="Tasks Done"
              value={`${stats.completedTasks} / ${stats.totalTasks}`}
              sub={`${stats.activeProjects} active projects`}
              color="text-amber-600"
            />
          </div>
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList>
            <TabsTrigger value="orders">
              Orders
              <Badge variant="secondary" className="ml-2 text-xs">{orders.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="withdrawals">
              Withdrawals
              <Badge variant="secondary" className="ml-2 text-xs">{withdrawals.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="activity">
              Activity
              <Badge variant="secondary" className="ml-2 text-xs">{Math.min(20, orders.length + withdrawals.length)}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle>All Orders</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ref</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead>Buyer</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center text-muted-foreground py-10">
                            No orders yet
                          </TableCell>
                        </TableRow>
                      ) : (
                        orders.map((o) => (
                          <TableRow key={o.id}>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {o.transactionRef ?? `#${o.id}`}
                            </TableCell>
                            <TableCell className="font-medium">{o.productName}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {o.memberName ?? <span className="italic text-muted-foreground/50">Guest</span>}
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">{o.buyerName}</div>
                              <div className="text-xs text-muted-foreground">{o.buyerEmail}</div>
                            </TableCell>
                            <TableCell className="font-medium">
                              {o.currency} {o.totalAmount.toFixed(2)}
                            </TableCell>
                            <TableCell className="capitalize text-sm">{o.paymentMethod}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[o.paymentStatus] ?? ""}`}>
                                {o.paymentStatus}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {format(new Date(o.createdAt), "MMM d, yyyy")}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="withdrawals">
            <Card>
              <CardHeader>
                <CardTitle>All Withdrawals</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Reference</TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Network</TableHead>
                        <TableHead>Mobile</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Note</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center text-muted-foreground py-10">
                            No withdrawals yet
                          </TableCell>
                        </TableRow>
                      ) : (
                        withdrawals.map((w) => (
                          <TableRow key={w.id}>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {w.reference ?? `#${w.id}`}
                            </TableCell>
                            <TableCell>
                              {w.memberName ?? <span className="italic text-muted-foreground/50">Unknown</span>}
                            </TableCell>
                            <TableCell className="font-medium">
                              {w.currency} {w.amount.toFixed(2)}
                            </TableCell>
                            <TableCell className="uppercase text-sm">{w.network}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{w.mobileNumber}</TableCell>
                            <TableCell>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[w.status] ?? ""}`}>
                                {w.status}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-32 truncate">
                              {w.note ?? "—"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {format(new Date(w.createdAt), "MMM d, yyyy")}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Secure Withdraw Funds</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Amount</label>
                  <input value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
                </div>
                <div>
                  <label className="text-sm font-medium">Network</label>
                  <input value={withdrawNetwork} onChange={(e) => setWithdrawNetwork(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
                </div>
                <div>
                  <label className="text-sm font-medium">Mobile Number</label>
                  <input value={withdrawMobile} onChange={(e) => setWithdrawMobile(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
                </div>
                <div>
                  <label className="text-sm font-medium">Note</label>
                  <input value={withdrawNote} onChange={(e) => setWithdrawNote(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2" />
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <Button disabled>Withdraw Funds</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Activity className="w-4 h-4" />
                  Activity is available from the dashboard logs and helps track all changes.
                </div>
                <div className="rounded-xl border p-4 bg-muted/20 text-sm">
                  Review order, withdrawal, and project activity here as part of the admin audit trail.
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.FC<any>;
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{sub}</p>
          </div>
          <Icon className={`w-5 h-5 ${color} opacity-60`} />
        </div>
      </CardContent>
    </Card>
  );
}
