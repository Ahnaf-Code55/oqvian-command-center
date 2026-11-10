"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  KeyRound,
  Link2,
  RefreshCw,
  Share2,
  ShieldCheck,
  TriangleExclamationPoint,
} from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/form";
import { Modal } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Sparkline } from "@/components/charts/charts";
import { useToast } from "@/lib/store";
import { socialAccounts } from "@/lib/data/marketing";
import { formatDate, formatNumber, relativeTime } from "@/lib/format";
import { ProvenanceNote, SourceTag, StatusIcon } from "@/components/domain/bits";
import { seeded } from "@/lib/utils";

interface Account {
  id: string;
  platform: "facebook" | "instagram" | "whatsapp";
  handle: string;
  handleUrl: string;
  followers: number;
  status: string;
  pageId: string;
  tokenExpires?: string;
  postingEnabled: boolean;
  permissions: string[];
  lastSyncAt?: string;
  posting: boolean;
}

const spark = (seed: number) => {
  const rnd = seeded(seed);
  let value = 40;
  return Array.from({ length: 14 }, () => {
    value += (rnd() - 0.42) * 8;
    return Math.round(value);
  });
};

const webhookEvents = [
  { id: "WH-1", event: "messages", deliveries: 4_182, failures: 3, last: new Date(Date.now() - 3 * 60_000).toISOString(), status: "success" as const },
  { id: "WH-2", event: "comments", deliveries: 1_284, failures: 0, last: new Date(Date.now() - 12 * 60_000).toISOString(), status: "success" as const },
  { id: "WH-3", event: "message_reactions", deliveries: 312, failures: 1, last: new Date(Date.now() - 46 * 60_000).toISOString(), status: "partial" as const },
  { id: "WH-4", event: "leadgen", deliveries: 268, failures: 0, last: new Date(Date.now() - 2 * 3600_000).toISOString(), status: "success" as const },
];

export default function SocialAccountsPage() {
  const { push } = useToast();
  const [accounts, setAccounts] = useState<Account[]>(() =>
    socialAccounts.map((account): Account => ({
      ...account,
      tokenExpires: account.tokenExpires,
      lastSyncAt: account.lastSyncAt,
      posting: account.postingEnabled,
    })),
  );
  const [permissionsFor, setPermissionsFor] = useState<Account | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [refreshing, setRefreshing] = useState<string | null>(null);

  const connected = accounts.filter((account) => account.status === "connected").length;
  const posting = accounts.filter((account) => account.posting).length;
  const needsAttention = accounts.filter((account) => account.status === "demo" || !account.posting).length;

  const refresh = (account: Account) => {
    setRefreshing(account.id);
    window.setTimeout(() => {
      setAccounts((prev) =>
        prev.map((item) => (item.id === account.id ? { ...item, lastSyncAt: new Date().toISOString() } : item)),
      );
      setRefreshing(null);
      push({
        title: "Permissions checked",
        description: `${account.handle} · scopes validated. In this demo no network call is made.`,
        variant: "success",
      });
    }, 650);
  };

  const togglePosting = (account: Account) => {
    const next = !account.posting;
    setAccounts((prev) => prev.map((item) => (item.id === account.id ? { ...item, posting: next, postingEnabled: next } : item)));
    push({
      title: next ? "Publishing enabled" : "Publishing paused",
      description: next
        ? `${account.handle} can now receive approved posts.`
        : `${account.handle} will not receive posts until re-enabled.`,
      variant: next ? "success" : "warning",
    });
  };

  const columns: Column<(typeof webhookEvents)[number]>[] = [
    {
      id: "event",
      header: "Webhook event",
      cell: (row) => <span className="font-mono text-[11.5px]">{row.event}</span>,
      accessor: (row) => row.event,
    },
    {
      id: "deliveries",
      header: "Deliveries",
      align: "right",
      cell: (row) => <span className="tabular">{formatNumber(row.deliveries)}</span>,
      accessor: (row) => row.deliveries,
    },
    {
      id: "failures",
      header: "Failures",
      align: "right",
      cell: (row) => <span className={row.failures ? "tabular text-warning" : "tabular text-muted"}>{row.failures}</span>,
      accessor: (row) => row.failures,
    },
    {
      id: "last",
      header: "Last delivery",
      align: "right",
      cell: (row) => <span className="text-[11px] text-muted-2">{relativeTime(row.last)}</span>,
      accessor: (row) => row.last,
    },
    {
      id: "status",
      header: "Health",
      align: "right",
      cell: (row) => (
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
          <StatusIcon status={row.status} /> {row.status}
        </span>
      ),
      accessor: (row) => row.status,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Share2 className="size-3" /> Marketing / social accounts
          </>
        }
        title="Social accounts"
        description="Official APIs only — no browser automation, no password sharing, no unofficial Facebook tooling. If a permission is missing, the agent says so instead of guessing."
        meta={
          <>
            <Badge tone={connected === accounts.length ? "success" : "warning"} dot>{connected} of {accounts.length} connected</Badge>
            <Badge tone={posting ? "primary" : "neutral"}>{posting} accepting posts</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button size="sm" variant="primary" icon={<Link2 className="size-3.5" />} onClick={() => setConnectOpen(true)}>
            Connect an account
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {accounts.map((account, index) => (
          <Card key={account.id} className="overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-border p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2 text-[11px] font-semibold text-muted">
                  {account.platform === "facebook" ? "f" : account.platform === "instagram" ? "ig" : "wa"}
                </span>
                <div>
                  <p className="text-[13px] font-semibold leading-5">{account.handle}</p>
                  <p className="text-[10.5px] text-muted-2">{account.handleUrl}</p>
                </div>
              </div>
              <Badge tone={account.status === "connected" ? "success" : "warning"}>
                {account.status === "connected" ? "Connected" : "Demo"}
              </Badge>
            </div>
            <CardBody className="space-y-3 p-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">
                    {account.platform === "whatsapp" ? "Opt-ins" : "Followers"}
                  </p>
                  <p className="text-[19px] font-semibold tabular">{formatNumber(account.followers)}</p>
                </div>
                <div className="w-24">
                  <Sparkline data={spark(index * 31 + 9)} color={index === 1 ? "var(--chart-2)" : "var(--chart-1)"} height={28} />
                </div>
              </div>

              <dl className="space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Page / phone ID</dt>
                  <dd className="truncate font-mono text-[10.5px] text-foreground">{account.pageId}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Token expires</dt>
                  <dd className={account.tokenExpires ? "text-foreground" : "text-warning"}>
                    {account.tokenExpires ? formatDate(account.tokenExpires, { short: true }) : "no token"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Last sync</dt>
                  <dd className="text-foreground">{account.lastSyncAt ? relativeTime(account.lastSyncAt) : "never"}</dd>
                </div>
              </dl>

              <Switch checked={account.posting} onCheckedChange={() => togglePosting(account)} label="Accept approved posts" description="Off means the queue holds items instead of sending them." />

              <div className="flex flex-wrap gap-1.5">
                {account.permissions.slice(0, 3).map((scope) => (
                  <Badge key={scope} tone="outline" className="font-mono text-[9px]">{scope}</Badge>
                ))}
                {account.permissions.length > 3 && (
                  <button onClick={() => setPermissionsFor(account)} className="text-[10px] text-primary hover:underline">
                    +{account.permissions.length - 3} more
                  </button>
                )}
                {account.permissions.length === 0 && (
                  <Badge tone="warning">No scopes granted</Badge>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <Button size="xs" variant="secondary" icon={<RefreshCw className="size-3" />} loading={refreshing === account.id} onClick={() => refresh(account)}>
                  Check access
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setPermissionsFor(account)}>
                  Permissions
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Webhook delivery" subtitle="Inbound events from Meta, last 24 hours." icon={<Globe className="size-4" />} />
          <DataTable data={webhookEvents} columns={columns} pageSize={4} dense />
          <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
            <p className="text-[10.5px] text-muted-2">Endpoint: /api/webhooks/meta · HMAC verified</p>
            <Button size="xs" variant="ghost" onClick={() => push({ title: "Webhook secret", description: "Secrets are managed in the server environment. This demo has no network credentials.", variant: "info" })}>
              View signing secret
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Token & scope health" subtitle="What breaks first." icon={<KeyRound className="size-4" />} />
          <CardBody className="space-y-3">
            <div className="rounded-lg border border-success/25 bg-success-soft/40 p-3">
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-success"><Check className="size-3.5" /> Facebook Page token</p>
              <p className="mt-1 text-[10.5px] leading-4 text-muted">Valid for 48 days. Auto-refresh is scheduled 7 days before expiry.</p>
            </div>
            <div className="rounded-lg border border-warning/25 bg-warning-soft/40 p-3">
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-warning"><TriangleExclamationPoint className="size-3.5" /> WhatsApp Business</p>
              <p className="mt-1 text-[10.5px] leading-4 text-muted">
                Phone number ID is not configured and no Meta template has been approved. Messaging stays demo-only.
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium"><ShieldCheck className="size-3.5 text-primary" /> Data handling</p>
              <ul className="mt-1.5 space-y-1 text-[10.5px] text-muted">
                <li>· Tokens are encrypted at rest, never exposed to agents.</li>
                <li>· Each tenant has a separate token vault.</li>
                <li>· Comment and message text is stored for 180 days.</li>
              </ul>
            </div>
            <p className="text-[10.5px] text-muted-2">Requested scopes are validated before publishing; a missing scope fails the job visibly, not silently.</p>
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        This workspace is a demo. Accounts, tokens and follower counts are fixtures. Connecting a real Page requires Meta app review
        and a server-side OAuth callback — it cannot be done from the browser.
      </ProvenanceNote>

      <Modal
        open={Boolean(permissionsFor)}
        onClose={() => setPermissionsFor(null)}
        title={`Permissions — ${permissionsFor?.handle ?? ""}`}
        description="Scopes requested by the platform. Missing scopes disable the dependent feature rather than failing quietly."
        footer={<Button size="sm" variant="secondary" onClick={() => setPermissionsFor(null)}>Close</Button>}
      >
        {permissionsFor && (
          <div className="space-y-3">
            <ul className="space-y-1.5">
              {permissionsFor.permissions.length === 0 && (
                <li className="rounded-md border border-warning/25 bg-warning-soft px-3 py-2 text-[11.5px] text-warning">
                  No scopes granted. Messaging and publishing are disabled for this account.
                </li>
              )}
              {permissionsFor.permissions.map((scope) => (
                <li key={scope} className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-2.5 py-1.5">
                  <span className="font-mono text-[11px]">{scope}</span>
                  <Badge tone="success">granted</Badge>
                </li>
              ))}
            </ul>
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="text-[11px] font-medium">Required server environment</p>
              <pre className="mt-1.5 overflow-x-auto rounded bg-surface-2 p-2 font-mono text-[10px] leading-4 text-muted">
{`META_APP_ID=
META_APP_SECRET=
META_PAGE_ACCESS_TOKEN=
META_WEBHOOK_VERIFY_TOKEN=`}
              </pre>
              <Button
                size="xs"
                variant="ghost"
                className="mt-2"
                icon={<Copy className="size-3" />}
                onClick={() => push({ title: "Template copied", description: "Environment variable names copied to the clipboard (demo).", variant: "success" })}
              >
                Copy names
              </Button>
            </div>
            <p className="text-[10.5px] text-muted-2">
              Never paste real tokens into this demo. Production reads them from the server secret store only.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={connectOpen}
        onClose={() => setConnectOpen(false)}
        title="Connect a social account"
        description="Official OAuth only. Three steps, all server-side."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setConnectOpen(false)}>Cancel</Button>
            <Button
              size="sm"
              variant="primary"
              icon={<ExternalLink className="size-3.5" />}
              onClick={() => {
                setConnectOpen(false);
                push({
                  title: "OAuth is not available in the demo",
                  description: "A production workspace redirects to Meta's consent screen from the server. No credentials are stored here.",
                  variant: "warning",
                });
              }}
            >
              Start OAuth (demo)
            </Button>
          </>
        }
      >
        <ol className="space-y-3">
          {[
            { title: "Sign in with the business account", body: "The owner account must have admin access to the Page and the linked Instagram professional account." },
            { title: "Grant the minimum scopes", body: "pages_manage_posts, pages_messaging, pages_read_engagement, instagram_content_publish. Nothing more." },
            { title: "Verify the callback", body: "The server exchanges the code, encrypts the token, and runs a read-only test call before enabling the account." },
          ].map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-[11px] font-semibold">{index + 1}</span>
              <div>
                <p className="text-[12px] font-medium">{step.title}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-3 rounded-lg border border-danger/20 bg-danger-soft/40 p-3 text-[11px] leading-4 text-muted">
          <span className="font-medium text-danger">Not supported:</span> automated logins, shared passwords, scraping the Page, or
          any tool that violates Meta platform terms. The platform will refuse these actions rather than risk the account.
        </div>
      </Modal>
    </>
  );
}
