/**
 * HR data access against the NestJS API (replaces the Supabase `hrOptions`/`hrAction`
 * in the removed `lib/hr/data.ts`). The read bundle at `GET /hr/overview` mirrors the old
 * query bundle; the API returns camelCase entities (and raw snake_case payroll rows), so we
 * normalise the whole payload to the snake_case shape `hr-workspace.tsx` already renders.
 */
import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

type Row = Record<string, any>;
type ActionValues = Record<string, string | number | boolean>;

const snakeKey = (k: string) => k.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);

/** Recursively convert object keys to snake_case; already-snake keys pass through unchanged. */
function toSnake<T>(value: T): T {
  if (Array.isArray(value)) return value.map(toSnake) as unknown as T;
  if (value && typeof value === "object" && (value as object).constructor === Object) {
    const out: Row = {};
    for (const [k, v] of Object.entries(value as Row)) out[snakeKey(k)] = toSnake(v);
    return out as T;
  }
  return value;
}

export interface HrOverview {
  uid: string;
  admin: boolean;
  employees: Row[];
  time: Row[];
  weeks: Row[];
  leave: Row[];
  runs: Row[];
  items: Row[];
  projects: Row[];
  tasks: Row[];
  profiles: Row[];
  roles: Row[];
}

export async function fetchHrOverview(): Promise<HrOverview> {
  return toSnake(await apiClient.get<HrOverview>("/hr/overview"));
}

/** Same query key as the old bundle, so existing `invalidateQueries(['hr-operations'])` keeps working. */
export const hrOverviewOptions = queryOptions({
  queryKey: ["hr-operations"],
  queryFn: fetchHrOverview,
});

const str = (v: unknown): string => String(v ?? "");
const opt = (v: unknown): string | undefined => (v ? String(v) : undefined);
const num = (v: unknown): number => Number(v ?? 0);

/**
 * Maps the workspace's action strings (formerly the `hr_action` SQL RPC) to REST endpoints.
 * Values arrive snake_cased from the form; bodies are sent camelCase per the API DTOs.
 */
export async function hrAction(action: string, v: ActionValues): Promise<unknown> {
  switch (action) {
    case "log_time":
      return apiClient.post("/hr/timesheets", {
        workDate: str(v.work_date),
        hours: num(v.hours),
        description: str(v.description),
        projectId: opt(v.project_id),
        taskId: opt(v.task_id),
        billable: v.billable === true,
      });
    case "remove_time":
      return apiClient.delete(`/hr/timesheets/${v.id}`);
    case "submit_week":
      return apiClient.post(`/hr/weeks/${v.week_start}/submit`);
    case "review_week":
      return apiClient.post(`/hr/weeks/${v.id}/review`, {
        decision: str(v.decision),
        note: opt(v.note),
      });
    case "request_leave":
      return apiClient.post("/hr/leave-requests", {
        leaveType: str(v.leave_type),
        startDate: str(v.start_date),
        endDate: str(v.end_date),
        reason: opt(v.reason),
      });
    case "review_leave":
      return apiClient.post(`/hr/leave-requests/${v.id}/review`, {
        decision: str(v.decision),
        note: opt(v.note),
      });
    case "cancel_leave":
      return apiClient.post(`/hr/leave-requests/${v.id}/cancel`);
    case "onboard":
      return apiClient.post("/hr/employees/onboard", {
        fullName: str(v.full_name),
        salary: num(v.salary),
        annualLeaveDays: num(v.annual_leave_days),
        email: opt(v.email),
        userId: opt(v.user_id),
        department: opt(v.department),
        jobTitle: opt(v.job_title),
        hireDate: opt(v.hire_date),
      });
    case "link_employee":
      return apiClient.post(`/hr/employees/${v.id}/link`, { userId: str(v.account) });
    case "employment":
      return apiClient.patch(`/hr/employees/${v.id}/employment`, { status: str(v.status) });
    case "payroll_create":
      return apiClient.post("/payroll/runs", { period: str(v.period) });
    case "payroll_adjust":
      return apiClient.patch(`/payroll/runs/${v.run_id}/items/${v.id}`, {
        allowance: num(v.allowance),
        deductions: num(v.deductions),
        note: str(v.note),
      });
    case "payroll_approve":
      return apiClient.post(`/payroll/runs/${v.id}/approve`);
    case "payroll_pay":
      return apiClient.post(`/payroll/runs/${v.id}/pay`, { paymentReference: str(v.reference) });
    default:
      throw new Error(`Unknown HR action: ${action}`);
  }
}
