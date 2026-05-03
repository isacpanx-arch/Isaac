import { useState } from "react";
import { Layout } from "@/components/layout";
import { useLocation } from "wouter";
import {
  useGetEarningsSummary, useCreateWithdrawal,
  getGetEarningsSummaryQueryKey, getListWithdrawalsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, CheckCircle2, Smartphone, Wallet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Network = "mtn" | "airtel" | "orange";

const NETWORKS: { id: Network; label: string; color: string; bgColor: string; prefix: string }[] = [
  { id: "mtn", label: "MTN Mobile Money", color: "text-yellow-800", bgColor: "bg-yellow-400 border-yellow-500", prefix: "+256 77/78" },
  { id: "airtel", label: "Airtel Money", color: "text-white", bgColor: "bg-red-600 border-red-700", prefix: "+256 70/75" },
  { id: "orange", label: "Orange Money", color: "text-white", bgColor: "bg-orange-500 border-orange-600", prefix: "+256 39" },
];

export default function ShopWithdraw() {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: summary, isLoading } = useGetEarningsSummary({ query: { queryKey: getGetEarningsSummaryQueryKey() } });
  const createWithdrawal = useCreateWithdrawal();

  const [amount, setAmount] = useState("");
  const [mobileNumber, setMobileNumber] = useState("+256");
  const [network, setNetwork] = useState<Network | null>(null);
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState<any>(null);

  const available = summary?.availableBalance ?? 0;
  const amountNum = Number(amount);
  const isValid = amountNum > 0 && amountNum <= available && mobileNumber.length >= 10 && network;

  function handleSubmit() {
    if (!network || !isValid) return;
    createWithdrawal.mutate(
      { amount: amountNum, currency: "USD", mobileNumber, network, note: note || undefined },
      {
        onSuccess: (w) => {
          qc.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
          qc.invalidateQueries({ queryKey: getListWithdrawalsQueryKey() });
          setConfirmed(w);
        },
        onError: (e: any) => {
          toast({
            title: "Withdrawal failed",
            description: e?.response?.data?.error ?? e?.message ?? "Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-lg mx-auto flex flex-col gap-6">
        <div>
          <button onClick={() => navigate("/shop")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ChevronLeft className="w-4 h-4" /> Back to Shop
          </button>
          <h1 className="text-2xl font-bold">Withdraw Funds</h1>
          <p className="text-muted-foreground text-sm mt-1">Send your earnings to your Uganda mobile money account.</p>
        </div>

        {confirmed ? (
          <Card className="shadow-sm">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-green-700">Withdrawal Requested!</h2>
                <p className="text-muted-foreground mt-1">Your funds are being processed.</p>
              </div>
              <div className="bg-muted/40 rounded-lg p-4 text-sm space-y-2 text-left border">
                <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-bold">${Number(confirmed.amount).toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Sent to</span><span className="font-medium">{confirmed.mobileNumber}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Network</span><span className="capitalize">{confirmed.network.toUpperCase()} Mobile Money</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="text-blue-600 font-medium capitalize">{confirmed.status}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Reference</span><span className="font-mono text-xs">{confirmed.reference}</span></div>
              </div>
              <p className="text-xs text-muted-foreground">Funds typically arrive within 1–24 hours. Check your mobile money balance for confirmation.</p>
              <Button onClick={() => navigate("/shop")} className="w-full">Back to Shop</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Balance card */}
            <Card className="shadow-sm border-primary/20 bg-primary/5">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Available Balance</p>
                  <p className="text-3xl font-bold">${Number(available).toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Total withdrawn: ${Number(summary?.totalWithdrawn ?? 0).toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardContent className="p-6 space-y-5">
                {/* Amount */}
                <div className="space-y-1.5">
                  <Label>Amount to Withdraw (USD) *</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">$</span>
                    <Input
                      className="pl-8 text-lg font-semibold"
                      type="number"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      placeholder="0.00"
                      min="1"
                      max={available}
                      step="0.01"
                    />
                  </div>
                  {amountNum > available && (
                    <p className="text-xs text-destructive">Amount exceeds available balance (${Number(available).toFixed(2)})</p>
                  )}
                  <div className="flex gap-2 mt-1">
                    {[10, 25, 50, 100].map(v => (
                      <button
                        key={v}
                        onClick={() => setAmount(String(Math.min(v, available)))}
                        className="px-3 py-1 text-xs rounded-full bg-muted hover:bg-muted/80 text-muted-foreground font-medium transition-colors"
                      >
                        ${v}
                      </button>
                    ))}
                    <button
                      onClick={() => setAmount(String(available))}
                      className="px-3 py-1 text-xs rounded-full bg-muted hover:bg-muted/80 text-muted-foreground font-medium transition-colors"
                    >
                      Max
                    </button>
                  </div>
                </div>

                {/* Mobile Number */}
                <div className="space-y-1.5">
                  <Label>Uganda Mobile Number *</Label>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 px-3 py-2 border rounded-md bg-muted text-sm text-muted-foreground shrink-0">
                      <Smartphone className="w-3.5 h-3.5" />
                      +256
                    </div>
                    <Input
                      value={mobileNumber.startsWith("+256") ? mobileNumber.slice(4) : mobileNumber}
                      onChange={e => setMobileNumber("+256" + e.target.value.replace(/\D/g, ""))}
                      placeholder="7XX XXX XXX"
                      maxLength={9}
                      className="flex-1"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Enter your 9-digit Uganda mobile number after +256</p>
                </div>

                {/* Network */}
                <div className="space-y-2">
                  <Label>Mobile Money Network *</Label>
                  <div className="grid gap-3">
                    {NETWORKS.map(n => (
                      <button
                        key={n.id}
                        onClick={() => setNetwork(n.id)}
                        className={cn(
                          "flex items-center gap-4 p-4 rounded-lg border-2 text-left transition-all",
                          network === n.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                        )}
                      >
                        <div className={cn("w-16 h-9 rounded-md border flex items-center justify-center text-sm font-bold shrink-0", n.bgColor, n.color)}>
                          {n.id.toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">{n.label}</p>
                          <p className="text-xs text-muted-foreground">Numbers: {n.prefix}</p>
                        </div>
                        <div className={cn("w-4 h-4 rounded-full border-2 shrink-0", network === n.id ? "border-primary bg-primary" : "border-border")} />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Note */}
                <div className="space-y-1.5">
                  <Label>Note (optional)</Label>
                  <Textarea
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="e.g. Monthly earnings withdrawal"
                    rows={2}
                  />
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  disabled={!isValid || createWithdrawal.isPending}
                  onClick={handleSubmit}
                >
                  {createWithdrawal.isPending
                    ? "Processing..."
                    : `Withdraw $${amountNum > 0 ? amountNum.toFixed(2) : "0.00"} to ${network?.toUpperCase() ?? "..."}`}
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  Funds are sent to your mobile money account within 1–24 hours. Minimum withdrawal: $1.00
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
}
