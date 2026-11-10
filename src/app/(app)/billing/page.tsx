"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CircleCheck,
  Coins,
  CreditCard,
  Download,
  Landmark,
  Receipt,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { Card, CardBody, CardFooter, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { MultiBar } from "@/components/charts/charts";
import { billing, usageMonths } from "@/lib/data/metrics";
import { useToast } from "@/lib/store";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Invoice {
  id: string;
  date: string;
  amountBdt: number;
  status: string;
  method: string;
}

const plans = [
  { id: "Starter", priceBdt: 12_000, agents: 10, seats: 3, blurb: "For a single owner testing one department." },
  { id: "Growth", priceBdt: 24_000, agents: 20, seats: 6, blurb: "Marketing, sales and support running together." },
  { id: "Scale", priceBdt: 42_000, agents: 40, seats: 10, blurb: "The full seven-department workforce." },
];

export default function BillingPage() {
  const { push } = useToast();
  const [tab, setTab] = useState<"usage" | "invoices">("usage");
  const [planOpen, setPlanOpen] = useState(false);

  const nextInvoice = useMemo(() => {
    const renew = new Date();
    renew.setMonth(renew.getMonth() + 1);
    renew.setDate(1);
    return renew.toISOString();
  }, []);

  const totalUsageCost = billing.usage.reduce((sum, item) => sum + item.costBdt, 0);
  const currentPlan = plans.find((plan) => plan.id === billing.plan) ?? plans[2];

  const invoiceColumns: Column<Invoice>[] = [
    {
      id: "id",
      header: "Invoice",
      sortable: true,
      accessor: (row) => row.id,
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted-2">
            <Receipt className="size-3.5" />
          </span>
          <span className="font-mono text-[11.5px]">{row.id}</span>
        </div>
      ),
    },
    {
      id: "date",
      header: "Date",
      sortable: true,
      width: "150px",
      accessor: (row) => row.date,
      cell: (row) => <span className="text-[11.5px] text-muted">{formatDate(row.date, { short: true })}</span>,
    },
    {
      id: "method",
      header: "Method",
      width: "150px",
      accessor: (row) => row.method,
      cell: (row) => <Badge tone="outline">{row.method}</Badge>,
    },
    {
      id: "amount",
      header: "Amount",
      align: "right",
      width: "120px",
      sortable: true,
      accessor: (row) => row.amountBdt,
      cell: (row) => <span className="tabular text-[12px] font-medium">{formatBdt(row.amountBdt)}</span>,
    },
    {
      id: "status",
      header: "Status",
      align: "right",
      width: "100px",
      accessor: (row) => row.status,
      cell: (row) => (
        <Badge tone={row.status === "Paid" ? "success" : "warning"} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "110px",
      cell: (row) => (
        <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            icon={<Download className="size-3.5" />}
            onClick={() =>
              downloadCsv(`invoice-${row.id}`, [
                { invoice: row.id, date: row.date, amount_bdt: row.amountBdt, method: row.method, status: row.status },
              ])
            }
          >
            PDF
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <CreditCard className="size-3" /> System / billing
          </>
        }
        title="Billing & usage"
        description="Your plan, what each department consumed this cycle, and every invoice. Spend caps that govern the agents are set under Settings → Guardrails."
        meta={
          <>
            <Badge tone="accent">
              <Sparkles className="size-3" /> {billing.plan} plan
            </Badge>
            <Badge tone="outline">{billing.cycle}</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<Zap className="size-3.5" />} onClick={() => setPlanOpen(true)}>
              Change plan
            </Button>
            <Link href="/settings">
              <Button size="sm" variant="primary" icon={<ShieldCheck className="size-3.5" />}>
                Spend caps
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Plan" value={billing.plan} hint={`${formatBdt(billing.priceBdt)} / month`} tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Seats" value={`${billing.seats.used} / ${billing.seats.included}`} hint="Team members" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Agents" value={`${billing.agents.used} / ${billing.agents.included}`} hint="Enabled workforce" tone="success" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Next invoice" value={formatBdt(billing.priceBdt)} hint={formatDate(nextInvoice, { short: true })} tone="warning" />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl" />
          <CardHeader title="Current plan" subtitle="Everything included at your tier." icon={<Sparkles className="size-4" />} />
          <CardBody className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[28px] font-semibold tracking-[-0.02em] text-foreground">{formatBdt(billing.priceBdt)}</p>
                <p className="text-[11.5px] text-muted">per month · billed monthly</p>
              </div>
              <Badge tone="accent">{billing.plan}</Badge>
            </div>
            <div className="space-y-2 text-[11.5px]">
              {[
                "Up to 40 agents across 7 departments",
                "10 team seats with role-based access",
                "5M LLM tokens and 1,000 voice minutes",
                "Bangla + English with BDT reporting",
                "Priority support and audit log export",
              ].map((line) => (
                <div key={line} className="flex items-start gap-2 text-muted">
                  <CircleCheck className="mt-px size-3.5 shrink-0 text-success" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-primary/25 bg-primary-soft/40 p-3 text-[11px] leading-5 text-muted">
              On the {billing.plan} plan you pay for the platform plus metered usage above the included allowances. There
              are no per-agent fees.
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Usage this cycle"
            subtitle="Included allowance and metered overage per stream."
            icon={<Coins className="size-4" />}
            actions={<Badge tone="outline">{formatBdt(totalUsageCost)} metered</Badge>}
          />
          <CardBody className="space-y-4">
            {billing.usage.map((item) => {
              const pct = (item.used / item.included) * 100;
              const over = pct > 100;
              return (
                <div key={item.label}>
                  <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                    <span className="flex items-center gap-2 text-muted">
                      {item.label}
                      {over && <Badge tone="warning">Over allowance</Badge>}
                    </span>
                    <span className="tabular text-foreground">
                      {item.unit === "GB" ? `${item.used} / ${item.included} GB` : `${formatNumber(item.used)} / ${formatNumber(item.included)}`}
                    </span>
                  </div>
                  <Progress value={Math.min(pct, 100)} height={6} tone={over ? "warning" : pct > 80 ? "primary" : "success"} />
                  <div className="mt-1 flex items-center justify-between text-[10.5px] text-muted-2">
                    <span>{pct.toFixed(0)}% of allowance used</span>
                    <span>{item.costBdt > 0 ? `${formatBdt(item.costBdt)} metered` : "Included"}</span>
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader title="Consumption trend" subtitle="Last six months across the metered streams." icon={<Coins className="size-4" />} />
        <CardBody>
          <MultiBar
            data={usageMonths}
            xKey="month"
            height={230}
            series={[
              { key: "llm", label: "LLM tokens", color: "var(--primary)" },
              { key: "voice", label: "Voice minutes", color: "var(--accent)" },
              { key: "messages", label: "Messages", color: "var(--success)" },
            ]}
            fmt={(value) => formatNumber(value)}
          />
        </CardBody>
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <Tabs
            value={tab}
            onValueChange={setTab}
            size="sm"
            tabs={[
              { id: "usage", label: "Cost breakdown" },
              { id: "invoices", label: "Invoices", count: billing.invoices.length },
            ]}
          />
          {tab === "invoices" && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() =>
                downloadCsv(
                  "rongdhonu-invoices",
                  billing.invoices.map((invoice) => ({
                    id: invoice.id,
                    date: invoice.date,
                    amount_bdt: invoice.amountBdt,
                    method: invoice.method,
                    status: invoice.status,
                  })),
                )
              }
            >
              Export all
            </Button>
          )}
        </div>

        {tab === "usage" ? (
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface-2/40 p-4">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">This cycle</p>
              <div className="mt-3 space-y-2.5 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Platform ({billing.plan})</span>
                  <span className="tabular font-medium">{formatBdt(billing.priceBdt)}</span>
                </div>
                {billing.usage
                  .filter((item) => item.costBdt > 0)
                  .map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <span className="text-muted">{item.label}</span>
                      <span className="tabular">{formatBdt(item.costBdt)}</span>
                    </div>
                  ))}
                <div className="flex items-center justify-between border-t border-border pt-2.5">
                  <span className="font-medium">Estimated total</span>
                  <span className="tabular text-[14px] font-semibold">{formatBdt(billing.priceBdt + totalUsageCost)}</span>
                </div>
              </div>
              <p className="mt-3 text-[10.5px] leading-4 text-muted-2">
                Estimated from fixtures. The real invoice is generated at cycle end from metered usage.
              </p>
            </div>
            <div className="space-y-3">
              <div className="rounded-lg border border-border bg-surface-2/40 p-4">
                <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Where the money goes</p>
                <div className="mt-3 space-y-3">
                  {[
                    { label: "LLM tokens", value: 12_400 },
                    { label: "Voice minutes", value: 9_800 },
                    { label: "Messaging", value: 6_200 },
                    { label: "Platform", value: billing.priceBdt },
                  ].map((row) => {
                    const total = billing.priceBdt + totalUsageCost;
                    return (
                      <div key={row.label}>
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="text-muted">{row.label}</span>
                          <span className="tabular">{((row.value / total) * 100).toFixed(0)}%</span>
                        </div>
                        <Progress value={(row.value / total) * 100} height={5} tone="primary" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardBody>
        ) : (
          <DataTable data={billing.invoices} columns={invoiceColumns} pageSize={8} dense footer={
            <p className="text-[10.5px] leading-4 text-muted-2">
              Invoices are demo fixtures. Downloading produces a CSV of the single row, not a signed PDF.
            </p>
          } />
        )}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Payment method" subtitle="Used for the monthly invoice." icon={<Wallet className="size-4" />} />
          <CardBody className="space-y-3">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2/40 p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
                <Wallet className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium">bKash Business</p>
                <p className="font-mono text-[11px] text-muted-2">+880 9610-007788</p>
              </div>
              <Badge tone="success" className="ml-auto">Default</Badge>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border p-3 text-muted">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface">
                <Landmark className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-foreground">Bank transfer</p>
                <p className="text-[11px] text-muted-2">Dutch-Bangla Bank · ••4471</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => push({ title: "Demo workspace", description: "Adding a payment method is disabled in the demo.", variant: "info" })}
            >
              Add payment method
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Billing contact" subtitle="Who receives invoices and alerts." icon={<Receipt className="size-4" />} />
          <CardBody className="space-y-3 text-[11.5px]">
            <div className="flex items-center justify-between">
              <span className="text-muted">Name</span>
              <span>Arif Rahman Chowdhury</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Email</span>
              <span className="truncate">accounts@rongdhonu.com.bd</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">BIN / TIN</span>
              <span className="font-mono">0001234567-0201</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Currency</span>
              <span>BDT (৳)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Invoice language</span>
              <span>English</span>
            </div>
            <Link href="/settings" className="mt-1 inline-flex text-[11px] font-medium text-primary hover:underline">
              Edit billing details
            </Link>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Cost protection" subtitle="Hard stops on runaway spend." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-3 text-[11.5px] leading-5 text-muted">
            <div className="flex items-center justify-between">
              <span>Daily agent spend cap</span>
              <Badge tone="primary">৳5,000</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Monthly agent spend cap</span>
              <Badge tone="primary">৳80,000</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Overage alerts</span>
              <Badge tone="success">At 80% and 100%</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Auto-pause on cap</span>
              <Badge tone="success">Enabled</Badge>
            </div>
            <p className="border-t border-border pt-2 text-[10.5px] leading-4 text-muted-2">
              When a cap is reached, ad and refund actions pause and the Owner is notified. Caps are governed in Settings
              → Guardrails.
            </p>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Plan, usage meters and invoices are seeded demo fixtures. No payment has been taken and no card or wallet was
        charged.
      </ProvenanceNote>

      <Modal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        title="Change plan"
        description="Upgrades apply immediately; downgrades apply at the next cycle."
        size="lg"
        footer={
          <Button variant="ghost" size="sm" onClick={() => setPlanOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {plans.map((plan) => {
            const current = plan.id === billing.plan;
            return (
              <div
                key={plan.id}
                className={cn(
                  "flex flex-col rounded-xl border p-4",
                  current ? "border-primary/50 bg-primary-soft/40" : "border-border bg-surface-2/30",
                )}
              >
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold">{plan.id}</p>
                  {current && <Badge tone="primary">Current</Badge>}
                </div>
                <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">{formatBdt(plan.priceBdt)}</p>
                <p className="text-[10.5px] text-muted-2">per month</p>
                <p className="mt-2 text-[11px] leading-5 text-muted">{plan.blurb}</p>
                <ul className="mt-3 space-y-1.5 text-[11px] text-muted">
                  <li className="flex items-center gap-1.5">
                    <CircleCheck className="size-3 shrink-0 text-success" /> {plan.agents} agents
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CircleCheck className="size-3 shrink-0 text-success" /> {plan.seats} seats
                  </li>
                </ul>
                <div className="mt-4">
                  <Button
                    size="sm"
                    variant={current ? "ghost" : "primary"}
                    className="w-full"
                    disabled={current}
                    onClick={() => {
                      push({
                        title: current ? "Already on this plan" : `Switch to ${plan.id} (demo)`,
                        description: current ? "You are on this plan." : "Plan change simulated in this browser only.",
                        variant: current ? "info" : "success",
                      });
                      if (!current) setPlanOpen(false);
                    }}
                  >
                    {current ? "Selected" : `Switch to ${plan.id}`}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[10.5px] leading-4 text-muted-2">
          Plan changes are simulated in the demo workspace. In production, billing changes are confirmed by the payment
          provider before the plan updates.
        </p>
      </Modal>
    </>
  );
}
