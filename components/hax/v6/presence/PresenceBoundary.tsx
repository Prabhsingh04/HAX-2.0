"use client";
import { useId, useState, type ReactNode } from "react";
import { Bot, Check, CircleAlert, CircleCheck, CircleDashed, CircleX, Clock, Eye, KeyRound, LoaderCircle, Pause, Pencil, Play, RotateCcw, Router, ShieldCheck, Shrink, WifiOff, ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { narrowed, ROUTER, summary, widened, type Action, type Agent, type LogEntry, type Scope } from "./model";

// Presence Boundary in shadcn/ui, from the Figma kit (shadcn ui kit, page "Presence Boundary (HAX)"):
//   Card - Nova → ui/card · Badge → ui/badge (the current-state badge, not a timeline) ·
//   Button - Nova → ui/button (size sm) · Avatar → ui/avatar · Alert - Nova → ui/alert ·
//   Item - Nova → ScopeRow · Timeline Item → ChangeRow.
// Colours, radii and type come from the shadcn stage's tokens (ds-shadcn.css).

const Spin = () => <LoaderCircle aria-hidden className="motion-safe:animate-spin" />;

function StateBadge({ a }: { a: Agent }) {
  if (!a.connected) return <Badge variant="outline"><WifiOff aria-hidden />Disconnected</Badge>;
  if (a.pending?.kind === "access") return <Badge variant="outline"><ShieldCheck aria-hidden />Waiting for you</Badge>;
  if (a.pending?.kind === "action") return <Badge variant="outline"><ShieldCheck aria-hidden />Needs approval</Badge>;
  switch (a.status) {
    case "pausing": return <Badge variant="outline"><Spin />Pausing…</Badge>;
    case "paused": return <Badge variant="outline"><Pause aria-hidden />Paused</Badge>;
    case "observing": return <Badge variant="secondary"><Eye aria-hidden />Observing</Badge>;
    case "waiting": return <Badge variant="secondary"><Clock aria-hidden />Waiting</Badge>;
    default: return <Badge variant="secondary"><Spin />Working</Badge>;
  }
}

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <li className="flex items-center gap-1 text-xs font-medium leading-4 text-muted-foreground [&>svg]:size-3.5 [&>svg]:shrink-0">{icon}{children}</li>;
}

/** The short access summary: read · change · approval, always as three separate facts. */
export function AccessSummary({ scope }: { scope: Scope }) {
  const s = summary(scope);
  return (
    <ul aria-label="Access summary" className="flex flex-wrap gap-x-3 gap-y-1">
      <Fact icon={<Eye aria-hidden />}>{s.read}</Fact>
      <Fact icon={<Pencil aria-hidden />}>{s.change}</Fact>
      <Fact icon={<ShieldCheck aria-hidden />}>{s.approval}</Fact>
    </ul>
  );
}

/** One boundary row (the kit's Item - Nova, extra small): icon, label, values. */
export function ScopeRow({ icon, label, values }: { icon: ReactNode; label: string; values: string[] }) {
  return (
    <div className="grid grid-cols-[16px_1fr] items-start gap-x-3 rounded-md px-2 py-2 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:text-muted-foreground">
      {icon}
      <div className="min-w-0">
        <dt className="text-sm leading-5">{label}</dt>
        {values.map((v) => <dd key={v} className="text-xs leading-4 text-muted-foreground">{v}</dd>)}
      </div>
    </div>
  );
}

const OUTCOME_ICON: Record<LogEntry["outcome"], ReactNode> = {
  confirmed: <CircleCheck aria-hidden />, done: <CircleCheck aria-hidden />, "approved once": <Check aria-hidden />,
  pending: <CircleDashed aria-hidden />, rejected: <CircleX aria-hidden />, declined: <CircleX aria-hidden />, failed: <CircleX aria-hidden className="text-destructive" />,
};

/** One change record (the HAX Timeline Item): who did what, when, and how it ended. */
export function ChangeRow({ e }: { e: LogEntry }) {
  return (
    <li className="grid grid-cols-[16px_1fr] items-start gap-x-3 py-2 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:text-muted-foreground">
      {OUTCOME_ICON[e.outcome]}
      <div className="min-w-0">
        <p className="text-sm leading-5">{e.actor} {e.change}</p>
        <p className={cn("text-xs leading-4 text-muted-foreground", e.outcome === "failed" && "text-destructive")}>{e.at} · {e.outcome}</p>
      </div>
    </li>
  );
}

function Compare({ title, s, other }: { title: string; s: Scope; other?: Scope }) {
  const rows: [string, string[], string[] | undefined][] = [
    ["Can read", s.canRead, other?.canRead], ["Can change", s.canChange, other?.canChange],
    ["Needs approval", s.needsApproval, other?.needsApproval], ["Duration", [s.expires], other ? [other.expires] : undefined],
  ];
  return (
    <div className="flex min-w-[200px] flex-1 flex-col gap-2 rounded-md bg-muted p-3">
      <p className="text-xs font-semibold leading-4">{title}</p>
      <dl className="flex flex-col gap-2">
        {rows.map(([k, v, o]) => (
          <div key={k}>
            <dt className="text-xs leading-4 text-muted-foreground">{k}</dt>
            {v.map((x) => {
              const isNew = !!o && !o.includes(x); // only what approval would add or change
              return <dd key={x} className={cn("text-sm leading-5", isNew && "font-semibold")}>{isNew && <span className="sr-only">New: </span>}{x}</dd>;
            })}
          </div>
        ))}
      </dl>
    </div>
  );
}

export type PresenceBoundaryProps = { agent: Agent; dispatch: (a: Action) => void; expanded: boolean; onToggle: () => void; className?: string };

export function PresenceBoundary({ agent: a, dispatch, expanded, onToggle, className }: PresenceBoundaryProps) {
  const detailsId = useId();
  const diffId = useId();
  const [diff, setDiff] = useState(false);
  const act = (type: Exclude<Action["type"], "tick" | "reset" | "setFailNext">) => () => dispatch({ type, agent: a.id } as Action);
  const applying = a.update.state === "applying";
  const failed = a.update.state === "failed" ? a.update : null;
  // the latest step it took, plus its recent permission and state changes, newest first: simulated
  // steps never push a permission change out of view
  const lastStep = [...a.log].reverse().find((e) => e.outcome === "done");
  const recent = [...a.log.filter((e) => e.outcome !== "done").slice(-4), ...(lastStep ? [lastStep] : [])].sort((x, y) => y.id - x.id);

  const meta = !a.connected ? `Last update ${a.lastSeen}`
    : a.status === "paused" ? "No new actions will start · resumes with its current permissions"
    : a.status === "pausing" ? "Finishing the current step. No new steps will start."
    : `Step ${a.step + 1} of 4 · updated ${a.lastSeen}`;

  const detailsToggle = (
    <Button variant="ghost" size="sm" aria-expanded={expanded} aria-controls={detailsId} onClick={onToggle}>
      {expanded ? "Hide details" : "View details"}{expanded ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
    </Button>
  );
  const pauseBtn = a.status === "paused"
    ? <Button size="sm" onClick={act("resume")}><Play aria-hidden />Resume</Button>
    : a.status === "pausing"
      ? <Button variant="outline" size="sm" disabled><Spin />Pausing…</Button>
      : <Button variant="outline" size="sm" onClick={act("pause")} disabled={!a.connected}><Pause aria-hidden />Pause</Button>;

  let body: ReactNode;
  let footer: ReactNode;
  if (a.connected && a.pending?.kind === "access") {
    const p = a.pending;
    body = (
      <>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold leading-5">{p.by === "agent" ? `${a.name} is asking for more access` : `Widen what ${a.name} can change`}</p>
          <p className="text-xs leading-4 text-muted-foreground">{p.reason}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Compare title="Now" s={p.before} />
          <Compare title="If approved" s={p.after} other={p.before} />
        </div>
      </>
    );
    footer = (
      <>
        <Button size="sm" onClick={act("approveAccess")}><Check aria-hidden />Approve access</Button>
        <Button variant="outline" size="sm" onClick={act("rejectAccess")}>Reject</Button>
        <p className="text-xs leading-4 text-muted-foreground">Rejecting keeps the current boundary.</p>
      </>
    );
  } else if (a.connected && a.pending?.kind === "action") {
    const p = a.pending;
    body = (
      <>
        <p className="text-sm font-semibold leading-5">Approve one action</p>
        <div className="grid grid-cols-[16px_1fr] items-start gap-x-3 rounded-md bg-muted px-3 py-2 [&>svg]:mt-0.5 [&>svg]:size-4">
          <Router aria-hidden />
          <div><p className="text-sm leading-5">{p.action}</p><p className="text-xs leading-4 text-muted-foreground">{p.detail}</p></div>
        </div>
        {diff && <pre id={diffId} aria-label="Config diff" className="overflow-x-auto rounded-md border bg-background px-3 py-2 font-mono text-xs leading-5">{p.diff.join("\n")}</pre>}
        <p className="text-xs leading-4 text-muted-foreground">One-time approval. Its boundary doesn&apos;t change: the next config change still needs approval.</p>
      </>
    );
    footer = (
      <>
        <Button size="sm" onClick={act("approveOnce")}><Check aria-hidden />Approve once</Button>
        <Button variant="outline" size="sm" onClick={act("declineAction")}>Decline</Button>
        <Button variant="ghost" size="sm" aria-expanded={diff} aria-controls={diffId} onClick={() => setDiff((d) => !d)}>{diff ? "Hide diff" : "Review diff"}</Button>
      </>
    );
  } else {
    body = (
      <>
        {!a.connected && (
          <Alert>
            <WifiOff aria-hidden />
            <AlertTitle>Lost connection to {a.name}</AlertTitle>
            <AlertDescription>Last update at {a.lastSeen}. The activity and scope below may be out of date.</AlertDescription>
          </Alert>
        )}
        {failed && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertTitle>Scope change didn&apos;t apply</AlertTitle>
            <AlertDescription>{failed.label} failed. {failed.reason} The boundary is unchanged.</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-0.5">
          <p className="text-sm leading-5">{a.connected ? "" : "Last known: "}{a.activity}</p>
          <p className="text-xs leading-4 text-muted-foreground">{meta}</p>
        </div>
        {applying && (
          <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground [&>svg]:size-3.5"><Spin />{a.update.state === "applying" && a.update.label}… not confirmed yet</p>
        )}
        <AccessSummary scope={a.scope} />
      </>
    );
    footer = !a.connected ? (
      <>
        <Button variant="outline" size="sm" onClick={act("reconnect")}><RotateCcw aria-hidden />Reconnect</Button>
        <Button variant="outline" size="sm" disabled><Pause aria-hidden />Pause</Button>
        <p className="text-xs leading-4 text-muted-foreground">Controls return when it reconnects.</p>
      </>
    ) : (
      <>
        {failed && <Button variant="outline" size="sm" onClick={act("retryUpdate")}><RotateCcw aria-hidden />Retry</Button>}
        {failed && <Button variant="ghost" size="sm" onClick={act("dismissFailure")}>Dismiss</Button>}
        {pauseBtn}
        {expanded && a.narrowTo && (
          <Button variant="outline" size="sm" onClick={act("narrow")} disabled={narrowed(a.scope) || applying}>
            {applying && a.update.state === "applying" && a.update.change === "narrow" ? <Spin /> : <Shrink aria-hidden />}
            {narrowed(a.scope) ? `Narrowed to ${ROUTER}` : `Narrow to ${ROUTER}`}
          </Button>
        )}
        {expanded && a.widenTo && (
          <Button variant="ghost" size="sm" onClick={act("widen")} disabled={widened(a.scope) || applying}><KeyRound aria-hidden />Widen scope</Button>
        )}
        {detailsToggle}
      </>
    );
  }

  return (
    <Card className={cn("gap-0 overflow-hidden py-0", className)} aria-label={`${a.name}: presence and boundary`} role="group">
      <div className="flex items-center gap-3 border-b px-4 py-4">
        <Avatar className="size-6"><AvatarFallback className="[&>svg]:size-3.5"><Bot aria-hidden /></AvatarFallback></Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-5">{a.name}</p>
          <p className="text-xs leading-4 text-muted-foreground">{a.task}</p>
        </div>
        <StateBadge a={a} />
      </div>
      <div className="flex flex-col gap-3 px-4 py-4">{body}</div>
      {expanded && !a.pending && (
        <div id={detailsId} className="flex flex-col gap-2 border-t px-4 py-4">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Boundary{a.connected ? "" : " (last known)"}</p>
          <dl className="flex flex-col">
            <ScopeRow icon={<Eye aria-hidden />} label="Can read" values={a.scope.canRead} />
            <ScopeRow icon={<Pencil aria-hidden />} label="Can change" values={a.scope.canChange} />
            <ScopeRow icon={<ShieldCheck aria-hidden />} label="Needs approval" values={a.scope.needsApproval} />
            <ScopeRow icon={<Clock aria-hidden />} label="Permission duration" values={[a.scope.expires]} />
          </dl>
          <p className="pt-2 text-xs font-medium leading-4 text-muted-foreground">Recent activity and changes</p>
          <ol aria-label="Recent activity and changes, newest first" className="flex flex-col">{recent.map((e) => <ChangeRow key={e.id} e={e} />)}</ol>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t bg-muted/50 px-4 py-3">{footer}</div>
    </Card>
  );
}
