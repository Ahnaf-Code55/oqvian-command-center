"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Download,
  Eye,
  FileCheck,
  FileText,
  FileWarning,
  Layers,
  Lock,
  RefreshCw,
  Search,
  Trash,
  Upload,
} from "lucide-react";
import { Card, CardBody, CardHeader, EmptyState, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress, StatusPill } from "@/components/ui/primitives";
import { ConfirmDialog, Modal, Tabs } from "@/components/ui/overlay";
import { DataTable, type Column } from "@/components/ui/table";
import { Field, Input, SearchInput, Select } from "@/components/ui/form";
import { MiniStat, ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { knowledgeDocsSeed } from "@/lib/data/ops";
import { useToast } from "@/lib/store";
import { downloadCsv } from "@/lib/export";
import { formatNumber, relativeTime } from "@/lib/format";
import { seeded } from "@/lib/utils";
import type { KnowledgeDoc } from "@/lib/types";

type CatFilter = "all" | KnowledgeDoc["category"];
type StatusFilter = "all" | KnowledgeDoc["status"];

const categoryTone: Record<KnowledgeDoc["category"], "primary" | "success" | "accent" | "warning" | "neutral" | "outline"> = {
  Products: "primary",
  Pricing: "accent",
  Policies: "warning",
  Services: "success",
  FAQ: "neutral",
  Brand: "outline",
};

const visibilityLabel: Record<KnowledgeDoc["visibility"], { label: string; tone: "success" | "primary" | "danger" }> = {
  all_agents: { label: "All agents", tone: "success" },
  customer_facing: { label: "Customer-facing", tone: "primary" },
  restricted: { label: "Restricted", tone: "danger" },
};

export default function KnowledgePage() {
  const { push } = useToast();
  const [docs, setDocs] = useState<KnowledgeDoc[]>(knowledgeDocsSeed);
  const [category, setCategory] = useState<CatFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [visibility, setVisibility] = useState<"all" | KnowledgeDoc["visibility"]>("all");
  const [query, setQuery] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<KnowledgeDoc | null>(null);
  const [preview, setPreview] = useState<KnowledgeDoc | null>(null);

  const [form, setForm] = useState({
    title: "",
    category: "Services" as KnowledgeDoc["category"],
    fileType: "pdf" as KnowledgeDoc["fileType"],
    locale: "en" as KnowledgeDoc["locale"],
    visibility: "all_agents" as KnowledgeDoc["visibility"],
  });
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((doc) => {
      if (category !== "all" && doc.category !== category) return false;
      if (status !== "all" && doc.status !== status) return false;
      if (visibility !== "all" && doc.visibility !== visibility) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.id.toLowerCase().includes(q) ||
        doc.owner.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q)
      );
    });
  }, [docs, category, status, visibility, query]);

  const stats = useMemo(() => {
    const indexed = docs.filter((doc) => doc.status === "indexed");
    return {
      total: docs.length,
      indexed: indexed.length,
      processing: docs.filter((doc) => doc.status === "processing").length,
      failed: docs.filter((doc) => doc.status === "failed").length,
      chunks: docs.reduce((sum, doc) => sum + doc.chunks, 0),
      sizeMb: docs.reduce((sum, doc) => sum + doc.sizeKb, 0) / 1024,
    };
  }, [docs]);

  const indexProgress = stats.total ? (stats.indexed / stats.total) * 100 : 0;

  const reindex = (doc: KnowledgeDoc) => {
    setDocs((prev) => prev.map((item) => (item.id === doc.id ? { ...item, status: "processing", chunks: 0 } : item)));
    push({
      title: "Re-index queued (demo)",
      description: `${doc.title} will be re-chunked in this browser.`,
      variant: "info",
    });
    const rnd = seeded(doc.id.length + doc.version);
    window.setTimeout(() => {
      setDocs((prev) =>
        prev.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                status: "indexed",
                chunks: Math.max(8, Math.round((item.sizeKb / 8) * (0.8 + rnd()))),
                version: item.version + 1,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
    }, 1600);
  };

  const upload = () => {
    const title = form.title.trim();
    if (!title) {
      setError("Give the document a title before uploading.");
      return;
    }
    const id = `KB-${(docs.length + 1).toString().padStart(2, "0")}`;
    const rnd = seeded(docs.length * 31 + title.length);
    const doc: KnowledgeDoc = {
      id,
      title,
      category: form.category,
      fileType: form.fileType,
      sizeKb: Math.round(120 + rnd() * 2_400),
      version: 1,
      status: "processing",
      chunks: 0,
      locale: form.locale,
      visibility: form.visibility,
      updatedAt: new Date().toISOString(),
      owner: "Arif Rahman Chowdhury",
    };
    setDocs((prev) => [doc, ...prev]);
    setUploadOpen(false);
    setForm({ title: "", category: "Services", fileType: "pdf", locale: "en", visibility: "all_agents" });
    setError("");
    push({ title: "Document uploaded (demo)", description: `${title} queued for indexing.`, variant: "success" });
    window.setTimeout(() => {
      setDocs((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "indexed", chunks: Math.round(item.sizeKb / 9) } : item)),
      );
    }, 1800);
  };

  const columns: Column<KnowledgeDoc>[] = [
    {
      id: "title",
      header: "Document",
      sortable: true,
      accessor: (row) => row.title,
      cell: (row) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface-2 text-muted-2">
            <FileText className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium">{row.title}</p>
            <p className="truncate text-[10.5px] text-muted-2">
              {row.id} · {row.fileType.toUpperCase()} · {(row.sizeKb / 1024).toFixed(1)} MB · v{row.version}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "category",
      header: "Category",
      width: "115px",
      sortable: true,
      accessor: (row) => row.category,
      cell: (row) => <Badge tone={categoryTone[row.category]}>{row.category}</Badge>,
    },
    {
      id: "locale",
      header: "Language",
      width: "95px",
      accessor: (row) => row.locale,
      cell: (row) => <Badge tone="outline">{row.locale === "bn" ? "বাংলা" : "English"}</Badge>,
    },
    {
      id: "visibility",
      header: "Visible to",
      width: "135px",
      accessor: (row) => row.visibility,
      cell: (row) => <Badge tone={visibilityLabel[row.visibility].tone}>{visibilityLabel[row.visibility].label}</Badge>,
    },
    {
      id: "chunks",
      header: "Chunks",
      align: "right",
      width: "85px",
      sortable: true,
      accessor: (row) => row.chunks,
      cell: (row) => <span className="tabular text-[11.5px]">{row.chunks || "—"}</span>,
    },
    {
      id: "status",
      header: "Status",
      align: "right",
      width: "110px",
      accessor: (row) => row.status,
      cell: (row) => <StatusPill status={row.status} />,
    },
    {
      id: "updated",
      header: "Updated",
      align: "right",
      width: "120px",
      sortable: true,
      accessor: (row) => row.updatedAt,
      cell: (row) => <span className="text-[10.5px] text-muted-2">{relativeTime(row.updatedAt)}</span>,
    },
    {
      id: "actions",
      header: "",
      align: "right",
      width: "120px",
      cell: (row) => (
        <div className="flex justify-end gap-1" onClick={(event) => event.stopPropagation()}>
          <Button size="sm" variant="ghost" icon={<Eye className="size-3.5" />} onClick={() => setPreview(row)}>
            <span className="sr-only">Preview {row.title}</span>
          </Button>
          <Button size="sm" variant="ghost" icon={<RefreshCw className="size-3.5" />} onClick={() => reindex(row)}>
            <span className="sr-only">Re-index {row.title}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-danger"
            icon={<Trash className="size-3.5" />}
            onClick={() => setPendingDelete(row)}
          >
            <span className="sr-only">Delete {row.title}</span>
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
            <BookOpen className="size-3" /> System / knowledge
          </>
        }
        title="Knowledge base"
        description="The single source of truth your agents answer from. Upload services, pricing, policies and FAQs in Bangla or English — every answer cites the document and version it used."
        meta={
          <>
            <Badge tone="primary">{docs.length} documents</Badge>
            <Badge tone="outline">{formatNumber(stats.chunks)} indexed chunks</Badge>
            {stats.failed > 0 && <Badge tone="danger">{stats.failed} failed</Badge>}
            <SourceTag source="demo" />
          </>
        }
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              icon={<Download className="size-3.5" />}
              onClick={() =>
                downloadCsv(
                  "rongdhonu-knowledge-index",
                  filtered.map((doc) => ({
                    id: doc.id,
                    title: doc.title,
                    category: doc.category,
                    file_type: doc.fileType,
                    size_kb: doc.sizeKb,
                    version: doc.version,
                    status: doc.status,
                    chunks: doc.chunks,
                    locale: doc.locale,
                    visibility: doc.visibility,
                    owner: doc.owner,
                    updated_at: doc.updatedAt,
                  })),
                )
              }
            >
              Export index
            </Button>
            <Button size="sm" variant="primary" icon={<Upload className="size-3.5" />} onClick={() => setUploadOpen(true)}>
              Upload document
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-3.5">
          <MiniStat label="Indexed" value={`${stats.indexed} / ${stats.total}`} hint="Ready for retrieval" tone="success" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Indexing now" value={String(stats.processing)} hint="Being chunked and embedded" tone="warning" />
        </Card>
        <Card className="p-3.5">
          <MiniStat label="Total chunks" value={formatNumber(stats.chunks)} hint="Retrievable passages" tone="primary" />
        </Card>
        <Card className="p-3.5">
          <MiniStat
            label="Storage"
            value={`${stats.sizeMb.toFixed(1)} GB`}
            hint="Of 10 GB included on the Scale plan"
          />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card>
          <CardHeader
            title="Documents"
            subtitle="Filter by category, index state or audience. Re-index and preview from any row."
            icon={<Layers className="size-4" />}
            actions={<Badge tone="outline">{filtered.length} shown</Badge>}
          />
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <Tabs
              value={category}
              onValueChange={setCategory}
              size="sm"
              tabs={[
                { id: "all", label: "All", count: docs.length },
                ...(Object.keys(categoryTone) as KnowledgeDoc["category"][]).map((key) => ({
                  id: key,
                  label: key,
                  count: docs.filter((doc) => doc.category === key).length,
                })),
              ]}
            />
          </div>
          <DataTable
            data={filtered}
            columns={columns}
            pageSize={10}
            dense
            onRowClick={setPreview}
            toolbar={
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput value={query} onValueChange={setQuery} placeholder="Search title, id, owner..." className="w-60" />
                <Select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as StatusFilter)}
                  className="h-8 w-32 text-[12px]"
                >
                  <option value="all">Any state</option>
                  <option value="indexed">Indexed</option>
                  <option value="processing">Processing</option>
                  <option value="failed">Failed</option>
                </Select>
                <Select
                  value={visibility}
                  onChange={(event) => setVisibility(event.target.value as typeof visibility)}
                  className="h-8 w-40 text-[12px]"
                >
                  <option value="all">Any audience</option>
                  <option value="all_agents">All agents</option>
                  <option value="customer_facing">Customer-facing</option>
                  <option value="restricted">Restricted</option>
                </Select>
                <span className="flex items-center gap-1 text-[10.5px] text-muted-2">
                  <Search className="size-3" /> {filtered.length} of {docs.length}
                </span>
              </div>
            }
            emptyTitle="No documents match those filters"
            emptyDescription="Clear the search or widen the category, state or audience filter."
          />
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Index health" subtitle="How much of the corpus agents can reach." icon={<FileCheck className="size-4" />} />
            <CardBody className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="text-muted">Indexed coverage</span>
                  <span className="tabular font-medium">{indexProgress.toFixed(0)}%</span>
                </div>
                <Progress value={indexProgress} height={6} tone="success" />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1 text-[11.5px]">
                <div className="rounded-lg border border-border bg-surface-2/40 p-2.5">
                  <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">Bangla docs</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular">
                    {docs.filter((doc) => doc.locale === "bn").length}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface-2/40 p-2.5">
                  <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">English docs</p>
                  <p className="mt-0.5 text-[14px] font-semibold tabular">
                    {docs.filter((doc) => doc.locale === "en").length}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Needs attention" subtitle="Documents that cannot be used yet." icon={<FileWarning className="size-4" />} />
            <CardBody className="space-y-2.5">
              {docs.filter((doc) => doc.status !== "indexed").length === 0 ? (
                <p className="text-[11.5px] text-muted-2">Every document is indexed and available.</p>
              ) : (
                docs
                  .filter((doc) => doc.status !== "indexed")
                  .map((doc) => (
                    <div key={doc.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium">{doc.title}</p>
                        <p className="text-[10.5px] text-muted-2">
                          {doc.status === "processing"
                            ? "Indexing in progress — agents cannot cite it yet."
                            : "Indexing failed. Re-upload a text-based PDF or a DOCX."}
                        </p>
                      </div>
                      <Button size="sm" variant="secondary" onClick={() => reindex(doc)} className="shrink-0">
                        Retry
                      </Button>
                    </div>
                  ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Access by audience" subtitle="Who can retrieve each class." icon={<Lock className="size-4" />} />
            <CardBody className="space-y-2 text-[11.5px]">
              {(Object.keys(visibilityLabel) as KnowledgeDoc["visibility"][]).map((key) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-muted">{visibilityLabel[key].label}</span>
                  <span className="tabular font-medium">{docs.filter((doc) => doc.visibility === key).length}</span>
                </div>
              ))}
              <p className="border-t border-border pt-2 text-[10.5px] leading-4 text-muted-2">
                Restricted documents are still retrieved server-side, but the reply never quotes them to a customer.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader title="How retrieval works" subtitle="Four steps between a question and a grounded answer." icon={<BookOpen className="size-4" />} />
        <CardBody className="grid gap-4 md:grid-cols-4">
          {[
            { step: "1", title: "Chunk", detail: "Documents are split into overlapping passages and embedded." },
            { step: "2", title: "Retrieve", detail: "The agent pulls the top passages for the incoming question." },
            { step: "3", title: "Ground", detail: "The reply may only use retrieved passages, or it escalates." },
            { step: "4", title: "Cite", detail: "Every answer records the document id and version used." },
          ].map((item) => (
            <div key={item.step} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-[12px] font-semibold text-primary">
                {item.step}
              </span>
              <div>
                <p className="text-[12.5px] font-medium">{item.title}</p>
                <p className="mt-0.5 text-[11px] leading-5 text-muted">{item.detail}</p>
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <ProvenanceNote className="mt-4">
        Documents, chunk counts and index states are seeded demo fixtures. Uploading or re-indexing here updates this
        browser only — no file was sent to a vector store and no embedding provider was called.
      </ProvenanceNote>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload a document"
        description="Add a source the agents may answer from. Files are indexed in the background."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={upload}>
              Upload and index
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Document title" required error={error}>
            <Input
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="e.g. Modular kitchen installation guide"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <Select
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value as KnowledgeDoc["category"] }))}
              >
                {(Object.keys(categoryTone) as KnowledgeDoc["category"][]).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="File type">
              <Select
                value={form.fileType}
                onChange={(event) => setForm((prev) => ({ ...prev, fileType: event.target.value as KnowledgeDoc["fileType"] }))}
              >
                <option value="pdf">PDF</option>
                <option value="docx">DOCX</option>
                <option value="md">Markdown</option>
                <option value="txt">Plain text</option>
              </Select>
            </Field>
            <Field label="Language">
              <Select
                value={form.locale}
                onChange={(event) => setForm((prev) => ({ ...prev, locale: event.target.value as KnowledgeDoc["locale"] }))}
              >
                <option value="bn">বাংলা (Bangla)</option>
                <option value="en">English</option>
              </Select>
            </Field>
            <Field label="Visible to">
              <Select
                value={form.visibility}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, visibility: event.target.value as KnowledgeDoc["visibility"] }))
                }
              >
                <option value="all_agents">All agents</option>
                <option value="customer_facing">Customer-facing</option>
                <option value="restricted">Restricted</option>
              </Select>
            </Field>
          </div>
          <div className="rounded-lg border border-dashed border-border-strong bg-surface-2/40 p-6 text-center">
            <Upload className="mx-auto size-5 text-muted-2" />
            <p className="mt-2 text-[12px] font-medium">Drag a file here</p>
            <p className="mt-0.5 text-[11px] text-muted-2">
              Demo workspace — the file is not uploaded anywhere. Use the title field above to simulate it.
            </p>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title ?? ""}
        description={preview ? `${preview.id} · version ${preview.version}` : ""}
        size="md"
        footer={
          preview ? (
            <>
              <Badge tone="outline">{preview.fileType.toUpperCase()}</Badge>
              <Button size="sm" variant="secondary" icon={<RefreshCw className="size-3.5" />} onClick={() => reindex(preview)}>
                Re-index
              </Button>
            </>
          ) : undefined
        }
      >
        {preview && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={categoryTone[preview.category]}>{preview.category}</Badge>
              <Badge tone={visibilityLabel[preview.visibility].tone}>{visibilityLabel[preview.visibility].label}</Badge>
              <Badge tone="outline">{preview.locale === "bn" ? "বাংলা" : "English"}</Badge>
              <StatusPill status={preview.status} />
            </div>
            <dl>
              <div className="flex items-center justify-between border-b border-border/60 py-2 text-[11.5px]">
                <dt className="text-muted">Owner</dt>
                <dd>{preview.owner}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 py-2 text-[11.5px]">
                <dt className="text-muted">Size</dt>
                <dd className="tabular">{(preview.sizeKb / 1024).toFixed(2)} MB</dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 py-2 text-[11.5px]">
                <dt className="text-muted">Retrievable chunks</dt>
                <dd className="tabular">{preview.chunks || "not indexed"}</dd>
              </div>
              <div className="flex items-center justify-between py-2 text-[11.5px]">
                <dt className="text-muted">Last updated</dt>
                <dd>{relativeTime(preview.updatedAt)}</dd>
              </div>
            </dl>
            <div className="rounded-lg border border-border bg-surface-2/40 p-3">
              <p className="text-[10px] uppercase tracking-[0.07em] text-muted-2">What the agent will see</p>
              <p className="mt-1.5 text-[11.5px] leading-5 text-muted">
                When a customer asks something covered by this document, the agent retrieves the closest passages and
                answers only from them, quoting {preview.id} (v{preview.version}) in the internal citation record.
              </p>
            </div>
            <EmptyState
              icon={<Eye className="size-5" />}
              title="Full text is not rendered in the demo"
              description="The production workspace shows the extracted text and the passage boundaries used for retrieval."
            />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            setDocs((prev) => prev.filter((doc) => doc.id !== pendingDelete.id));
            push({ title: "Document removed", description: `${pendingDelete.title} deleted from this browser.`, variant: "info" });
          }
        }}
        title="Delete this document?"
        description="Agents will immediately stop citing it. This cannot be undone in the demo workspace."
        confirmLabel="Delete document"
        destructive
      />
    </>
  );
}
