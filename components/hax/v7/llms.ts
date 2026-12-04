import { BY_ID, DATA, resolveId, type Page, type Pattern } from "@/components/hax/v7/patterns/data";
import { V3_SPECS } from "@/components/hax/v7/patterns/v3specs";
import { LIVE_PREVIEWS } from "@/components/hax/v7/patterns/live";
import { HAX_MCP_URL } from "@/components/hax/mcp-url";
import { getGeneralPattern } from "@/components/hax/v7/vendor/lib/patterns/general-catalog";
import { componentMdUrl } from "@/components/hax/v7/componentsMd";

// HAX's AI-readable docs (https://llmstxt.org/), modelled on the ones Anthropic, OpenAI and Google
// publish: a "how agents should use this" block (Google), the MCP server up front (Claude, Google),
// a common-tasks router (OpenAI), every pattern page as Markdown at its own URL + ".md" (all three),
// and one llms-full.txt with everything (Claude, Google).
//   /llms.txt                                  llmsTxt()       app/llms.txt/route.ts
//   /llms-full.txt                             llmsFullTxt()   app/llms-full.txt/route.ts
//   /v7/interaction-patterns/<id>.md           patternMd()     app/api/llms/patterns/[id]/route.ts (next.config rewrite)
// Links are absolute on the host that served the file, and the patterns come from v6's pattern data
// (with v3specs' page overrides, as PatternPage shows them), so all three follow every pattern sync.

const MCP = HAX_MCP_URL; // the endpoint v6's MCP page gives (McpPage.tsx)
const one = (s: string) => s.replace(/\s+/g, " ").trim();
const item = (name: string, url: string, text?: string) => `- [${name}](${url})${text ? `: ${one(text)}` : ""}`;
const v6 = (origin: string) => `${origin}/v7`;
const pageUrl = (origin: string, id: string) => `${v6(origin)}/interaction-patterns/${id}`;
const mdUrl = (origin: string, id: string) => `${pageUrl(origin, id)}.md`;
const DIM = new Map(DATA.list.dims);
const PATS = DATA.patterns.filter((p) => p.page);
const FULL = PATS.filter((p) => p.page!.kind === "agentic").length;

// the page as v6 shows it: the draft's, with v3specs' rebuilt fields and live.ts's text on top
function pageOf(p: Pattern): Page | null {
  const v3 = V3_SPECS[p.id];
  const live = LIVE_PREVIEWS[p.id]?.page;
  return p.page && (v3?.page || live) ? { ...p.page, ...v3?.page, ...live } : p.page;
}

// OpenAI's "Common tasks": the moment an agent is in, routed to the pattern pages that fit it
const TASKS: [string, string[], string][] = [
  ["Get approval before a risky or irreversible action", ["pre-action-handshake", "verification", "cost-estimates"], "Propose the action and wait for a person to choose and authorize it; a one-step confirm for irreversible actions; the cost up front for long jobs."],
  ["Ask before guessing on an ambiguous request", ["follow-up", "structured-input"], "One focused clarifying question, or labeled fields for the details a request needs."],
  ["Explain why the agent did something", ["inline-rationale", "disclosure-gradient", "decision-record", "stream-of-thought"], "Reasoning beside the result, layered on request, recorded at commit time, or shown live."],
  ["Back a claim with sources and confidence", ["structured-finding", "source-attribution", "citations", "confidence-indicators"], "Claims with confidence and sources a person or agent can check."],
  ["Show what the agent is doing and let people stop it", ["presence-boundary", "processing-steps", "controls"], "Current activity, access and scope, task stages, and pause or stop."],
  ["Set how much the agent may do alone", ["authority-gradient", "capability-manifest", "credential-boundary"], "Autonomy per workflow area, what the agent can and can't do, and access split across agents."],
  ["Coordinate several agents", ["task-assignment", "subtask-generation", "priority-ranking", "shared-cognitive-state"], "Who owns what, how work splits and ranks, and a shared view of goals and open questions."],
  ["Resolve disagreement between agents", ["convergence-point", "assumption-surface"], "How agents reached an answer, and what each observed and assumed."],
  ["Keep an audit trail", ["activity-record", "lineage-view", "footprints"], "A time-ordered record of actions, and what depends on a given output."],
  ["Remember across sessions", ["agent-memory", "memory-commitment-review", "personalization"], "What the agent keeps, and how a person sees, keeps or reverts it."],
  ["Work on the same document as a person", ["co-editing-surface", "concurrent-workspace-awareness", "review-as-dialogue"], "Shared editing, telling feedback from unrelated edits, and revising from review."],
  ["Help people start on an empty screen", ["example-gallery", "suggested-prompts", "templates", "open-input"], "Finished examples, prompts and templates to start from."],
  ["Label AI content and handle data honestly", ["disclosure", "caveat", "consent", "data-ownership"], "Say what is AI-made, that it may be wrong, and ask before using data."],
];

export function llmsTxt(origin: string) {
  const V6 = v6(origin);
  const name = (id: string) => BY_ID.get(id)?.name ?? id;
  const out = [
    "# HAX",
    "",
    `> HAX is a pattern library for people and agents working together at scale. Each interaction pattern specifies how an agent should behave at a recurring moment (explain, ask, hand off, get approval) and how that behavior appears on a surface a person sees. ${PATS.length} patterns in ${DATA.list.cats.length - 1} categories, an MCP server agents can query mid-task, and HAX components (React + Tailwind) it adds as source for projects without a design system of their own.`,
    "",
    "## How agents should use this documentation",
    "",
    "- **Find the moment first:** start from Common tasks below, then narrow by participant setup and category. Use pattern names and ids exactly as written here; don't invent patterns.",
    `- **Markdown pages:** every pattern page is available as clean Markdown by appending \`.md\` to its URL (\`${V6}/interaction-patterns/<id>.md\`).`,
    `- **Everything in one read:** [llms-full.txt](${origin}/llms-full.txt) has every pattern's full page in one file.`,
    `- **Two kinds of pattern:** ${FULL} full patterns (agent behavior, often multi-agent) carry a behavior spec, the participant setups they apply to, and guiding principles. The other ${PATS.length - FULL} are general AI UX patterns with when it happens, what happens, and a starter HTML snippet.`,
    "- **Follow the behavior spec:** it is one sentence: *When [trigger], the agent [mode] to [audience] in [participant setup], through [channel], and expects [responses].* Implement every response it lists, not only the happy path.",
    "- **Participant setups:** L1 one agent, L2 agent team only, L3 agent team + one person, L4 agent team + multiple people. Check a pattern applies to yours before using it.",
    "- **Five principles:** Control, Clarity, Recovery, Collaboration, Traceability. When patterns conflict, keep the person able to see, steer and undo.",
    "- **The pattern first, then the UI:** the pattern is the deliverable. If the project has its own design system, build the pattern with it (ask the user once). Otherwise use HAX components: the MCP server's `add_components` writes their source into `src/components/hax/` (there is no npm package). A pattern with no HAX component is built from its spec and starter snippet.",
    "- **Access:** this file, llms-full.txt and every pattern `.md` page are public. Hosted HAX deployments may ask for a login on the website pages and the MCP server, so prefer the `.md` links.",
    "",
    "## MCP server",
    "",
    `Connect an MCP client to \`${MCP}\` (Streamable HTTP, sign-in required) to search and fetch patterns at runtime, and to add HAX components (\`list_components\`, \`get_component\`, \`add_components\`). Claude Code: \`claude mcp add --transport http hax ${MCP}\`.`,
    "",
    item("MCP setup", `${V6}/mcp`, "Step-by-step setup for Claude, Claude Code, Codex, Cursor, VS Code and Windsurf."),
    "- `discover`: find the patterns that fit a situation, filtered by mode, level, channel, audience or free text.",
    "- `fetch`: one full pattern by id: behavior spec, mode, triggers, responses, rendering and a render contract.",
    "- `list_patterns`: the whole library, unranked.",
    "- `instantiate_pattern`, `update_instance`, `get_instance`, `list_installations`: create and track live instances of a pattern.",
    "- `handoff`: start an instance of another pattern that inherits the source instance's context.",
    "",
    "## Common tasks",
    "",
    ...TASKS.filter(([, ids]) => BY_ID.get(ids[0])?.page).map(([task, ids, why]) => {
      const rest = ids.slice(1).filter((id) => BY_ID.get(id)?.page).map((id) => `[${name(id)}](${mdUrl(origin, id)})`);
      return `- [${task}](${mdUrl(origin, ids[0])}): ${name(ids[0])}${rest.length ? `, ${rest.join(", ")}` : ""}. ${why}`;
    }),
    "",
    "## Start here",
    "",
    item("Home", V6, "What HAX is, how it works, the five principles, the four participant setups, and ways in for designers, PMs, engineers and agents."),
    item("Pattern library", `${V6}/patterns`, `All ${PATS.length} patterns, filterable by participant setup (?dimension=L1…L4, or multi-agent) and category (?category=<id>).`),
    item("Docs", `${V6}/hax-docs`, "HAX components, the default design system: how an agent adds them through MCP, theming, a quick-start agent chat, the package list, and a guide for product managers."),
    "",
    "## Docs",
    "",
    item("HAX components", `${V6}/mcp`, "Added as source by the MCP server (`add_components`) under `src/components/hax/`, with the Tailwind preset and `--hax-*` tokens; two families with the same props, shadcn-style and Material 3."),
    item("Quick start: an agent chat", `${V6}/hax-docs#quick-start`, "A minimal chat built from Disclosure, MessageScroller, Message and OpenInput."),
    item("Packages", `${V6}/hax-docs#packages`, "177 components in two families (shadcn-style and Material 3, same props): pattern components, chat & agent, basics, foundations. list_components lists them all."),
    item("For product managers", `${V6}/hax-docs#product-managers`, "Decide where the agent acts alone, asks first, asks once, tries one first, hands off, or never acts, and which component shows each call."),
    "",
    "## Participant setups",
    "",
    item("One agent (L1)", `${V6}/patterns?dimension=L1`, "The agent describes its own action or state."),
    item("Agent team only (L2)", `${V6}/patterns?dimension=L2`, "Agents coordinate with peers or an orchestrator."),
    item("Agent team + one person (L3)", `${V6}/patterns?dimension=L3`, "One person can follow, guide, or approve the exchange."),
    item("Agent team + multiple people (L4)", `${V6}/patterns?dimension=L4`, "People and teams can see decisions and understand who owns them."),
    item("Any agent team", `${V6}/patterns?dimension=multi-agent`, "Every pattern that involves more than one agent."),
  ];
  // the components an agent can add, by the patterns they implement (componentsMd.ts)
  const withComponent = PATS.flatMap((p) => {
    const g = getGeneralPattern(p.id);
    return g?.implementation.status === "available" ? [[p, g.implementation.component.package] as const] : [];
  });
  out.push(
    "",
    "## HAX components",
    "",
    `React + Tailwind source the MCP server adds (\`add_components\`) when a project has no design system of its own. [All components](${V6}/components.md), each with its own Markdown page. These implement a pattern:`,
    "",
    ...withComponent.map(([p, pkg]) => item(`${p.name}: \`${pkg}\``, componentMdUrl(origin, pkg))),
  );
  // one section per category, in the pattern library's order; each links its Markdown page
  for (const [cat, label] of DATA.list.cats) {
    const ps = PATS.filter((p) => p.categoryId === cat);
    if (!ps.length) continue;
    out.push("", `## Patterns: ${label}`, "");
    for (const p of ps) out.push(item(p.name, mdUrl(origin, p.id), p.summary));
  }
  out.push(
    "",
    "## Optional",
    "",
    item("Full documentation (llms-full.txt)", `${origin}/llms-full.txt`, "Every pattern's full page, concatenated, for one-shot context."),
    item("Component demos", `${V6}/library`, "Live demos of components in each pattern's states and setups (one page per demo at /v7/pattern?id=<id>). To add components to a project, use the HAX components above."),
    item("Model Context Protocol", "https://modelcontextprotocol.io/", "The open standard the HAX MCP server implements."),
    "",
  );
  return out.join("\n");
}

// One pattern page as Markdown, in the page's own section order. `level` sets the heading depth so
// the same text nests inside llms-full.txt.
export function patternMd(id: string, origin: string, level = 1): string | null {
  const p = BY_ID.get(resolveId(id) ?? id);
  const pg = p && pageOf(p);
  if (!p || !pg) return null;
  const h = (n: number, t: string) => `${"#".repeat(level + n - 1)} ${t}`;
  const out = [h(1, p.name), "", `> ${one(pg.summary || p.summary)}`, ""];
  const facts = [
    `- **Category:** ${p.category}`,
    `- **Kind:** ${pg.kind === "agentic" ? "Full pattern (agent behavior)" : "General AI UX pattern"}`,
  ];
  if (p.dims.length) facts.push(`- **Participant setups:** ${p.dims.map((d) => DIM.get(d) ?? d).join(", ")}`);
  const places = LIVE_PREVIEWS[p.id]?.places ?? V3_SPECS[id]?.places.map((x) => x.label) ?? (pg.preview.type === "ref" ? pg.preview.templates.map((t) => t.label) : pg.preview.channels);
  if (places.length) facts.push(`- **Appears in:** ${places.join(", ")}`);
  facts.push(`- **Web page:** ${pageUrl(origin, id)}`);
  out.push(...facts);

  if (pg.solves.length) out.push("", h(2, "What it solves"), "", ...pg.solves.map(one).flatMap((s) => [s, ""]).slice(0, -1));
  if (pg.steps?.length) out.push("", h(2, "How the interaction works"), "", ...pg.steps.map((s, i) => `${i + 1}. **${s.title}:** ${one(s.text)}`));
  if (pg.who?.length) {
    out.push("", h(2, "Who is involved"), "");
    if (pg.whoIntro) out.push(one(pg.whoIntro), "");
    out.push(...pg.who.map((w) => `- **${w.label}** (${w.applies ? (w.marker || "applies") : "doesn't apply"}): ${one(w.note)}`));
  }
  if (pg.spec?.length) {
    out.push("", h(2, "Behavior spec"), "", pg.spec.map((s) => s.t).join(""));
    const legend = new Map(pg.specMore?.legend.map((l) => [l.slot, l.label]));
    const slots = pg.spec.filter((s) => s.slot);
    if (slots.length) out.push("", ...slots.map((s) => `- **${legend.get(s.slot!) ?? s.slot}:** ${one(s.t)}`));
    for (const f of pg.specMore?.facts ?? []) {
      out.push("", h(3, f.title), "");
      if (f.text) out.push(one(f.text));
      if (f.items?.length) out.push(...f.items.map((x) => `- ${one(x)}`));
    }
  }
  if (pg.questions?.length) for (const q of pg.questions) out.push("", h(2, q.q), "", one(q.a));
  if (pg.principles?.length) out.push("", h(2, "Guiding principles"), "", ...pg.principles.map((x) => `- **${x.name}** (${x.role}): ${one(x.why)}`));
  if (pg.code?.html) out.push("", h(2, "Starter code"), "", one(pg.code.intro), "", "```html", pg.code.html.trim(), "```");
  const impl = getGeneralPattern(p.id)?.implementation;
  if (impl?.status === "available") {
    const pkg = impl.component.package;
    out.push("", h(2, "HAX component"), "", `\`${pkg}\` (${impl.component.components.join(", ")}): ${componentMdUrl(origin, pkg)}. A coding agent adds it with the HAX MCP server: \`add_components({ components: ["${pkg}"] })\`.`);
  }
  const rel = pg.related.filter((r) => BY_ID.get(r.id)?.page);
  if (rel.length) out.push("", h(2, "Related patterns"), "", ...rel.map((r) => item(r.name, mdUrl(origin, r.id), r.summary ?? BY_ID.get(r.id)?.summary)));
  return out.join("\n") + "\n";
}

export function llmsFullTxt(origin: string) {
  const out = [
    "# HAX: full pattern documentation",
    "",
    `> Every HAX pattern page in one file, for agents that want the whole library in context. The index with links is ${origin}/llms.txt; each pattern is also at its own URL + \`.md\`.`,
  ];
  for (const [cat, label] of DATA.list.cats) {
    const ps = PATS.filter((p) => p.categoryId === cat);
    if (!ps.length) continue;
    out.push("", `## ${label}`);
    for (const p of ps) out.push("", patternMd(p.id, origin, 3)!.trimEnd());
  }
  return out.join("\n") + "\n";
}

// the public origin of a request, behind a proxy (Vercel, a tunnel) too
// Includes the app's basePath when it's mounted under one (NEXT_PUBLIC_BASE_PATH, e.g. /studio/v6
// on a preview), so the links point at real pages.
export function originOf(req: Request) {
  const url = new URL(req.url);
  const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? url.host;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0] ?? url.protocol.replace(":", "");
  return `${proto}://${host}${base}`;
}

export const textResponse = (body: string) => new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
