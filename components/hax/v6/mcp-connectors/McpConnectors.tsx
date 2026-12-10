"use client";
import { useId, type ReactNode } from "react";
import { Ban, Check, EyeOff, Pencil, Play, RotateCcw, SendHorizontal, SkipForward, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ASK, FOUND, PERMS, TOOLS, toolOf, type Perm, type Step, type ToolId, type World } from "./model";

// MCP Connectors (shadcn/ui): connected tools that act, not only read. Claude's connector pages split tools
// into Read-only and Write/delete, each Always allow, Needs approval, Always ask or Blocked, and say which
// host each can send data to. Here: reading runs on its own and says so; anything that changes or sends
// shows the tool, its inputs and its effect, and waits to be run, edited or skipped; a blocked tool says so;
// after it runs it says whether it can be undone; and in a channel the approval goes to the person whose
// account would act.

export type Acts = { onAsk: () => void; onRun: (id: "move" | "send") => void; onSkip: (id: "move" | "send") => void; onUndo: () => void; onEdit: (v: boolean) => void; onBody: (t: string) => void };

function Row({ k, v }: { k: string; v: ReactNode }) {
  return <div className="grid grid-cols-[72px_1fr] gap-2 text-xs leading-4"><span className="text-muted-foreground">{k}</span><span>{v}</span></div>;
}

/** One action: the tool, its inputs, what will happen, and Run, Edit or Skip. */
function Action({ id, step, perm, w, a }: { id: "move" | "send"; step: Step; perm: Perm; w: World; a: Acts }) {
  const t = toolOf(id);
  const uid = useId();
  const auto = perm === "allow";
  return (
    <li data-action-card={id} data-step={step} tabIndex={-1} className="flex flex-col gap-2 rounded-xl border p-3 outline-offset-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">{t.server}: {t.name}</span>
        <Badge variant={perm === "blocked" ? "outline" : "secondary"}>{perm === "blocked" ? "Blocked" : auto ? "Always allowed" : "Needs approval"}</Badge>
      </div>
      {id === "move" ? (
        <div className="flex flex-col gap-1">
          <Row k="Event" v="Northwind renewal" />
          <Row k="Time" v={<><s className="text-muted-foreground">Thu 9 Jan, 10:00</s> → Tue 14 Jan, 10:00</>} />
          <Row k="Effect" v="Jordan Lee and Dana Ito get an updated invite." />
          <Row k="Undo" v="Can be moved back." />
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <Row k="To" v="dana.ito@northwind.example" />
          <Row k="Subject" v="Renewal call moved to 14 Jan" />
          {w.editing && step === "waiting" ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-b`} className="text-xs leading-4 text-muted-foreground">Message</label>
              <Textarea id={`${uid}-b`} data-body value={w.body} onChange={(e) => a.onBody(e.target.value)} className="min-h-20 text-sm" />
              <Button type="button" size="sm" variant="outline" className="self-start" data-action="edit-done" onClick={() => a.onEdit(false)}>Done editing</Button>
            </div>
          ) : (
            <Row k="Message" v={w.body} />
          )}
          <Row k="Effect" v="Dana gets this email from your address." />
          <Row k="Undo" v="Can't be unsent once sent." />
        </div>
      )}
      <p className="text-xs leading-4 text-muted-foreground">Sends data to {t.host}</p>
      {perm === "blocked" ? (
        <p className="flex items-center gap-1.5 text-xs leading-4"><Ban aria-hidden className="size-3.5" />{t.name} is blocked in Settings, so Atlas won't do this or look for another way.</p>
      ) : step === "waiting" ? (
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" data-run={id} onClick={() => a.onRun(id)}>{id === "send" ? <SendHorizontal aria-hidden /> : <Play aria-hidden />}{id === "send" ? "Send" : "Run"}</Button>
          {id === "send" && !w.editing && <Button type="button" size="sm" variant="outline" data-action="edit" onClick={() => a.onEdit(true)}><Pencil aria-hidden />Edit</Button>}
          <Button type="button" size="sm" variant="ghost" data-skip={id} onClick={() => a.onSkip(id)}><SkipForward aria-hidden />Skip</Button>
        </div>
      ) : step === "done" ? (
        <p className="flex flex-wrap items-center gap-2 text-xs leading-4">
          <Check aria-hidden className="size-3.5" />{id === "move" ? (auto ? "Moved without asking, as set in Settings." : "Moved.") : "Sent. It can't be unsent."}
          {id === "move" && <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Move it back</Button>}
        </p>
      ) : step === "undone" ? (
        <p className="text-xs leading-4">Moved back to Thu 9 Jan. Guests got another update.</p>
      ) : (
        <p className="text-xs leading-4 text-muted-foreground">Skipped. Nothing changed.</p>
      )}
    </li>
  );
}

/** Chat: the read that ran on its own, then each action waiting for its own approval. */
export function McpChat({ w, a }: { w: World; a: Acts }) {
  return (
    <div data-pattern="mcp-connectors" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      {w.asked ? (
        <>
          <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
          <section data-plan tabIndex={-1} aria-label="What Atlas will do" className="flex flex-col gap-2.5 outline-offset-2">
            <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Ran Calendar: Find event on its own, since reading is always allowed. Found {FOUND}.</p>
            <p className="text-sm leading-5">Two things change or send. Each shows what it will do first:</p>
            <ol className="flex flex-col gap-2">
              <Action id="move" step={w.move} perm={w.perms.move} w={w} a={a} />
              <Action id="send" step={w.send} perm={w.perms.send} w={w} a={a} />
            </ol>
          </section>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 pl-3">
          <span className="text-sm leading-5">{ASK}</span>
          <Button type="button" size="icon" aria-label="Send" data-action="ask" onClick={a.onAsk}><SendHorizontal aria-hidden /></Button>
        </div>
      )}
    </div>
  );
}

/** Shared UI: Jordan asks in #vendors; it would send from Maya's Gmail, so only Maya can approve. */
export function McpShared({ w, onApprove, onDecline }: { w: World; onApprove: () => void; onDecline: () => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="mcp-connectors" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#vendors</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">@Atlas send Dana the pricing sheet</span></li>
        <li className="flex flex-col gap-0.5">
          <span className="text-xs font-medium leading-4">Atlas</span>
          {w.perms.send === "blocked" ? (
            <span className="text-sm leading-5">That would send from Maya's Gmail, and Send email is blocked in her settings, so I can't. Jordan, you can send it yourself.</span>
          ) : w.shared === "waiting" ? (
            <span className="text-sm leading-5">That would send from Maya's Gmail, so it waits for Maya to approve. Jordan, your Gmail isn't connected.</span>
          ) : w.shared === "sent" ? (
            <span data-result tabIndex={-1} className="text-sm leading-5 outline-offset-2">Sent pricing.xlsx to Dana Ito from Maya's Gmail. Approved by Maya.</span>
          ) : (
            <span data-result tabIndex={-1} className="text-sm leading-5 outline-offset-2">Maya declined, so nothing was sent. Jordan, you can send it yourself.</span>
          )}
        </li>
      </ul>
      {w.shared === "waiting" && w.perms.send !== "blocked" && (
        <div data-approval className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
          <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />Only you see this, Maya</p>
          <div className="flex flex-col gap-1">
            <Row k="Tool" v="Gmail: Send email" />
            <Row k="To" v="dana.ito@northwind.example" />
            <Row k="Attach" v="pricing.xlsx, from your Drive" />
            <Row k="Asked by" v="Jordan Lee, in #vendors" />
            <Row k="Undo" v="Can't be unsent once sent." />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" data-action="approve" onClick={onApprove}>Approve and send</Button>
            <Button type="button" size="sm" variant="ghost" data-action="decline" onClick={onDecline}>Decline</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: each tool, read or write, and whether it runs, waits or is blocked. */
export function McpSettings({ w, onPerm }: { w: World; onPerm: (id: ToolId, p: Perm) => void }) {
  const uid = useId();
  const groups = [
    { kind: "read" as const, title: "Reads only" },
    { kind: "write" as const, title: "Changes or sends" },
  ];
  return (
    <Card size="sm" data-pattern="mcp-connectors" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">What Atlas may do with connected tools</p>
      {groups.map((g, gi) => (
        <div key={g.kind} className={`flex flex-col gap-2.5 ${gi ? "border-t pt-3" : ""}`}>
          <span className="text-xs font-medium leading-4 text-muted-foreground">{g.title}</span>
          {TOOLS.filter((t) => t.kind === g.kind).map((t) => (
            <div key={t.id} className="flex flex-col gap-1.5">
              <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{t.server}: {t.name}</span><span className="text-xs leading-4 text-muted-foreground">{t.what} Sends data to {t.host}.</span></span>
              <div role="radiogroup" aria-label={`${t.server}: ${t.name}`} className="flex flex-wrap gap-1.5">
                {PERMS.map((p) => (
                  <Button key={p.id} type="button" size="sm" role="radio" aria-checked={w.perms[t.id] === p.id} variant={w.perms[t.id] === p.id ? "secondary" : "ghost"} data-perm={`${t.id}-${p.id}`} title={p.note} onClick={() => onPerm(t.id, p.id)}>
                    {w.perms[t.id] === p.id && <Check aria-hidden />}{p.name}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </Card>
  );
}
