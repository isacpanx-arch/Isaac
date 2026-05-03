import { useEffect, useState } from "react";
import { Layout } from "@/components/layout";
import { useCurrentUser } from "@/contexts/user-context";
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
  ArrowDownToLine, ShoppingCart, Tag, Star, WifiOff, ChevronRight,
  Phone, Mail, Facebook, Instagram,
} from "lucide-react";

type Tab = "products" | "earnings";
type ContactDetails = {
  phone: string;
  email: string;
};
type SiteCopy = {
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
};

const CONTACT_STORAGE_KEY = "orbit_contact_details";
const SITE_COPY_STORAGE_KEY = "orbit_site_copy";

export default function Shop() {
  const [tab, setTab] = useState<Tab>("products");
  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <StorefrontHero />
        <BannerAd />
        <StorefrontNav tab={tab} setTab={setTab} />
        <div className="flex justify-end">
          <Button asChild variant="outline">
            <a href="/api/download/site" download>Download Website Files</a>
          </Button>
        </div>
        {tab === "products" ? <ProductsTab /> : <EarningsTab />}
        <FeaturedProductSection />
        <CartReviewSection />
        <SubscribeSection />
        <SuggestionsSection />
        <FeedbackSection />
        <SponsoredAdsSection />
        <AboutSection />
        <ContactSection />
      </div>
    </Layout>
  );
}

function readContactDetails(): ContactDetails {
  if (typeof window === "undefined") return { phone: "+256753788782", email: "isacpanx@gmail.com" };
  try {
    const saved = localStorage.getItem(CONTACT_STORAGE_KEY);
    if (!saved) return { phone: "+256753788782", email: "isacpanx@gmail.com" };
    return JSON.parse(saved) as ContactDetails;
  } catch {
    return { phone: "+256753788782", email: "isacpanx@gmail.com" };
  }
}

function writeContactDetails(details: ContactDetails) {
  localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(details));
}

function readSiteCopy(): SiteCopy {
  if (typeof window === "undefined") {
    return {
      heroTitle: "Welcome to Is@c.Wallz Online",
      heroSubtitle: "Your one-stop shop for amazing deals and exclusive products.",
      aboutText: "We offer a wide range of products at affordable prices. Our mission is to provide quality goods to our customers.",
    };
  }
  try {
    const saved = localStorage.getItem(SITE_COPY_STORAGE_KEY);
    if (!saved) {
      return {
        heroTitle: "Welcome to Is@c.Wallz Online",
        heroSubtitle: "Your one-stop shop for amazing deals and exclusive products.",
        aboutText: "We offer a wide range of products at affordable prices. Our mission is to provide quality goods to our customers.",
      };
    }
    return JSON.parse(saved) as SiteCopy;
  } catch {
    return {
      heroTitle: "Welcome to Is@c.Wallz Online",
      heroSubtitle: "Your one-stop shop for amazing deals and exclusive products.",
      aboutText: "We offer a wide range of products at affordable prices. Our mission is to provide quality goods to our customers.",
    };
  }
}

function writeSiteCopy(copy: SiteCopy) {
  localStorage.setItem(SITE_COPY_STORAGE_KEY, JSON.stringify(copy));
}

type CartItem = {
  id: number;
  name: string;
  price: number;
  currency: string;
  quantity: number;
};

function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("cart") ?? "[]") as CartItem[];
  } catch {
    return [];
  }
}

function writeCart(cart: CartItem[]) {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function addToCart(product: { id: number; name: string; price: string | number; currency: string }) {
  const cart = readCart();
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      currency: product.currency,
      quantity: 1,
    });
  }
  writeCart(cart);
}

function StorefrontHero() {
  const { data: products } = useListProducts({}, { query: { queryKey: getListProductsQueryKey() } });
  const [copy, setCopy] = useState<SiteCopy>(readSiteCopy());
  const { currentUser } = useCurrentUser();
  const featured = products?.filter((p) => p.isActive).slice(0, 3) ?? [];

  useEffect(() => {
    setCopy(readSiteCopy());
  }, []);

  return (
    <section id="home" className="rounded-3xl border bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white overflow-hidden">
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-8 p-8 md:p-12 items-center">
        <div className="space-y-6">
          <Badge className="bg-white/10 text-white hover:bg-white/15">Is@c.Wallz Online</Badge>
          <div className="space-y-3">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">{copy.heroTitle}</h1>
            <p className="text-white/75 text-lg max-w-xl">{copy.heroSubtitle}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <a href="#shop">Start Shopping <ChevronRight className="w-4 h-4 ml-1" /></a>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <a href="#contact">Contact Us</a>
            </Button>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {[
              ["Fast Delivery", "Orders processed quickly"],
              ["Secure Payments", "Checkout with confidence"],
              ["Quality Products", "Hand-picked catalog"],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <p className="font-semibold text-sm">{title}</p>
                <p className="text-xs text-white/65 mt-1">{desc}</p>
              </div>
            ))}
          </div>
          {currentUser?.isAdmin && (
            <div className="rounded-2xl bg-white/10 border border-white/10 p-4 space-y-3">
              <p className="text-sm font-semibold">Edit website text</p>
              <Input
                value={copy.heroTitle}
                onChange={(e) => setCopy({ ...copy, heroTitle: e.target.value })}
                onBlur={() => writeSiteCopy(copy)}
                className="bg-white text-slate-900"
              />
              <Input
                value={copy.heroSubtitle}
                onChange={(e) => setCopy({ ...copy, heroSubtitle: e.target.value })}
                onBlur={() => writeSiteCopy(copy)}
                className="bg-white text-slate-900"
              />
            </div>
          )}
        </div>

        <div className="grid gap-4">
          {featured.length > 0 ? featured.map((p) => (
            <div key={p.id} className="rounded-2xl bg-white text-slate-900 p-4 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">Featured product</p>
                  <h3 className="font-semibold text-lg">{p.name}</h3>
                </div>
                <Badge>{p.currency}</Badge>
              </div>
              <p className="text-sm text-slate-600 mt-2 line-clamp-2">{p.description ?? "Popular product in the store."}</p>
              <div className="flex items-center justify-between mt-4">
                <p className="text-2xl font-bold">${Number(p.price).toFixed(2)}</p>
                  <div className="flex gap-2">
                    <Button asChild size="sm">
                      <Link href={`/shop/checkout/${p.id}`}>Buy Now</Link>
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => addToCart(p)}>
                      Add to Cart
                    </Button>
                  </div>
              </div>
            </div>
          )) : (
            <div className="rounded-2xl bg-white/5 border border-white/10 p-6 text-white/80">
              <p className="font-medium">No products yet</p>
              <p className="text-sm mt-1">Add your first item to start selling online.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function FeaturedProductSection() {
  const { data: products } = useListProducts({}, { query: { queryKey: getListProductsQueryKey() } });
  const product = products?.find((p) => p.isActive) ?? products?.[0];

  if (!product) return null;

  return (
    <section className="product-page" id="product-page">
      <Card>
        <CardContent className="grid gap-6 lg:grid-cols-2 p-6">
          <div className="product-images">
            <img
              src="/product-image.jpg"
              alt={product.name}
              className="w-full rounded-2xl border object-cover"
            />
          </div>
          <div className="product-info space-y-4">
            <div>
              <h1 className="text-3xl font-bold">{product.name}</h1>
              <p className="mt-2 text-muted-foreground">
                {product.description || "Product Description here"}
              </p>
            </div>
            <p className="text-2xl font-bold">
              Price: ${Number(product.price).toFixed(2)}
            </p>
            <Button onClick={() => addToCart(product)} id="add-to-cart">
              Add to Cart
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function CartReviewSection() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setCart(readCart());
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const firstItem = cart[0];

  return (
    <section id="cart-review">
      <Card>
        <CardHeader>
          <CardTitle>Your Cart</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul id="cart-items" className="space-y-3">
            {cart.length === 0 ? (
              <li className="text-sm text-muted-foreground">Your cart is empty.</li>
            ) : (
              cart.map((item) => (
                <li key={item.id} className="flex items-center justify-between rounded-xl border p-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
                </li>
              ))
            )}
          </ul>
          <div className="flex items-center justify-between border-t pt-3">
            <p className="text-sm text-muted-foreground">{totalItems} item{totalItems !== 1 ? "s" : ""}</p>
            <p className="text-lg font-bold">${total.toFixed(2)}</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => {
              writeCart([]);
              setCart([]);
            }}>
              Clear Cart
            </Button>
            <Button id="proceed-to-checkout" asChild disabled={!firstItem}>
              <Link href={`/shop/checkout/${firstItem?.id ?? 1}`}>Proceed to Checkout</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function StorefrontNav({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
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
          {t === "products" ? "Shop" : "Earnings & Wallet"}
        </button>
      ))}
    </div>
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
  const [form, setForm] = useState({ name: "", description: "", price: "", currency: "USD", stock: "", category: "", imageUrl: "" });

  function resetForm() {
    setForm({ name: "", description: "", price: "", currency: "USD", stock: "", category: "", imageUrl: "" });
  }

  function handleCreate() {
    createProduct.mutate(
      { data: { name: form.name, description: form.description, price: Number(form.price), currency: form.currency, stock: Number(form.stock), category: form.category, imageUrl: form.imageUrl || undefined } },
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
      { id: editing, data: { name: form.name, description: form.description, price: Number(form.price), currency: form.currency, stock: Number(form.stock), category: form.category, imageUrl: form.imageUrl || undefined } },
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
    setForm({ name: p.name, description: p.description ?? "", price: String(p.price), currency: p.currency, stock: String(p.stock), category: p.category ?? "", imageUrl: p.imageUrl ?? "" });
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
      <section id="shop" className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard icon={Package} label="Active Products" value={activeCount} />
          <StatCard icon={TagIcon} label="Total Stock" value={totalStock.toLocaleString()} />
          <StatCard icon={Star} label="Units Sold" value={totalSold.toLocaleString()} />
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

                  <div className="aspect-video rounded-lg overflow-hidden bg-muted border">
                    <img src={p.imageUrl || "/product-image.jpg"} alt={p.name} className="w-full h-full object-cover" />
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
      </section>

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
            <div className="grid gap-1.5 col-span-2">
              <Label>Photo URL</Label>
              <Input value={form.imageUrl} onChange={e => setForm((f: any) => ({ ...f, imageUrl: e.target.value }))} placeholder="https://..." />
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

function AboutSection() {
  const { currentUser } = useCurrentUser();
  const [copy, setCopy] = useState<SiteCopy>(readSiteCopy());

  useEffect(() => {
    setCopy(readSiteCopy());
  }, []);

  return (
    <section id="about" className="grid lg:grid-cols-2 gap-6 items-start">
      <Card>
        <CardHeader>
          <CardTitle>About Us</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-muted-foreground">
          <p>{copy.aboutText}</p>
          <p>Shop online anytime, and manage your store offline-friendly for the admin experience.</p>
          {currentUser?.isAdmin && (
            <div className="space-y-2 rounded-xl border p-4 bg-muted/20">
              <p className="font-medium text-foreground">Edit about text</p>
              <Textarea
                value={copy.aboutText}
                onChange={(e) => setCopy({ ...copy, aboutText: e.target.value })}
                onBlur={() => writeSiteCopy(copy)}
              />
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Login / Cart</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div id="cart" className="rounded-xl border p-4 bg-muted/20">
            <p className="font-medium">Cart</p>
            <p className="text-sm text-muted-foreground">Buy products directly from the catalog with the checkout flow.</p>
          </div>
          <div id="login" className="rounded-xl border p-4 bg-muted/20">
            <p className="font-medium">Login</p>
            <p className="text-sm text-muted-foreground">Use the user switcher in the top-right to change accounts.</p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function SuggestionsSection() {
  const { currentUser } = useCurrentUser();
  const [suggestions, setSuggestions] = useState([
    "Add product filters for price, category, and availability",
    "Show cart count and quick checkout from every page",
    "Add customer reviews and ratings to product cards",
    "Include coupon codes and limited-time offers",
    "Create saved wishlist and compare features",
    "Add order tracking so buyers can follow purchases",
    "Show related products and upsells on checkout",
    "Offer guest checkout for faster conversions",
    "Add low-stock badges and back-in-stock alerts",
    "Improve mobile layout with sticky buy buttons",
  ]);
  const [draft, setDraft] = useState("");

  return (
    <section id="suggestions">
      <Card>
        <CardHeader>
          <CardTitle>More Suggestions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
            {suggestions.map((item) => <li key={item}>{item}</li>)}
          </ul>
          {currentUser?.isAdmin && (
            <div className="space-y-2 rounded-xl border p-4 bg-muted/20">
              <p className="font-medium text-foreground">Add suggestion</p>
              <div className="flex gap-2">
                <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a new suggestion" />
                <Button
                  onClick={() => {
                    if (!draft.trim()) return;
                    setSuggestions([...suggestions, draft.trim()]);
                    setDraft("");
                  }}
                >
                  Add
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function FeedbackSection() {
  const { currentUser } = useCurrentUser();
  const [feedback, setFeedback] = useState<{ name: string; message: string }[]>([
    { name: "Customer", message: "Great selection and easy checkout." },
  ]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  return (
    <section id="feedback">
      <Card>
        <CardHeader>
          <CardTitle>Feedback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {feedback.map((item, index) => (
              <div key={`${item.name}-${index}`} className="rounded-xl border p-3">
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">{item.message}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Your feedback" />
            <Button
              onClick={() => {
                if (!name.trim() || !message.trim()) return;
                setFeedback([...feedback, { name: name.trim(), message: message.trim() }]);
                setName("");
                setMessage("");
              }}
            >
              Send Feedback
            </Button>
          </div>
          {currentUser?.isAdmin && <p className="text-xs text-muted-foreground">Admin can review customer feedback here.</p>}
        </CardContent>
      </Card>
    </section>
  );
}

function ContactSection() {
  const { currentUser } = useCurrentUser();
  const [details, setDetails] = useState<ContactDetails>({ phone: "+256753788782", email: "isacpanx@gmail.com" });

  useEffect(() => {
    setDetails(readContactDetails());
  }, []);

  return (
    <section id="contact" className="grid lg:grid-cols-2 gap-6 items-start">
      <Card>
        <CardHeader>
          <CardTitle>Contact Us</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border p-3">
              <Phone className="w-4 h-4 text-primary" />
              <span className="text-sm">{details.phone}</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border p-3">
              <Mail className="w-4 h-4 text-primary" />
              <span className="text-sm">{details.email}</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border p-3">
              <Facebook className="w-4 h-4 text-primary" />
              <span className="text-sm">Facebook</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border p-3">
              <Instagram className="w-4 h-4 text-primary" />
              <span className="text-sm">Instagram</span>
            </div>
          </div>
          <form className="grid gap-3">
            <Input placeholder="Your Email" type="email" required />
            <Textarea placeholder="Your Message..." required />
            <Button type="submit">Send Message</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Store Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Open Monday to Saturday</p>
          <p>Secure checkout and fast order processing</p>
          <p>Customer support for product and payment inquiries</p>
          {currentUser?.isAdmin && (
            <div className="rounded-xl border p-4 bg-muted/20 space-y-2">
              <p className="font-medium text-foreground">Admin edit mode</p>
              <p>Update the contact info manually and save it.</p>
              <div className="grid gap-2">
                <Input
                  value={details.phone}
                  onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                  onBlur={() => writeContactDetails(details)}
                />
                <Input
                  value={details.email}
                  onChange={(e) => setDetails({ ...details, email: e.target.value })}
                  onBlur={() => writeContactDetails(details)}
                />
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/auth">Login / Sign Up</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/shop/checkout/1">Pay Now</Link>
            </Button>
          </div>
          <div className="rounded-xl border p-4 bg-muted/20">
            <p className="font-medium text-foreground">Need help?</p>
            <p className="mt-1">Reach out anytime and we’ll get back to you quickly.</p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function BannerAd() {
  return (
    <div className="ad-banner">
      <a href="https://advertiser.com" target="_blank" rel="noreferrer">
        <img src="/ad-image.jpg" alt="Advertiser Ad" className="w-full rounded-2xl border object-cover" />
      </a>
    </div>
  );
}

function SubscribeSection() {
  return (
    <section id="subscribe">
      <Card>
        <CardHeader>
          <CardTitle>Subscribe for Exclusive Deals</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Get premium access to discounts, new arrivals, and more!</p>
          <Button id="subscribe-button">Subscribe Now</Button>
        </CardContent>
      </Card>
    </section>
  );
}

function SponsoredAdsSection() {
  return (
    <section id="advertisement">
      <Card>
        <CardHeader>
          <CardTitle>Sponsored Ads</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="ad-banner">
            <a href="https://advertiser.com" target="_blank" rel="noreferrer">
              <img src="/ad-banner.jpg" alt="Advertiser's ad" className="w-full rounded-2xl border object-cover" />
            </a>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

function CartPreview() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setCart(readCart());
  }, []);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{totalItems} item{totalItems !== 1 ? "s" : ""}</p>
        <Button variant="outline" size="sm" onClick={() => {
          writeCart([]);
          setCart([]);
        }}>
          Clear Cart
        </Button>
      </div>
      {cart.length === 0 ? (
        <p className="text-sm text-muted-foreground">Your cart is empty.</p>
      ) : (
        <div className="space-y-3">
          {cart.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
              </div>
              <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
            </div>
          ))}
          <div className="flex items-center justify-between border-t pt-3">
            <p className="font-medium">Total</p>
            <p className="text-lg font-bold">${total.toFixed(2)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-muted text-primary">
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function TagIcon(props: any) {
  return <Tag {...props} />;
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
