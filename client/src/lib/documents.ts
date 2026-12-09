/**
 * Printable Tekrem documents (Quotation & Tax Invoice).
 *
 * Reproduces the layout of the official Tekrem Innovations quotation / tax-invoice stationery:
 * logo + company block header, big coloured title, M/s + No. + Date fields, a bordered
 * Qty / Description / Unit Price / Amount table, a Sub-Total / VAT / Grand Total box, the
 * prepared-by / received-by signatures, and the footer with contact + bank details.
 *
 * It opens the document in a new window and triggers the browser print dialog, from which the
 * user can save a PDF — the same "download" pattern used for payslips. No PDF library required.
 */
import tekremLogo from "@/assets/tekrem-logo.png";
import type { Organization } from "@/features/organization";

/** Absolute URL to the bundled logo so it loads inside the (about:blank) print window. */
const DEFAULT_LOGO_URL =
  typeof window !== "undefined" ? new URL(tekremLogo, window.location.origin).href : tekremLogo;

export interface DocumentLine {
  quantity: number | string;
  description: string;
  unitPrice: number;
  amount: number;
}

export interface PrintDocumentOptions {
  kind: "quotation" | "invoice";
  org?: Organization;
  /** Document number (quoteNumber / invoiceNumber). */
  number?: string | null;
  /** Issue date (ISO). */
  date?: string | null;
  /** Quotation only: valid-until date (ISO). */
  validUntil?: string | null;
  /** Invoice only: due date (ISO). */
  dueDate?: string | null;
  /** Invoice only: customer order number. */
  orderNumber?: string | null;
  /** Invoice only: the client's TPIN. */
  clientTpin?: string | null;
  clientName?: string | null;
  clientAddress?: string | null;
  items: DocumentLine[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount?: number;
  total: number;
  currency?: string;
  notes?: string | null;
}

/** Bank details shown on each document type (as per the official stationery). */
const BANK_DETAILS: Record<PrintDocumentOptions["kind"], Record<string, string>> = {
  quotation: {
    "Bank Name": "Indo Zambia Bank",
    Branch: "Longacres",
    "Account Name": "Tekrem Innovations",
    "Account Number": "0342040000170",
  },
  invoice: {
    "Bank Name": "Standard Chartered",
    "Account Name": "Temwani Tembo",
    "Account Number": "0104305838000",
  },
};

const esc = (t: unknown) =>
  String(t ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );

const fmtDate = (v: string | null | undefined) =>
  v
    ? new Date(v).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })
    : "";

/** Currency symbol used in the totals labels (ZMW → "K" to match the stationery). */
const symbol = (code: string) => (code === "ZMW" ? "K" : code);

export function printTekremDocument(opts: PrintDocumentOptions) {
  const currency = opts.currency ?? opts.org?.currency ?? "ZMW";
  const num = (v: number | null | undefined) =>
    Number(v ?? 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const isInvoice = opts.kind === "invoice";
  const title = isInvoice ? "TAX INVOICE" : "QUOTATION";
  const titleColor = isInvoice ? "#e4002b" : "#111827";

  const org = opts.org;
  const companyName = (org?.name ?? "Tekrem Innovations").toUpperCase();
  const addressParts = [org?.addressLine, org?.city, org?.country].filter(Boolean).join(", ");
  const companyAddress = addressParts || "Plot No. 03/84 off Esther Lungu Road, Lusaka Zambia.";
  const phone = org?.phone ?? "+260 976607840 / +260 972820967 / +260 976161521";
  const email = org?.email ?? "tekremsolutions@gmail.com";
  const website = org?.website ?? "www.tekreminnovations.com";
  const tpin = org?.tpin ?? "2003620656";

  const logoSrc = org?.logoUrl || DEFAULT_LOGO_URL;
  const logo = `<img src="${esc(logoSrc)}" alt="${esc(companyName)}" class="logo-img" />`;

  const bodyRows = opts.items
    .map(
      (it) => `<tr>
        <td class="c">${esc(it.quantity)}</td>
        <td>${esc(it.description)}</td>
        <td class="r">${num(it.unitPrice)}</td>
        <td class="r">${num(it.amount)}</td>
      </tr>`,
    )
    .join("");

  // Pad to a minimum number of rows so short documents still fill the ruled area.
  const minRows = 12;
  const padCount = Math.max(0, minRows - opts.items.length);
  const padRows = Array.from(
    { length: padCount },
    () => `<tr><td class="c">&nbsp;</td><td></td><td></td><td></td></tr>`,
  ).join("");

  const vatLabel = `VAT ${opts.taxRate ?? 0}%`;
  const discountRow =
    opts.discount && opts.discount > 0
      ? `<tr><td class="t-label">Discount</td><td class="t-box">${num(opts.discount)}</td></tr>`
      : "";

  const bank = BANK_DETAILS[opts.kind];
  const bankRows = Object.entries(bank)
    .map(([k, v]) => `<p><strong>${esc(k)}:</strong> ${esc(v)}</p>`)
    .join("");

  // Top-left meta differs: quotation shows company TPIN, invoice shows an (empty) client TPIN field.
  const leftMeta = isInvoice
    ? `<p class="field"><strong>Client TPIN</strong> <span class="fill">${esc(opts.clientTpin ?? "")}</span></p>`
    : `<p class="field"><strong class="accent">TPIN:</strong> ${esc(tpin)}</p>`;

  // Right-side meta rows (No. / Order No. / Date).
  const rightMeta = [
    `<p class="field"><strong>No.</strong> <span class="fill">${esc(opts.number ?? "")}</span></p>`,
    isInvoice
      ? `<p class="field">Order No.: <span class="fill">${esc(opts.orderNumber ?? "")}</span></p>`
      : "",
    `<p class="field">Date: <span class="fill">${esc(fmtDate(opts.date) || "")}</span></p>`,
    !isInvoice && opts.validUntil
      ? `<p class="field">Valid until: <span class="fill">${esc(fmtDate(opts.validUntil))}</span></p>`
      : "",
    isInvoice && opts.dueDate
      ? `<p class="field">Due: <span class="fill">${esc(fmtDate(opts.dueDate))}</span></p>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const invoiceTpinTop = isInvoice
    ? `<p class="field tpin-top"><strong class="accent">TPIN:</strong> ${esc(tpin)}</p>`
    : "";

  const notesBlock = opts.notes
    ? `<div class="notes"><strong>Notes</strong><p>${esc(opts.notes)}</p></div>`
    : "";

  const docTitle = `${title} ${opts.number ?? ""}`.trim();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(docTitle)}</title>
<style>
  :root { --ink:#0d3a69; --line:#1f2937; }
  * { box-sizing: border-box; }
  /* margin:0 removes the browser's own print header/footer (URL, date, page numbers). */
  @page { size: A4; margin: 0; }
  body { font-family: "Helvetica Neue", Arial, sans-serif; color: var(--ink); margin: 0; font-size: 12px; }
  .sheet { max-width: 800px; margin: 0 auto; padding: 14mm; }
  .logo-img { height: 58px; max-width: 280px; object-fit: contain; }
  .brandbar { height: 6px; border-radius: 3px; background: linear-gradient(to right, #7c3aed, #e4002b); }
  header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin: 14px 0 6px; }
  .logo-mark { display: flex; flex-direction: column; }
  .logo-name { font-size: 30px; font-weight: 800; letter-spacing: 1px; background: linear-gradient(to right,#7c3aed,#e4002b); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .logo-tag { font-size: 8px; font-weight: 700; letter-spacing: 2px; color: #6b7280; }
  .company { text-align: right; }
  .company .name { font-size: 16px; font-weight: 800; color: #111827; }
  .company .addr { font-size: 11px; color: #374151; line-height: 1.35; }
  .title { text-align: center; font-size: 40px; font-weight: 800; letter-spacing: 1px; color: ${titleColor}; margin: 6px 0 14px; }
  .meta { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 6px; }
  .meta .col { flex: 1; }
  .meta .col.right { text-align: left; }
  .field { margin: 4px 0; font-size: 12px; }
  .accent { color: #4338ca; }
  .fill { display: inline-block; min-width: 120px; border-bottom: 1px dotted #9ca3af; }
  .msto { margin-top: 10px; }
  .msto .fill { min-width: 260px; }
  .tpin-top { text-align: right; }
  table.items { width: 100%; border-collapse: collapse; margin-top: 10px; }
  table.items th, table.items td { border: 1px solid var(--line); padding: 6px 8px; font-size: 12px; }
  table.items th { background: #f3f4f6; color: #111827; text-align: left; }
  table.items th.c, table.items td.c { text-align: center; width: 48px; }
  table.items th.r, table.items td.r { text-align: right; width: 110px; white-space: nowrap; }
  table.items td { height: 22px; }
  .lower { display: flex; justify-content: space-between; gap: 24px; margin-top: 4px; }
  .sign { font-size: 12px; padding-top: 10px; }
  .sign p { margin: 10px 0; }
  .sign .line { display: inline-block; min-width: 220px; border-bottom: 1px dotted #9ca3af; }
  table.totals { border-collapse: collapse; margin-top: 6px; }
  table.totals td { padding: 6px 8px; font-size: 13px; }
  table.totals .t-label { text-align: right; font-weight: 700; }
  table.totals .t-box { border: 1px solid var(--line); min-width: 130px; text-align: right; font-weight: 700; }
  .notes { margin-top: 14px; font-size: 11px; color: #374151; }
  .notes p { margin: 4px 0; white-space: pre-wrap; }
  footer { margin-top: 18px; }
  .foot-grid { display: flex; justify-content: space-between; gap: 24px; align-items: flex-end; }
  .contact { font-size: 11px; color: #4338ca; line-height: 1.5; }
  .bank { font-size: 11px; color: #4338ca; text-align: right; }
  .bank p { margin: 2px 0; }
  .bank strong { color: #1e3a8a; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="brandbar"></div>
    <header>
      <div>${logo}</div>
      <div class="company">
        <div class="name">${esc(companyName)}</div>
        <div class="addr">${esc(companyAddress)}</div>
        ${invoiceTpinTop}
      </div>
    </header>

    <div class="title">${esc(title)}</div>

    <div class="meta">
      <div class="col">${leftMeta}</div>
      <div class="col right">${rightMeta}</div>
    </div>

    <div class="meta msto">
      <div class="col">
        <p class="field">M/s <span class="fill">${esc(opts.clientName ?? "")}</span></p>
        <p class="field"><span class="fill">${esc(opts.clientAddress ?? "")}</span></p>
      </div>
    </div>

    <table class="items">
      <thead>
        <tr>
          <th class="c">Qty</th>
          <th>Description</th>
          <th class="r">Unit Price</th>
          <th class="r">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${bodyRows}
        ${padRows}
      </tbody>
    </table>

    <div class="lower">
      <div class="sign">
        <p>Prepared by: <span class="line"></span></p>
        <p>Signature: <span class="line"></span></p>
        <p>Received by: <span class="line"></span></p>
        <p>Signature: <span class="line"></span></p>
      </div>
      <table class="totals">
        <tr><td class="t-label">Sub-Total</td><td class="t-box">${num(opts.subtotal)}</td></tr>
        ${discountRow}
        <tr><td class="t-label">${esc(vatLabel)}</td><td class="t-box">${num(opts.taxAmount)}</td></tr>
        <tr><td class="t-label">Grand Total ${esc(symbol(currency))}</td><td class="t-box">${num(opts.total)}</td></tr>
      </table>
    </div>

    ${notesBlock}

    <footer>
      <div class="brandbar"></div>
      <div class="foot-grid">
        <div class="contact">
          ${esc(companyAddress)}<br/>
          Cell: ${esc(phone)}<br/>
          Email: ${esc(email)}<br/>
          Website: ${esc(website)}
        </div>
        <div class="bank">${bankRows}</div>
      </div>
    </footer>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.focus();window.print();},350);};</script>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) {
    return false;
  }
  w.document.write(html);
  w.document.close();
  return true;
}
