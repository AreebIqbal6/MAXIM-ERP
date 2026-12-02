import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import { getDb, isDatabaseConfigured } from '../db';
import { getAuth } from '../db/auth';
import {
  customers,
  expenses,
  godamStock,
  ledgerEntries,
  ownerAlerts,
  products,
} from '../db/schema';
import {
  CreateInvoiceSchema,
  ExpenseEntrySchema,
  OpeningStockUpdateSchema,
  PaymentEntrySchema,
  StockIntakeSchema,
  TransferStockSchema,
} from '../schemas/erpSchemas';
import {
  emitOwnerAlert,
  type RequestActorContext,
  requireAuthenticatedOperator,
  requireRoles,
} from './middleware/deviceContext';
import {
  fetchBootstrapSnapshot,
  txAddStockIntake,
  txCreateInvoice,
  txScanOverdueInvoices,
  txTransferGodam,
} from './services/erpTransactions';

type AppVariables = {
  actor: RequestActorContext;
};

async function parseBody<T>(req: Request, schema: z.ZodType<T>) {
  try {
    const raw = await req.json();
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? 'Invalid request payload',
      };
    }
    return { ok: true as const, data: parsed.data };
  } catch {
    return { ok: false as const, error: 'Malformed JSON body' };
  }
}

export function createErpApp() {
  const app = new Hono<{ Variables: AppVariables }>().basePath('/api');

  app.use(
    '/*',
    cors({
      origin: (origin) => {
        if (!origin) return '*';
        const allowed = [
          'http://localhost:5173',
          'https://maximerp.vercel.app',
          'https://radiatorfactoryerp.vercel.app',
        ];
        return allowed.includes(origin) ? origin : '';
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Device-Name', 'Idempotency-Key'],
      credentials: true,
    })
  );

  // Health & DB readiness probe
  app.get('/health', (c) => {
    return c.json({
      ok: true,
      service: 'maxim-thermal-erp',
      mode: isDatabaseConfigured() ? 'neon-postgres' : 'standalone-local',
      timestamp: new Date().toISOString(),
    });
  });

  // Better Auth handler
  app.all('/auth/*', async (c) => {
    const auth = getAuth();
    if (!auth) {
      return c.json(
        { ok: false, error: 'Better Auth requires DATABASE_URL & BETTER_AUTH_SECRET.' },
        503
      );
    }
    return auth.handler(c.req.raw);
  });

  // Cron trigger for overdue due-date scan (requires CRON_SECRET)
  app.post('/cron/overdue-scan', async (c) => {
    const secret = process.env.CRON_SECRET;
    const authHeader = c.req.header('authorization');
    if (!secret || authHeader !== `Bearer ${secret}`) {
      return c.json({ ok: false, error: 'Unauthorized cron trigger' }, 401);
    }
    const db = getDb();
    if (!db) {
      return c.json({ ok: false, error: 'Database not configured' }, 503);
    }
    const today = new Date().toISOString().slice(0, 10);
    const scannedAlerts = await txScanOverdueInvoices(db, today);
    return c.json({ ok: true, date: today, alertsGenerated: scannedAlerts });
  });

  // Protected ERP API namespace
  const erp = new Hono<{ Variables: AppVariables }>();
  erp.use('*', requireAuthenticatedOperator);

  erp.get('/bootstrap', async (c) => {
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);
    const snapshot = await fetchBootstrapSnapshot(db);
    return c.json({ ok: true, data: snapshot });
  });

  erp.post('/invoices', async (c) => {
    const parsed = await parseBody(c.req.raw, CreateInvoiceSchema);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);

    const actor = c.get('actor');
    const result = await txCreateInvoice(db, {
      ...parsed.data,
      deviceName: actor.deviceName,
      actorRole: actor.role,
      actorName: actor.userName,
      idempotencyKey: c.req.header('idempotency-key'),
    });

    if (!result.ok) {
      return c.json(result, result.status);
    }
    return c.json(result, 201);
  });

  erp.post('/intake', requireRoles('owner', 'manager', 'godam_keeper'), async (c) => {
    const parsed = await parseBody(c.req.raw, StockIntakeSchema);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);

    const actor = c.get('actor');
    const result = await txAddStockIntake(db, {
      ...parsed.data,
      deviceName: actor.deviceName,
      actorRole: actor.role,
      actorName: actor.userName,
    });
    if (!result.ok) return c.json(result, result.status);
    return c.json(result, 200);
  });

  erp.post('/transfer', requireRoles('owner', 'manager', 'godam_keeper'), async (c) => {
    const parsed = await parseBody(c.req.raw, TransferStockSchema);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);

    const actor = c.get('actor');
    const result = await txTransferGodam(db, {
      ...parsed.data,
      deviceName: actor.deviceName,
      actorRole: actor.role,
      actorName: actor.userName,
    });
    if (!result.ok) return c.json(result, result.status);
    return c.json(result, 200);
  });

  erp.post('/payments', async (c) => {
    const parsed = await parseBody(c.req.raw, PaymentEntrySchema);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, parsed.data.customerId));
    if (!customer) return c.json({ ok: false, error: 'Customer not found' }, 404);

    const actor = c.get('actor');
    const entryId = `lg-${Date.now()}`;
    await db.transaction(async (tx) => {
      await tx.insert(ledgerEntries).values({
        id: entryId,
        date: parsed.data.date,
        partyId: customer.id,
        partyName: customer.name,
        partyType: customer.isWalking ? 'Walking' : 'Customer',
        entryType: parsed.data.entryType,
        method: parsed.data.method,
        debit: 0,
        credit: parsed.data.amount,
        note: parsed.data.note || `${parsed.data.entryType} via ${parsed.data.method}`,
        deviceName: actor.deviceName,
      });

      await emitOwnerAlert(tx, {
        category: 'device_activity',
        severity: 'info',
        deviceName: actor.deviceName,
        actorRole: actor.role,
        actorName: actor.userName,
        title: `Payment received · ${customer.name}`,
        detail: `Rs ${parsed.data.amount.toLocaleString()} (${parsed.data.method})`,
        refId: entryId,
      });
    });

    return c.json({ ok: true, id: entryId }, 201);
  });

  erp.post('/expenses', async (c) => {
    const parsed = await parseBody(c.req.raw, ExpenseEntrySchema);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);

    const actor = c.get('actor');
    const expenseId = `ex-${Date.now()}`;
    await db.transaction(async (tx) => {
      await tx.insert(expenses).values({
        id: expenseId,
        ...parsed.data,
        deviceName: actor.deviceName,
      });

      await emitOwnerAlert(tx, {
        category: 'device_activity',
        severity: 'info',
        deviceName: actor.deviceName,
        actorRole: actor.role,
        actorName: actor.userName,
        title: `Expense entered · ${parsed.data.title}`,
        detail: `Rs ${parsed.data.amount.toLocaleString()} (${parsed.data.category})`,
        refId: expenseId,
      });
    });

    return c.json({ ok: true, id: expenseId }, 201);
  });

  erp.post('/opening-stock', requireRoles('owner', 'manager'), async (c) => {
    const parsed = await parseBody(c.req.raw, OpeningStockUpdateSchema);
    if (!parsed.ok) return c.json({ ok: false, error: parsed.error }, 400);
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);

    const actor = c.get('actor');
    const [prod] = await db
      .select()
      .from(products)
      .where(eq(products.id, parsed.data.productId));
    if (!prod) return c.json({ ok: false, error: 'Product not found' }, 404);

    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({ avgCost: parsed.data.avgCost, updatedAt: new Date() })
        .where(eq(products.id, parsed.data.productId));

      await tx
        .insert(godamStock)
        .values({
          id: `${parsed.data.productId}-${parsed.data.godam}`,
          productId: parsed.data.productId,
          godamId: parsed.data.godam,
          qty: parsed.data.qty,
        })
        .onConflictDoUpdate({
          target: [godamStock.productId, godamStock.godamId],
          set: { qty: parsed.data.qty, updatedAt: new Date() },
        });

      await emitOwnerAlert(tx, {
        category: 'device_activity',
        severity: 'info',
        deviceName: actor.deviceName,
        actorRole: actor.role,
        actorName: actor.userName,
        title: `Opening stock updated (${parsed.data.godam})`,
        detail: `${prod.brand} ${prod.name}: ${parsed.data.qty} pcs @ Rs ${parsed.data.avgCost.toLocaleString()}`,
        refId: prod.id,
      });
    });

    return c.json({ ok: true }, 200);
  });

  erp.post('/alerts/:id/read', async (c) => {
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);
    const alertId = c.req.param('id');
    await db.update(ownerAlerts).set({ read: true }).where(eq(ownerAlerts.id, alertId));
    return c.json({ ok: true });
  });

  erp.get('/backup/export', requireRoles('owner', 'manager'), async (c) => {
    const db = getDb();
    if (!db) return c.json({ ok: false, error: 'Database unavailable' }, 503);
    const snapshot = await fetchBootstrapSnapshot(db);
    return c.json({
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      source: 'neon-postgres',
      ...snapshot,
    });
  });

  app.route('/erp', erp);
  return app;
}

export const erpApp = createErpApp();
