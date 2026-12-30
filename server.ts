import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import {
  calculateFinancialSummary,
  calculateOrderTotals,
  computeInventoryAlerts,
  hasReservationConflict,
} from './src/lib/businessLogic.ts';
import { DEFAULT_SETTINGS, SEED_MENU_ITEMS } from './src/lib/seedData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_AGENT_TASKS = [
  'DAILY_SALES_REPORT',
  'MONTHLY_SALES_REPORT',
  'SALES_TREND_ANALYSIS',
  'LOW_STOCK_DETECTION',
  'EXPIRY_SCAN',
  'DAMAGE_COST_SUMMARY',
  'REPLENISHMENT_PLAN',
  'PROFITABILITY_ANALYSIS',
  'SEATING_SUGGESTION',
] as const;

const PROHIBITED_AI_ACTIONS = [
  'VERIFY_PAYMENT',
  'CHANGE_PRICE',
  'DELETE_FINANCIAL_RECORD',
  'AUTO_APPROVE_PROPOSAL',
  'CERTIFY_FOOD_SAFETY',
];

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'ayam-penyet-88-api' });
  });

  // Server-side price validation endpoint (never trusts client prices)
  const validateOrderSchema = z.object({
    items: z
      .array(
        z.object({
          menuItemId: z.string().min(1).max(80),
          quantity: z.number().int().min(1).max(99),
        }),
      )
      .min(1)
      .max(50),
    orderType: z.enum(['DINE_IN', 'TAKEAWAY']),
    tableNumber: z.string().max(20).optional(),
    menuCatalog: z.array(z.any()).optional(),
    taxRate: z.number().min(0).max(0.25).optional(),
  });

  app.post('/api/orders/validate', (req: Request, res: Response) => {
    const parsed = validateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order payload.', details: parsed.error.flatten() });
      return;
    }

    try {
      const catalog = Array.isArray(parsed.data.menuCatalog) && parsed.data.menuCatalog.length > 0
        ? parsed.data.menuCatalog
        : SEED_MENU_ITEMS;
      const totals = calculateOrderTotals(
        parsed.data.items,
        catalog,
        parsed.data.taxRate ?? DEFAULT_SETTINGS.taxRate,
        'srv',
      );
      res.json({
        validated: true,
        ...totals,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Order validation failed.' });
    }
  });

  // Server-side reservation availability & deposit check
  const validateReservationSchema = z.object({
    tableId: z.string().min(1).max(64),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeSlot: z.string().min(3).max(20),
    guests: z.number().int().min(1).max(24),
    existingReservations: z.array(z.any()).default([]),
    depositPerGuest: z.number().min(0).optional(),
    minDeposit: z.number().min(0).optional(),
  });

  app.post('/api/reservations/validate', (req: Request, res: Response) => {
    const parsed = validateReservationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reservation request.' });
      return;
    }
    const { tableId, date, timeSlot, guests, existingReservations, depositPerGuest, minDeposit } =
      parsed.data;
    const conflict = hasReservationConflict(existingReservations, tableId, date, timeSlot);
    if (conflict) {
      res.status(409).json({
        available: false,
        error: 'This table is already reserved or pending for the selected date and time slot.',
      });
      return;
    }
    const perGuest = depositPerGuest ?? DEFAULT_SETTINGS.reservationDepositPerGuest;
    const minimum = minDeposit ?? DEFAULT_SETTINGS.minDepositAmount;
    const depositAmount = Math.max(minimum, guests * perGuest);
    res.json({ available: true, depositAmount });
  });

  // AI Configuration Status
  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const configured = getGeminiClient() !== null;
    res.json({
      configured,
      model: 'gemini-helium',
      allowedAgentTasks: ALLOWED_AGENT_TASKS,
      prohibitedActions: PROHIBITED_AI_ACTIONS,
      message: configured
        ? 'Gemini server integration is configured.'
        : 'GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
  });

  // A. AI Business Assistant (read-only Q&A grounded in authorized snapshot)
  const assistantSchema = z.object({
    question: z.string().min(2).max(1200),
    businessContext: z.record(z.string(), z.unknown()).optional(),
  });

  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    const parsed = assistantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid business question.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        configured: false,
        error:
          'AI Assistant requires GEMINI_API_KEY to be configured in Settings > Secrets. No simulated response was generated.',
      });
      return;
    }

    try {
      const systemInstruction = [
        'You are the AYAM PENYET 88 AI Business Assistant for authorized restaurant administrators.',
        'Answer concisely in plain English with clear Indonesian Rupiah (IDR) figures grounded ONLY in the provided business snapshot.',
        'Clearly distinguish verified figures from estimates or incomplete records.',
        'Never claim to verify payments, change menu prices, delete financial records, certify food safety, or execute database mutations.',
        'If data is missing from the snapshot, say so plainly.',
      ].join(' ');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'text',
            text: `Authorized Business Snapshot:\n${JSON.stringify(parsed.data.businessContext ?? {}, null, 2)}\n\nAdmin Question: ${parsed.data.question}`,
          },
        ],
        system_instruction: systemInstruction,
        store: false,
      });

      res.json({
        configured: true,
        model: 'gemini-helium',
        answer: interaction.output_text ?? 'No textual output returned.',
      });
    } catch (error) {
      console.error('AI Assistant error:', error);
      res.status(502).json({
        error:
          error instanceof Error
            ? `AI service request failed: ${error.message}`
            : 'Unable to reach AI service.',
      });
    }
  });

  // B. AI Business Agent (structured tasks with tool-level permission guards)
  const agentSchema = z.object({
    taskType: z.string().min(2).max(64),
    instruction: z.string().max(600).optional(),
    snapshot: z
      .object({
        orders: z.array(z.any()).optional(),
        ingredients: z.array(z.any()).optional(),
        damagedGoods: z.array(z.any()).optional(),
        bookkeeping: z.array(z.any()).optional(),
        reservations: z.array(z.any()).optional(),
        tables: z.array(z.any()).optional(),
      })
      .optional(),
  });

  app.post('/api/ai/agent/run', async (req: Request, res: Response) => {
    const parsed = agentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid AI agent task request.' });
      return;
    }

    const { taskType, instruction, snapshot } = parsed.data;

    // Server-side tool permission guard
    if (PROHIBITED_AI_ACTIONS.includes(taskType)) {
      res.status(403).json({
        error: `Blocked by server policy: AI Agent is prohibited from executing ${taskType}. Human admin action is required.`,
      });
      return;
    }

    if (!ALLOWED_AGENT_TASKS.includes(taskType as (typeof ALLOWED_AGENT_TASKS)[number])) {
      res.status(400).json({ error: `Unsupported AI agent task type: ${taskType}` });
      return;
    }

    const orders = snapshot?.orders ?? [];
    const ingredients = snapshot?.ingredients ?? [];
    const damagedGoods = snapshot?.damagedGoods ?? [];
    const bookkeeping = snapshot?.bookkeeping ?? [];
    const reservations = snapshot?.reservations ?? [];
    const tables = snapshot?.tables ?? [];

    const alerts = computeInventoryAlerts(ingredients);
    const fin = calculateFinancialSummary(bookkeeping);
    const totalDamageCost = damagedGoods.reduce(
      (sum: number, d: { estimatedCost?: number }) => sum + (Number(d.estimatedCost) || 0),
      0,
    );

    const requiresApproval =
      taskType === 'REPLENISHMENT_PLAN' || taskType === 'SEATING_SUGGESTION';

    const structuredFacts: Record<string, unknown> = {
      taskType,
      orderCount: orders.length,
      completedOrders: orders.filter((o: { status?: string }) => o.status === 'COMPLETED').length,
      financialSummary: fin,
      lowStockItems: alerts.lowStock.map((i) => ({
        name: i.name,
        qty: i.quantity,
        min: i.minThreshold,
        unit: i.unit,
      })),
      expiringSoon: alerts.expiringSoon.map((i) => ({
        name: i.name,
        expiryDate: i.expiryDate,
        daysLeft: i.daysUntilExpiry,
      })),
      expired: alerts.expired.map((i) => ({
        name: i.name,
        expiryDate: i.expiryDate,
      })),
      totalDamageCost,
      pendingReservations: reservations.filter((r: { status?: string }) => r.status === 'PENDING').length,
      tableCount: tables.length,
    };

    const ai = getGeminiClient();
    let summary = '';
    let source: 'GEMINI' | 'SERVER_ANALYSIS' = 'SERVER_ANALYSIS';

    if (ai) {
      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: `Run structured business agent task "${taskType}".\nAdmin instruction: ${instruction ?? 'Standard review.'}\nFacts computed from authorized records:\n${JSON.stringify(structuredFacts, null, 2)}`,
          system_instruction:
            'Produce a crisp operational summary (3-5 sentences) for restaurant management. Never claim to auto-apply changes, verify payments, or certify food safety.',
          store: false,
        });
        summary = interaction.output_text ?? '';
        source = 'GEMINI';
      } catch (error) {
        res.status(502).json({
          error:
            error instanceof Error
              ? `Gemini agent execution failed: ${error.message}`
              : 'Gemini agent execution failed.',
        });
        return;
      }
    } else {
      // Deterministic server-side facts summary, honestly flagged as SERVER_ANALYSIS (no fake AI)
      summary = buildDeterministicTaskSummary(taskType, structuredFacts);
    }

    const proposal = requiresApproval
      ? {
          title:
            taskType === 'REPLENISHMENT_PLAN'
              ? 'Replenishment Draft Proposal'
              : 'Floor-Plan Seating Adjustment Proposal',
          rationale:
            taskType === 'REPLENISHMENT_PLAN'
              ? `Prepared from ${alerts.lowStock.length} low-stock item(s). Human admin must review supplier quantities and approve before ordering.`
              : `Prepared from ${reservations.length} reservation(s) across ${tables.length} tables. Floor-plan coordinates remain unchanged until an admin approves.`,
          proposedAction:
            taskType === 'REPLENISHMENT_PLAN'
              ? { items: alerts.lowStock.map((i) => ({ name: i.name, suggestedQty: Math.max(5, i.minThreshold * 2 - i.quantity), unit: i.unit })) }
              : { pendingReservations: structuredFacts.pendingReservations, suggestion: 'Prioritize Family Booth F1/F2 for parties of 5+ and merge T4+T5 for overflow.' },
        }
      : null;

    res.json({
      taskType,
      source,
      geminiConfigured: ai !== null,
      requiresApproval,
      summary,
      facts: structuredFacts,
      proposal,
      executedAt: new Date().toISOString(),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AYAM PENYET 88 server listening on http://localhost:${PORT}`);
  });
}

function buildDeterministicTaskSummary(
  taskType: string,
  facts: Record<string, unknown>,
): string {
  const fin = facts.financialSummary as ReturnType<typeof calculateFinancialSummary>;
  const low = facts.lowStockItems as Array<{ name: string; qty: number; min: number; unit: string }>;
  const exp = facts.expiringSoon as Array<{ name: string; daysLeft: number }>;
  const expired = facts.expired as Array<{ name: string; expiryDate: string }>;

  switch (taskType) {
    case 'LOW_STOCK_DETECTION':
    case 'REPLENISHMENT_PLAN':
      return low.length > 0
        ? `Server inventory scan found ${low.length} ingredient(s) at or below minimum threshold: ${low.map((i) => `${i.name} (${i.qty}/${i.min} ${i.unit})`).join(', ')}. (Gemini API key not configured; deterministic rule scan used.)`
        : 'All tracked ingredients are currently above their minimum stock threshold.';
    case 'EXPIRY_SCAN':
      return `Found ${expired.length} past-expiry item(s) and ${exp.length} item(s) expiring within 7 days. Physical inspection and disposal remain strictly under human staff responsibility. (Deterministic scan; GEMINI_API_KEY not configured.)`;
    case 'DAMAGE_COST_SUMMARY':
      return `Recorded damaged/spoiled ingredient cost totals IDR ${Number(facts.totalDamageCost || 0).toLocaleString('id-ID')}. All disposal actions require human review.`;
    case 'PROFITABILITY_ANALYSIS':
    case 'DAILY_SALES_REPORT':
    case 'MONTHLY_SALES_REPORT':
    case 'SALES_TREND_ANALYSIS':
      return `Ledger summary across ${fin.entryCount} traceable entry(ies): Revenue IDR ${fin.revenue.toLocaleString('id-ID')}, COGS Purchases IDR ${fin.cogsPurchases.toLocaleString('id-ID')}, Waste Losses IDR ${fin.wasteLosses.toLocaleString('id-ID')}, Operating Expenses IDR ${fin.operatingExpenses.toLocaleString('id-ID')}, Gross Profit IDR ${fin.grossProfit.toLocaleString('id-ID')}, Net Operating Profit IDR ${fin.netOperatingProfit.toLocaleString('id-ID')}. Note: ${fin.hasIncompleteOrEstimated ? 'Includes estimated/incomplete entries.' : 'All entries verified.'}`;
    case 'SEATING_SUGGESTION':
      return `Reviewed ${facts.tableCount} floor-plan tables and ${facts.pendingReservations} pending reservation(s). Proposed seating suggestion awaits admin approval before modifying the floor plan.`;
    default:
      return 'Task completed using server-side deterministic rules (GEMINI_API_KEY not configured).';
  }
}

createServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
