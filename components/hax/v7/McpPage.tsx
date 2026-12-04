"use client";
import { useEffect, useState, type ReactNode } from "react";
import { CodeBlock } from "@/components/hax/v7/vendor/components/hax/v1/CodeBlock";
import { onTabKeys } from "@/components/hax/v1/tabKeys";
import { Grad, WorldHero } from "@/components/hax/v7/ui";
import { HAX_MCP_URL } from "@/components/hax/mcp-url";

// v3's MCP page (Figma HAX v3 · MCP 106:7864; hero 106:7865, setup 106:7996) on white: the setup
// band is the pale How it works band, without v3's aurora. Platform steps are v1's
// (components/hax/v1/McpPage.tsx keeps them unexported).
const URL_MCP = HAX_MCP_URL;
// The connector's name in Claude (the same name as the directory submission, in review since 6 Nov).
const CONNECTOR_NAME = "HAX IoC Patterns";
// One click into claude.ai's "Add custom connector" window with the name and URL filled in; the
// sign-in then runs on the HAX server (OAuth). Not an officially documented link format, so the
// steps below still show the URL. When the directory listing is approved, point this at the listing.
const ADD_TO_CLAUDE = "https://claude.ai/customize/connectors?modal=add-custom-connector"
  + `&connectorName=${encodeURIComponent(CONNECTOR_NAME)}&connectorUrl=${encodeURIComponent(URL_MCP)}`;
// Cursor's install link (cursor://, so it needs the Cursor app; the card also copies CURSOR_JSON).
// Cursor runs the sign-in itself.
const ADD_TO_CURSOR = "cursor://anysphere.cursor-deeplink/mcp/install?name=hax"
  + `&config=${encodeURIComponent(btoa(JSON.stringify({ url: URL_MCP })))}`;
const CURSOR_JSON = `{\n  "mcpServers": {\n    "hax": {\n      "url": "${URL_MCP}"\n    }\n  }\n}`;
// Codex has no install link. This one command adds the server and opens the HAX sign-in
// (codex-cli 0.160: add starts the OAuth login itself; `codex mcp login hax` repeats it).
const CODEX_CMD = `codex mcp add hax --url ${URL_MCP}`;
const C = ({ children }: { children: ReactNode }) => <code className="rounded-[6px] border border-[var(--edge-2)] bg-[var(--panel-2)] px-[5px] py-px font-[family-name:var(--font-mono)] text-[13px] text-[color:var(--text)]">{children}</code>;
type Step = { title: string; text: ReactNode; md: string; code?: string; note?: ReactNode };
const PLATFORMS: { id: string; name: string; steps: Step[] }[] = [
  { id: "claude", name: "Claude", steps: [
    { title: "Add the connector", text: <>Click Connect to Claude above: claude.ai opens Add custom connector with HAX filled in. Or open Settings → Connectors → Add custom connector yourself.</>, md: `Open ${ADD_TO_CLAUDE} (claude.ai's **Add custom connector** with HAX filled in), or open **Settings → Connectors → Add custom connector** yourself.` },
    { title: "Check the URL", text: <>The URL should be this one. Click Add.</>, md: "The URL should be this one. Click **Add**.", code: URL_MCP },
    { title: "Connect and allow", text: <>Click Connect next to {CONNECTOR_NAME}. A HAX page opens: click Allow. Then turn it on from the Search and tools menu in any chat.</>, md: `Click **Connect** next to ${CONNECTOR_NAME}. A HAX page opens: click **Allow**. Then turn it on from the **Search and tools** menu in any chat.` },
  ] },
  { id: "claude-code", name: "Claude Code", steps: [
    { title: "Add the server", text: <>Run this in your terminal:</>, md: "Run this in your terminal:", code: `claude mcp add --transport http hax ${URL_MCP}`, note: <>Add <C>--scope project</C> to share it with your team through <C>.mcp.json</C>.</> },
    { title: "Sign in", text: <>Restart Claude Code, run <C>/mcp</C>, pick hax and choose Authenticate. If it doesn’t show up, <C>/mcp</C> also shows why.</>, md: "Restart Claude Code, run `/mcp`, pick **hax** and choose **Authenticate**." },
  ] },
  { id: "codex", name: "Codex", steps: [
    { title: "Add the server", text: <>Run this in your terminal (or click Connect to Codex above to copy it). In the Codex app or IDE extension you can instead use Settings → MCP servers → Add server.</>, md: "Run this in your terminal (or use **Settings → MCP servers → Add server** in the Codex app or IDE extension):", code: CODEX_CMD },
    { title: "Allow", text: <>A HAX page opens in your browser: click Allow. If it doesn’t open, run <C>codex mcp login hax</C>. Then restart Codex.</>, md: "A HAX page opens in your browser: click **Allow**. If it doesn't open, run `codex mcp login hax`. Then restart Codex." },
  ] },
  { id: "cursor", name: "Cursor", steps: [
    { title: "Add the server", text: <>Click Connect to Cursor above, or add this to <C>~/.cursor/mcp.json</C> (or <C>.cursor/mcp.json</C> in your project):</>, md: `Open ${ADD_TO_CURSOR} to install it in one click, or add this to \`~/.cursor/mcp.json\`:`, code: CURSOR_JSON },
    { title: "Enable it", text: <>Open Cursor Settings → MCP, turn on hax and click Needs login to sign in.</>, md: "Open **Cursor Settings → MCP**, turn on **hax** and click **Needs login**." },
  ] },
  { id: "vscode", name: "VS Code", steps: [
    { title: "Add the server", text: <>Add this to <C>.vscode/mcp.json</C> in your project:</>, md: "Add this to `.vscode/mcp.json`:", code: `{\n  "servers": {\n    "hax": {\n      "type": "http",\n      "url": "${URL_MCP}"\n    }\n  }\n}` },
    { title: "Start it", text: <>Click Start above the hax entry in <C>mcp.json</C> and sign in when asked. Use it from Copilot Chat in Agent mode.</>, md: "Click **Start** above the hax entry and sign in. Use it from Copilot Chat in **Agent** mode." },
  ] },
  { id: "windsurf", name: "Windsurf", steps: [
    { title: "Add the server", text: <>Add this to <C>~/.codeium/windsurf/mcp_config.json</C>:</>, md: "Add this to `~/.codeium/windsurf/mcp_config.json`:", code: `{\n  "mcpServers": {\n    "hax": {\n      "serverUrl": "${URL_MCP}"\n    }\n  }\n}` },
    { title: "Refresh", text: <>Open the Cascade MCP panel, click Refresh and sign in when asked.</>, md: "Open the **Cascade** MCP panel, click **Refresh** and sign in." },
  ] },
];
const IDS = PLATFORMS.map((p) => p.id);

function Connect({ logo, name, href, sub, newTab = true, icon = "out", onClick }: { logo: string; name: string; href: string; sub: string; newTab?: boolean; icon?: "out" | "copy" | "app"; onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <a href={href} {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})} onClick={onClick}
      className="h6-card flex w-full items-center sm:w-[360px] gap-[16px] rounded-[12px] border border-[var(--edge)] bg-white px-[16px] py-[18px] text-left shadow-[0_12px_32px_-16px_rgba(15,17,23,.22)]">
      <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] border border-[var(--edge)] bg-white"><img alt="" src={logo} className="size-[22px]" /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="font-medium leading-[24px] text-[16px] text-[color:var(--text)]">Connect to {name}</span>
        <span className="leading-[20px] text-[14px] text-[color:var(--text-2)] sm:whitespace-nowrap">{sub}</span>
      </span>
      {icon === "copy" ? (
        <svg viewBox="0 0 16 16" aria-hidden className="mt-[4px] size-[14px] self-start text-[color:var(--text-3)]" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></svg>
      ) : icon === "app" ? null : (
        <svg viewBox="0 0 12 12" aria-hidden className="h6-arrow h6-arrow--up mt-[6px] size-[12px] self-start text-[color:var(--text-3)]" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" /></svg>
      )}
    </a>
  );
}

export function McpPage() {
  const [tab, setTab] = useState("claude");
  const [toast, setToast] = useState("");
  const say = (t: string, ms = 4200) => { setToast(t); setTimeout(() => setToast(""), ms); };
  const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false);
  // cursor:// does nothing when Cursor isn't installed, and a page can't reliably tell whether it
  // opened. So the card always tries the app and also copies the mcp.json config and shows the
  // Cursor steps; whichever applies, the person has what they need.
  const openCursor = () => {
    pick("cursor");
    copy(CURSOR_JSON).then((ok) => say(ok
      ? "Opening Cursor… If nothing opens, Cursor isn’t installed: the config for ~/.cursor/mcp.json is copied, and the steps are below."
      : "Opening Cursor… If nothing opens, Cursor isn’t installed: add the config below to ~/.cursor/mcp.json.", 7000));
    setTimeout(() => document.getElementById("h6-steps")?.scrollIntoView({ behavior: "smooth", block: "center" }), 1200);
  };
  useEffect(() => {
    try { const s = localStorage.getItem("hax-mcp-platform"); if (s && IDS.includes(s)) setTab(s); } catch {}
  }, []);
  const pick = (id: string) => { setTab(id); try { localStorage.setItem("hax-mcp-platform", id); } catch {} };
  const pl = PLATFORMS.find((p) => p.id === tab)!;
  return (
    <>
      <WorldHero nodeId="106:7865">
        <h1 className="h6-rise font-light text-[clamp(44px,5vw,72px)] leading-[1] tracking-[-0.03em] text-[color:var(--text)]"><Grad className="font-semibold">MCP</Grad> Server</h1>
        <p className="h6-rise h6-rise--2 max-w-[480px] leading-[28px] text-[18px] text-[color:var(--text-2)]">Let your AI assistant search HAX patterns, components and tokens for you, straight from a prompt.</p>
        <p className="h6-rise h6-rise--3 max-w-[500px] leading-[24px] text-[16px] text-[color:var(--text-2)]">
          It works through the HAX MCP server.{" "}
          <a href="https://modelcontextprotocol.io/" target="_blank" rel="noreferrer" className="h6-link font-semibold text-[color:var(--link)]">Model Context Protocol</a>{" "}
          is an open standard that lets AI assistants connect to tools and data.
        </p>
        <div className="h6-rise h6-rise--4 flex w-full flex-wrap justify-center gap-[16px]">
          <Connect logo="/hax/v1/logo-claude.svg" name="Claude" href={ADD_TO_CLAUDE} sub="Adds HAX as a connector in one click" />
          <Connect logo="/hax/v6/logo-cursor.svg" name="Cursor" href={ADD_TO_CURSOR} newTab={false} icon="app" sub="Opens the Cursor app to install HAX" onClick={openCursor} />
          <Connect logo="/hax/v1/logo-codex.svg" name="Codex" href="#h6-steps" newTab={false} icon="copy" sub="Copies a one-line install command"
            onClick={(e) => { e.preventDefault(); pick("codex"); document.getElementById("h6-steps")?.scrollIntoView({ behavior: "smooth", block: "center" });
              copy(CODEX_CMD).then((ok) => say(ok ? "Command copied. Paste it into your terminal, then click Allow on the HAX page that opens." : "Run the command below in your terminal, then click Allow on the HAX page that opens.", 6000)); }} />
        </div>
      </WorldHero>

      <section className="px-[24px] pb-[96px] pt-[32px] md:px-[40px]" data-node-id="106:7996">
        <div className="h6-reveal relative mx-auto flex max-w-[1360px] flex-col items-center gap-[40px] overflow-clip rounded-[32px] px-[24px] pb-[80px] pt-[72px] md:px-[80px]"
          style={{ backgroundImage: "var(--grad-band)" }}>
          <div className="relative flex flex-col items-center gap-[12px] text-center">
            <h2 className="font-light leading-[48px] text-[48px] tracking-[-0.96px] text-[color:var(--text)]">Setup</h2>
            <p className="leading-[28px] text-[18px] text-[color:var(--text-2)]">Pick where you work. The steps change to match.</p>
          </div>
          <div role="tablist" aria-label="Platform" onKeyDown={onTabKeys(IDS, tab, pick)}
            className="relative flex flex-wrap justify-center gap-[4px] rounded-[9999px] border border-[var(--edge-2)] bg-[rgba(255,255,255,.6)] p-[4px] backdrop-blur-[6px]">
            {PLATFORMS.map((p) => {
              const sel = p.id === tab;
              return (
                <button key={p.id} id={`h6-tab-${p.id}`} role="tab" type="button" aria-selected={sel} aria-controls="h6-steps" tabIndex={sel ? 0 : -1} onClick={() => pick(p.id)}
                  className={`h6-tab rounded-[9999px] px-[16px] py-[8px] leading-[20px] text-[14px] whitespace-nowrap ${sel ? "bg-[var(--cyan)] font-semibold text-[color:var(--text)]" : "font-medium text-[color:var(--text-2)]"}`}>{p.name}</button>
              );
            })}
          </div>
          <ol key={tab} id="h6-steps" role="tabpanel" aria-labelledby={`h6-tab-${tab}`} className="h6-swap relative grid w-full max-w-[1200px] grid-cols-1 gap-[24px] md:grid-cols-3">
            {pl.steps.map((st, i) => (
              <li key={st.title} className="flex min-w-0 flex-col gap-[12px] rounded-[20px] border border-[var(--edge)] bg-white p-[28px] shadow-[0_16px_36px_-24px_rgba(30,40,90,.35)]">
                <p className="font-light leading-[60px] text-[60px] tracking-[-1.8px] text-[color:var(--text)]">{i + 1}</p>
                <h3 className="font-semibold leading-[28px] text-[20px] text-[color:var(--text)]">{st.title}</h3>
                <p className="leading-[20px] text-[14px] text-[color:var(--text-2)]">{st.text}</p>
                {st.code && <CodeBlock code={st.code} header={false} />}
                {st.note && <p className="leading-[20px] text-[13px] text-[color:var(--text-2)]">{st.note}</p>}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <div role="status" aria-live="polite" className={`fixed bottom-[32px] left-1/2 z-50 -translate-x-1/2 rounded-[999px] border border-[var(--edge-2)] bg-[var(--panel)] px-[16px] py-[10px] text-[13px] leading-[18px] text-[color:var(--text)] shadow-[0_12px_32px_-12px_rgba(15,17,23,.3)] transition-opacity duration-300 ${toast ? "opacity-100" : "pointer-events-none opacity-0"}`}>{toast}</div>
    </>
  );
}
