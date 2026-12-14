import { sortClarificationQuestions } from "@/lib/brief/clarification-questions";
import type { LivingBriefDocument } from "@/lib/brief/living-brief";

export function formatBriefAsMarkdown(brief: LivingBriefDocument): string {
  const lines: string[] = [];

  lines.push(`# ${brief.overview.projectName}`);
  lines.push("");
  lines.push(`- **Project Type:** ${brief.overview.projectType}`);
  lines.push(
    `- **Evidence Summary:** ${brief.confirmedRequirements.length} SAID (verified) | ${brief.unclearRequirements.length} UNCLEAR | ${brief.missingDecisions.length} MISSING | ${brief.evidenceMetadata.rejectedUnsupportedClaimsCount} unsupported claim(s) blocked`
  );
  lines.push(`- **Last Updated:** ${brief.updatedAt}`);
  lines.push("");

  lines.push("## 1. Project Overview");
  lines.push(`**Objective:** ${brief.overview.projectObjective}`);
  lines.push("");
  lines.push(`**Summary:** ${brief.overview.projectSummary}`);
  lines.push("");

  lines.push("## 2. SAID — Confirmed Requirements (Evidence-Verified)");
  if (brief.confirmedRequirements.length === 0) {
    lines.push("_No confirmed requirements with verified verbatim evidence._");
  } else {
    for (const req of brief.confirmedRequirements) {
      lines.push(`- **[${req.id}] ${req.title}** (${req.priority})`);
      lines.push(`  - Description: ${req.description}`);
      lines.push(
        `  - Evidence (Line ${req.evidenceLocation.lineNumber}): "${req.supportingQuotation}"`
      );
    }
  }
  lines.push("");

  lines.push("## 3. Unclear Requirements (TO BE CONFIRMED)");
  if (brief.unclearRequirements.length === 0) {
    lines.push("_None._");
  } else {
    for (const req of brief.unclearRequirements) {
      lines.push(
        `- **[${req.id}] ${req.title}** — \`TO BE CONFIRMED\` (${req.priority})`
      );
      lines.push(`  - Description: ${req.description}`);
      lines.push(
        `  - Evidence (Line ${req.evidenceLocation.lineNumber}): "${req.supportingQuotation}"`
      );
      lines.push(`  - Clarifying Question: ${req.clarifyingQuestion}`);
    }
  }
  lines.push("");

  lines.push("## 4. Missing Decisions (Unresolved)");
  if (brief.missingDecisions.length === 0) {
    lines.push("_None._");
  } else {
    for (const m of brief.missingDecisions) {
      lines.push(
        `- **[${m.id}] ${m.title}** — \`TO BE CONFIRMED\` (${m.priority})`
      );
      lines.push(`  - Description: ${m.description}`);
      lines.push(`  - Decision Needed: ${m.clarifyingQuestion}`);
    }
  }
  lines.push("");

  lines.push("## 5. Deliverables Checklist");
  lines.push("### Confirmed Deliverables");
  if (brief.deliverables.length === 0) {
    lines.push("_No confirmed deliverables supported by the request._");
  } else {
    for (const d of brief.deliverables) {
      const check = d.completed ? "x" : " ";
      const tag = d.source === "manual" ? " `[Manually Added]`" : "";
      lines.push(`- [${check}] ${d.title}${tag}`);
      if (d.sourceQuote) {
        lines.push(`  - Evidence: "${d.sourceQuote}"`);
      }
    }
  }
  lines.push("");

  lines.push("### Unresolved Deliverables (TO BE CONFIRMED)");
  if (brief.unresolvedDeliverables.length === 0) {
    lines.push("_None._");
  } else {
    for (const d of brief.unresolvedDeliverables) {
      const check = d.completed ? "x" : " ";
      lines.push(`- [${check}] ${d.title}`);
      if (d.sourceQuote) {
        lines.push(`  - Evidence: "${d.sourceQuote}"`);
      }
    }
  }
  lines.push("");

  lines.push("## 6. Acceptance Criteria");
  if (brief.acceptanceCriteria.length === 0) {
    lines.push("_TO BE CONFIRMED._");
  } else {
    for (const ac of brief.acceptanceCriteria) {
      const statusTag =
        ac.status === "to_be_confirmed" ? "TO BE CONFIRMED" : "Confirmed";
      const sourceTag = ac.source === "manual" ? " | Manually Added" : "";
      lines.push(`- **[${statusTag}${sourceTag}]** ${ac.text}`);
      if (ac.sourceQuote) {
        lines.push(`  - Evidence: "${ac.sourceQuote}"`);
      }
    }
  }
  lines.push("");

  lines.push("## 7. Responsibilities");
  const respGroups = [
    ["Client Responsibilities", brief.responsibilities.client],
    ["Developer Responsibilities", brief.responsibilities.developer],
    ["Shared Responsibilities", brief.responsibilities.shared],
    ["Unassigned / To Be Confirmed", brief.responsibilities.unassigned],
  ] as const;

  for (const [label, items] of respGroups) {
    lines.push(`### ${label}`);
    if (items.length === 0) {
      lines.push("_None assigned._");
    } else {
      for (const item of items) {
        const tag = item.source === "manual" ? " `[Manually Added]`" : "";
        lines.push(`- ${item.text}${tag}`);
        if (item.sourceQuote) {
          lines.push(`  - Evidence: "${item.sourceQuote}"`);
        }
      }
    }
    lines.push("");
  }

  for (const section of brief.customSections) {
    lines.push(`## ${section.title}`);
    lines.push(section.content || "_No content._");
    lines.push("");
  }

  lines.push("## 8. Client Clarification Questions (Prioritised)");
  const sortedQuestions = sortClarificationQuestions(
    brief.clarificationQuestions ?? []
  );
  if (sortedQuestions.length === 0) {
    lines.push("_No client clarification questions needed._");
  } else {
    for (const q of sortedQuestions) {
      const manualTag = q.source === "manual" ? " `[Manually Added]`" : "";
      lines.push(`- **[${q.priority}]** ${q.questionText}${manualTag}`);
      lines.push(`  - Related: ${q.relatedRequirement}`);
      lines.push(`  - Reason: ${q.reasonForAsking}`);
      if (q.supportingQuotation) {
        lines.push(`  - Evidence: "${q.supportingQuotation}"`);
      }
    }
  }
  lines.push("");

  lines.push("## Original Client Request (Verbatim)");
  lines.push("```text");
  lines.push(brief.originalRequest);
  lines.push("```");

  return lines.join("\n");
}

export function formatBriefAsPlainText(brief: LivingBriefDocument): string {
  return formatBriefAsMarkdown(brief)
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/\*\*/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/```text\n?/g, "")
    .replace(/```/g, "");
}

export function downloadMarkdownFile(brief: LivingBriefDocument): void {
  const md = formatBriefAsMarkdown(brief);
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const slug =
    brief.overview.projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project-brief";

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slug}-brief.md`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function downloadBriefAsPdf(
  brief: LivingBriefDocument
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  function ensureSpace(heightNeeded: number) {
    if (y + heightNeeded > pageHeight - margin) {
      doc.addPage();
      y = 52;
    }
  }

  function addHeading(text: string, size = 13) {
    ensureSpace(26);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(size);
    doc.setTextColor(30, 41, 59);
    doc.text(text, margin, y);
    y += size + 8;
  }

  function addParagraph(text: string, size = 10, indent = 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(text, maxWidth - indent);
    for (const line of wrapped) {
      ensureSpace(14);
      doc.text(line, margin + indent, y);
      y += 14;
    }
    y += 4;
  }

  // Title banner
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(brief.overview.projectName, margin, y);
  y += 22;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `BriefReady Evidence-First Brief | Type: ${brief.overview.projectType} | SAID: ${brief.confirmedRequirements.length} | UNCLEAR: ${brief.unclearRequirements.length} | MISSING: ${brief.missingDecisions.length}`,
    margin,
    y
  );
  y += 22;

  addHeading("1. Project Overview");
  addParagraph(`Objective: ${brief.overview.projectObjective}`);
  addParagraph(`Summary: ${brief.overview.projectSummary}`);

  addHeading("2. Confirmed Requirements");
  if (brief.confirmedRequirements.length === 0) {
    addParagraph("No confirmed requirements with verified verbatim evidence.");
  } else {
    for (const r of brief.confirmedRequirements) {
      addParagraph(`[${r.id}] (${r.priority}) ${r.title}: ${r.description}`);
      addParagraph(
        `Evidence (Line ${r.evidenceLocation.lineNumber}): "${r.supportingQuotation}"`,
        9,
        12
      );
    }
  }

  addHeading("3. Unclear Requirements (TO BE CONFIRMED)");
  if (brief.unclearRequirements.length === 0) {
    addParagraph("None.");
  } else {
    for (const r of brief.unclearRequirements) {
      addParagraph(
        `[${r.id}] (${r.priority}) ${r.title} [TO BE CONFIRMED]: ${r.description}`
      );
      addParagraph(
        `Evidence (Line ${r.evidenceLocation.lineNumber}): "${r.supportingQuotation}"`,
        9,
        12
      );
    }
  }

  addHeading("4. Missing Decisions (Unresolved)");
  if (brief.missingDecisions.length === 0) {
    addParagraph("None.");
  } else {
    for (const m of brief.missingDecisions) {
      addParagraph(
        `[${m.id}] (${m.priority}) ${m.title} [TO BE CONFIRMED]: ${m.description}`
      );
      addParagraph(`Clarify: ${m.clarifyingQuestion}`, 9, 12);
    }
  }

  addHeading("5. Deliverables Checklist");
  if (brief.deliverables.length === 0) {
    addParagraph("No confirmed deliverables supported by the request.");
  } else {
    for (const d of brief.deliverables) {
      const mark = d.completed ? "[x]" : "[ ]";
      const tag = d.source === "manual" ? " (Manually Added)" : "";
      addParagraph(`${mark} ${d.title}${tag}`);
    }
  }
  if (brief.unresolvedDeliverables.length > 0) {
    addParagraph("Unresolved Deliverables (TO BE CONFIRMED):", 10);
    for (const d of brief.unresolvedDeliverables) {
      addParagraph(`- ${d.title}`, 9, 12);
    }
  }

  addHeading("6. Acceptance Criteria");
  for (const ac of brief.acceptanceCriteria) {
    const tag =
      ac.status === "to_be_confirmed" ? "TO BE CONFIRMED" : "Confirmed";
    addParagraph(`[${tag}] ${ac.text}`);
  }

  addHeading("7. Responsibilities");
  addParagraph(
    `Client: ${brief.responsibilities.client.map((i) => i.text).join("; ") || "None assigned"}`
  );
  addParagraph(
    `Developer: ${brief.responsibilities.developer.map((i) => i.text).join("; ") || "None assigned"}`
  );
  addParagraph(
    `Shared: ${brief.responsibilities.shared.map((i) => i.text).join("; ") || "None assigned"}`
  );
  addParagraph(
    `Unassigned: ${brief.responsibilities.unassigned.map((i) => i.text).join("; ") || "None"}`
  );

  for (const sec of brief.customSections) {
    addHeading(sec.title);
    addParagraph(sec.content || "No content.");
  }

  addHeading("8. Client Clarification Questions (Prioritised)");
  const sortedPdfQuestions = sortClarificationQuestions(
    brief.clarificationQuestions ?? []
  );
  if (sortedPdfQuestions.length === 0) {
    addParagraph("No client clarification questions needed.");
  } else {
    for (const q of sortedPdfQuestions) {
      addParagraph(`[${q.priority}] ${q.questionText}`);
      addParagraph(
        `Related: ${q.relatedRequirement} | Reason: ${q.reasonForAsking}`,
        9,
        12
      );
      if (q.supportingQuotation) {
        addParagraph(`Evidence: "${q.supportingQuotation}"`, 9, 12);
      }
    }
  }

  addHeading("Original Client Request (Verbatim)");
  addParagraph(brief.originalRequest, 9);

  const slug =
    brief.overview.projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project-brief";
  doc.save(`${slug}-brief.pdf`);
}
