/**
 * Builds a Word (.docx) document from a project's documentation tree.
 * Follows standard Word conventions: Times New Roman, 1" margins, 1.15 line
 * spacing, styled headings, a logo + project badges cover block, and a
 * page-numbered footer. Markdown content is converted to native Word elements.
 */
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertInchesToTwip,
} from "docx";
import { marked } from "marked";
import tekremLogo from "@/assets/tekrem-logo.png";
import { humanize } from "@/lib/erp";

const LOGO_URL =
  typeof window !== "undefined" ? new URL(tekremLogo, window.location.origin).href : tekremLogo;

const BRAND = "0D3A69";
const GREEN = "2E7D32";
const AMBER = "B26A00";
const RED = "C62828";
const GRAY = "6B7280";
const CODE_FILL = "F3F4F6";

export type ProjectDocxMeta = {
  code?: string | null;
  type?: string | null;
  status?: string | null;
  health?: string | null;
  client?: string | null;
};

function statusColor(s?: string | null): string {
  const v = (s ?? "").toLowerCase();
  if (/active|progress|ongoing/.test(v)) return GREEN;
  if (/complete|done|closed|delivered/.test(v)) return BRAND;
  if (/hold|pause|block|stall/.test(v)) return GRAY;
  if (/plan|pending|draft|new|backlog/.test(v)) return AMBER;
  return GRAY;
}

function healthColor(h?: string | null): string {
  const v = (h ?? "").toLowerCase();
  if (/good|on_track|healthy|green|ok/.test(v)) return GREEN;
  if (/risk|amber|warn|watch/.test(v)) return AMBER;
  if (/off|critical|red|bad|poor/.test(v)) return RED;
  return GRAY;
}

function badge(label: string, fill: string): TextRun {
  return new TextRun({
    text: ` ${label.toUpperCase()} `,
    bold: true,
    color: "FFFFFF",
    size: 16,
    shading: { type: ShadingType.CLEAR, color: "auto", fill },
  });
}

async function loadLogo(): Promise<{ data: ArrayBuffer; width: number; height: number } | null> {
  try {
    const res = await fetch(LOGO_URL);
    if (!res.ok) return null;
    const data = await res.arrayBuffer();
    const dim = await new Promise<{ w: number; h: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = reject;
      img.src = LOGO_URL;
    });
    const width = 150;
    const height = dim.w ? Math.round((dim.h / dim.w) * width) : 60;
    return { data, width, height };
  } catch {
    return null;
  }
}

/* ---------- Markdown → Word ---------- */

type Fmt = { bold?: boolean; italics?: boolean; strike?: boolean };

function inlineRuns(tokens: any[] | undefined, fmt: Fmt = {}): TextRun[] {
  const runs: TextRun[] = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case "text":
        if (t.tokens?.length) runs.push(...inlineRuns(t.tokens, fmt));
        else runs.push(new TextRun({ text: t.text ?? "", ...fmt }));
        break;
      case "strong":
        runs.push(...inlineRuns(t.tokens, { ...fmt, bold: true }));
        break;
      case "em":
        runs.push(...inlineRuns(t.tokens, { ...fmt, italics: true }));
        break;
      case "del":
        runs.push(...inlineRuns(t.tokens, { ...fmt, strike: true }));
        break;
      case "codespan":
        runs.push(
          new TextRun({
            text: t.text ?? "",
            font: "Courier New",
            shading: { type: ShadingType.CLEAR, color: "auto", fill: CODE_FILL },
            bold: fmt.bold,
            italics: fmt.italics,
          }),
        );
        break;
      case "link":
        runs.push(new TextRun({ text: t.text ?? "", color: BRAND, underline: {}, ...fmt }));
        break;
      case "br":
        runs.push(new TextRun({ break: 1 }));
        break;
      default:
        if (t.text) runs.push(new TextRun({ text: t.text, ...fmt }));
    }
  }
  return runs;
}

function listToParagraphs(token: any, level = 0): Paragraph[] {
  const ref = token.ordered ? "numbers" : "bullets";
  const out: Paragraph[] = [];
  for (const item of token.items ?? []) {
    const runs: TextRun[] = [];
    const nested: any[] = [];
    if (item.task) runs.push(new TextRun({ text: item.checked ? "☑ " : "☐ " }));
    for (const it of item.tokens ?? []) {
      if (it.type === "list") nested.push(it);
      else if (it.type === "text" || it.type === "paragraph")
        runs.push(...inlineRuns(it.tokens ?? [{ type: "text", text: it.text }]));
      else if (it.text) runs.push(new TextRun({ text: it.text }));
    }
    out.push(
      new Paragraph({
        numbering: { reference: ref, level: Math.min(level, 2) },
        children: runs,
      }),
    );
    for (const n of nested) out.push(...listToParagraphs(n, level + 1));
  }
  return out;
}

function tableToDocx(token: any): Table {
  const headerCells = (token.header ?? []).map(
    (c: any) =>
      new TableCell({
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "F9FAFB" },
        children: [new Paragraph({ children: inlineRuns(c.tokens, { bold: true }) })],
      }),
  );
  const rows = [new TableRow({ tableHeader: true, children: headerCells })];
  for (const r of token.rows ?? []) {
    rows.push(
      new TableRow({
        children: r.map(
          (c: any) =>
            new TableCell({ children: [new Paragraph({ children: inlineRuns(c.tokens) })] }),
        ),
      }),
    );
  }
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows });
}

function markdownToBlocks(md: string): (Paragraph | Table)[] {
  const tokens = marked.lexer(md) as any[];
  const blocks: (Paragraph | Table)[] = [];
  const headingLevel = [
    HeadingLevel.HEADING_1,
    HeadingLevel.HEADING_2,
    HeadingLevel.HEADING_3,
    HeadingLevel.HEADING_4,
    HeadingLevel.HEADING_5,
    HeadingLevel.HEADING_6,
  ];
  for (const t of tokens) {
    switch (t.type) {
      case "heading":
        blocks.push(
          new Paragraph({
            heading: headingLevel[Math.min(t.depth - 1, 5)],
            children: inlineRuns(t.tokens),
          }),
        );
        break;
      case "paragraph":
        blocks.push(new Paragraph({ children: inlineRuns(t.tokens) }));
        break;
      case "list":
        blocks.push(...listToParagraphs(t));
        break;
      case "blockquote": {
        const innerTokens = marked.lexer(t.text ?? "") as any[];
        for (const it of innerTokens) {
          if (it.type === "paragraph")
            blocks.push(
              new Paragraph({
                indent: { left: convertInchesToTwip(0.3) },
                border: {
                  left: { style: BorderStyle.SINGLE, size: 12, color: "D1D5DB", space: 8 },
                },
                children: inlineRuns(it.tokens, { italics: true }),
              }),
            );
        }
        break;
      }
      case "code":
        for (const line of String(t.text ?? "").split("\n")) {
          blocks.push(
            new Paragraph({
              shading: { type: ShadingType.CLEAR, color: "auto", fill: CODE_FILL },
              spacing: { after: 0, line: 240 },
              children: [new TextRun({ text: line || " ", font: "Courier New", size: 20 })],
            }),
          );
        }
        blocks.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
        break;
      case "table":
        blocks.push(tableToDocx(t));
        blocks.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
        break;
      case "hr":
        blocks.push(
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC", space: 1 } },
            spacing: { after: 160 },
            children: [],
          }),
        );
        break;
      default:
        if (t.type !== "space" && t.text) blocks.push(new Paragraph({ text: t.text }));
    }
  }
  return blocks;
}

/* ---------- Document assembly ---------- */

export async function buildProjectDocx(opts: {
  projectName: string;
  meta: ProjectDocxMeta;
  markdown: string;
}): Promise<Blob> {
  const { projectName, meta, markdown } = opts;
  const logo = await loadLogo();

  const cover: (Paragraph | Table)[] = [];
  if (logo) {
    cover.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new ImageRun({
            type: "png",
            data: logo.data,
            transformation: { width: logo.width, height: logo.height },
          }),
        ],
      }),
    );
  }
  cover.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
      children: [new TextRun(`${projectName} — Documentation`)],
    }),
  );

  // Badges (status / health / type).
  const badgeRuns: TextRun[] = [];
  const pushBadge = (r: TextRun) => {
    if (badgeRuns.length) badgeRuns.push(new TextRun({ text: "  " }));
    badgeRuns.push(r);
  };
  if (meta.status) pushBadge(badge(humanize(meta.status), statusColor(meta.status)));
  if (meta.health) pushBadge(badge(humanize(meta.health), healthColor(meta.health)));
  if (meta.type) pushBadge(badge(humanize(meta.type), BRAND));
  if (badgeRuns.length) cover.push(new Paragraph({ spacing: { after: 120 }, children: badgeRuns }));

  // Meta line.
  const metaBits = [
    meta.code ? `Code: ${meta.code}` : null,
    meta.client ? `Client: ${meta.client}` : null,
    `Generated: ${new Date().toLocaleDateString()}`,
  ].filter(Boolean) as string[];
  cover.push(
    new Paragraph({
      spacing: { after: 160 },
      children: [new TextRun({ text: metaBits.join("   ·   "), color: GRAY, size: 20 })],
    }),
    new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "D1D5DB", space: 1 } },
      spacing: { after: 240 },
      children: [],
    }),
  );

  const body = markdownToBlocks(markdown);

  const doc = new Document({
    creator: "Tekrem",
    title: `${projectName} — Documentation`,
    styles: {
      default: {
        document: {
          run: { font: "Times New Roman", size: 24 },
          paragraph: { spacing: { after: 160, line: 276 } },
        },
        title: {
          run: { font: "Times New Roman", size: 40, bold: true, color: BRAND },
          paragraph: { spacing: { after: 120 } },
        },
        heading1: {
          run: { font: "Times New Roman", size: 32, bold: true, color: BRAND },
          paragraph: { spacing: { before: 240, after: 120 } },
        },
        heading2: {
          run: { font: "Times New Roman", size: 28, bold: true, color: BRAND },
          paragraph: { spacing: { before: 200, after: 100 } },
        },
        heading3: {
          run: { font: "Times New Roman", size: 26, bold: true },
          paragraph: { spacing: { before: 160, after: 80 } },
        },
        heading4: {
          run: { font: "Times New Roman", size: 24, bold: true, italics: true },
          paragraph: { spacing: { before: 120, after: 60 } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [0, 1, 2].map((level) => ({
            level,
            format: LevelFormat.BULLET,
            text: ["•", "◦", "▪"][level],
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: {
                indent: {
                  left: convertInchesToTwip(0.25 * (level + 1)),
                  hanging: convertInchesToTwip(0.18),
                },
              },
            },
          })),
        },
        {
          reference: "numbers",
          levels: [0, 1, 2].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: {
                indent: {
                  left: convertInchesToTwip(0.25 * (level + 1)),
                  hanging: convertInchesToTwip(0.18),
                },
              },
            },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(1),
              right: convertInchesToTwip(1),
              bottom: convertInchesToTwip(1),
              left: convertInchesToTwip(1),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                border: { top: { style: BorderStyle.SINGLE, size: 4, color: "E5E7EB", space: 6 } },
                children: [
                  new TextRun({ text: "Tekrem Innovations   ·   ", size: 18, color: GRAY }),
                  new TextRun({ children: ["Page ", PageNumber.CURRENT], size: 18, color: GRAY }),
                  new TextRun({
                    children: [" of ", PageNumber.TOTAL_PAGES],
                    size: 18,
                    color: GRAY,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [...cover, ...body],
      },
    ],
  });

  return Packer.toBlob(doc);
}
