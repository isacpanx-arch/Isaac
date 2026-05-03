import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  useGetEarningsSummary, useListOrders, useListWithdrawals,
  getListProductsQueryKey, getGetEarningsSummaryQueryKey,
  getListOrdersQueryKey, getListWithdrawalsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useOnline } from "@/hooks/use-online";
import { Link } from "wouter";
import { format } from "date-fns";
import {
  ShoppingBag, Package, TrendingUp, Wallet, Plus, Edit2, Trash2,
  ArrowDownToLine, DollarSign, ShoppingCart, Tag, Star, WifiOff,
} from "lucide-react";

type Tab = "products" | "earnings";

export default function Shop() {
  const [tab, setTab] = useState<Tab>("products");
  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Online Store</h1>
            <p className="text-muted-foreground mt-1">Manage your products and track your sales.</p>
          </div>
        </div>

        <div className="flex gap-1 border-b border-border">
          {(["products", "earnings"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "products" ? "Products" : "Earnings & Wallet"}
            </button>
          ))}
        </div>

        {tab === "products" ? <ProductsTab /> : <EarningsTab />}
      </div>
    </Layout>
  );
}

function ProductsTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const online = useOnline();
  const { data: products, isLoading } = useListProducts({}, { query: { queryKey: getListProductsQueryKey() } });
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", description: "", price: "", currency: "USD", stock: "", category: "" });

  function resetForm() {
    setForm({ name: "", description: "", price: "", currency: "USD", stock: "", category: "" });
  }

  function handleCreate() {
    createProduct.mutate(
      { name: form.name, description: form.description, price: Number(form.price), currency: form.currency, stock: Number(form.stock), category: form.category },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
          setShowCreate(false);
          resetForm();
          toast({ title: "Product added to store" });
        },
      }
    );
  }

  function handleUpdate() {
    if (!editing) return;
    updateProduct.mutate(
      { id: editing, data: { name: form.name, description: form.description, price: Number(form.price), currency: form.currency, stock: Number(form.stock), category: form.category } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
          setEditing(null);
          resetForm();
          toast({ title: "Product updated" });
        },
      }
    );
  }

  function handleDelete(id: number) {
    deleteProduct.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Product removed" });
      },
    });
  }

  function openEdit(p: NonNullable<typeof products>[number]) {
    setForm({ name: p.name, description: p.description ?? "", price: String(p.price), currency: p.currency, stock: String(p.stock), category: p.category ?? "" });
    setEditing(p.id);
  }

  const filtered = (products ?? []).filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.category ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = (products ?? []).filter(p => p.isActive).length;
  const totalStock = (products ?? []).reduce((acc, p) => acc + p.stock, 0);
  const totalSold = (products ?? []).reduce((acc, p) => acc + p.totalSold, 0);

  return (
    <>
      {/* Store stats strip */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active Products</p>
              <p className="text-xl font-bold">{activeCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-50 text-green-600">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Stock</p>
              <p className="text-xl font-bold">{totalStock.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
              <Star className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Units Sold</p>
              <p className="text-xl font-bold">{totalSold.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-3">
        <Input
          placeholder="Search products or categories…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <div className="flex-1" />
        <p className="text-sm text-muted-foreground">{filtered.length} product{filtered.length !== 1 ? "s" : ""}</p>
        <Button
          onClick={() => { resetForm(); setShowCreate(true); }}
          size="sm"
          disabled={!online}
          title={!online ? "Cannot add products while offline" : undefined}
        >
          <Plus className="w-4 h-4 mr-2" /> Add Product
        </Button>
      </div>

      {!online && (
        <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Browsing cached products — edits require an internet connection.</span>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-52 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 border border-dashed rounded-xl text-muted-foreground">
          <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">{search ? "No matching products" : "No products yet"}</p>
          <p className="text-sm mt-1">{search ? "Try a different search term." : "Add your first product to start selling."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(p => (
            <Card key={p.id} className="shadow-sm hover:shadow-md transition-shadow group">
              <CardContent className="p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base leading-tight line-clamp-2">{p.name}</h3>
                    {p.category && (
                      <span className="inline-block mt-0.5 text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{p.category}</span>
                    )}
                  </div>
                  <Badge variant={p.isActive ? "default" : "secondary"} className="shrink-0 text-xs">
                    {p.isActive ? "Live" : "Draft"}
                  </Badge>
                </div>

                {p.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-2xl font-bold">${Number(p.price).toFixed(2)}</span>
                    <span className="text-xs text-muted-foreground ml-1">{p.currency}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">{p.stock} in stock</div>
                    <div className="text-xs text-muted-foreground">{p.totalSold} sold</div>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-border/50">
                  <Link href={`/shop/checkout/${p.id}`} className="flex-1">
                    <Button variant="default" size="sm" className="w-full text-xs" disabled={!p.isActive || p.stock === 0}>
                      <ShoppingCart className="w-3 h-3 mr-1" />
                      {p.stock === 0 ? "Out of Stock" : "Buy Now"}
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(p)} className="px-2" disabled={!online}>
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(p.id)} className="px-2 text-destructive hover:text-destructive" disabled={!online}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ProductDialog
        open={showCreate || editing !== null}
        title={editing ? "Edit Product" : "Add Product"}
        form={form}
        setForm={setForm}
        onSubmit={editing ? handleUpdate : handleCreate}
        onClose={() => { setShowCreate(false); setEditing(null); resetForm(); }}
        loading={createProduct.isPending || updateProduct.isPending}
      />
    </>
  );
}

function ProductDialog({ open, title, form, setForm, onSubmit, onClose, loading }: any) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label>Product Name *</Label>
            <Input value={form.name} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))} placeholder="e.g. Handwoven Basket" />
          </div>
          <div className="grid gap-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={e => setForm((f: any) => ({ ...f, description: e.target.value }))} rows={2} placeholder="Brief description..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Price *</Label>
              <Input type="number" value={form.price} onChange={e => setForm((f: any) => ({ ...f, price: e.target.value }))} placeholder="0.00" min="0" step="0.01" />
            </div>
            <div className="grid gap-1.5">
              <Label>Currency</Label>
              <Input value={form.currency} onChange={e => setForm((f: any) => ({ ...f, currency: e.target.value }))} placeholder="USD" maxLength={3} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Stock Qty</Label>
              <Input type="number" value={form.stock} onChange={e => setForm((f: any) => ({ ...f, stock: e.target.value }))} placeholder="0" min="0" />
            </div>
            <div className="grid gap-1.5">
              <Label>Category</Label>
              <Input value={form.category} onChange={e => setForm((f: any) => ({ ...f, category: e.target.value }))} placeholder="e.g. Fashion" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={onSubmit} disabled={!form.name || !form.price || loading}>
            {loading ? "Saving..." : "Save Product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EarningsTab() {
  const online = useOnline();
  const { data: summary, isLoading } = useGetEarningsSummary({ query: { queryKey: getGetEarningsSummaryQueryKey() } });
  const { data: orders } = useListOrders({ query: { queryKey: getListOrdersQueryKey() } });
  const { data: withdrawals } = useListWithdrawals({ query: { queryKey: getListWithdrawalsQueryKey() } });

  if (isLoading) return <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>;

  return (
    <div className="flex flex-col gap-6">
      {!online && (
        <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>You're offline — showing the last cached earnings data.</span>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <EarningsCard icon={TrendingUp} label="Total Revenue" value={`$${summary?.totalRevenue.toFixed(2) ?? "0.00"}`} color="text-green-600" />
        <EarningsCard icon={Wallet} label="Available Balance" value={`$${summary?.availableBalance.toFixed(2) ?? "0.00"}`} color="text-primary" />
        <EarningsCard icon={ArrowDownToLine} label="Total Withdrawn" value={`$${summary?.totalWithdrawn.toFixed(2) ?? "0.00"}`} color="text-orange-500" />
        <EarningsCard icon={ShoppingCart} label="Total Orders" value={String(summary?.totalOrders ?? 0)} color="text-blue-600" />
      </div>

      <div className="flex justify-end">
        <Link href="/shop/withdraw">
          <Button disabled={!online} title={!online ? "Withdrawals require an internet connection" : undefined}>
            <ArrowDownToLine className="w-4 h-4 mr-2" /> Withdraw Funds
          </Button>
        </Link>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {!orders || orders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No orders yet.</p>
          ) : (
            <div className="space-y-0 divide-y divide-border/50">
              {orders.slice(0, 8).map(o => (
                <div key={o.id} className="flex items-center justify-between py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{o.productName}</p>
                    <p className="text-xs text-muted-foreground">{o.buyerName} · {format(new Date(o.createdAt), "MMM d, yyyy")}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    <span className="text-sm font-semibold">${Number(o.totalAmount).toFixed(2)}</span>
                    <OrderStatusBadge status={o.paymentStatus} />
                    <PaymentMethodBadge method={o.paymentMethod} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Withdrawal History</CardTitle>
        </CardHeader>
        <CardContent>
          {!withdrawals || withdrawals.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No withdrawals yet.</p>
          ) : (
            <div className="space-y-0 divide-y divide-border/50">
              {withdrawals.slice(0, 8).map(w => (
                <div key={w.id} className="flex items-center justify-between py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{w.mobileNumber} · {w.network.toUpperCase()}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(w.createdAt), "MMM d, yyyy")} · Ref: {w.reference}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    <span className="text-sm font-semibold">${Number(w.amount).toFixed(2)}</span>
                    <WithdrawalStatusBadge status={w.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EarningsCard({ icon: Icon, label, value, color }: any) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg bg-muted ${color}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-xl font-bold">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    failed: "bg-red-100 text-red-700",
    refunded: "bg-gray-100 text-gray-600",
  };
  return <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${map[status] ?? "bg-muted text-muted-foreground"}`}>{status}</span>;
}

function WithdrawalStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    completed: "bg-green-100 text-green-700",
    processing: "bg-blue-100 text-blue-700",
    pending: "bg-yellow-100 text-yellow-700",
    failed: "bg-red-100 text-red-700",
  };
  return <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${map[status] ?? "bg-muted text-muted-foreground"}`}>{status}</span>;
}

function PaymentMethodBadge({ method }: { method: string }) {
  const labels: Record<string, string> = {
    mastercard: "Mastercard", visa: "Visa", paypal: "PayPal",
    bank_transfer: "Bank", mtn_mobile_money: "MTN", airtel_money: "Airtel", orange_money: "Orange",
  };
  return <span className="px-2 py-0.5 text-xs rounded-full bg-muted text-muted-foreground font-medium">{labels[method] ?? method}</span>;
}
