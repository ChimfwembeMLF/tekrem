/**
 * Shared data layer for the client portal. Every portal tab reads from these query options so
 * the same records are fetched once and cached across Overview / Projects / Invoices / Support.
 * All four resources are auto-scoped to the signed-in customer's linked client by the backend
 * portal read policies, so no explicit client filter is needed here.
 */
import { queryOptions } from "@tanstack/react-query";
import { listRecords } from "@/features/records";
import { apiClient } from "@/lib/api-client";

export interface PortalClient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  industry: string | null;
  status: string | null;
}

export interface PortalProject {
  id: string;
  name: string;
  status: string;
  progress: number | null;
  projectType: string | null;
  startDate: string | null;
  dueDate: string | null;
  description: string | null;
}

export interface PortalInvoice {
  id: string;
  invoiceNumber: string;
  status: string;
  currency: string | null;
  total: number | null;
  amountPaid: number | null;
  issueDate: string | null;
  dueDate: string | null;
}

export interface PortalQuote {
  id: string;
  quoteNumber: string;
  title: string;
  status: string;
  currency: string | null;
  total: number | null;
  issueDate: string | null;
  validUntil: string | null;
}

export interface PortalTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  status: string;
  priority: string;
  category: string | null;
  createdAt: string;
}

const RECENT = { take: 100, sort: "createdAt", order: "DESC" as const };

export const portalClientQuery = queryOptions({
  queryKey: ["portal", "clients"],
  queryFn: () => listRecords<PortalClient>("clients", { take: 5 }),
});

export const portalProjectsQuery = queryOptions({
  queryKey: ["portal", "projects"],
  queryFn: () => listRecords<PortalProject>("projects", RECENT),
});

export const portalInvoicesQuery = queryOptions({
  queryKey: ["portal", "invoices"],
  queryFn: () => listRecords<PortalInvoice>("invoices", RECENT),
});

export const portalTicketsQuery = queryOptions({
  queryKey: ["portal", "tickets"],
  queryFn: () => listRecords<PortalTicket>("support-tickets", RECENT),
});

export const portalQuotesQuery = queryOptions({
  queryKey: ["portal", "quotes"],
  queryFn: () => listRecords<PortalQuote>("quotes", RECENT),
});

/** Customer accepts or declines a quotation awaiting their response. */
export const respondToQuote = (id: string, action: "accept" | "reject") =>
  apiClient.post<PortalQuote>(`/quotes/${id}/respond`, { action });

export const quoteNeedsResponse = (q: PortalQuote) => q.status === "sent";

export interface PortalLineItem {
  id: string;
  description: string;
  quantity: string | number;
  unit: string | null;
  unitPrice: string | number;
  lineTotal: string | number;
}

export interface PortalPayment {
  id: string;
  amount: string | number;
  method: string;
  reference: string | null;
  paidAt: string;
}

export interface PortalPhase {
  id: string;
  name: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
}

export interface PortalMilestone {
  id: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
}

export interface PortalQuoteFull extends PortalQuote {
  subtotal: number | null;
  taxRate: number | null;
  taxAmount: number | null;
  discount: number | null;
  notes: string | null;
}

export interface PortalInvoiceFull extends PortalInvoice {
  subtotal: number | null;
  taxRate: number | null;
  taxAmount: number | null;
  discount: number | null;
  notes: string | null;
}

export const portalQuoteDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["portal", "quote", id],
    queryFn: () =>
      apiClient.get<{ quote: PortalQuoteFull; items: PortalLineItem[] }>(`/quotes/${id}/detail`),
  });

export const portalInvoiceDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["portal", "invoice", id],
    queryFn: () =>
      apiClient.get<{
        invoice: PortalInvoiceFull;
        items: PortalLineItem[];
        payments: PortalPayment[];
      }>(`/invoices/${id}/detail`),
  });

export const portalProjectDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["portal", "project", id],
    queryFn: () =>
      apiClient.get<{
        project: PortalProject & { contractValue: number | null; code: string | null };
        phases: PortalPhase[];
        milestones: PortalMilestone[];
      }>(`/projects/${id}/detail`),
  });

export const invoiceBalance = (i: PortalInvoice) =>
  Number(i.total ?? 0) - Number(i.amountPaid ?? 0);

export interface PayLink {
  reference: string;
  qrUrl: string | null;
  qrPngBase64?: string;
  amountMinor: number;
  currency: string;
  status: string;
}

/** Create (or reuse) a Relay mobile-money pay link for an invoice's outstanding balance. */
export const createInvoicePayLink = (id: string) =>
  apiClient.post<PayLink>(`/invoices/${id}/pay-link`);

/** Whether mobile-money collection is configured — used to hide the pay option when it isn't. */
export const mobileMoneyEnabledQuery = queryOptions({
  queryKey: ["mobile-money", "enabled"],
  queryFn: () => apiClient.get<{ enabled: boolean }>("/invoices/mobile-money/enabled"),
  staleTime: 5 * 60_000,
});

export const isOpenProject = (p: PortalProject) => !["completed", "cancelled"].includes(p.status);

export const isOpenTicket = (t: PortalTicket) => !["resolved", "closed"].includes(t.status);
