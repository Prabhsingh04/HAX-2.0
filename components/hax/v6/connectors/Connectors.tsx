"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, ChevronUp, CircleAlert, EyeOff, Lock, Plug, Plus, RefreshCw, Search, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, toolClass } from "../patterns/Composer";
import { ASK, FINDINGS, FOLDERS, SOURCES, sourceOf, type Folder, type SourceId, type World } from "./model";

// Connectors (shadcn/ui): services connected so the agent can read current information. Claude's connector
// pages say what each can do, where it can send data and whether sign-in is required, and split read-only
// tools from write/delete ones; ChatGPT's + menu offers connected apps; the catalog asks for each
// connection's status and scope. Here: each answer says where it looked; a source that couldn't be searched
// is named, with Reconnect; each connection reaches only the folders and channels picked, and says what it
// can't see; and in a channel, an answer from one person's private source asks them before it's shared.
// As in ChatGPT, + opens the connectors with a switch for each; as in Claude, where it looked is a
// tool-use row on the answer that opens to each source.

export type Acts = {
  onAsk: () => void; onReconnect: (id: SourceId) => void; onToggle: (id: SourceId, on: boolean) => void;
  onMenu: (v: boolean) => void;
};

export const findingsFor = (w: World) => FINDINGS.filter((f) => w.searched.includes(f.src) && (!f.folder || w.reached.includes(f.folder)));

const reach = (w: World, s: (typeof SOURCES)[number]) => (s.id === "drive" ? `${w.folders.join(" and ")} ${w.folders.length === 1 ? "folder" : "folders"}` : s.scope);

/** Where the answer looked, as Claude shows tool use: one row to open, then each source, searched or
 *  not, and why, with Reconnect for an expired sign-in. Open from the start when something was missed. */
function LookedIn({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const missed = SOURCES.filter((s) => !w.searched.includes(s.id));
  const [open, setOpen] = useState(missed.length > 0);
  const names = w.searched.map((x) => sourceOf(x).name).join(", ");
  return (
    <div className="flex flex-col gap-1.5">
      <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-expanded={open} aria-controls={`${uid}-l`} data-action="looked" onClick={() => setOpen(!open)}>
        <Search aria-hidden />Looked in {names || "nothing"}{missed.length ? ` · ${missed.map((s) => s.name).join(", ")} not searched` : ""}
        {open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
      </Button>
      {open && (
        <ul id={`${uid}-l`} className="flex flex-col gap-1.5 border-l pl-3 ml-3">
          {SOURCES.map((s) => {
            const st = w.status[s.id];
            const ok = w.searched.includes(s.id);
            return (
              <li key={s.id} data-looked={s.id} data-ok={ok} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4">
                {ok ? <Check aria-hidden className="size-3.5" /> : <CircleAlert aria-hidden className="size-3.5" />}
                <span className="font-medium">{s.name}</span>
                <span className="text-muted-foreground">
                  {ok ? (s.id === "drive" ? `${w.reached.join(" and ")} ${w.reached.length === 1 ? "folder" : "folders"}` : s.scope) : st === "expired" ? "Not searched: the sign-in expired" : st === "off" ? "Not searched: it's turned off" : "Not searched"}
                </span>
                {!ok && st === "expired" && (
                  <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-xs" data-reconnect={s.id} onClick={() => a.onReconnect(s.id)}><RefreshCw aria-hidden />Reconnect and search</Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** The + menu, with the connectors in it (as ChatGPT lists connected apps there): a switch for each
 *  service with what it reaches, and Reconnect for one whose sign-in expired. */
function PlusMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  return (
    <FlyoutMenu open={w.menu} onOpenChange={a.onMenu} box={box} width={300} label="Connectors"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="plus" aria-label={`Connectors: ${SOURCES.filter((s) => w.status[s.id] === "connected").length} on. Change`} className={toolClass}><Plus aria-hidden /><Plug aria-hidden />{SOURCES.filter((s) => w.status[s.id] === "connected").length}</Button>}>
      <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
        <span className="text-xs font-medium leading-4 text-muted-foreground">Connectors</span>
        <span className="text-xs leading-4 text-muted-foreground">Atlas can read these. It can't send or change anything.</span>
      </DropdownMenuLabel>
      {SOURCES.map((s) => w.status[s.id] === "expired" ? (
        <DropdownMenuItem key={s.id} data-reconnect={s.id} className="items-start py-1.5" onSelect={(e) => { e.preventDefault(); a.onReconnect(s.id); }}>
          <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm leading-5">{s.name}</span><span className="text-xs leading-4 text-muted-foreground">Sign-in expired</span></span>
          <span className="flex items-center gap-1 text-xs leading-5 underline underline-offset-2"><RefreshCw aria-hidden className="size-3" />Reconnect</span>
        </DropdownMenuItem>
      ) : (
        <DropdownMenuSwitchItem key={s.id} data-source={s.id} checked={w.status[s.id] === "connected"} className="items-start py-1.5"
          onCheckedChange={(v) => a.onToggle(s.id, v === true)} onSelect={(e) => e.preventDefault()}>
          <span className="flex min-w-0 flex-col"><span className="text-sm leading-5">{s.name}</span><span className="text-xs leading-4 text-muted-foreground">Only {reach(w, s)}</span></span>
        </DropdownMenuSwitchItem>
      ))}
      <DropdownMenuSeparator />
      <p data-menu-note className="px-2 py-1 text-xs leading-4 text-muted-foreground">Folders and channels are set in Settings.</p>
    </FlyoutMenu>
  );
}

/** Chat: the answer, with where each point came from and where Atlas looked; + opens the connectors. */
export function ConnChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const ready = SOURCES.filter((s) => w.status[s.id] === "connected");
  const not = SOURCES.filter((s) => w.status[s.id] !== "connected");
  const found = findingsFor(w);
  return (
    <div data-pattern="connectors" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={460}
        composer={w.asked ? (
          <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" tools={<PlusMenu w={w} a={a} box={box} />} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={a.onAsk} sendAction="ask" tools={<PlusMenu w={w} a={a} box={box} />}
            note={<span data-plan>Atlas will look in {ready.map((s) => s.name).join(" and ") || "nothing connected"}.{not.map((s) => ` ${s.name}: ${w.status[s.id] === "expired" ? "sign-in expired" : "off"}.`).join("")}</span>} />
        )}>
        {w.asked ? (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-answer tabIndex={-1} aria-label="Atlas's answer" className="flex flex-col gap-2.5 outline-offset-2">
              <LookedIn key={w.searched.join()} w={w} a={a} />
              <ul className="flex flex-col gap-2.5">
                {found.map((f) => (
                  <li key={f.src} data-finding={f.src} className="flex flex-col gap-1">
                    <span className="text-sm leading-5">{f.text}</span>
                    <span className="self-start"><Badge variant="outline">{sourceOf(f.src).name} · {f.where}</Badge></span>
                  </li>
                ))}
              </ul>
              {!w.searched.includes("drive") && <p className="text-xs leading-4">This may be missing what's in Google Drive.</p>}
            </section>
          </>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">What should I look into?</p>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: in #vendors, the answer sits in Maya's Gmail, so Atlas asks Maya before sharing it. */
export function ConnShared({ w, onShare, onKeep }: { w: World; onShare: () => void; onKeep: () => void }) {
  const uid = useId();
  const f = FINDINGS[0];
  return (
    <Card size="sm" data-pattern="connectors" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#vendors</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee</span><span className="text-sm leading-5">@Atlas did Northwind offer anything for a longer term?</span></li>
        <li className="flex flex-col gap-1">
          <span className="text-xs font-medium leading-4">Atlas</span>
          {w.shared === "shared" ? (
            <span data-result tabIndex={-1} className="flex flex-col gap-1 outline-offset-2">
              <span className="text-sm leading-5">{f.text}</span>
              <span className="self-start"><Badge variant="outline">Shared by Maya from her Gmail · {f.where}</Badge></span>
            </span>
          ) : w.shared === "kept" ? (
            <span data-result tabIndex={-1} className="text-sm leading-5 outline-offset-2">The answer is in an email only Maya can see, and she kept it private. Ask Maya directly.</span>
          ) : (
            <span className="text-sm leading-5">I found it in an email only Maya can see. Asking her before I share it here.</span>
          )}
        </li>
      </ul>
      {w.shared === "asked" && (
        <div data-ask-owner className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
          <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><EyeOff aria-hidden className="size-3.5" />Only you see this, Maya</p>
          <p className="text-sm leading-5">{f.text}</p>
          <p className="text-xs leading-4 text-muted-foreground">From your Gmail: {f.where}. Sharing posts this line, not the email.</p>
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" data-action="share" onClick={onShare}>Share this line</Button>
            <Button type="button" size="sm" variant="ghost" data-action="keep" onClick={onKeep}>Keep it private</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/** Settings panel: each connection's status, what it can reach, and what it can't. */
export function ConnSettings({ w, onToggle, onReconnect, onFolder }: { w: World; onToggle: (id: SourceId, on: boolean) => void; onReconnect: (id: SourceId) => void; onFolder: (f: Folder, on: boolean) => void }) {
  const uid = useId();
  const hidden = FOLDERS.filter((f) => !w.folders.includes(f));
  return (
    <Card size="sm" data-pattern="connectors" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Connected services</p>
      {SOURCES.map((s, i) => {
        const st = w.status[s.id];
        return (
          <div key={s.id} data-source={s.id} className={`flex flex-col gap-2 ${i ? "border-t pt-3" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <label htmlFor={`${uid}-${s.id}`} className="flex flex-col gap-0.5">
                <span className="flex items-center gap-1.5 text-sm leading-5">{s.name}<Badge variant={st === "connected" ? "secondary" : "outline"}>{st === "connected" ? "Connected" : st === "expired" ? "Sign-in expired" : "Off"}</Badge></span>
                <span className="text-xs leading-4 text-muted-foreground">{s.id === "drive" ? "Only the folders ticked below" : `Only ${s.scope}`}</span>
              </label>
              {st === "expired" ? (
                <Button type="button" size="sm" variant="outline" data-reconnect={s.id} onClick={() => onReconnect(s.id)}><RefreshCw aria-hidden />Reconnect</Button>
              ) : (
                <Switch id={`${uid}-${s.id}`} data-setting={s.id} checked={st === "connected"} onCheckedChange={(v) => onToggle(s.id, v)} />
              )}
            </div>
            {s.id === "drive" && (
              <fieldset className="flex flex-col gap-1.5 pl-1">
                <legend className="sr-only">Drive folders Atlas can read</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {FOLDERS.map((f) => (
                    <label key={f} className="flex cursor-pointer items-center gap-1.5 text-sm leading-5">
                      <Checkbox data-folder={f} checked={w.folders.includes(f)} onCheckedChange={(v) => onFolder(f, v === true)} />{f}
                    </label>
                  ))}
                </div>
                <span data-cant-see className="text-xs leading-4 text-muted-foreground">Atlas can't see {hidden.length ? `${hidden.join(", ")}, or ` : ""}anything else in your Drive.</span>
              </fieldset>
            )}
          </div>
        );
      })}
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Read only</span><span className="text-xs leading-4 text-muted-foreground">Atlas can't send, change or delete anything through these.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
