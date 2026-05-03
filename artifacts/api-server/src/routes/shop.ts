import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, ordersTable, withdrawalsTable } from "@workspace/db";
import { eq, and, sql, desc, sum } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

// ─── Products ───────────────────────────────────────────────────────────────

router.get("/shop/products", async (req, res) => {
  try {
    let query = db.select().from(productsTable).$dynamic();
    if (req.query.category) {
      query = query.where(eq(productsTable.category, req.query.category as string));
    }
    if (req.query.isActive !== undefined) {
      query = query.where(eq(productsTable.isActive, req.query.isActive === "true"));
    }
    const products = await query.orderBy(desc(productsTable.createdAt));
    res.json(products.map(formatProduct));
  } catch (err) {
    req.log.error({ err }, "Failed to list products");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/shop/products", async (req, res) => {
  const { name, description, price, currency, stock, imageUrl, category } = req.body;
  if (!name || price === undefined) {
    res.status(400).json({ error: "name and price are required" });
    return;
  }
  try {
    const [product] = await db
      .insert(productsTable)
      .values({
        name,
        description: description ?? null,
        price: String(price),
        currency: currency ?? "USD",
        stock: stock ?? 0,
        imageUrl: imageUrl ?? null,
        category: category ?? null,
      })
      .returning();
    res.status(201).json(formatProduct(product));
  } catch (err) {
    req.log.error({ err }, "Failed to create product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/shop/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
    if (!product) { res.status(404).json({ error: "Product not found" }); return; }
    res.json(formatProduct(product));
  } catch (err) {
    req.log.error({ err }, "Failed to get product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/shop/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const { name, description, price, currency, stock, imageUrl, category, isActive } = req.body;
    const updates: Partial<typeof productsTable.$inferInsert> = { updatedAt: new Date() };
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = String(price);
    if (currency !== undefined) updates.currency = currency;
    if (stock !== undefined) updates.stock = stock;
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;
    if (category !== undefined) updates.category = category;
    if (isActive !== undefined) updates.isActive = isActive;

    const [updated] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
    if (!updated) { res.status(404).json({ error: "Product not found" }); return; }
    res.json(formatProduct(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/shop/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete product");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Orders ─────────────────────────────────────────────────────────────────

router.get("/shop/orders", async (req, res) => {
  try {
    const orders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
    const enriched = await Promise.all(
      orders.map(async (o) => {
        const [product] = await db.select({ name: productsTable.name }).from(productsTable).where(eq(productsTable.id, o.productId));
        return formatOrder(o, product?.name ?? "Unknown");
      }),
    );
    res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to list orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/shop/orders", async (req, res) => {
  const { productId, quantity = 1, paymentMethod, buyerName, buyerEmail, buyerPhone, memberId } = req.body;
  if (!productId || !paymentMethod || !buyerName || !buyerEmail) {
    res.status(400).json({ error: "productId, paymentMethod, buyerName, buyerEmail are required" });
    return;
  }
  try {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
    if (!product) { res.status(404).json({ error: "Product not found" }); return; }
    if (!product.isActive) { res.status(400).json({ error: "Product is not available" }); return; }
    if (product.stock < quantity) { res.status(400).json({ error: "Insufficient stock" }); return; }

    const totalAmount = Number(product.price) * quantity;
    const transactionRef = `TXN-${randomUUID().slice(0, 8).toUpperCase()}`;

    // Simulate payment processing — in production connect to real payment gateway
    const paymentStatus = "completed";

    const [order] = await db
      .insert(ordersTable)
      .values({
        productId,
        memberId: memberId ? Number(memberId) : null,
        quantity,
        totalAmount: String(totalAmount),
        currency: product.currency,
        paymentMethod,
        paymentStatus,
        buyerName,
        buyerEmail,
        buyerPhone: buyerPhone ?? null,
        transactionRef,
      })
      .returning();

    // Decrement stock and increment totalSold
    await db
      .update(productsTable)
      .set({
        stock: product.stock - quantity,
        totalSold: product.totalSold + quantity,
      })
      .where(eq(productsTable.id, productId));

    res.status(201).json(formatOrder(order, product.name));
  } catch (err) {
    req.log.error({ err }, "Failed to create order");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/shop/orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!order) { res.status(404).json({ error: "Order not found" }); return; }
    const [product] = await db.select({ name: productsTable.name }).from(productsTable).where(eq(productsTable.id, order.productId));
    res.json(formatOrder(order, product?.name ?? "Unknown"));
  } catch (err) {
    req.log.error({ err }, "Failed to get order");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Withdrawals ─────────────────────────────────────────────────────────────

router.get("/shop/withdrawals", async (req, res) => {
  try {
    const withdrawals = await db.select().from(withdrawalsTable).orderBy(desc(withdrawalsTable.createdAt));
    res.json(withdrawals.map(formatWithdrawal));
  } catch (err) {
    req.log.error({ err }, "Failed to list withdrawals");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/shop/withdrawals", async (req, res) => {
  const { amount, currency = "USD", mobileNumber, network, note } = req.body;
  if (!amount || !mobileNumber || !network) {
    res.status(400).json({ error: "amount, mobileNumber, and network are required" });
    return;
  }

  // Check available balance
  try {
    const [revenueRow] = await db
      .select({ total: sql<string>`coalesce(sum(${ordersTable.totalAmount}), 0)` })
      .from(ordersTable)
      .where(eq(ordersTable.paymentStatus, "completed"));

    const [withdrawnRow] = await db
      .select({ total: sql<string>`coalesce(sum(${withdrawalsTable.amount}), 0)` })
      .from(withdrawalsTable)
      .where(sql`${withdrawalsTable.status} in ('pending','processing','completed')`);

    const available = Number(revenueRow?.total ?? 0) - Number(withdrawnRow?.total ?? 0);
    if (Number(amount) > available) {
      res.status(400).json({ error: `Insufficient balance. Available: ${available.toFixed(2)} ${currency}` });
      return;
    }

    const reference = `WDR-${randomUUID().slice(0, 8).toUpperCase()}`;
    const [withdrawal] = await db
      .insert(withdrawalsTable)
      .values({
        amount: String(amount),
        currency,
        mobileNumber,
        network,
        status: "processing",
        reference,
        note: note ?? null,
      })
      .returning();

    res.status(201).json(formatWithdrawal(withdrawal));
  } catch (err) {
    req.log.error({ err }, "Failed to create withdrawal");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Earnings Summary ─────────────────────────────────────────────────────────

router.get("/shop/earnings", async (req, res) => {
  try {
    const [revenueRow] = await db
      .select({ total: sql<string>`coalesce(sum(${ordersTable.totalAmount}), 0)` })
      .from(ordersTable)
      .where(eq(ordersTable.paymentStatus, "completed"));

    const [pendingRow] = await db
      .select({ total: sql<string>`coalesce(sum(${ordersTable.totalAmount}), 0)` })
      .from(ordersTable)
      .where(eq(ordersTable.paymentStatus, "pending"));

    const [withdrawnRow] = await db
      .select({ total: sql<string>`coalesce(sum(${withdrawalsTable.amount}), 0)` })
      .from(withdrawalsTable)
      .where(sql`${withdrawalsTable.status} in ('pending','processing','completed')`);

    const [orderStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        completed: sql<number>`sum(case when ${ordersTable.paymentStatus} = 'completed' then 1 else 0 end)::int`,
      })
      .from(ordersTable);

    const [productStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`sum(case when ${productsTable.isActive} then 1 else 0 end)::int`,
      })
      .from(productsTable);

    const totalRevenue = Number(revenueRow?.total ?? 0);
    const pendingRevenue = Number(pendingRow?.total ?? 0);
    const totalWithdrawn = Number(withdrawnRow?.total ?? 0);
    const availableBalance = totalRevenue - totalWithdrawn;

    const recentOrders = await db
      .select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.createdAt))
      .limit(5);

    const enrichedOrders = await Promise.all(
      recentOrders.map(async (o) => {
        const [product] = await db.select({ name: productsTable.name }).from(productsTable).where(eq(productsTable.id, o.productId));
        return formatOrder(o, product?.name ?? "Unknown");
      }),
    );

    const recentWithdrawals = await db
      .select()
      .from(withdrawalsTable)
      .orderBy(desc(withdrawalsTable.createdAt))
      .limit(5);

    res.json({
      totalRevenue,
      pendingRevenue,
      availableBalance,
      totalWithdrawn,
      totalOrders: orderStats?.total ?? 0,
      completedOrders: orderStats?.completed ?? 0,
      totalProducts: productStats?.total ?? 0,
      activeProducts: productStats?.active ?? 0,
      recentOrders: enrichedOrders,
      recentWithdrawals: recentWithdrawals.map(formatWithdrawal),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get earnings summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    price: Number(p.price),
    currency: p.currency,
    stock: p.stock,
    imageUrl: p.imageUrl ?? null,
    category: p.category ?? null,
    isActive: p.isActive,
    totalSold: p.totalSold,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

function formatOrder(o: typeof ordersTable.$inferSelect, productName: string) {
  return {
    id: o.id,
    productId: o.productId,
    productName,
    quantity: o.quantity,
    totalAmount: Number(o.totalAmount),
    currency: o.currency,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    buyerName: o.buyerName,
    buyerEmail: o.buyerEmail,
    buyerPhone: o.buyerPhone ?? null,
    transactionRef: o.transactionRef ?? null,
    createdAt: o.createdAt.toISOString(),
  };
}

function formatWithdrawal(w: typeof withdrawalsTable.$inferSelect) {
  return {
    id: w.id,
    amount: Number(w.amount),
    currency: w.currency,
    mobileNumber: w.mobileNumber,
    network: w.network,
    status: w.status,
    reference: w.reference ?? null,
    note: w.note ?? null,
    createdAt: w.createdAt.toISOString(),
  };
}

export default router;
