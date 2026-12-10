"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Ban, Check, ChevronDown, ChevronUp, EyeOff, Pencil, Play, RotateCcw, SendHorizontal, SkipForward, Users, Wrench } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ASK, FOUND, PERMS, TOOLS, toolOf, type Perm, type Step, type ToolId, type World } from "./model";

// MCP Connectors (shadcn/ui): connected tools that act, not only read. Claude's connector pages split tools
// into Read-only and Write/delete, each Always allow, Needs approval, Always ask or Blocked, and say which
// host each can send data to. Here: reading runs on its own and says so; anything that changes or sends
// shows the tool, its inputs and its effect, and waits to be run, edited or skipped; a blocked tool says so;
// after it runs it says whether it can be undone; and in a channel the approval goes to the person whose
// account would act. As in Claude and Codex, tool calls are rows in the chat, each approval docks above
// the prompt box (Allow once, or Always allow from its menu; Edit; Deny), and each tool's permission is
// set from a Tools flyout in the box, like Claude's Tool access.

export type Acts = {
  onAsk: () => void; onRun: (id: "move" | "send") => void; onSkip: (id: "move" | "send") => void; onUndo: () => void; onEdit: (v: boolean) => void; onBody: (t: string) => void;
  onAlways: (id: "move" | "send") => void; onPerm: (id: ToolId, p: Perm) => void;
};

function Row({ k, v }: { k: string; v: ReactNode }) {
  return <div className="grid grid-cols-[72px_1fr] gap-2 text-xs leading-4"><span className="text-muted-foreground">{k}</span><span>{v}</span></div>;
}

/** A tool call in the conversation, as Claude shows one: a row that opens to its details. */
function ToolRow({ id, icon, title, children, open: start = false }: { id: string; icon: ReactNode; title: ReactNode; children?: ReactNode; open?: boolean }) {
  const uid = useId();
  const [open, setOpen] = useState(start);
  return (
    <div data-action-card={id} tabIndex={-1} className="flex flex-col gap-1.5 outline-offset-2">
      <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-expanded={children ? open : undefined} aria-controls={children ? `${uid}-d` : undefined} onClick={() => setOpen(!open)} disabled={!children}>
        {icon}{title}{children && (open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />)}
      </Button>
      {children && open && <div id={`${uid}-d`} className="ml-3 flex flex-col gap-1 border-l pl-3">{children}</div>}
    </div>
  );
}

const MoveRows = () => (
  <>
    <Row k="Event" v="Northwind renewal" />
    <Row k="Time" v={<><s className="text-muted-foreground">Thu 9 Jan, 10:00</s> → Tue 14 Jan, 10:00</>} />
    <Row k="Effect" v="Jordan Lee and Dana Ito get an updated invite." />
    <Row k="Undo" v="Can be moved back." />
  </>
);

/** What happened to one action, as a row in the conversation (nothing while it waits for you). */
function Outcome({ id, w, a }: { id: "move" | "send"; w: World; a: Acts }) {
  const t = toolOf(id);
  const perm = w.perms[id];
  const step = w[id];
  if (perm === "blocked") return (
    <p data-action-card={id} tabIndex={-1} className="flex items-start gap-1.5 px-2 text-xs leading-4 outline-offset-2"><Ban aria-hidden className="mt-px size-3.5 shrink-0" />{t.server}: {t.name} is blocked in Settings, so Atlas won't do this or look for another way.</p>
  );
  if (step === "waiting") return null;
  if (step === "skipped") return <ToolRow id={id} icon={<SkipForward aria-hidden />} title={`Denied ${t.name} · ${t.server}. Nothing changed.`} />;
  if (id === "move") return (
    <div className="flex flex-col gap-1">
      <ToolRow id={id} icon={<Check aria-hidden />} title={step === "undone" ? "Moved the event, then back to Thu 9 Jan · Calendar" : `Updated event · Calendar${perm === "allow" ? ", without asking, as set" : ""}`}><MoveRows /></ToolRow>
      {step === "done" && <Button type="button" size="sm" variant="outline" className="ml-2 h-7 self-start text-xs" data-action="undo" onClick={a.onUndo}><RotateCcw aria-hidden />Move it back</Button>}
      {step === "undone" && <p className="px-2 text-xs leading-4 text-muted-foreground">Guests got another update.</p>}
    </div>
  );
  return (
    <ToolRow id={id} icon={<Check aria-hidden />} title="Sent email · Gmail. It can't be unsent.">
      <Row k="To" v="dana.ito@northwind.example" /><Row k="Message" v={w.body} />
    </ToolRow>
  );
}

/** The approval, docked above the box (as Claude and Codex ask before a tool acts): the tool, its inputs,
 *  what will happen and whether it can be undone, then Allow once (or Always allow), Edit, or Deny. */
function Approval({ id, w, a }: { id: "move" | "send"; w: World; a: Acts }) {
  const t = toolOf(id);
  const uid = useId();
  const [more, setMore] = useState(false);
  return (
    <section data-approval={id} tabIndex={-1} aria-labelledby={`${uid}-h`} className="flex flex-col gap-2 rounded-2xl border bg-background p-3 shadow-xs outline-offset-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={`${uid}-h`} className="flex items-center gap-1.5 text-sm font-medium leading-5"><Wrench aria-hidden className="size-4" />Atlas wants to use {t.name} from {t.server}</h4>
        <Badge variant="secondary">Needs approval</Badge>
      </div>
      {id === "move" ? (
        <div className="flex flex-col gap-1"><MoveRows /></div>
      ) : (
        <div className="flex flex-col gap-1">
          <Row k="To" v="dana.ito@northwind.example" />
          <Row k="Subject" v="Renewal call moved to 14 Jan" />
          {w.editing ? (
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
      <div className="flex flex-wrap items-center gap-1.5 border-t pt-2.5">
        <span className="flex">
          <Button type="button" size="sm" className="rounded-r-none" data-run={id} onClick={() => a.onRun(id)}>{id === "send" ? <SendHorizontal aria-hidden /> : <Play aria-hidden />}Allow once</Button>
          <FlyoutMenu open={more} onOpenChange={setMore} side="top" width={260} label="More ways to allow" returnFocus={false}
            trigger={<Button type="button" size="sm" className="rounded-l-none border-l border-l-primary-foreground/30 px-1.5" aria-label="More ways to allow" data-action="allow-more"><ChevronDown aria-hidden /></Button>}>
            <DropdownMenuItem data-always={id} className="items-start py-1.5" onSelect={() => a.onAlways(id)}>
              <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Always allow {t.name}</span><span className="text-xs leading-4 text-muted-foreground">Runs without asking next time. Change it in Tools.</span></span>
            </DropdownMenuItem>
          </FlyoutMenu>
        </span>
        {id === "send" && !w.editing && <Button type="button" size="sm" variant="outline" data-action="edit" onClick={() => a.onEdit(true)}><Pencil aria-hidden />Edit</Button>}
        <Button type="button" size="sm" variant="ghost" data-skip={id} onClick={() => a.onSkip(id)}>Deny</Button>
      </div>
    </section>
  );
}

const permName = (p: Perm) => PERMS.find((x) => x.id === p)!.name;

/** The tools in the box, as Claude's Tool access: each tool with its permission, changed from a submenu. */
function ToolsMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Tool access"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="tools" className={toolClass}><Wrench aria-hidden />Tools<ChevronDown aria-hidden /></Button>}>
      {(["Calendar", "Gmail"] as const).map((server, i) => (
        <div key={server}>
          {i > 0 && <DropdownMenuSeparator />}
          <DropdownMenuLabel>{server} · {TOOLS.find((t) => t.server === server)!.host}</DropdownMenuLabel>
          {TOOLS.filter((t) => t.server === server).map((t) => (
            <DropdownMenuSub key={t.id}>
              <DropdownMenuSubTrigger data-tool={t.id} className="py-1.5">
                <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm leading-5">{t.name}</span><span className="text-xs leading-4 text-muted-foreground">{t.kind === "read" ? "Read-only" : "Changes or sends"}</span></span>
                <span className="text-xs text-muted-foreground">{permName(w.perms[t.id])}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent sideOffset={6} className="w-60">
                <DropdownMenuRadioGroup value={w.perms[t.id]} onValueChange={(v) => a.onPerm(t.id, v as Perm)}>
                  {PERMS.map((p) => (
                    <DropdownMenuRadioItem key={p.id} value={p.id} data-perm={p.id} className="items-start py-1.5">
                      <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{p.name}</span><span className="text-xs leading-4 text-muted-foreground">{p.note}</span></span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ))}
        </div>
      ))}
    </FlyoutMenu>
  );
}

/** Chat: the read that ran on its own, each action's outcome as a tool row, and the one waiting for you
 *  docked above the box. */
export function McpChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const pending = w.asked ? (["move", "send"] as const).find((x) => w.perms[x] !== "blocked" && w[x] === "waiting") : undefined;
  return (
    <div data-pattern="mcp-connectors" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={
          <div className="flex flex-col gap-2">
            {pending && <Approval key={pending} id={pending} w={w} a={a} />}
            {w.asked ? (
              <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder={pending ? "Waiting for your answer above" : "Reply to Atlas"} tools={<ToolsMenu w={w} a={a} box={box} />} />
            ) : (
              <Composer box={box} value={text} onChange={setText} onSend={a.onAsk} sendAction="ask" tools={<ToolsMenu w={w} a={a} box={box} />} />
            )}
          </div>
        }>
        {w.asked ? (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-plan tabIndex={-1} aria-label="What Atlas did" className="flex flex-col gap-2 outline-offset-2">
              <ToolRow id="find" icon={<Check aria-hidden />} title="Found event · Calendar, on its own (read-only)">
                <Row k="Found" v={FOUND} />
              </ToolRow>
              <p className="text-sm leading-5">Two things change or send. Each shows what it will do first:</p>
              <Outcome id="move" w={w} a={a} />
              <Outcome id="send" w={w} a={a} />
            </section>
          </>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">What should I do?</p>
        )}
      </ChatShell>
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
