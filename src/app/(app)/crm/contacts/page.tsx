"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, IdCard, ListFilter, Search, Users } from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { SearchInput, Select } from "@/components/ui/form";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { customersSeed } from "@/lib/data/crm";
import { segmentMeta } from "../page";
import { downloadCsv } from "@/lib/export";
import { formatBdt, formatDate } from "@/lib/format";
import type { Customer } from "@/lib/types";

type SegmentFilter = "all" | Customer["segment"];

export default function CrmContactsPage() {
  const router = useRouter();
  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [sentiment, setSentiment] = useState<"all" | Customer["sentiment"]>("all");
  const [locale, setLocale] = useState<"all" | "bn" | "en">("all");
  const [withEmail, setWithEmail] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customersSeed.filter((customer) => {
      if (segment !== "all" && customer.segment !== segment) return false;
      if (sentiment !== "all" && customer.sentiment !== sentiment) return false;
      if (locale !== "all" && customer.locale !== locale) return false;
      if (withEmail && !customer.email) return false;
      if (!q) return true;
      return (
        customer.name.toLowerCase().includes(q) ||
        customer.id.toLowerCase().includes(q) ||
        customer.location.toLowerCase().includes(q) ||
        customer.phone.includes(q) ||
        (customer.email ?? "").toLowerCase().includes(q) ||
        customer.tags.join(" ").toLowerCase().includes(q)
      );
    });
  }, [segment, sentiment, locale, withEmail, query]);

  const totalValue = filtered.reduce((sum, customer) => sum + customer.lifetimeValueBdt, 0);

  const columns: Column<Customer>[] = [
    {
      id: "name",
      header: "Customer",
      sortable: true,
      accessor: (row) => row.name,
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.name} size={30} tone={row.segment === "high_value" ? "success" : "primary"} />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium">{row.name}</p>
            <p className="truncate text-[10.5px] text-muted-2">{row.id} · {row.location}</p>
          </div>
        </div>
      ),
    },
    {
      id: "contact",
      header: "Contact",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-mono text-[10.5px] text-foreground">{row.phone}</p>
          <p className="truncate text-[10.5px] text-muted-2">{row.email ?? "No email on record"}</p>
        </div>
      ),
      accessor: (row) => row.phone,
    },
    {
      id: "segment",
      header: "Segment",
      width: "130px",
      sortable: true,
      accessor: (row) => row.segment,
      cell: (row) => <Badge tone={segmentMeta[row.segment].tone}>{segmentMeta[row.segment].label}</Badge>,
    },
    {
      id: "locale",
      header: "Language",
      width: "95px",
      cell: (row) => <Badge tone="outline">{row.locale === "bn" ? "বাংলা" : "English"}</Badge>,
      accessor: (row) => row.locale,
    },
    {
      id: "orders",
      header: "Projects",
      align: "right",
      width: "85px",
      sortable: true,
      accessor: (row) => row.orders,
      cell: (row) => <span className="tabular text-[11.5px]">{row.orders}</span>,
    },
    {
      id: "value",
      header: "Lifetime value",
      align: "right",
      width: "125px",
      sortable: true,
      accessor: (row) => row.lifetimeValueBdt,
      cell: (row) => (
        <span className="tabular text-[11.5px]">
          {row.lifetimeValueBdt > 0 ? formatBdt(row.lifetimeValueBdt, { compact: true }) : "—"}
        </span>
      ),
    },
    {
      id: "sentiment",
      header: "Sentiment",
      align: "right",
      width: "110px",
      cell: (row) => (
        <Badge tone={row.sentiment === "positive" ? "success" : row.sentiment === "negative" ? "danger" : "neutral"}>
          {row.sentiment}
        </Badge>
      ),
      accessor: (row) => row.sentiment,
    },
    {
      id: "since",
      header: "Since",
      align: "right",
      width: "110px",
      sortable: true,
      accessor: (row) => row.since,
      cell: (row) => <span className="text-[10.5px] text-muted-2">{formatDate(row.since, { short: true })}</span>,
    },
  ];

  const segmentTabs = [
    { id: "all" as const, label: "All", count: customersSeed.length },
    ...(Object.keys(segmentMeta) as Customer["segment"][]).map((key) => ({
      id: key,
      label: segmentMeta[key].label,
      count: customersSeed.filter((customer) => customer.segment === key).length,
    })),
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <IdCard className="size-3" /> CRM / contacts
          </>
        }
        title="Contact register"
        description="One consent-safe record per person, joined across Messenger, WhatsApp, Instagram, calls and projects. Every filter below applies instantly."
        meta={
          <>
            <Badge tone="primary">{filtered.length} shown</Badge>
            <Badge tone="outline">{formatBdt(totalValue, { compact: true })} combined value</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button
            size="sm"
            variant="secondary"
            icon={<Download className="size-3.5" />}
            onClick={() =>
              downloadCsv(
                "rongdhonu-contacts",
                filtered.map((customer) => ({
                  id: customer.id,
                  name: customer.name,
                  phone: customer.phone,
                  email: customer.email ?? "",
                  location: customer.location,
                  locale: customer.locale,
                  segment: customer.segment,
                  lifetime_value_bdt: customer.lifetimeValueBdt,
                  projects: customer.orders,
                  sentiment: customer.sentiment,
                  customer_since: customer.since,
                  tags: customer.tags.join("|"),
                })),
              )
            }
          >
            Export
          </Button>
        }
      />

      <Card>
        <CardHeader
          title="Contacts"
          subtitle="Click any row to open the full customer profile with joined history."
          icon={<Users className="size-4" />}
          actions={<Badge tone="outline">{customersSeed.length} total</Badge>}
        />
        <div className="border-b border-border px-4 py-3">
          <Tabs value={segment} onValueChange={setSegment} size="sm" tabs={segmentTabs} className="flex-wrap" />
        </div>
        <DataTable
          data={filtered}
          columns={columns}
          pageSize={12}
          dense
          onRowClick={(row) => router.push(`/crm/profiles/${row.id}`)}
          toolbar={
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={query}
                onValueChange={setQuery}
                placeholder="Search name, area, phone, tag..."
                className="w-64"
              />
              <Select
                value={sentiment}
                onChange={(event) => setSentiment(event.target.value as typeof sentiment)}
                className="h-8 w-32 text-[12px]"
              >
                <option value="all">Any sentiment</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </Select>
              <Select
                value={locale}
                onChange={(event) => setLocale(event.target.value as typeof locale)}
                className="h-8 w-32 text-[12px]"
              >
                <option value="all">Any language</option>
                <option value="bn">বাংলা</option>
                <option value="en">English</option>
              </Select>
              <Button
                size="sm"
                variant={withEmail ? "primary" : "secondary"}
                onClick={() => setWithEmail((value) => !value)}
                className="h-8"
              >
                Email only
              </Button>
              <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
                <ListFilter className="size-3" /> {filtered.length} of {customersSeed.length}
              </span>
              {query && (
                <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
                  <Search className="size-3" /> “{query}”
                </span>
              )}
            </div>
          }
          emptyTitle="No contacts match those filters"
          emptyDescription="Clear the search or widen the segment, sentiment, language or email filter."
        />
      </Card>

      <ProvenanceNote className="mt-4">
        Contact records are seeded demo fixtures for Rongdhonu Interiors Ltd. Telephone numbers and email addresses are
        fictional. Segment, sentiment and lifetime value are illustrative, not billing records.
      </ProvenanceNote>
    </>
  );
}
