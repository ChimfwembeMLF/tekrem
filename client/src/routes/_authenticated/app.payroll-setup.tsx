import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Archive, Pencil, Plus, Save, Settings2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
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
import { money } from "@/lib/erp";

const setupOptions = queryOptions({
  queryKey: ["payroll-setup"],
  queryFn: async () => {
    const [b, s] = await Promise.all([
      supabase.from("salary_bands").select("*").is("archived_at", null).order("min_salary"),
      supabase.from("payroll_settings").select("*").maybeSingle(),
    ]);
    if (b.error) throw new Error(b.error.message);
    if (s.error) throw new Error(s.error.message);
    return { bands: b.data ?? [], settings: s.data };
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

const emptyBand = { id: "", grade: "", name: "", min_salary: "", max_salary: "", notes: "" };

function SetupPage() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(setupOptions);
  const s = data.settings;
  const [cfg, setCfg] = useState({
    overtime_after_hours: "48",
    overtime_rate: "1.5",
    rest_day_rate: "2",
    bank_account_name: "",
    opening_bank_balance: "",
    opening_balance_date: "",
  });
  const [band, setBand] = useState<typeof emptyBand | null>(null);
  useEffect(() => {
    if (s)
      setCfg({
        overtime_after_hours: String(s.overtime_after_hours),
        overtime_rate: String(s.overtime_rate),
        rest_day_rate: String(s.rest_day_rate),
        bank_account_name: s.bank_account_name ?? "",
        opening_bank_balance: s.opening_bank_balance == null ? "" : String(s.opening_bank_balance),
        opening_balance_date: s.opening_balance_date ?? "",
      });
  }, [s]);
  const done = (msg: string) => {
    toast.success(msg);
    qc.invalidateQueries({ queryKey: ["payroll-setup"] });
  };

  const saveCfg = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("payroll_settings")
        .upsert({
          id: true,
          overtime_after_hours: Number(cfg.overtime_after_hours),
          overtime_rate: Number(cfg.overtime_rate),
          rest_day_rate: Number(cfg.rest_day_rate),
          bank_account_name: cfg.bank_account_name || null,
          opening_bank_balance:
            cfg.opening_bank_balance === "" ? null : Number(cfg.opening_bank_balance),
          opening_balance_date: cfg.opening_balance_date || null,
          updated_by: u.user?.id,
        });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => done("Payroll rules saved"),
    onError: (e) => toast.error(e.message),
  });
  const saveBand = useMutation({
    mutationFn: async (b: typeof emptyBand) => {
      const row = {
        grade: b.grade,
        name: b.name,
        min_salary: Number(b.min_salary),
        max_salary: Number(b.max_salary),
        notes: b.notes || null,
      };
      const { error } = b.id
        ? await supabase.from("salary_bands").update(row).eq("id", b.id)
        : await supabase.from("salary_bands").insert(row);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setBand(null);
      done("Salary band saved");
    },
    onError: (e) => toast.error(e.message),
  });
  const archive = async (id: string) => {
    if (!confirm("Archive this salary band?")) return;
    const { error } = await supabase
      .from("salary_bands")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return toast.error(error.message);
    done("Band archived");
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
        <h1 className="flex items-center gap-2 font-display text-3xl font-bold">
          <Settings2 className="h-6 w-6 text-primary" />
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
            className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveBand.mutate(band);
            }}
          >
            {(["grade", "name", "min_salary", "max_salary", "notes"] as const).map((k) => (
              <div key={k} className={k === "notes" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
                <Label htmlFor={`b-${k}`}>
                  {
                    {
                      grade: "Grade",
                      name: "Band name",
                      min_salary: "Minimum monthly salary (ZMW)",
                      max_salary: "Maximum monthly salary (ZMW)",
                      notes: "Notes",
                    }[k]
                  }
                </Label>
                <Input
                  id={`b-${k}`}
                  required={k !== "notes"}
                  type={k.includes("salary") ? "number" : "text"}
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
        <Table>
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
                <TableCell className="text-right">{money(b.min_salary)}</TableCell>
                <TableCell className="text-right">{money(b.max_salary)}</TableCell>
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
                        min_salary: String(b.min_salary),
                        max_salary: String(b.max_salary),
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
            "overtime_after_hours",
            "Overtime starts after (hours/week)",
            "number",
            "Zambian law: after 48. Set 40 to pay from the standard week.",
          )}
          {f("overtime_rate", "Weekday overtime rate (× hourly)", "number", "Legal minimum 1.5×")}
          {f(
            "rest_day_rate",
            "Rest day / public holiday rate (× hourly)",
            "number",
            "Legal minimum 2×",
          )}
        </div>
        <h2 className="pt-4 text-lg font-semibold">Company bank balance</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {f("bank_account_name", "Bank account", "text")}
          {f("opening_bank_balance", "Opening balance (ZMW)")}
          {f("opening_balance_date", "Balance as at", "date")}
        </div>
        <Button type="submit" disabled={saveCfg.isPending}>
          <Save className="h-4 w-4" />
          Save payroll rules
        </Button>
      </form>
    </div>
  );
}
