"use client";
import { useId } from "react";
import { CircleAlert, CircleCheck, CircleX, Eye, LoaderCircle, Lock, PencilLine, TriangleAlert } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/hax/v7/vendor/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Item } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { AGENT, blocker, counts, PERM_LABEL, RATE_LIMIT, SERVERS, STATUS_LABEL, type Perm, type ServerStatus, type Tool, type World } from "@/components/hax/v7/capability-manifest/model";

// Capability Manifest (shadcn/ui): what an agent can do now, grouped by where each ability comes
// from, as Claude Code's /mcp lists servers with their status and tool count and Codex's /mcp lists
// the tools it can call. Each tool says whether it only reads or changes things and whether it is
// always allowed, asks first or is blocked (allow / ask / deny rules; the sandbox and the approval
// policy). The header counts what's usable ("3 of 13 tools available"), and every tool that isn't
// says why and how to fix it. A change applies from the agent's next call. Research on the HAX
// Components board.

export type ManifestActions = {
  onSignIn: (serverId: string) => void;
  onReconnect: (serverId: string) => void;
  onToggle: (serverId: string, on: boolean) => void;
  onPerm: (toolId: string, perm: Perm) => void;
};

const STATUS_ICON: Record<ServerStatus, typeof CircleCheck> = { connected: CircleCheck, "needs-auth": CircleAlert, failed: CircleX, connecting: LoaderCircle, off: CircleX };
const STATUS_TONE: Record<ServerStatus, string> = { connected: "text-success", "needs-auth": "text-warning", failed: "text-destructive", connecting: "text-muted-foreground", off: "text-muted-foreground" };

export function ServerStatusLine({ status, tools }: { status: ServerStatus; tools: number }) {
  const I = STATUS_ICON[status];
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium leading-4", STATUS_TONE[status])}>
      <I aria-hidden className={cn("size-3.5 shrink-0", status === "connecting" && "motion-safe:animate-spin")} />
      {STATUS_LABEL[status]}{status === "connected" && <span className="font-normal text-muted-foreground">· {tools} {tools === 1 ? "tool" : "tools"}</span>}
    </span>
  );
}

export function DoesBadge({ does }: { does: Tool["does"] }) {
  const I = does === "reads" ? Eye : PencilLine;
  return <Badge variant="outline" className="font-normal text-muted-foreground"><I aria-hidden />{does === "reads" ? "Reads" : "Changes"}</Badge>;
}

export function Summary({ w }: { w: World }) {
  const c = counts(w);
  return (
    <p className="text-sm leading-5">
      <span className="font-semibold tabular-nums">{c.usable} of {c.total}</span> tools available
      {c.attention > 0 && <span className="text-muted-foreground"> · {c.attention} {c.attention === 1 ? "server needs" : "servers need"} attention</span>}
    </p>
  );
}

export function RateLimitNote() {
  return (
    <Alert variant="warning" role="note" className="border-warning/40">
      <TriangleAlert aria-hidden />
      <AlertDescription className="text-foreground"><span><span className="font-medium">Rate limited until {RATE_LIMIT.until}:</span> analytics-warehouse allows {RATE_LIMIT.text}. Queries wait their turn.</span></AlertDescription>
    </Alert>
  );
}

// the settings panel: every source, its status, and each tool's permission
export function Manifest({ w, a }: { w: World; a: ManifestActions }) {
  const id = useId();
  return (
    <Card asChild className="gap-4 px-4"><section data-pattern="capability-manifest" aria-labelledby={`${id}-t`}>
      <header className="flex flex-col gap-1">
        <h3 id={`${id}-t`} className="text-base font-semibold leading-6">{AGENT.name} <span className="text-sm font-normal text-muted-foreground">{AGENT.version}</span></h3>
        <p className="text-xs leading-4 text-muted-foreground">What it can do in {AGENT.project}, from these servers and tools</p>
        <Summary w={w} />
      </header>

      {w.rateLimited && <RateLimitNote />}

      <ul className="flex flex-col gap-3">
        {SERVERS.map((s) => {
          const st = w.status[s.id];
          const on = st !== "off";
          return (
            <Item key={s.id} asChild variant="outline" className="flex-col flex-nowrap items-stretch gap-0 p-0"><li data-server={s.id}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5">
                <div className="flex min-w-[11rem] flex-1 flex-col gap-0.5">
                  <p className="text-sm font-medium leading-5">{s.name} <span className="font-normal text-muted-foreground">· {s.kind}</span></p>
                  <ServerStatusLine status={st} tools={s.tools.length} />
                </div>
                {st === "needs-auth" && <Button type="button" size="sm" data-action={`signin-${s.id}`} onClick={() => a.onSignIn(s.id)}>Sign in</Button>}
                {st === "failed" && <Button type="button" size="sm" variant="outline" data-action={`reconnect-${s.id}`} onClick={() => a.onReconnect(s.id)}>Reconnect</Button>}
                {s.kind !== "Built in" && (
                  <Switch checked={on} disabled={st === "connecting"} onCheckedChange={(v) => a.onToggle(s.id, v)} aria-label={`Use ${s.name} in ${AGENT.project}`} data-action={`toggle-${s.id}`} />
                )}
              </div>
              <ul className="flex flex-col divide-y border-t">
                {s.tools.map((t) => {
                  const b = blocker(w, s.id, t.id);
                  const unreachable = b && w.perms[t.id] !== "block";
                  return (
                    <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
                      <div className={cn("flex min-w-[12rem] flex-1 flex-col gap-0.5", unreachable && "opacity-60")}>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-5">{t.label} <DoesBadge does={t.does} /></p>
                        <p className="text-xs leading-4 text-muted-foreground"><code className="font-mono">{t.name}</code>{b ? ` · Not available: ${b.why}` : ""}</p>
                      </div>
                      <Select value={w.perms[t.id]} onValueChange={(v) => a.onPerm(t.id, v as Perm)}>
                        <SelectTrigger size="sm" aria-label={`Permission for ${t.label}`} data-action={`perm-${t.id}`} className="w-[9.5rem]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(["allow", "ask", "block"] as Perm[]).map((p) => (
                            <SelectItem key={p} value={p}>{p === "block" && <Lock aria-hidden className="size-3.5 text-muted-foreground" />}{PERM_LABEL[p]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </li>
                  );
                })}
              </ul>
            </li></Item>
          );
        })}
      </ul>

      <p className="text-xs leading-4 text-muted-foreground">Changes apply from the agent&apos;s next call. A blocked tool is taken out of what the agent sees; a tool that asks first waits for your OK each time.</p>
    </section></Card>
  );
}

// the agent's answer to "what can you do?", from the same manifest
export function ChatManifest({ w, a }: { w: World; a: Pick<ManifestActions, "onSignIn" | "onReconnect"> }) {
  const tools = SERVERS.flatMap((s) => s.tools.map((t) => ({ t, s, b: blocker(w, s.id, t.id) })));
  const now = tools.filter((x) => !x.b && w.perms[x.t.id] === "allow");
  const ask = tools.filter((x) => !x.b && w.perms[x.t.id] === "ask");
  const cant = tools.filter((x) => x.b);
  const Group = ({ title, items, children }: { title: string; items: typeof tools; children?: (x: (typeof tools)[number]) => React.ReactNode }) =>
    items.length ? (
      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium leading-4 text-muted-foreground">{title}</p>
        <ul className="flex flex-col gap-1">
          {items.map((x) => (
            <li key={x.t.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-5">
              <span>{x.t.label}</span><span className="text-xs text-muted-foreground">{x.s.name}</span>{children?.(x)}
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <Card size="sm" data-pattern="capability-manifest" className="gap-3 px-3">
      <Summary w={w} />
      {w.rateLimited && <RateLimitNote />}
      <Group title="I can do now" items={now} />
      <Group title="I'll ask you first" items={ask} />
      <Group title="I can't right now" items={cant}>
        {(x) => (
          <>
            <span className="text-xs text-muted-foreground">· {x.b!.why}</span>
            {x.b!.fix === "Sign in" && x.t.id === x.s.tools[0].id && <Button type="button" size="xs" variant="outline" onClick={() => a.onSignIn(x.s.id)} aria-label={`Sign in to ${x.s.name}`}>Sign in</Button>}
            {x.b!.fix === "Reconnect" && x.t.id === x.s.tools[0].id && <Button type="button" size="xs" variant="outline" onClick={() => a.onReconnect(x.s.id)} aria-label={`Reconnect ${x.s.name}`}>Reconnect</Button>}
          </>
        )}
      </Group>
    </Card>
  );
}
