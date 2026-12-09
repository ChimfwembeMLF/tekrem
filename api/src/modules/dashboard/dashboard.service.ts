import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

/** Non-terminal production stages shown in the queue chart, in pipeline order. */
const PRODUCTION_STAGES: { status: string; label: string }[] = [
  { status: 'queued', label: 'Queued' },
  { status: 'prepress', label: 'Prepress' },
  { status: 'printing', label: 'Printing' },
  { status: 'finishing', label: 'Finishing' },
  { status: 'quality_check', label: 'QC' },
];

/**
 * A month-over-month change. `pct` is null when there is no comparable activity last period
 * (a jump from zero has no finite percentage); the client renders that as "New".
 */
export interface KpiDelta {
  pct: number | null;
  direction: 'up' | 'down';
  /** The basis the comparison is computed on, so the UI can caption it honestly. */
  basis: 'revenue' | 'new_records';
}

export interface DashboardOverview {
  kpis: {
    revenueMtd: number;
    currency: string;
    activeProjects: number;
    pendingQuotes: number;
    inProduction: number;
    clients: number;
    lowStock: number;
  };
  /**
   * Month-to-date vs the same day range last month. Revenue compares amounts; the count tiles
   * compare records *created* in each window (intake momentum), since prior point-in-time counts
   * are not recoverable. `lowStock` has no time basis, so it is intentionally absent.
   */
  deltas: {
    revenueMtd: KpiDelta | null;
    activeProjects: KpiDelta | null;
    pendingQuotes: KpiDelta | null;
    inProduction: KpiDelta | null;
    clients: KpiDelta | null;
  };
  revenueSeries: { month: string; revenue: number }[];
  productionQueue: { stage: string; count: number }[];
  activity: {
    title: string;
    body: string | null;
    category: string;
    createdAt: string;
  }[];
}

interface KpiRow {
  revenue_mtd: string;
  revenue_prev: string;
  active_projects: string;
  pending_quotes: string;
  in_production: string;
  clients: string;
  low_stock: string;
  proj_new_this: string;
  proj_new_last: string;
  quote_new_this: string;
  quote_new_last: string;
  job_new_this: string;
  job_new_last: string;
  client_new_this: string;
  client_new_last: string;
}

/**
 * Org-wide KPIs and charts for the staff home dashboard, computed in SQL (one scalar query for the
 * tiles and their month-over-month deltas, plus small grouped queries for the charts) so the
 * landing page never pulls whole tables. Recent activity is the signed-in user's latest
 * notifications (there is no org-wide audit log).
 */
@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async getOverview(userId: string): Promise<DashboardOverview> {
    const [kpiRows, series, queue, activity] = await Promise.all([
      this.dataSource.query<KpiRow[]>(`
        WITH bounds AS (
          SELECT
            date_trunc('month', current_date)                        AS this_start,
            date_trunc('month', current_date) - interval '1 month'   AS last_start,
            -- days elapsed into the current month (0-based), for a fair same-period window
            (current_date - date_trunc('month', current_date)::date) AS elapsed_days
        )
        SELECT
          (SELECT COALESCE(SUM(total), 0) FROM invoices, bounds
             WHERE status NOT IN ('void', 'draft') AND archived_at IS NULL
               AND issue_date >= bounds.this_start::date) AS revenue_mtd,
          (SELECT COALESCE(SUM(total), 0) FROM invoices, bounds
             WHERE status NOT IN ('void', 'draft') AND archived_at IS NULL
               AND issue_date >= bounds.last_start::date
               AND issue_date <= bounds.last_start::date + bounds.elapsed_days) AS revenue_prev,

          (SELECT COUNT(*) FROM projects
             WHERE status NOT IN ('completed', 'cancelled') AND archived_at IS NULL) AS active_projects,
          (SELECT COUNT(*) FROM quotes
             WHERE status IN ('draft', 'sent') AND archived_at IS NULL) AS pending_quotes,
          (SELECT COUNT(*) FROM production_jobs
             WHERE status NOT IN ('completed', 'cancelled') AND archived_at IS NULL) AS in_production,
          (SELECT COUNT(*) FROM clients
             WHERE status <> 'archived' AND archived_at IS NULL) AS clients,
          (SELECT COUNT(*) FROM inventory_items
             WHERE archived_at IS NULL AND reorder_level > 0 AND quantity <= reorder_level) AS low_stock,

          -- intake this period vs the same span last period (created_at)
          (SELECT COUNT(*) FROM projects, bounds WHERE created_at >= bounds.this_start) AS proj_new_this,
          (SELECT COUNT(*) FROM projects, bounds
             WHERE created_at >= bounds.last_start AND created_at < now() - interval '1 month') AS proj_new_last,
          (SELECT COUNT(*) FROM quotes, bounds WHERE created_at >= bounds.this_start) AS quote_new_this,
          (SELECT COUNT(*) FROM quotes, bounds
             WHERE created_at >= bounds.last_start AND created_at < now() - interval '1 month') AS quote_new_last,
          (SELECT COUNT(*) FROM production_jobs, bounds WHERE created_at >= bounds.this_start) AS job_new_this,
          (SELECT COUNT(*) FROM production_jobs, bounds
             WHERE created_at >= bounds.last_start AND created_at < now() - interval '1 month') AS job_new_last,
          (SELECT COUNT(*) FROM clients, bounds WHERE created_at >= bounds.this_start) AS client_new_this,
          (SELECT COUNT(*) FROM clients, bounds
             WHERE created_at >= bounds.last_start AND created_at < now() - interval '1 month') AS client_new_last
      `),
      this.dataSource.query<{ month: string; revenue: string }[]>(`
        SELECT to_char(m, 'Mon') AS month,
               COALESCE((
                 SELECT SUM(i.total) FROM invoices i
                  WHERE i.status NOT IN ('void', 'draft') AND i.archived_at IS NULL
                    AND date_trunc('month', i.issue_date) = m
               ), 0) AS revenue
          FROM generate_series(
                 date_trunc('month', current_date) - interval '6 months',
                 date_trunc('month', current_date),
                 interval '1 month'
               ) AS m
         ORDER BY m
      `),
      this.dataSource.query<{ status: string; n: string }[]>(`
        SELECT status, COUNT(*) AS n FROM production_jobs
         WHERE archived_at IS NULL AND status NOT IN ('completed', 'cancelled')
         GROUP BY status
      `),
      this.dataSource.query<
        {
          title: string;
          body: string | null;
          category: string;
          createdAt: string;
        }[]
      >(
        `SELECT title, body, category, created_at AS "createdAt"
           FROM notifications WHERE user_id = $1
          ORDER BY created_at DESC LIMIT 8`,
        [userId],
      ),
    ]);

    const k = kpiRows[0];
    const countByStatus = new Map(queue.map((r) => [r.status, Number(r.n)]));

    return {
      kpis: {
        revenueMtd: num(k?.revenue_mtd),
        currency: 'ZMW',
        activeProjects: num(k?.active_projects),
        pendingQuotes: num(k?.pending_quotes),
        inProduction: num(k?.in_production),
        clients: num(k?.clients),
        lowStock: num(k?.low_stock),
      },
      deltas: {
        revenueMtd: delta(num(k?.revenue_mtd), num(k?.revenue_prev), 'revenue'),
        activeProjects: delta(
          num(k?.proj_new_this),
          num(k?.proj_new_last),
          'new_records',
        ),
        pendingQuotes: delta(
          num(k?.quote_new_this),
          num(k?.quote_new_last),
          'new_records',
        ),
        inProduction: delta(
          num(k?.job_new_this),
          num(k?.job_new_last),
          'new_records',
        ),
        clients: delta(
          num(k?.client_new_this),
          num(k?.client_new_last),
          'new_records',
        ),
      },
      revenueSeries: series.map((r) => ({
        month: r.month,
        revenue: Number(r.revenue),
      })),
      productionQueue: PRODUCTION_STAGES.map((s) => ({
        stage: s.label,
        count: countByStatus.get(s.status) ?? 0,
      })),
      activity,
    };
  }
}

function num(v: string | undefined): number {
  return Number(v ?? 0);
}

/**
 * Month-over-month change of `current` against `previous`. Returns null when neither period had
 * activity; when only the previous period was empty, `pct` is null (a rise from zero — shown as
 * "New") with an upward direction.
 */
function delta(
  current: number,
  previous: number,
  basis: KpiDelta['basis'],
): KpiDelta | null {
  if (current === 0 && previous === 0) {
    return null;
  }
  if (previous === 0) {
    return { pct: null, direction: 'up', basis };
  }
  const pct = ((current - previous) / previous) * 100;
  return {
    pct: Math.round(pct * 10) / 10,
    direction: pct >= 0 ? 'up' : 'down',
    basis,
  };
}
