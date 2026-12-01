/**
 * A branded, email-client-safe HTML layout for Tekrem account emails. Table-based with inline
 * styles (Gmail/Outlook strip <style> and modern CSS), violet brand header, a single CTA, and a
 * plain-link fallback. A logo image is shown when `logoUrl` is set, otherwise a text wordmark.
 */
export interface BrandedEmail {
  /** Short heading shown in the email body and used as the hidden preheader. */
  heading: string;
  /** One or more plain-text paragraphs (rendered as <p>). */
  paragraphs: string[];
  /** Optional call-to-action button. */
  cta?: { label: string; url: string };
  /** Small muted note under the CTA (e.g. expiry / "ignore if…"). */
  note?: string;
  /** Absolute https URL of the logo; falls back to a text wordmark when absent. */
  logoUrl?: string;
}

const BRAND = {
  name: 'Tekrem Innovations',
  primary: '#5B3FB0',
  accent: '#8B7AE0',
  page: '#f4f2fb',
  card: '#ffffff',
  text: '#1f2430',
  muted: '#6b7280',
  border: '#ece8f7',
  site: 'tekreminnovations.com',
};

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function renderBrandedEmail(email: BrandedEmail): string {
  const year = new Date().getFullYear();
  const brandMark = email.logoUrl
    ? `<img src="${esc(email.logoUrl)}" alt="${BRAND.name}" height="34" style="height:34px;display:block;border:0;outline:none;" />`
    : `<span style="font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:.14em;color:#ffffff;text-transform:uppercase;">Tekrem</span>`;

  const paragraphs = email.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${BRAND.text};">${esc(p)}</p>`,
    )
    .join('');

  const cta = email.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;">
         <tr><td style="border-radius:10px;background:${BRAND.primary};background-image:linear-gradient(90deg,${BRAND.primary},${BRAND.accent});">
           <a href="${esc(email.cta.url)}" style="display:inline-block;padding:13px 26px;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${esc(email.cta.label)}</a>
         </td></tr>
       </table>
       <p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:${BRAND.muted};">If the button doesn't work, copy this link into your browser:<br/><a href="${esc(email.cta.url)}" style="color:${BRAND.primary};word-break:break-all;">${esc(email.cta.url)}</a></p>`
    : '';

  const note = email.note
    ? `<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:${BRAND.muted};">${esc(email.note)}</p>`
    : '';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(email.heading)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.page};">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(email.heading)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.page};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
        <tr><td style="padding:10px 6px 18px;">${brandMark}</td></tr>
        <tr><td style="background:${BRAND.card};border:1px solid ${BRAND.border};border-radius:16px;padding:34px 34px 30px;">
          <h1 style="margin:0 0 18px;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:20px;line-height:1.3;color:${BRAND.text};">${esc(email.heading)}</h1>
          ${paragraphs}
          ${cta}
          ${note}
        </td></tr>
        <tr><td style="padding:20px 10px;text-align:center;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:${BRAND.muted};">
          <p style="margin:0 0 4px;">${BRAND.name} · ERP &amp; Creative Solutions</p>
          <p style="margin:0;"><a href="https://${BRAND.site}" style="color:${BRAND.muted};text-decoration:none;">${BRAND.site}</a> · &copy; ${year} ${BRAND.name}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}
