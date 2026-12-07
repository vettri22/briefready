"use client";

import { useState } from "react";
import { Check, MessageSquareQuote, Pencil, Quote } from "lucide-react";
import { EvidenceBadge } from "@/components/dashboard/EvidenceBadge";
import type { EvidenceItem, RequirementCategory } from "@/types/brief";

interface BriefSectionCardProps {
  title: string;
  subtitle: string;
  category: RequirementCategory;
  items: EvidenceItem[];
  onUpdateItem?: (updatedItem: EvidenceItem) => void;
}

export function BriefSectionCard({
  title,
  subtitle,
  category,
  items,
  onUpdateItem,
}: BriefSectionCardProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftDescription, setDraftDescription] = useState("");

  function startEditing(item: EvidenceItem) {
    setEditingId(item.id);
    setDraftDescription(item.description);
  }

  function saveEdit(item: EvidenceItem) {
    const trimmed = draftDescription.trim();
    if (trimmed && onUpdateItem) {
      onUpdateItem({
        ...item,
        description: trimmed,
        isEdited: true,
      });
    }
    setEditingId(null);
  }

  return (
    <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
        </div>
        <span className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-slate-300">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-4 text-center text-xs text-slate-500">
          No items recorded in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isEditing = editingId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-800/90 bg-[#0d1428]/70 p-4 transition-colors hover:border-slate-700/90"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-medium text-slate-100">
                        {item.title}
                      </h4>
                      {item.isEdited && (
                        <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] text-violet-300">
                          Edited
                        </span>
                      )}
                    </div>
                    <EvidenceBadge
                      category={category}
                      priority={item.priority}
                    />
                  </div>

                  {onUpdateItem && !isEditing && (
                    <button
                      type="button"
                      onClick={() => startEditing(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <label
                      htmlFor={`edit-item-${item.id}`}
                      className="sr-only"
                    >
                      Edit {item.title} description
                    </label>
                    <textarea
                      id={`edit-item-${item.id}`}
                      value={draftDescription}
                      onChange={(e) => setDraftDescription(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-violet-500/40 bg-[#050814] p-2.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1 text-xs font-medium text-white hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                      >
                        <Check className="h-3 w-3" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                )}

                {item.evidenceQuote && (
                  <blockquote className="mt-3 flex items-start gap-2 rounded-lg border border-slate-800/80 bg-[#050814]/75 px-3 py-2 text-[11px] italic text-slate-400">
                    <Quote className="mt-0.5 h-3 w-3 shrink-0 text-cyan-400" />
                    <span>&ldquo;{item.evidenceQuote}&rdquo;</span>
                  </blockquote>
                )}

                {item.clarifyingQuestion && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-3 py-2 text-[11px] text-amber-200/90">
                    <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>
                      <strong className="font-medium">Ask client:</strong>{" "}
                      {item.clarifyingQuestion}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
