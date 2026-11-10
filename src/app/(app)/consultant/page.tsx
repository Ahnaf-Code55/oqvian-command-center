"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, BrainCircuit, CircleHelp, FileText, Lightbulb, Send, ShieldCheck, Sparkles } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/surface";
import { Badge, Button, Progress } from "@/components/ui/primitives";
import { Textarea } from "@/components/ui/form";
import { useToast } from "@/lib/store";
import { ProvenanceNote, SourceTag } from "@/components/domain/bits";
import { consultantAnswers, consultantPrompts } from "@/lib/data/metrics";
import { cn } from "@/lib/utils";

interface HistoryItem {
  id: string;
  question: string;
  matched: boolean;
  at: string;
}

const stopWords = new Set(["how", "can", "i", "the", "a", "an", "in", "and", "to", "for", "is", "why", "what", "should", "our", "we", "do", "did", "which", "are", "be"]);

function tokens(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

export default function ConsultantPage() {
  const { push } = useToast();
  const [question, setQuestion] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const match = useMemo(() => {
    if (!submitted) return null;
    const query = tokens(submitted);
    const scored = Object.keys(consultantAnswers).map((key) => {
      const keyTokens = tokens(key);
      const overlap = query.filter((word) => keyTokens.some((candidate) => candidate.includes(word) || word.includes(candidate))).length;
      return { key, score: overlap / Math.max(1, Math.min(query.length, keyTokens.length)) };
    });
    const best = scored.reduce((a, b) => (b.score > a.score ? b : a), { key: "", score: 0 });
    if (best.score >= 0.34) return { key: best.key, answer: consultantAnswers[best.key] };
    return null;
  }, [submitted]);

  const ask = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setSubmitted(trimmed);
    const query = tokens(trimmed);
    const matched = Object.keys(consultantAnswers).some((key) => {
      const keyTokens = tokens(key);
      const overlap = query.filter((word) => keyTokens.some((candidate) => candidate.includes(word) || word.includes(candidate))).length;
      return overlap / Math.max(1, Math.min(query.length, keyTokens.length)) >= 0.34;
    });
    setHistory((prev) => [{ id: Math.random().toString(36).slice(2, 8), question: trimmed, matched, at: new Date().toISOString() }, ...prev].slice(0, 8));
    if (!matched) {
      push({
        title: "No grounded answer in the demo corpus",
        description: "This question needs a live LLM key and the business knowledge base. See the note below.",
        variant: "warning",
      });
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <BrainCircuit className="size-3" /> Intelligence / consultant
          </>
        }
        title="AI business consultant"
        description="Ask a strategy question and get an answer grounded in your own numbers. Every answer names its data basis, confidence and assumptions."
        meta={
          <>
            <Badge tone="primary">Grounded in the workspace</Badge>
            <Badge tone="outline">{Object.keys(consultantAnswers).length} prepared answers</Badge>
            <SourceTag source="demo" />
          </>
        }
        actions={
          <Badge tone="warning">Demo answers — not live model output</Badge>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Ask the consultant" subtitle="Type a question, or start from one of the prepared prompts." icon={<Bot className="size-4" />} />
            <CardBody className="space-y-3">
              <Textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="e.g. How can I increase customer acquisition in Chattogram?"
                className="min-h-20"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {consultantPrompts.slice(0, 3).map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => ask(prompt)}
                      className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10.5px] text-muted transition-colors hover:border-border-strong hover:text-foreground"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="primary" icon={<Send className="size-3.5" />} onClick={() => ask(question)} disabled={!question.trim()}>
                  Ask
                </Button>
              </div>
            </CardBody>
          </Card>

          {submitted && match && (
            <Card>
              <CardHeader
                title={match.answer.headline}
                subtitle={`Your question: “${submitted}”`}
                icon={<Sparkles className="size-4" />}
                actions={<SourceTag source="demo" />}
              />
              <CardBody className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-[160px] flex-1">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-muted">Confidence</span>
                      <span className="tabular font-medium">{(match.answer.confidence * 100).toFixed(0)}%</span>
                    </div>
                    <Progress value={match.answer.confidence * 100} height={5} tone={match.answer.confidence >= 0.8 ? "success" : "warning"} />
                  </div>
                  <span className="text-[10.5px] text-muted-2">{match.answer.dataNote}</span>
                </div>

                {match.answer.sections.map((section) => (
                  <div key={section.title} className="rounded-lg border border-border bg-surface-2/40 p-3.5">
                    <p className="text-[12.5px] font-semibold">{section.title}</p>
                    <p className="mt-1 whitespace-pre-line text-[12px] leading-5 text-muted">{section.body}</p>
                    {section.refs && section.refs.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase tracking-[0.07em] text-muted-2">References</span>
                        {section.refs.map((ref) => (
                          <Badge key={ref} tone="outline" className="font-mono">
                            {ref}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                <div className="rounded-lg border border-warning/30 bg-warning-soft/40 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-warning">
                    <CircleHelp className="size-3.5" /> Assumptions
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {match.answer.assumptions.map((assumption) => (
                      <li key={assumption} className="flex gap-1.5 text-[11.5px] leading-5 text-muted">
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warning" />
                        {assumption}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href="/intelligence">
                    <Button size="sm" variant="secondary" icon={<ArrowRight className="size-3.5" />}>
                      See the full intelligence page
                    </Button>
                  </Link>
                  <Link href="/analytics">
                    <Button size="sm" variant="ghost" icon={<FileText className="size-3.5" />}>
                      Open analytics
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          )}

          {submitted && !match && (
            <Card>
              <CardHeader title="No grounded answer in the demo corpus" subtitle="This is expected behaviour in the demo workspace." icon={<CircleHelp className="size-4" />} />
              <CardBody className="space-y-3 text-[12px] leading-5 text-muted">
                <p>
                  The consultant answers only from the business knowledge base and the numbers in this workspace. The demo
                  ship includes {Object.keys(consultantAnswers).length} prepared, grounded answers. Your question did not
                  closely match one of them.
                </p>
                <p>
                  In production, the consultant calls the shared LLM gateway with retrieval over your indexed documents
                  (products, pricing, policies, past performance). Until an LLM key is configured, the platform stays in
                  demo mode and will not invent an answer.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {consultantPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => ask(prompt)}
                      className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10.5px] text-muted transition-colors hover:border-border-strong hover:text-foreground"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title="Prepared questions" subtitle="Click any question to see its grounded answer." icon={<Lightbulb className="size-4" />} />
            <CardBody className="grid gap-2 sm:grid-cols-2">
              {consultantPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => ask(prompt)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border border-border bg-surface p-3 text-left text-[12px] transition-colors hover:border-border-strong hover:bg-card-hover",
                    submitted === prompt && "border-primary/50 bg-primary-soft",
                  )}
                >
                  <span>{prompt}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-2" />
                </button>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="How answers are grounded" subtitle="Three steps, no hallucination." icon={<ShieldCheck className="size-4" />} />
            <CardBody className="space-y-3">
              {[
                { step: "Retrieve", detail: "Relevant knowledge chunks and workspace metrics are retrieved first." },
                { step: "Reason", detail: "The model reasons over retrieved facts only, and must cite the references it used." },
                { step: "Disclose", detail: "Confidence, data basis and assumptions are shown with every answer." },
              ].map((item) => (
                <div key={item.step} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-[11px] font-semibold text-primary">
                    {item.step[0]}
                  </span>
                  <div>
                    <p className="text-[12px] font-medium">{item.step}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-muted">{item.detail}</p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="This session" subtitle="Questions asked in this browser." icon={<CircleHelp className="size-4" />} />
            <CardBody>
              {history.length === 0 ? (
                <p className="text-[11.5px] text-muted-2">No questions yet. Ask one to start a session history.</p>
              ) : (
                <ul className="space-y-2">
                  {history.map((item) => (
                    <li key={item.id}>
                      <button onClick={() => ask(item.question)} className="flex w-full items-start justify-between gap-2 text-left">
                        <span className="text-[11.5px] text-foreground">{item.question}</span>
                        <Badge tone={item.matched ? "success" : "warning"} className="shrink-0">
                          {item.matched ? "answered" : "no match"}
                        </Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Guardrails" subtitle="What the consultant will never do." icon={<ShieldCheck className="size-4" />} />
            <CardBody className="space-y-2 text-[11.5px] text-muted">
              <p>It never executes an action — no spend change, no message, no refund.</p>
              <p>It never states a live figure it cannot cite from the workspace.</p>
              <p>Recommendations still pass through your autonomy settings and approvals.</p>
            </CardBody>
          </Card>
        </div>
      </div>

      <ProvenanceNote className="mt-4">
        The answers on this page are pre-written demo content, not output from a live language model. They illustrate the
        grounded-answer format — headline, confidence, data basis, references and assumptions — using the seeded demo
        numbers. No LLM provider was called.
      </ProvenanceNote>
    </>
  );
}
