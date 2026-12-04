import "server-only";
import { componentsVersion, getComponent, listComponents } from "@/components/hax/v7/vendor/lib/components";
import { generalPatterns } from "@/components/hax/v7/vendor/lib/patterns/general-catalog";
import { BY_ID } from "@/components/hax/v7/patterns/data";

// HAX components as Markdown for AI agents, from the same catalog the MCP server's
// list_components / get_component / add_components serve (lib/components), so the pages
// can't drift from what an agent can actually add.
//   /v7/components.md            componentsIndexMd()   app/(hax-v7)/v7/components.md/route.ts
//   /v7/components/<name>.md     componentMd()         app/(hax-v7)/v7/components/[file]/route.ts

const one = (s: string) => s.replace(/\s+/g, " ").trim();
const v6 = (origin: string) => `${origin}/v7`;
export const componentMdUrl = (origin: string, name: string) => `${v6(origin)}/components/${name}.md`;
const patternMdUrl = (origin: string, id: string) => `${v6(origin)}/interaction-patterns/${id}.md`;

/** The general patterns each component implements: package name → [pattern id, name][]. */
function patternsByComponent() {
  const map = new Map<string, [string, string][]>();
  for (const p of generalPatterns()) {
    if (p.implementation.status !== "available") continue;
    const pkg = p.implementation.component.package;
    map.set(pkg, [...(map.get(pkg) ?? []), [p.id, p.name]]);
  }
  return map;
}

const ADD = [
  "There is no npm package. A coding agent connected to the HAX MCP server adds components as source:",
  "",
  "1. `fetch` the pattern you're building, then `get_component` for the exact props.",
  "2. `add_components({ components: [\"<name>\"] })` returns every file to write under `src/components/hax/<name>/`, with what it depends on (always `utils` and `tokens`), the one-time Tailwind setup and the npm libraries to install.",
  "3. If the project has its own design system, ask the user once whether to build the pattern with it instead.",
];

export function componentsIndexMd(origin: string): string {
  const uses = patternsByComponent();
  const all = listComponents();
  const line = (c: (typeof all)[number]) => {
    const pats = uses.get(c.name);
    const sum = one(c.summary).replace(/([^.!?])$/, "$1.");
    return `- [${c.name}](${componentMdUrl(origin, c.name)}): ${sum}${pats ? ` Implements: ${pats.map(([, n]) => n).join(", ")}.` : ""}`;
  };
  const withPattern = all.filter((c) => uses.has(c.name));
  const shadcn = all.filter((c) => !uses.has(c.name) && c.family === "shadcn");
  const md3 = all.filter((c) => !uses.has(c.name) && c.family === "material3");
  return [
    "# HAX components",
    "",
    `> React + Tailwind components, the default design system for HAX patterns when a project has none of its own. ${all.length} components in two families with the same props: shadcn-style and Material 3 (\`md3-<name>\`). Version ${componentsVersion}. Each component is also at its own URL as Markdown.`,
    "",
    "## How to add them",
    "",
    ...ADD,
    "",
    `## Components that implement a HAX pattern (${withPattern.length})`,
    "",
    ...withPattern.map(line),
    "",
    `## Basics, shadcn family (${shadcn.length})`,
    "",
    ...shadcn.map(line),
    "",
    `## Basics, Material 3 family (${md3.length})`,
    "",
    ...md3.map(line),
    "",
  ].join("\n");
}

export function componentMd(name: string, origin: string): string | null {
  const c = getComponent(name);
  if (!c) return null;
  const pats = patternsByComponent().get(c.name) ?? [];
  const out = [
    `# ${c.components[0] ?? c.name}`,
    "",
    `> ${one(c.description.split("\n\n")[0] || c.name)}`,
    "",
    `- **Package:** \`${c.name}\` (${c.family === "material3" ? "Material 3 family" : "shadcn family"})`,
    `- **Exports:** ${c.exports.map((e) => `\`${e}\``).join(", ")}`,
  ];
  if (c.twin) out.push(`- **Other family:** [\`${c.twin}\`](${componentMdUrl(origin, c.twin)}), same props`);
  if (c.depends_on.length) out.push(`- **Depends on:** ${c.depends_on.map((d) => `\`${d}\``).join(", ")} (added with it)`);
  if (pats.length) {
    out.push(`- **Implements:** ${pats.map(([id, n]) => (BY_ID.get(id)?.page ? `[${n}](${patternMdUrl(origin, id)})` : n)).join(", ")}`);
  }
  if (c.description.includes("\n\n") || c.description.length > 200) out.push("", "## About", "", c.description.trim());
  out.push("", "## Add it", "", ...ADD.slice(2).map((l) => l.replace(/<name>/g, c.name)), "", "## Import", "", "```tsx", c.import, "```");
  out.push("", "Use the project's alias for `src` (shown as `@/`), or a relative path.");
  if (c.props.length) {
    out.push("", "## Props", "");
    for (const p of c.props) out.push("```ts", p.source.trim(), "```", "");
  }
  return out.join("\n").trimEnd() + "\n";
}
