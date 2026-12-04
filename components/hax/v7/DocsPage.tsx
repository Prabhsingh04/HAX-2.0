"use client";
import { useEffect, useState } from "react";
import { CodeBlock } from "@/components/hax/v7/vendor/components/hax/v1/CodeBlock";
import { BY_COMP } from "@/components/hax/v1/library/catalog";
import { H1, Lede, SkyTag, WorldHero } from "@/components/hax/v7/ui";
import { HAX_MCP_CMD } from "@/components/hax/mcp-url";

// v3's Docs (Figma HAX v3 · Docs 106:7454; hero 106:7455, body 106:7566) on white. Code and copy
// are v1's latest (components/hax/v1/DocsPage.tsx keeps them unexported).
const INSTALL = `# 1. Connect the HAX MCP server (Claude Code shown; MCP setup has the others)
${HAX_MCP_CMD}

# 2. Ask your coding agent, for example:
#    "Build the Disclosure pattern with HAX components."
#    It fetches the pattern, then add_components writes the source into
#    src/components/hax/<component>/ with utils and tokens, and lists the
#    npm libraries those files import.`;
const TW = `// tailwind.config.js
import hax from './src/components/hax/tokens/preset'

export default {
  presets: [hax],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
}`;
const CSS = `// app root (main.tsx, or app/layout.tsx in Next.js), before your own CSS
import './components/hax/tokens/globals.css' // @tailwind layers + --hax-* tokens, light and .dark`;
const CHAT = `import { MessageScroller } from '@/components/hax/message-scroller'
import { Message } from '@/components/hax/message'
import { OpenInput } from '@/components/hax/open-input'
import { Disclosure } from '@/components/hax/disclosure'

function Chat({ messages, input, setInput, onSend, busy }) {
  return (
    <div className="flex h-full flex-col gap-3">
      <Disclosure variant="header-badge" agentName="Atlas" />
      <MessageScroller autoScrollKey={messages.length} className="flex-1">
        {messages.map((m) => (
          <Message key={m.id} role={m.role} content={m.text} streaming={m.streaming} />
        ))}
      </MessageScroller>
      <OpenInput
        value={input}
        onValueChange={setInput}
        onSubmit={onSend}
        loading={busy}
        placeholder="Ask anything…"
      />
    </div>
  )
}`;
// Real package names from the MCP server's component catalog (lib/components/catalog.json).
const PACKAGES: [string, string, string[]][] = [
  ["Pattern components", "One per general pattern that ships a component (35); fetch a pattern and its implementation names it.", ["disclosure", "caveat", "consent", "agent-avatar", "example-gallery", "templates", "suggested-prompts", "open-input", "prompt-enhancer", "model-selection", "attachments", "mcp-connection"]],
  ["Chat & agent", "Transcripts, messages and agent steps.", ["message", "message-scroller", "bubble", "trace", "code-block", "questionnaire"]],
  ["Basics", "Every shadcn/ui component, on HAX tokens.", ["button", "dialog", "sheet", "tabs", "table", "data-table", "field", "select", "command", "sidebar", "sonner"]],
  ["Material 3", "The same components with Material 3 styling and the same props: md3-<name>.", ["md3-button", "md3-dialog", "md3-text-field", "md3-open-input", "md3-disclosure", "md3-theme"]],
  ["Foundations", "Added with every request.", ["utils", "tokens", "hooks"]],
];
// For product managers: v1's words (components/hax/v1/DocsPage.tsx, kept unexported there). Each row
// links to the component in v1's library that carries that call (names from library/catalog).
const CALLS: [string, string, string, string][] = [
  ["Read the CRM and draft a reply", "Acts alone", "Every step lands in the activity log, and people can stop it at any point.", "activity-log"],
  ["Send email outside the team", "Asks first", "An approval card says who gets it, what it costs and how long the undo lasts.", "approval-card"],
  ["Use a new tool or read new data", "Asks once", "A permission request shows what will be sent. People allow it once or always.", "permission-request"],
  ["Change 240 records at once", "Tries one first", "A sample shows the before and after, then people choose to run it on the rest.", "preview-before-run"],
  ["Refund a double charge", "Hands off", "A named person picks it up, with what the agent found passed along.", "hand-off"],
  ["Delete files or send payments", "Never", "It sits on the list of what the agent can use as a hard limit.", "capabilities"],
];
const NAME = new Map([...BY_COMP].map(([id, x]) => [id, x.c.name] as const));
const th = "px-[20px] py-[12px] text-left align-bottom font-[family-name:var(--font-mono)] font-medium leading-[16px] text-[12px] tracking-[0.96px] uppercase text-[color:var(--text-2)]";
const SECTIONS = [["install", "Add HAX components"], ["theming", "Set up theming"], ["quick-start", "Quick start: an agent chat"], ["packages", "Packages"], ["product-managers", "For product managers"]];

// section side nav: a 3px marker per link; the one you're reading turns cyan (106:7571)
export function SideNav({ items, active, label = "On this page" }: { items: string[][]; active: string; label?: string }) {
  return (
    <nav aria-label={label} className="sticky top-[104px] hidden w-[240px] shrink-0 flex-col gap-[4px] self-start lg:flex">
      {items.map(([id, t]) => {
        const on = active === id;
        return (
          <a key={id} href={`#${id}`} aria-current={on ? "location" : undefined} className={`h6-side flex items-center gap-[12px] py-[8px] leading-[20px] text-[14px] ${on ? "font-semibold text-[color:var(--text)]" : "font-medium text-[color:var(--text-2)]"}`}>
            <span className={`h-[20px] w-[3px] shrink-0 rounded-[2px] transition-colors duration-300 ${on ? "bg-[var(--cyan)]" : "bg-[var(--edge-2)]"}`} />
            {t}
          </a>
        );
      })}
    </nav>
  );
}
export function useActive(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-120px 0px -65% 0px" });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

// Code panel: v1's CodeBlock in a raised frame; the page's first one carries the neon edge
export function CodePanel({ code, label, featured }: { code: string; label?: string; featured?: boolean }) {
  const inner = <CodeBlock code={code} label={label} />;
  return featured
    ? <div className="h6-glow w-full"><div className="h6-neon w-full rounded-[16px] p-[8px]">{inner}</div></div>
    : <div className="w-full rounded-[16px] border border-[var(--edge)] bg-[var(--panel)] p-[8px] shadow-[0_12px_28px_-18px_rgba(15,17,23,.3)]">{inner}</div>;
}

const h2 = "font-light leading-[40px] text-[36px] tracking-[-0.36px] text-[color:var(--text)]";
const sub = "max-w-[640px] leading-[24px] text-[16px] text-[color:var(--text-2)]";
const IDS = SECTIONS.map(([id]) => id);

export function DocsPage() {
  const active = useActive(IDS);
  return (
    <>
      <WorldHero nodeId="106:7455">
        <SkyTag>Docs / React</SkyTag>
        <H1 line1="HAX components," line2="the default design system." />
        <Lede className="max-w-[720px]">The patterns are the deliverable; these are what to build them with when your project has no design system of its own. React and Tailwind source that your coding agent adds through the HAX MCP server: 177 components in two families, shadcn-style and Material 3, with the same props, TypeScript throughout. Already have a design system? Build the patterns with it.</Lede>
      </WorldHero>
      <div className="mx-auto flex max-w-[1200px] gap-[64px] px-[24px] pb-[120px] pt-[48px]" data-node-id="106:7566">
        <SideNav items={SECTIONS} active={active} />
        <div className="flex min-w-0 flex-1 flex-col gap-[96px]">
          <section id="install" className="h6-reveal flex scroll-mt-[96px] flex-col gap-[16px]">
            <h2 className={h2}>Add HAX components</h2>
            <p className={sub}>There's no npm package to install. Your coding agent gets each component's source from the HAX MCP server and writes it into the project, so the code is yours to read and change. Ask again later to update the copies.</p>
            <CodePanel code={INSTALL} featured />
          </section>
          <section id="theming" className="h6-reveal flex scroll-mt-[96px] flex-col gap-[16px]">
            <h2 className={h2}>Set up theming</h2>
            <p className={sub}>Components are styled with Tailwind v3 utilities bound to the --hax-* tokens. The tokens package arrives with your first components; add its preset and import its stylesheet once.</p>
            <CodePanel code={TW} label="tailwind.config.js" />
            <CodePanel code={CSS} label="index.css" />
            <p className={sub}>Toggle dark mode with a .dark class on a parent element. Tokens cover colour, radius, and the keyframes for caret blink, typing dots and fade in.</p>
          </section>
          <section id="quick-start" className="h6-reveal flex scroll-mt-[96px] flex-col gap-[16px]">
            <h2 className={h2}>Quick start: an agent chat</h2>
            <p className={sub}>An AI disclosure, a scrolling transcript that stays pinned to the newest message, streamed assistant messages, and a composer that submits on Enter. Ask your agent to add these four components first.</p>
            <CodePanel code={CHAT} label="Chat.jsx" />
          </section>
          <section id="packages" className="h6-reveal flex scroll-mt-[96px] flex-col gap-[16px]">
            <h2 className={h2}>Packages</h2>
            <p className={sub}>A few of the 177. Ask your agent to list them all (list_components), or for one component's exact props (get_component). Import each from its folder, for example @/components/hax/button.</p>
            <div className="overflow-clip rounded-[16px] border border-[var(--edge)] bg-[var(--panel)] shadow-[0_12px_28px_-18px_rgba(15,17,23,.3)]">
              {PACKAGES.map(([t, d, pk], i) => (
                <div key={t} className={`flex flex-wrap gap-[32px] p-[24px] ${i ? "border-t border-[var(--edge)]" : ""}`}>
                  <div className="flex w-full flex-col gap-[4px] md:w-[240px]">
                    <h3 className="font-semibold leading-[24px] text-[16px] text-[color:var(--text)]">{t}</h3>
                    <p className="leading-[20px] text-[14px] text-[color:var(--text-2)]">{d}</p>
                  </div>
                  {/* basis 220: on phones the chips wrap under the title instead of squeezing beside it */}
                  <div className="flex min-w-0 flex-1 basis-[220px] flex-wrap content-start gap-[6px]">
                    {pk.map((p) => <code key={p} className="rounded-[6px] bg-[var(--panel-2)] px-[8px] py-[4px] font-[family-name:var(--font-mono)] leading-[16px] text-[12px] text-[color:var(--text)]">{p}</code>)}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section id="product-managers" className="h6-reveal flex scroll-mt-[96px] flex-col gap-[16px]">
            <h2 className={h2}>For product managers</h2>
            <p className={sub}>Before launch, decide where the agent acts alone, where it asks first, and what it never does. Each call shows up in the product as one HAX component, so your team builds exactly what you decided.</p>
            {/* on phones the three columns don't fit: the table scrolls sideways inside its card */}
            <div className="overflow-x-auto rounded-[16px] border border-[var(--edge)] bg-[var(--panel)] shadow-[0_12px_28px_-18px_rgba(15,17,23,.3)]">
              <table className="w-full min-w-[560px] border-collapse md:min-w-0">
                <caption className="sr-only">What the agent may do on its own, and what people see</caption>
                <colgroup><col className="w-[32%]" /><col className="w-[17%]" /><col /></colgroup>
                <thead className="bg-[var(--panel-2)]">
                  <tr><th scope="col" className={th}>When the agent wants to</th><th scope="col" className={th}>Your call</th><th scope="col" className={th}>What people see</th></tr>
                </thead>
                <tbody>
                  {CALLS.map(([act, call, see, id]) => (
                    <tr key={id} className="border-t border-[var(--edge)] align-top">
                      <td className="px-[20px] py-[16px] leading-[24px] text-[15px] text-[color:var(--text)]">{act}</td>
                      <td className="px-[20px] py-[16px] font-semibold leading-[24px] text-[15px] text-[color:var(--text)] whitespace-nowrap">{call}</td>
                      <td className="px-[20px] py-[16px]">
                        <p className="leading-[24px] text-[15px] text-[color:var(--text-2)] [text-wrap:pretty]">{see}</p>
                        <a href={`/v7/pattern?id=${id}`} className="mt-[6px] inline-flex items-center gap-[6px] font-semibold leading-[20px] text-[14px] text-[color:var(--link)]">
                          <span className="h6-link">{NAME.get(id)}</span>
                          <svg viewBox="0 0 14 14" aria-hidden className="h6-arrow size-[14px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 7h9M8 3.5 11.5 7 8 10.5" /></svg>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={sub}>Share this table with your engineers. Every row links to the component, with its states and the data it needs.</p>
          </section>
        </div>
      </div>
    </>
  );
}
