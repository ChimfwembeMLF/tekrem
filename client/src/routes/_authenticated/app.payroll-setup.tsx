import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Pencil, Plus, Save, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiClient } from "@/lib/api-client";
import { archiveRecord, createRecord, listRecords, updateRecord } from "@/features/records";
import { money } from "@/lib/erp";

const setupOptions = queryOptions({
  queryKey: ["payroll-setup"],
  queryFn: async () => {
    const [bands, settings] = await Promise.all([
      listRecords<{ id: string; [k: string]: any }>("salary-bands", {
        sort: "minSalary",
        order: "ASC",
        archived: "false",
        take: 1000,
      }).catch(() => ({ data: [] as { id: string; [k: string]: any }[] })),
      apiClient.get<Record<string, any>>("/payroll-settings").catch(() => null),
    ]);
    return { bands: bands.data, settings };
  },
});

export const Route = createFileRoute("/_authenticated/app/payroll-setup")({
  head: () => ({
    meta: [
      { title: "Payroll setup — Tekrem" },
      {
        name: "description",
        content: "Salary bands, overtime rates and the company opening bank balance.",
      },
      { property: "og:title", content: "Payroll setup — Tekrem" },
      {
        property: "og:description",
        content: "Configure Zambia payroll: salary bands, overtime and opening balance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(setupOptions),
  component: SetupPage,
});

const emptyBand = { id: "", grade: "", name: "", minSalary: "", maxSalary: "", notes: "" };

function SetupPage() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(setupOptions);
  const s = data.settings;
  const [cfg, setCfg] = useState({
    overtimeAfterHours: "48",
    overtimeRate: "1.5",
    restDayRate: "2",
    bankAccountName: "",
    openingBankBalance: "",
    openingBalanceDate: "",
  });
  const [band, setBand] = useState<typeof emptyBand | null>(null);
  useEffect(() => {
    if (s)
      setCfg({
        overtimeAfterHours: String(s.overtimeAfterHours ?? "48"),
        overtimeRate: String(s.overtimeRate ?? "1.5"),
        restDayRate: String(s.restDayRate ?? "2"),
        bankAccountName: s.bankAccountName ?? "",
        openingBankBalance: s.openingBankBalance == null ? "" : String(s.openingBankBalance),
        openingBalanceDate: s.openingBalanceDate ?? "",
      });
  }, [s]);
  const done = (msg: string) => {
    toast.success(msg);
    qc.invalidateQueries({ queryKey: ["payroll-setup"] });
  };
  const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : "Something went wrong");

  const saveCfg = useMutation({
    mutationFn: () =>
      apiClient.patch("/payroll-settings", {
        overtimeAfterHours: cfg.overtimeAfterHours,
        overtimeRate: cfg.overtimeRate,
        restDayRate: cfg.restDayRate,
        bankAccountName: cfg.bankAccountName || undefined,
        openingBankBalance: cfg.openingBankBalance === "" ? undefined : cfg.openingBankBalance,
        openingBalanceDate: cfg.openingBalanceDate || undefined,
      }),
    onSuccess: () => done("Payroll rules saved"),
    onError: fail,
  });
  const saveBand = useMutation({
    mutationFn: (b: typeof emptyBand) => {
      const row = {
        grade: b.grade,
        name: b.name,
        minSalary: b.minSalary,
        maxSalary: b.maxSalary,
        notes: b.notes || undefined,
      };
      return b.id ? updateRecord("salary-bands", b.id, row) : createRecord("salary-bands", row);
    },
    onSuccess: () => {
      setBand(null);
      done("Salary band saved");
    },
    onError: fail,
  });
  const archive = async (id: string) => {
    if (!confirm("Archive this salary band?")) return;
    try {
      await archiveRecord("salary-bands", id);
      done("Band archived");
    } catch (e) {
      fail(e);
    }
  };
  const f = (k: keyof typeof cfg, label: string, type = "number", hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input
        id={k}
        type={type}
        step="any"
        value={cfg[k]}
        onChange={(e) => setCfg({ ...cfg, [k]: e.target.value })}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <div className="space-y-10">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-primary">Payroll</p>
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <Settings2 className="h-5 w-5" />
          </span>
          Payroll setup
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Enter Tekrem's real salary bands, overtime rules and the bank balance payroll payments
          will be recorded against. Nothing here moves real money.
        </p>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Salary bands</h2>
          {!band && (
            <Button onClick={() => setBand({ ...emptyBand })}>
              <Plus className="h-4 w-4" />
              Add band
            </Button>
          )}
        </div>
        {band && (
          <form
            className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveBand.mutate(band);
            }}
          >
            {(["grade", "name", "minSalary", "maxSalary", "notes"] as const).map((k) => (
              <div key={k} className={k === "notes" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
                <Label htmlFor={`b-${k}`}>
                  {
                    {
                      grade: "Grade",
                      name: "Band name",
                      minSalary: "Minimum monthly salary (ZMW)",
                      maxSalary: "Maximum monthly salary (ZMW)",
                      notes: "Notes",
                    }[k]
                  }
                </Label>
                <Input
                  id={`b-${k}`}
                  required={k !== "notes"}
                  type={k.includes("Salary") ? "number" : "text"}
                  min={0}
                  step="any"
                  value={band[k]}
                  onChange={(e) => setBand({ ...band, [k]: e.target.value })}
                />
              </div>
            ))}
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={saveBand.isPending}>
                <Save className="h-4 w-4" />
                Save band
              </Button>
              <Button type="button" variant="ghost" onClick={() => setBand(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
        <Table className="hidden md:table">
          <TableHeader>
            <TableRow>
              <TableHead>Grade</TableHead>
              <TableHead>Band</TableHead>
              <TableHead className="text-right">Minimum</TableHead>
              <TableHead className="text-right">Maximum</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.bands.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-mono text-xs">{b.grade}</TableCell>
                <TableCell>
                  <p className="font-medium">{b.name}</p>
                  {b.notes && <p className="text-xs text-muted-foreground">{b.notes}</p>}
                </TableCell>
                <TableCell className="text-right">{money(b.minSalary)}</TableCell>
                <TableCell className="text-right">{money(b.maxSalary)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Edit band"
                    onClick={() =>
                      setBand({
                        id: b.id,
                        grade: b.grade,
                        name: b.name,
                        minSalary: String(b.minSalary),
                        maxSalary: String(b.maxSalary),
                        notes: b.notes ?? "",
                      })
                    }
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Archive band"
                    onClick={() => archive(b.id)}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="space-y-3 md:hidden">
          {data.bands.map((b) => (
            <div key={b.id} className="rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{b.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{b.grade}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    aria-label="Edit band"
                    onClick={() =>
                      setBand({
                        id: b.id,
                        grade: b.grade,
                        name: b.name,
                        minSalary: String(b.minSalary),
                        maxSalary: String(b.maxSalary),
                        notes: b.notes ?? "",
                      })
                    }
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    aria-label="Archive band"
                    onClick={() => archive(b.id)}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-3 flex gap-6 text-sm">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Minimum</p>
                  <p>{money(b.minSalary)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Maximum</p>
                  <p>{money(b.maxSalary)}</p>
                </div>
              </div>
              {b.notes && <p className="mt-2 text-xs text-muted-foreground">{b.notes}</p>}
            </div>
          ))}
        </div>
        {!data.bands.length && (
          <p className="text-sm text-muted-foreground">
            No salary bands yet. Add your first band above.
          </p>
        )}
      </section>

      <form
        className="space-y-4 border-t pt-8"
        onSubmit={(e) => {
          e.preventDefault();
          saveCfg.mutate();
        }}
      >
        <h2 className="text-lg font-semibold">Overtime</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {f(
            "overtimeAfterHours",
            "Overtime starts after (hours/week)",
            "number",
            "Zambian law: after 48. Set 40 to pay from the standard week.",
          )}
          {f("overtimeRate", "Weekday overtime rate (× hourly)", "number", "Legal minimum 1.5×")}
          {f("restDayRate", "Rest day / public holiday rate (× hourly)", "number", "Legal minimum 2×")}
        </div>
        <h2 className="pt-4 text-lg font-semibold">Company bank balance</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {f("bankAccountName", "Bank account", "text")}
          {f("openingBankBalance", "Opening balance (ZMW)")}
          {f("openingBalanceDate", "Balance as at", "date")}
        </div>
        <Button type="submit" disabled={saveCfg.isPending}>
          <Save className="h-4 w-4" />
          Save payroll rules
        </Button>
      </form>
    </div>
  );
}
