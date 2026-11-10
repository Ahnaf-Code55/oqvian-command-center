"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookUser, MapPin, Repeat, Search, ShieldCheck, TrendingUp } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Progress } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/overlay";
import { SearchInput } from "@/components/ui/form";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { customersSeed } from "@/lib/data/crm";
import { segmentMeta } from "../page";
import { formatBdt, formatDate, relativeTime } from "@/lib/format";
import { conversationsSeed } from "@/lib/data/crm";
import type { Customer } from "@/lib/types";

type SegmentFilter = "all" | Customer["segment"];

export default function CrmProfilesPage() {
  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [sort, setSort] = useState<"value" | "recent" | "name">("value");
  const [query, setQuery] = useState("");

  const lastTouch = useMemo(() => {
    const map = new Map<string, string>();
    conversationsSeed.forEach((thread) => {
      const current = map.get(thread.customerId);
      if (!current || thread.lastMessageAt > current) map.set(thread.customerId, thread.lastMessageAt);
    });
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = customersSeed.filter((customer) => {
      if (segment !== "all" && customer.segment !== segment) return false;
      if (!q) return true;
      return (
        customer.name.toLowerCase().includes(q) ||
        customer.id.toLowerCase().includes(q) ||
        customer.location.toLowerCase().includes(q) ||
        customer.tags.join(" ").toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "recent") return (lastTouch.get(b.id) ?? "").localeCompare(lastTouch.get(a.id) ?? "");
      return b.lifetimeValueBdt - a.lifetimeValueBdt;
    });
  }, [segment, sort, query, lastTouch]);

  const maxValue = Math.max(1, ...customersSeed.map((customer) => customer.lifetimeValueBdt));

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
            <BookUser className="size-3" /> CRM / profiles
          </>
        }
        title="Customer profiles"
        description="A profile is the memory every agent reads before it replies — history, segment, sentiment and preferences on one card."
        meta={
          <>
            <Badge tone="primary">{filtered.length} shown</Badge>
            <Badge tone="outline">
              {formatBdt(
                filtered.reduce((sum, customer) => sum + customer.lifetimeValueBdt, 0),
                { compact: true },
              )}{" "}
              combined value
            </Badge>
            <SourceTag source="demo" />
          </>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Tabs value={segment} onValueChange={setSegment} size="sm" tabs={segmentTabs} className="flex-wrap" />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={query} onValueChange={setQuery} placeholder="Search profiles..." className="w-56" />
            <Tabs
              value={sort}
              onValueChange={setSort}
              size="sm"
              tabs={[
                { id: "value", label: "By value" },
                { id: "recent", label: "Recent" },
                { id: "name", label: "A–Z" },
              ]}
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardBody>
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Search className="size-5 text-muted-2" />
              <p className="text-[13px] font-medium">No profiles match those filters</p>
              <p className="max-w-sm text-[12px] text-muted">
                Clear the search or widen the segment filter to see more customer profiles.
              </p>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((customer) => (
            <Card key={customer.id} hover className="flex flex-col">
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={customer.name} size={40} tone={customer.segment === "high_value" ? "success" : "primary"} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{customer.name}</p>
                    <p className="flex items-center gap-1 truncate text-[10.5px] text-muted-2">
                      <MapPin className="size-3 shrink-0" /> {customer.location}
                    </p>
                  </div>
                </div>
                <Badge tone={segmentMeta[customer.segment].tone}>{segmentMeta[customer.segment].label}</Badge>
              </div>

              <CardBody className="space-y-3 pt-0">
                <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-2/40 p-2.5 text-center">
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Value</p>
                    <p className="mt-0.5 text-[12.5px] font-semibold tabular">
                      {customer.lifetimeValueBdt > 0 ? formatBdt(customer.lifetimeValueBdt, { compact: true }) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Projects</p>
                    <p className="mt-0.5 text-[12.5px] font-semibold tabular">{customer.orders}</p>
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.07em] text-muted-2">Since</p>
                    <p className="mt-0.5 text-[12.5px] font-semibold">
                      {formatDate(customer.since, { short: true })}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[10.5px]">
                    <span className="text-muted-2">Share of top customer value</span>
                    <span className="tabular text-muted">
                      {((customer.lifetimeValueBdt / maxValue) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <Progress value={(customer.lifetimeValueBdt / maxValue) * 100} height={4} />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={customer.sentiment === "positive" ? "success" : customer.sentiment === "negative" ? "danger" : "neutral"}>
                    {customer.sentiment}
                  </Badge>
                  {customer.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} tone="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardBody>

              <div className="mt-auto flex items-center justify-between border-t border-border px-4 py-2.5">
                <span className="text-[10.5px] text-muted-2">
                  Last contact {relativeTime(lastTouch.get(customer.id) ?? customer.since)}
                </span>
                <Link
                  href={`/crm/profiles/${customer.id}`}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline"
                >
                  Open profile <ArrowRight className="size-3" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="How profiles are built" subtitle="Three inputs, merged by one identity key." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px] text-muted">
            <p>Chat channels, completed calls and won projects are joined on phone number and consent record.</p>
            <p>Sentiment and segment are recomputed by the CRM analyst after every interaction.</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Repeat behaviour" subtitle="Customers with two or more projects." icon={<Repeat className="size-4" />} />
          <CardBody className="space-y-1 text-[11.5px]">
            {[["Repeat customers", String(customersSeed.filter((c) => c.orders >= 2).length)], ["Referral tagged", String(customersSeed.filter((c) => c.tags.includes("referrer")).length)], ["Average projects", (customersSeed.reduce((s, c) => s + c.orders, 0) / customersSeed.length).toFixed(1)]].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-muted">{label}</span>
                <span className="tabular font-medium">{value}</span>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Value concentration" subtitle="Where lifetime value sits." icon={<TrendingUp className="size-4" />} />
          <CardBody className="space-y-2 text-[11.5px]">
            {(["high_value", "repeat", "at_risk", "new", "dormant"] as Customer["segment"][]).map((key) => {
              const value = customersSeed
                .filter((c) => c.segment === key)
                .reduce((sum, c) => sum + c.lifetimeValueBdt, 0);
              const total = customersSeed.reduce((sum, c) => sum + c.lifetimeValueBdt, 0);
              return (
                <div key={key}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-muted">{segmentMeta[key].label}</span>
                    <span className="tabular">{formatBdt(value, { compact: true })}</span>
                  </div>
                  <Progress value={(value / total) * 100} height={3} />
                </div>
              );
            })}
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Profiles, joined history and value figures are seeded demo fixtures. Nothing here is read from a live CRM, ad
        account or payment provider.
      </ProvenanceNote>
    </>
  );
}
