import { Router } from "express";
import { db } from "@workspace/db";
import {
  ordersTable, withdrawalsTable, productsTable,
  membersTable, projectsTable, tasksTable,
} from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/admin/transactions", async (req, res) => {
  const type = (req.query.type as string) ?? "all";
  const limit = Math.min(Number(req.query.limit ?? 50), 200);

  try {
    const result: any = {};

    if (type === "all" || type === "orders") {
      const orders = await db
        .select()
        .from(ordersTable)
        .orderBy(desc(ordersTable.createdAt))
        .limit(limit);

      result.orders = await Promise.all(
        orders.map(async (o) => {
          const [product] = await db
            .select({ name: productsTable.name })
            .from(productsTable)
            .where(eq(productsTable.id, o.productId));
          const [member] = o.memberId
            ? await db.select({ name: membersTable.name }).from(membersTable).where(eq(membersTable.id, o.memberId))
            : [null];
          return {
            id: o.id,
            productId: o.productId,
            productName: product?.name ?? "Unknown",
            memberId: o.memberId ?? null,
            memberName: member?.name ?? null,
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
        }),
      );
    }

    if (type === "all" || type === "withdrawals") {
      const withdrawals = await db
        .select()
        .from(withdrawalsTable)
        .orderBy(desc(withdrawalsTable.createdAt))
        .limit(limit);

      result.withdrawals = await Promise.all(
        withdrawals.map(async (w) => {
          const [member] = w.memberId
            ? await db.select({ name: membersTable.name }).from(membersTable).where(eq(membersTable.id, w.memberId))
            : [null];
          return {
            id: w.id,
            memberId: w.memberId ?? null,
            memberName: member?.name ?? null,
            amount: Number(w.amount),
            currency: w.currency,
            mobileNumber: w.mobileNumber,
            network: w.network,
            status: w.status,
            reference: w.reference ?? null,
            note: w.note ?? null,
            createdAt: w.createdAt.toISOString(),
          };
        }),
      );
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to get admin transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/stats", async (req, res) => {
  try {
    const [orderStats] = await db.select({
      totalOrders: sql<number>`count(*)::int`,
      totalRevenue: sql<number>`coalesce(sum(${ordersTable.totalAmount}), 0)::float`,
      completedOrders: sql<number>`sum(case when ${ordersTable.paymentStatus}='completed' then 1 else 0 end)::int`,
    }).from(ordersTable);

    const [withdrawalStats] = await db.select({
      totalWithdrawals: sql<number>`count(*)::int`,
      totalWithdrawn: sql<number>`coalesce(sum(${withdrawalsTable.amount}), 0)::float`,
    }).from(withdrawalsTable);

    const [memberStats] = await db.select({
      total: sql<number>`count(*)::int`,
      admins: sql<number>`sum(case when ${membersTable.isAdmin} then 1 else 0 end)::int`,
    }).from(membersTable);

    const [projectStats] = await db.select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`sum(case when ${projectsTable.status}='active' then 1 else 0 end)::int`,
    }).from(projectsTable);

    const [taskStats] = await db.select({
      total: sql<number>`count(*)::int`,
      done: sql<number>`sum(case when ${tasksTable.status}='done' then 1 else 0 end)::int`,
    }).from(tasksTable);

    res.json({
      totalOrders: orderStats?.totalOrders ?? 0,
      totalRevenue: orderStats?.totalRevenue ?? 0,
      completedOrders: orderStats?.completedOrders ?? 0,
      totalWithdrawals: withdrawalStats?.totalWithdrawals ?? 0,
      totalWithdrawn: withdrawalStats?.totalWithdrawn ?? 0,
      totalMembers: memberStats?.total ?? 0,
      adminMembers: memberStats?.admins ?? 0,
      totalProjects: projectStats?.total ?? 0,
      activeProjects: projectStats?.active ?? 0,
      totalTasks: taskStats?.total ?? 0,
      completedTasks: taskStats?.done ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get admin stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
