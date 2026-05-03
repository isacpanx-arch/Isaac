import { useState } from "react";
import { Layout } from "@/components/layout";
import { useRoute, useLocation } from "wouter";
import {
  useGetProduct, useCreateOrder,
  getGetProductQueryKey, getListOrdersQueryKey, getGetEarningsSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/contexts/user-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, CheckCircle2, CreditCard, Building, Smartphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type PaymentMethod = "mastercard" | "visa" | "paypal" | "bank_transfer" | "mtn_mobile_money" | "airtel_money" | "orange_money";

const PAYMENT_METHODS: { id: PaymentMethod; label: string; description: string; icon: string }[] = [
  { id: "mastercard", label: "Mastercard", description: "Pay with your Mastercard debit or credit card", icon: "MC" },
  { id: "visa", label: "Visa", description: "Pay with your Visa debit or credit card", icon: "VISA" },
  { id: "paypal", label: "PayPal", description: "You will be redirected to PayPal to complete payment", icon: "PP" },
  { id: "bank_transfer", label: "Bank Transfer", description: "Transfer directly from your bank account", icon: "BK" },
  { id: "mtn_mobile_money", label: "MTN Mobile Money", description: "Pay using MTN Mobile Money (Uganda)", icon: "MTN" },
  { id: "airtel_money", label: "Airtel Money", description: "Pay using Airtel Money (Uganda)", icon: "AIR" },
  { id: "orange_money", label: "Orange Money", description: "Pay using Orange Money", icon: "ORG" },
];

const METHOD_COLORS: Record<PaymentMethod, string> = {
  mastercard: "bg-red-600",
  visa: "bg-blue-700",
  paypal: "bg-blue-500",
  bank_transfer: "bg-slate-600",
  mtn_mobile_money: "bg-yellow-500",
  airtel_money: "bg-red-500",
  orange_money: "bg-orange-500",
};

export default function ShopCheckout() {
  const [, params] = useRoute("/shop/checkout/:productId");
  const [, navigate] = useLocation();
  const productId = Number(params?.productId);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: product, isLoading } = useGetProduct(productId, {
    query: { enabled: !!productId, queryKey: getGetProductQueryKey(productId) },
  });

  const createOrder = useCreateOrder();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [qty, setQty] = useState(1);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankName, setBankName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("+256");
  const [confirmedOrder, setConfirmedOrder] = useState<any>(null);
  const [shippingAddress, setShippingAddress] = useState("");

  const { currentUser } = useCurrentUser();

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto text-center py-20">
          <p className="text-muted-foreground">Product not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/shop")}>Back to Shop</Button>
        </div>
      </Layout>
    );
  }

  const total = Number(product.price) * qty;

  function handlePlaceOrder() {
    if (!method) return;
    createOrder.mutate(
      {
        productId: product!.id,
        quantity: qty,
        paymentMethod: method,
        buyerName,
        buyerEmail,
        buyerPhone: buyerPhone || undefined,
        cardNumber: cardNumber || undefined,
        cardExpiry: cardExpiry || undefined,
        cardCvv: cardCvv || undefined,
        bankAccountNumber: bankAccount || undefined,
        bankName: bankName || undefined,
        mobileNumber: mobileNumber !== "+256" ? mobileNumber : undefined,
        memberId: currentUser?.id,
      },
      {
        onSuccess: (order) => {
          qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          qc.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
          setConfirmedOrder(order);
          setStep(3);
        },
        onError: (e: any) => {
          toast({ title: "Payment failed", description: e?.message ?? "Please try again.", variant: "destructive" });
        },
      }
    );
  }

  const steps = ["Order Summary", "Payment", "Confirmation"];

  return (
    <Layout>
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        <div>
          <button onClick={() => navigate("/shop")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ChevronLeft className="w-4 h-4" /> Back to Shop
          </button>
          <h1 className="text-2xl font-bold">Checkout</h1>
        </div>

        <section id="checkout">
          <Card className="shadow-sm">
            <CardContent className="p-6 space-y-5">
              <h2 className="text-xl font-semibold">Checkout</h2>
              <div className="space-y-4">
                <div>
                  <Label>Full Name</Label>
                  <Input className="mt-1" value={buyerName} onChange={e => setBuyerName(e.target.value)} placeholder="Jane Nakato" />
                </div>
                <div>
                  <Label>Shipping Address</Label>
                  <Input className="mt-1" value={shippingAddress} onChange={e => setShippingAddress(e.target.value)} placeholder="123 Main Street" />
                </div>
                <div>
                  <Label>Payment Method</Label>
                  <div className="mt-2 grid gap-2">
                    {PAYMENT_METHODS.slice(0, 2).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={cn(
                          "rounded-lg border px-4 py-3 text-left text-sm",
                          method === m.id ? "border-primary bg-primary/5" : "border-border"
                        )}
                      >
                        <div className="font-medium">{m.label}</div>
                        <div className="text-xs text-muted-foreground">{m.description}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <Button className="w-full" onClick={handlePlaceOrder} disabled={!buyerName || !shippingAddress || !method}>
                  Complete Purchase
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Step indicators */}
        <div className="flex items-center gap-0">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center flex-1">
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 shrink-0",
                step > i + 1 ? "bg-green-500 border-green-500 text-white" :
                step === i + 1 ? "border-primary text-primary" : "border-border text-muted-foreground"
              )}>
                {step > i + 1 ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              <span className={cn("ml-2 text-xs font-medium hidden sm:block", step === i + 1 ? "text-foreground" : "text-muted-foreground")}>
                {s}
              </span>
              {i < steps.length - 1 && <div className={cn("flex-1 h-px mx-3", step > i + 1 ? "bg-green-500" : "bg-border")} />}
            </div>
          ))}
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <Card className="shadow-sm">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-start gap-4 p-4 bg-muted/40 rounded-lg border">
                <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-2xl font-bold text-primary">{product.name[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base">{product.name}</h3>
                  {product.category && <p className="text-xs text-muted-foreground">{product.category}</p>}
                  {product.description && <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{product.description}</p>}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xl font-bold">${Number(product.price).toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">{product.currency}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Label>Quantity</Label>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" onClick={() => setQty(q => Math.max(1, q - 1))} className="w-8 h-8 p-0">-</Button>
                  <span className="w-10 text-center font-semibold">{qty}</span>
                  <Button variant="outline" size="sm" onClick={() => setQty(q => Math.min(product.stock, q + 1))} className="w-8 h-8 p-0">+</Button>
                </div>
                <span className="text-xs text-muted-foreground">{product.stock} available</span>
              </div>

              <div className="border-t pt-4 flex justify-between items-center">
                <span className="font-medium">Total</span>
                <span className="text-2xl font-bold">${total.toFixed(2)}</span>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium text-sm">Your Information</h4>
                <div className="grid gap-3">
                  <div>
                    <Label>Full Name *</Label>
                    <Input className="mt-1" value={buyerName} onChange={e => setBuyerName(e.target.value)} placeholder="Jane Nakato" />
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input className="mt-1" type="email" value={buyerEmail} onChange={e => setBuyerEmail(e.target.value)} placeholder="jane@example.com" />
                  </div>
                  <div>
                    <Label>Phone (optional)</Label>
                    <Input className="mt-1" value={buyerPhone} onChange={e => setBuyerPhone(e.target.value)} placeholder="+256..." />
                  </div>
                </div>
              </div>

              <Button className="w-full" disabled={!buyerName || !buyerEmail} onClick={() => setStep(2)}>
                Continue to Payment <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <Card className="shadow-sm">
            <CardContent className="p-6 space-y-5">
              <h3 className="font-semibold">Select Payment Method</h3>
              <div className="grid gap-3">
                {PAYMENT_METHODS.map(m => (
                  <button
                    key={m.id}
                    onClick={() => setMethod(m.id)}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-lg border-2 text-left transition-all",
                      method === m.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                    )}
                  >
                    <div className={cn("w-12 h-8 rounded flex items-center justify-center text-white text-xs font-bold shrink-0", METHOD_COLORS[m.id])}>
                      {m.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{m.description}</p>
                    </div>
                    <div className={cn("w-4 h-4 rounded-full border-2 shrink-0", method === m.id ? "border-primary bg-primary" : "border-border")} />
                  </button>
                ))}
              </div>

              {(method === "mastercard" || method === "visa") && (
                <div className="space-y-3 p-4 bg-muted/40 rounded-lg border">
                  <h4 className="font-medium text-sm flex items-center gap-2"><CreditCard className="w-4 h-4" /> Card Details</h4>
                  <div>
                    <Label>Card Number</Label>
                    <Input className="mt-1" value={cardNumber} onChange={e => setCardNumber(e.target.value)} placeholder="1234 5678 9012 3456" maxLength={19} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Expiry (MM/YY)</Label>
                      <Input className="mt-1" value={cardExpiry} onChange={e => setCardExpiry(e.target.value)} placeholder="09/28" maxLength={5} />
                    </div>
                    <div>
                      <Label>CVV</Label>
                      <Input className="mt-1" type="password" value={cardCvv} onChange={e => setCardCvv(e.target.value)} placeholder="123" maxLength={4} />
                    </div>
                  </div>
                </div>
              )}

              {method === "bank_transfer" && (
                <div className="space-y-3 p-4 bg-muted/40 rounded-lg border">
                  <h4 className="font-medium text-sm flex items-center gap-2"><Building className="w-4 h-4" /> Bank Details</h4>
                  <div>
                    <Label>Bank Name</Label>
                    <Input className="mt-1" value={bankName} onChange={e => setBankName(e.target.value)} placeholder="e.g. Stanbic Uganda" />
                  </div>
                  <div>
                    <Label>Account Number</Label>
                    <Input className="mt-1" value={bankAccount} onChange={e => setBankAccount(e.target.value)} placeholder="Your account number" />
                  </div>
                  <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded text-xs text-blue-700 dark:text-blue-400">
                    Transfer ${total.toFixed(2)} to our account. Your order will be confirmed after payment is verified.
                  </div>
                </div>
              )}

              {method === "paypal" && (
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-700 dark:text-blue-400">
                    You will be redirected to PayPal to complete your payment of <strong>${total.toFixed(2)}</strong>. Click "Pay Now" to proceed.
                  </p>
                </div>
              )}

              {(method === "mtn_mobile_money" || method === "airtel_money" || method === "orange_money") && (
                <div className="space-y-3 p-4 bg-muted/40 rounded-lg border">
                  <h4 className="font-medium text-sm flex items-center gap-2"><Smartphone className="w-4 h-4" /> Uganda Mobile Money</h4>
                  <div>
                    <Label>Mobile Number</Label>
                    <Input className="mt-1" value={mobileNumber} onChange={e => setMobileNumber(e.target.value)} placeholder="+256 7XX XXX XXX" />
                  </div>
                  <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded text-xs text-green-700 dark:text-green-400">
                    You will receive a prompt on <strong>{mobileNumber}</strong> to authorize payment of <strong>${total.toFixed(2)}</strong>.
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                  <ChevronLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button className="flex-1" disabled={!method || createOrder.isPending} onClick={handlePlaceOrder}>
                  {createOrder.isPending ? "Processing..." : `Pay $${total.toFixed(2)}`}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3 */}
        {step === 3 && confirmedOrder && (
          <Card className="shadow-sm">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-green-700">Payment Successful!</h2>
                <p className="text-muted-foreground mt-1">Your order has been confirmed.</p>
              </div>
              <div className="bg-muted/40 rounded-lg p-4 text-sm space-y-2 text-left border">
                <div className="flex justify-between"><span className="text-muted-foreground">Product</span><span className="font-medium">{confirmedOrder.productName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Quantity</span><span>{confirmedOrder.quantity}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Amount Paid</span><span className="font-bold">${Number(confirmedOrder.totalAmount).toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Payment Method</span><span className="capitalize">{confirmedOrder.paymentMethod.replace(/_/g, " ")}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Reference</span><span className="font-mono text-xs">{confirmedOrder.transactionRef}</span></div>
              </div>
              <Button onClick={() => navigate("/shop")} className="w-full">Back to Shop</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
