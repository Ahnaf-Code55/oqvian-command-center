"use client";

import { useMemo, useState } from "react";
import {
  CircleCheck,
  Clock,
  KeyRound,
  Mail,
  MoreHorizontal,
  ShieldCheck,
  Trash,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, PageHeader } from "@/components/ui/surface";
import { Avatar, Badge, Button, Progress, StatusPill } from "@/components/ui/primitives";
import { ConfirmDialog, Dropdown, DropdownItem, Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Field, Input, SearchInput, Select, Switch } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { teamSeed } from "@/lib/data/metrics";
import { useToast } from "@/lib/store";
import { formatDate, relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/lib/types";

type RoleFilter = "all" | TeamMember["role"];

const roleMeta: Record<TeamMember["role"], { tone: "primary" | "success" | "warning" | "neutral" | "accent" | "outline"; blurb: string }> = {
  Owner: { tone: "accent", blurb: "Full control, including billing and security." },
  Manager: { tone: "primary", blurb: "Runs the workspace day to day. Cannot change billing." },
  "Marketing Lead": { tone: "success", blurb: "Content, campaigns and publishing approvals." },
  "Sales Lead": { tone: "success", blurb: "Leads, pipeline, quotes and follow-up." },
  "Support Lead": { tone: "warning", blurb: "Inbox, escalations and the knowledge base." },
  Viewer: { tone: "neutral", blurb: "Read-only access to dashboards and reports." },
};

const capabilities = [
  "View dashboards",
  "Approve content",
  "Edit pricing & knowledge",
  "Change ad budgets",
  "Authorise spend or refunds",
  "Manage team & roles",
  "Export customer data",
  "Change security settings",
];

const roleMatrix: Record<TeamMember["role"], boolean[]> = {
  Owner: [true, true, true, true, true, true, true, true],
  Manager: [true, true, true, true, false, true, true, false],
  "Marketing Lead": [true, true, true, false, false, false, false, false],
  "Sales Lead": [true, false, false, false, false, false, true, false],
  "Support Lead": [true, false, true, false, false, false, false, false],
  Viewer: [true, false, false, false, false, false, false, false],
};

export default function TeamPage() {
  const { push } = useToast();
  const [members, setMembers] = useState<TeamMember[]>(teamSeed);
  const [role, setRole] = useState<RoleFilter>("all");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"members" | "roles">("members");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<TeamMember | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "Viewer" as TeamMember["role"] });
  const [error, setError] = useState("");
  const [enforceMfa, setEnforceMfa] = useState(true);
  const [requireApproval, setRequireApproval] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((member) => {
      if (role !== "all" && member.role !== role) return false;
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q)
      );
    });
  }, [members, role, query]);

  const withoutMfa = members.filter((member) => !member.mfa && member.status === "active").length;
  const seatsUsed = members.filter((member) => member.status !== "suspended").length;

  const invite = () => {
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name || !email) {
      setError("Enter both a name and a work email address.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("That email address does not look valid.");
      return;
    }
    const member: TeamMember = {
      id: `TM-${members.length + 1}`,
      name,
      email,
      role: form.role,
      status: "invited",
      lastActiveAt: new Date().toISOString(),
      mfa: false,
      access: [roleMeta[form.role].blurb],
    };
    setMembers((prev) => [...prev, member]);
    setInviteOpen(false);
    setForm({ name: "", email: "", role: "Viewer" });
    setError("");
    push({ title: "Invitation sent (demo)", description: `${name} invited as ${form.role}. Expires in 5 days.`, variant: "success" });
  };

  const changeRole = (member: TeamMember, nextRole: TeamMember["role"]) => {
    setMembers((prev) => prev.map((item) => (item.id === member.id ? { ...item, role: nextRole, access: [roleMeta[nextRole].blurb] } : item)));
    push({ title: "Role updated (demo)", description: `${member.name} is now ${nextRole}.`, variant: "info" });
  };

  const columns: Column<TeamMember>[] = [
    {
      id: "name",
      header: "Member",
      sortable: true,
      accessor: (row) => row.name,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={row.name} size={30} tone={row.role === "Owner" ? "accent" : row.status === "suspended" ? "warning" : "primary"} />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium">{row.name}</p>
            <p className="truncate text-[10.5px] text-muted-2">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: "role",
      header: "Role",
      width: "150px",
      sortable: true,
      accessor: (row) => row.role,
      cell: (row) => <Badge tone={roleMeta[row.role].tone}>{row.role}</Badge>,
    },
    {
      id: "status",
      header: "Status",
      width: "110px",
      accessor: (row) => row.status,
      cell: (row) => <StatusPill status={row.status} />,
    },
    {
      id: "mfa",
      header: "MFA",
      width: "90px",
      align: "center",
      accessor: (row) => (row.mfa ? 1 : 0),
      cell: (row) =>
        row.mfa ? (
          <Badge tone="success" className="gap-1">
            <KeyRound className="size-2.5" /> On
          </Badge>
        ) : (
          <Badge tone="warning">Off</Badge>
        ),
    },
    {
      id: "last",
      header: "Last active",
      align: "right",
      width: "130px",
      sortable: true,
      accessor: (row) => row.lastActiveAt,
      cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.lastActiveAt)}</span>,
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "60px",
      cell: (row) => (
        <div className="flex justify-end" onClick={(event) => event.stopPropagation()}>
          <Dropdown
            trigger={
              <Button size="sm" variant="ghost" icon={<MoreHorizontal className="size-3.5" />}>
                <span className="sr-only">Actions for {row.name}</span>
              </Button>
            }
          >
            {(["Manager", "Marketing Lead", "Sales Lead", "Support Lead", "Viewer"] as TeamMember["role"][]).map((nextRole) => (
              <DropdownItem key={nextRole} icon={<UserCog className="size-3.5" />} onClick={() => changeRole(row, nextRole)}>
                Make {nextRole}
              </DropdownItem>
            ))}
            <DropdownItem
              icon={<Mail className="size-3.5" />}
              onClick={() => push({ title: "Reminder sent (demo)", description: `${row.name} will get a sign-in reminder.`, variant: "info" })}
            >
              Resend invite
            </DropdownItem>
            <DropdownItem danger icon={<Trash className="size-3.5" />} onClick={() => setPendingRemove(row)}>
              Remove member
            </DropdownItem>
          </Dropdown>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Users className="size-3" /> System / team
          </>
        }
        title="Team & access"
        description="Invite people, assign a role and see exactly what that role is allowed to do. Privileged actions stay with the Owner unless you delegate them."
        meta={
          <>
            <Badge tone="primary">{members.length} members</Badge>
            <Badge tone="outline">
              {seatsUsed} of 10 seats used
            </Badge>
            {withoutMfa > 0 && <Badge tone="warning">{withoutMfa} without MFA</Badge>}
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Button size="sm" variant="primary" icon={<UserPlus className="size-3.5" />} onClick={() => setInviteOpen(true)}>
            Invite member
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Active members" value={String(members.filter((m) => m.status === "active").length)} hint="Signed in recently" tone="success" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Pending invites" value={String(members.filter((m) => m.status === "invited").length)} hint="Expire in 5 days" tone="warning" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="MFA enabled" value={`${members.filter((m) => m.mfa).length} / ${members.length}`} hint="Two-factor coverage" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Seats free" value="5" hint="On the Scale plan" />
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <Tabs
            value={tab}
            onValueChange={setTab}
            size="sm"
            tabs={[
              { id: "members", label: "Members", count: members.length },
              { id: "roles", label: "Roles & permissions" },
            ]}
          />
          {tab === "members" && (
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={query} onValueChange={setQuery} placeholder="Search name, email, role..." className="w-56" />
              <Select value={role} onChange={(event) => setRole(event.target.value as RoleFilter)} className="h-8 w-40 text-[12px]">
                <option value="all">All roles</option>
                {(Object.keys(roleMeta) as TeamMember["role"][]).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        {tab === "members" ? (
          <DataTable
            data={filtered}
            columns={columns}
            pageSize={10}
            dense
            emptyTitle="No members match that filter"
            emptyDescription="Clear the search or switch the role filter."
          />
        ) : (
          <CardBody className="space-y-5">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-[11.5px]">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="py-2 pr-4 font-medium text-muted">Capability</th>
                    {(Object.keys(roleMeta) as TeamMember["role"][]).map((key) => (
                      <th key={key} className="px-2 py-2 text-center font-medium text-muted">
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {capabilities.map((capability, index) => (
                    <tr key={capability} className="border-b border-border/60 last:border-0">
                      <td className="py-2 pr-4 text-foreground">{capability}</td>
                      {(Object.keys(roleMeta) as TeamMember["role"][]).map((key) => {
                        const allowed = roleMatrix[key][index];
                        return (
                          <td key={key} className="px-2 py-2 text-center">
                            {allowed ? (
                              <CircleCheck className="mx-auto size-3.5 text-success" />
                            ) : (
                              <span className="mx-auto block h-px w-3 bg-border" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(roleMeta) as TeamMember["role"][]).map((key) => (
                <div key={key} className="rounded-lg border border-border bg-surface-2/40 p-3">
                  <div className="flex items-center justify-between">
                    <Badge tone={roleMeta[key].tone}>{key}</Badge>
                    <span className="text-[10.5px] text-muted-2">
                      {members.filter((member) => member.role === key).length} member(s)
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] leading-5 text-muted">{roleMeta[key].blurb}</p>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] leading-4 text-muted-2">
              Templates are enforced server-side on every request, not just hidden in the interface. A Viewer who crafts a
              request for an Owner-only action is rejected at the API layer and the attempt is written to the audit log.
            </p>
          </CardBody>
        )}
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Access policy" subtitle="Defaults applied to every new member." icon={<ShieldCheck className="size-4" />} />
          <CardBody className="space-y-4">
            <Switch
              checked={enforceMfa}
              onCheckedChange={(value) => {
                setEnforceMfa(value);
                push({ title: value ? "MFA enforced" : "MFA optional", description: "Demo change, stored in this browser.", variant: value ? "success" : "warning" });
              }}
              label="Require MFA for privileged roles"
              description="Owner, Manager and Lead roles must have a second factor."
            />
            <Switch
              checked={requireApproval}
              onCheckedChange={(value) => {
                setRequireApproval(value);
                push({ title: value ? "Approval required" : "Approval relaxed", description: "Demo change, stored in this browser.", variant: value ? "success" : "warning" });
              }}
              label="Second-person approval for spend"
              description="Budget changes and refunds need an Owner to co-sign."
            />
            <div className="border-t border-border pt-3">
              <p className="mb-2 text-[10px] uppercase tracking-[0.07em] text-muted-2">MFA coverage</p>
              <Progress value={(members.filter((m) => m.mfa).length / members.length) * 100} height={5} tone="success" />
              <p className="mt-1.5 text-[10.5px] text-muted-2">
                {members.filter((m) => m.mfa).length} of {members.length} members have a second factor.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recent access changes" subtitle="Who joined, left or changed role." icon={<Clock className="size-4" />} />
          <CardBody className="space-y-2.5 text-[11.5px]">
            {[
              { who: "Nabila Karim", what: "Invited as Support Lead", when: relativeTime(new Date(Date.now() - 3 * 86_400_000).toISOString()), tone: "primary" as const },
              { who: "Tanvir Ahmed", what: "Enabled CRM and pipeline access", when: relativeTime(new Date(Date.now() - 5 * 86_400_000).toISOString()), tone: "success" as const },
              { who: "Rumana Haque", what: "Invited as Viewer", when: relativeTime(new Date(Date.now() - 7 * 86_400_000).toISOString()), tone: "neutral" as const },
              { who: "Sabbir Hossain", what: "MFA turned off", when: relativeTime(new Date(Date.now() - 9 * 86_400_000).toISOString()), tone: "warning" as const },
            ].map((row) => (
              <div key={row.who + row.what} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-foreground">{row.who}</p>
                  <p className="truncate text-[10.5px] text-muted-2">{row.what}</p>
                </div>
                <Badge tone={row.tone} className="shrink-0">
                  {row.when}
                </Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <ProvenanceNote className="mt-4">
        Team members, roles and invitations are seeded demo fixtures. Inviting, changing a role or removing a member
        updates this browser only and sends no real email.
      </ProvenanceNote>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a team member"
        description="They receive an email invitation and set their own password."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={invite}>
              Send invitation
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Full name" required error={error}>
            <Input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="e.g. Farhan Kabir" />
          </Field>
          <Field label="Work email" required>
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              placeholder="name@rongdhonu.com.bd"
            />
          </Field>
          <Field label="Role" hint={roleMeta[form.role].blurb}>
            <Select value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value as TeamMember["role"] }))}>
              {(Object.keys(roleMeta) as TeamMember["role"][]).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </Select>
          </Field>
          <div className={cn("rounded-lg border p-3 text-[11.5px] leading-5", form.role === "Owner" ? "border-warning/30 bg-warning-soft/40 text-muted" : "border-border bg-surface-2/40 text-muted")}>
            {form.role === "Owner"
              ? "Owners have full control, including billing and security. Invite sparingly."
              : `${form.role} can: ${roleMeta[form.role].blurb}`}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) {
            setMembers((prev) => prev.filter((member) => member.id !== pendingRemove.id));
            push({ title: "Member removed (demo)", description: `${pendingRemove.name} lost access in this browser.`, variant: "info" });
          }
        }}
        title={pendingRemove ? `Remove ${pendingRemove.name}?` : "Remove member?"}
        description="They immediately lose access. Their past actions stay in the audit log."
        confirmLabel="Remove member"
        destructive
      />
    </>
  );
}
