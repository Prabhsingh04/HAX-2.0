"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { McpChat, McpSettings, McpShared, type Acts } from "./McpConnectors";
import { BODY, PERMS, START, TOOLS, toolOf, type World } from "./model";

// MCP Connectors' live preview on v6 (shadcn/ui). Chat: Maya asks Atlas to move the Northwind call and
// tell Dana. Find event runs on its own (reading is always allowed); Update event and Send email each show
// their inputs, effect and whether they can be undone, and wait for Run, Edit or Skip. Moving can be
// undone; an email can't be unsent. Shared UI: Jordan asks in #vendors for something that would send from
// Maya's Gmail, so only Maya can approve. Settings panel: each tool, Always allow, Needs approval or Blocked.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Waiting for approval", "Edited before sending", "Ran, with undo", "Blocked tool"] as const;
type State = (typeof STATES)[number];
const stateOf = (w: World): State =>
  w.perms.move === "blocked" || w.perms.send === "blocked" ? "Blocked tool" : w.move === "done" || w.send === "done" ? "Ran, with undo" : w.body !== BODY || w.editing ? "Edited before sending" : "Waiting for approval";

export function McpConnectorsPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  const want = useRef<string | null>(null);
  // (a tick later, so a closing flyout has let go of focus first)
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  const chip = (s: State) => {
    const base: World = { ...START, shared: w.shared, asked: true };
    if (s === "Waiting for approval") setW(base);
    else if (s === "Edited before sending") setW({ ...base, move: "done", editing: true, body: "Hi Dana, could we move the renewal call to Tuesday 14 Jan, same time? I've updated the invite. Thanks, Maya" });
    else if (s === "Ran, with undo") setW({ ...base, move: "done" });
    else setW({ ...base, perms: { ...base.perms, send: "blocked" } });
  };

  // after one action, focus goes to the next approval if there is one, else to what happened
  const next = (id: "move" | "send") => (id === "move" && w.perms.send !== "blocked" && w.send === "waiting" ? "[data-approval]" : `[data-action-card=${id}]`);

  const a: Acts = {
    onAsk: () => {
      want.current = w.perms.move !== "allow" && w.perms.move !== "blocked" ? "[data-approval]" : "[data-plan]";
      const autoMove = w.perms.move === "allow";
      set({ asked: true, move: autoMove ? "done" : "waiting", send: w.perms.send === "allow" ? "done" : "waiting" });
      setAnnounce(`Found the event. ${autoMove ? "Moved it without asking, as set." : "Moving it waits for you."} ${w.perms.send === "allow" ? "Sent the email, as set." : "The email waits for you."}`);
    },
    onRun: (id) => { want.current = next(id); set({ [id]: "done", editing: false } as Partial<World>); setAnnounce(id === "move" ? "Moved to Tue 14 Jan. You can move it back." : "Sent to Dana. It can't be unsent."); },
    onSkip: (id) => { want.current = next(id); set({ [id]: "skipped", editing: false } as Partial<World>); setAnnounce(`Denied ${toolOf(id).name}. Nothing changed.`); },
    onAlways: (id) => {
      want.current = next(id);
      set({ perms: { ...w.perms, [id]: "allow" }, [id]: "done", editing: false } as Partial<World>);
      setAnnounce(`${toolOf(id).name} is now always allowed. ${id === "move" ? "Moved to Tue 14 Jan." : "Sent to Dana."}`);
    },
    onPerm: (id, p) => { set({ perms: { ...w.perms, [id]: p } }); setAnnounce(`${toolOf(id).name}: ${PERMS.find((x) => x.id === p)!.name}.`); },
    onUndo: () => { want.current = "[data-action-card=move]"; set({ move: "undone" }); setAnnounce("Moved back to Thu 9 Jan."); },
    onEdit: (v) => { want.current = v ? "[data-body]" : "[data-run=send]"; set({ editing: v }); },
    onBody: (t) => set({ body: t }),
  };

  const signal = {
    type: "mcp_connectors",
    request: w.asked ? "Move the Northwind renewal call to 14 Jan and let Dana know" : null,
    ran_on_its_own: w.asked ? [{ tool: "Calendar: Find event", why: "read only, always allowed" }] : [],
    actions: w.asked
      ? [
          { tool: "Calendar: Update event", inputs: { from: "Thu 9 Jan 10:00", to: "Tue 14 Jan 10:00" }, effect: "guests get an updated invite", undoable: true, permission: w.perms.move, status: w.perms.move === "blocked" ? "blocked" : w.move },
          { tool: "Gmail: Send email", inputs: { to: "dana.ito@northwind.example", subject: "Renewal call moved to 14 Jan", body: w.body, edited: w.body !== BODY }, effect: "Dana gets an email from Maya", undoable: false, permission: w.perms.send, status: w.perms.send === "blocked" ? "blocked" : w.send },
        ]
      : [],
    permissions: Object.fromEntries(TOOLS.map((t) => [`${t.server}: ${t.name}`, { kind: t.kind, permission: w.perms[t.id], sends_data_to: t.host }])),
    blocked_tools_worked_around: false,
    shared: { channel: "#vendors", asked_by: "Jordan Lee", acts_as: "Maya's Gmail", approver: "Maya Chen", outcome: w.shared },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: (s) => chip(s as State) }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <McpChat w={w} a={a} />}
        {place === "Shared UI" && (
          <McpShared
            w={w}
            onApprove={() => { want.current = "[data-result]"; set({ shared: "sent" }); setAnnounce("Approved. Sent from your Gmail."); }}
            onDecline={() => { want.current = "[data-result]"; set({ shared: "declined" }); setAnnounce("Declined. Nothing was sent."); }}
          />
        )}
        {place === "Settings panel" && <McpSettings w={w} onPerm={(id, p) => { set({ perms: { ...w.perms, [id]: p } }); setAnnounce(`${toolOf(id).server}: ${toolOf(id).name}, ${p === "allow" ? "always allowed" : p === "approve" ? "needs approval" : "blocked"}.`); }} />}
        {place === "State signal" && (
          <pre data-pattern="mcp-connectors" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
