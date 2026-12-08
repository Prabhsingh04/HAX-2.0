// Templates' data: pure, with no React. Rebuilt on 8 Dec from how agent tools save a task to reuse:
//   · Claude Code's custom slash commands are saved prompts with $ARGUMENTS filled in when run; they
//     can be kept for yourself or checked into a project for the team. Claude's Skills package
//     instructions an agent loads when a task calls for them.
//   · ChatGPT's custom GPTs and Claude's Projects keep instructions and files to start from; ChatGPT's
//     scheduled Tasks rerun a saved ask.
//   · Codex reads AGENTS.md for the team's standing instructions.
//   · For an agent, a template is more than words to fill in: it also fixes what the agent may use and
//     whether it can send without asking, it's run by people who didn't write it, and it changes over
//     time. So here each template shows its fields and what it can use, says which field is missing
//     before it runs, records which version ran, and says who changed it and what changed.
// The agent, the company and the templates are invented for the example. Everything is simulated.

export type Field = { id: string; label: string; kind: "text" | "choice"; required: boolean; options?: string[]; placeholder?: string };
export type Template = { id: string; name: string; owner: string; version: number; updated: string; change: string; text: string; fields: Field[]; uses: string; effect: string; runs: number };

export const TEMPLATES: Template[] = [
  {
    id: "followup", name: "Customer follow-up", owner: "Jordan Lee", version: 3, updated: "5 Dec", change: "Now asks for the next steps you agreed.", runs: 42,
    text: "Draft a {tone} follow-up email to {customer} about {call}, with the next steps we agreed: {steps}.",
    fields: [
      { id: "customer", label: "Customer", kind: "text", required: true, placeholder: "Company or contact" },
      { id: "call", label: "Which call", kind: "text", required: true, placeholder: "e.g. today's 3pm call" },
      { id: "tone", label: "Tone", kind: "choice", required: true, options: ["friendly", "formal"] },
      { id: "steps", label: "Next steps", kind: "text", required: false, placeholder: "Optional. Atlas finds them in the notes if blank." },
    ],
    uses: "Calendar, call notes, Mail", effect: "Drafts; sends only with your OK",
  },
  {
    id: "status", name: "Weekly status", owner: "Maya Chen", version: 1, updated: "28 Nov", change: "First version.", runs: 9,
    text: "Write my status for {week} on {project}: what shipped, what's blocked, and what's next.",
    fields: [
      { id: "week", label: "Week", kind: "choice", required: true, options: ["this week", "last week"] },
      { id: "project", label: "Project", kind: "text", required: true, placeholder: "e.g. Starter plan launch" },
    ],
    uses: "Jira, Docs", effect: "Only reads",
  },
  {
    id: "incident", name: "Incident summary", owner: "Acme IT", version: 2, updated: "2 Dec", change: "Adds a section for customers.", runs: 17,
    text: "Summarize incident {incident} for {audience}: what happened, who was affected, and the follow-ups.",
    fields: [
      { id: "incident", label: "Incident", kind: "text", required: true, placeholder: "e.g. INC-2041" },
      { id: "audience", label: "For", kind: "choice", required: true, options: ["engineering", "customers"] },
    ],
    uses: "PagerDuty, Slack", effect: "Only reads",
  },
];

export const byId = (id: string | null) => TEMPLATES.find((t) => t.id === id) ?? null;
export const missing = (t: Template, v: Record<string, string>) => t.fields.filter((f) => f.required && !v[f.id]?.trim());
/** The ask with the values filled in; a blank optional field drops its clause. */
export function fill(t: Template, v: Record<string, string>) {
  let s = t.text;
  for (const f of t.fields) {
    const val = v[f.id]?.trim();
    if (!val && !f.required) s = s.replace(new RegExp(`,?[^,{]*\\{${f.id}\\}`), "");
    else s = s.replace(`{${f.id}}`, val || `[${f.label.toLowerCase()}]`);
  }
  return s;
}
/** The fields an edited template text names, in order. */
export const fieldsIn = (text: string) => [...new Set([...text.matchAll(/\{([a-z]+)\}/g)].map((m) => m[1]))];

export const FILLED: Record<string, string> = { customer: "Jordan Lee at Northwind Supply", call: "today's 3pm call", tone: "friendly", steps: "" };

export type Step = "pick" | "fill" | "ran";
export type World = { step: Step; tpl: string | null; values: Record<string, string>; tried: boolean; text: string; base: string; saved: number | null };
/** The template the person owns and can edit in settings. */
export const OWN = TEMPLATES[1];
export const START: World = { step: "pick", tpl: null, values: {}, tried: false, text: OWN.text, base: OWN.text, saved: null };
