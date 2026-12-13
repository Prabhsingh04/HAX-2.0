"use client";
import { useEffect, useRef, useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ErrorEmptyStatesChat, ErrorEmptyStatesSettings, ErrorEmptyStatesShared, type Acts } from "./ErrorEmptyStates";
import { CUTOFF, DIGEST, RESETS, SCENES, SUGGESTIONS, TASK, TOOL, START, modelLabel, type Scene, type World } from "./model";

// Error & Empty States' live preview on v6 (shadcn/ui). Chat: Atlas helping Maya with the Northwind
// renewal, in six states that each go wrong (or are empty) the way they do in Claude, ChatGPT and
// Codex: a new chat with a greeting and suggestions; a reply cut off by a network error, its text kept,
// with Retry and Continue; a tool that failed (Google Drive's sign-in expired), with Reconnect and the
// answer saying what's missing; the usage limit, with the typed message kept and Atlas Lite in the
// model menu; a search that found nothing, with ways to widen it; and a Codex-style task that couldn't
// run its tests (npm not found), with the log, Retry and the environment's settings, ending with
// nothing to change. Search chats in the header says when no chat matches. Shared UI: a scheduled
// digest that couldn't post in #deals; only its owner can reconnect. Settings panel: error details,
// suggestions, what happens at a limit, and the task environment. Simulated.

const PLACES = ["Chat", "Shared UI", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const RECOVERED = "Recovered";
const STATES = [...SCENES.map((s) => s.chip), RECOVERED];
const chipOf = (s: Scene) => SCENES.find((x) => x.id === s)!.chip;
const stateOf = (w: World) => (w.fixed ? RECOVERED : chipOf(w.scene));

export function ErrorEmptyStatesPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  // focus moves only after the person's own action, once the change is on screen (never on a state chip)
  // (a tick later, so a closing flyout has let go of focus first)
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (!want.current) return;
    const sel = want.current;
    want.current = null;
    const id = window.setTimeout(() => (root.current?.querySelector(sel) as HTMLElement | null)?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [w, place]);

  // a scene as it first appears: the settings and the shared thread carry over
  const sceneWorld = (scene: Scene): World => ({
    ...START, scene, settings: w.settings, shared: w.shared,
    model: scene === "limit" && w.settings.onLimit === "lite" ? "lite" : "pro",
  });

  const chip = (s: string) => {
    if (s === RECOVERED) {
      const scene: Scene = w.scene === "new" ? "cutoff" : w.scene;
      setW({ ...sceneWorld(scene), fixed: true, how: "retry", model: scene === "limit" ? "lite" : "pro", settings: scene === "task" ? { ...w.settings, node: true } : w.settings });
      return;
    }
    setW(sceneWorld(SCENES.find((x) => x.chip === s)!.id));
  };

  const a: Acts = {
    onSend: (text) => {
      if (w.scene === "limit") { want.current = "[data-answer]"; set({ fixed: true, model: "lite" }); setAnnounce("Atlas Lite answered. Your message was sent as you wrote it."); return; }
      if (w.scene !== "new") { setAnnounce("Sent."); return; }
      const scene: Scene = text === SUGGESTIONS[1] ? "tool" : text === SUGGESTIONS[2] ? "nothing" : "cutoff";
      want.current = scene === "cutoff" ? "[data-error]" : "[data-answer]";
      setW(sceneWorld(scene));
      setAnnounce(scene === "cutoff" ? `${CUTOFF.title}. ${CUTOFF.text}` : scene === "tool" ? `${TOOL.failed.label}. Atlas answered from Salesforce and says what's missing.` : "Atlas couldn't find any notes matching Northwnd.");
    },
    onRetry: (how) => {
      want.current = "[data-answer]";
      set({ fixed: true, how });
      setAnnounce(how === "continue" ? "Atlas continued the email from where it stopped." : "Atlas wrote the email again in full.");
    },
    onReconnect: () => { want.current = "[data-answer]"; set({ fixed: true }); setAnnounce("Google Drive reconnected. Atlas read the pricing sheet and added the offer."); },
    onModel: (m) => { set({ model: m }); setAnnounce(`Model: ${modelLabel(m)}.`); },
    onUseLite: () => { want.current = "[data-answer]"; set({ fixed: true, model: "lite" }); setAnnounce("Sent with Atlas Lite. It answered."); },
    onNotify: () => { set({ notify: !w.notify }); setAnnounce(w.notify ? "Reminder off." : `Atlas will remind you at ${RESETS}.`); },
    onDraft: (v) => set({ draft: v }),
    onWiden: (id) => {
      want.current = "[data-answer]";
      set({ fixed: true });
      setAnnounce(id === "spelling" ? "Searched for Northwind: found 2 notes." : "Searched archived notes too: found 2 notes for Northwind.");
    },
    onTaskRetry: () => {
      if (w.settings.node) { want.current = "[data-answer]"; set({ fixed: true }); setAnnounce(`${TASK.passed} ${TASK.nothing}`); return; }
      set({ attempts: Math.max(1, w.attempts) + 1 });
      setAnnounce("Failed again: npm isn't installed. Add Node in the environment settings, then retry.");
    },
    onEnvSettings: () => { want.current = "[data-setting=node]"; setPlace("Settings panel"); setAnnounce("Settings panel: task environment."); },
  };

  const failure = (() => {
    if (w.fixed) return null;
    if (w.scene === "cutoff") return { kind: "network", message: `${CUTOFF.title}. ${CUTOFF.text}`, code: CUTOFF.code, kept: "partial reply", next: ["retry", "continue"] };
    if (w.scene === "tool") return { kind: "tool", tool: "google_drive", message: TOOL.failed.why, code: TOOL.failed.code, kept: "answer from Salesforce; offer left out", next: ["reconnect"] };
    if (w.scene === "limit") return { kind: "usage_limit", model: "Atlas Pro", resets_at: RESETS, kept: "your message in the box", next: w.settings.onLimit === "lite" ? ["send_with_atlas_lite (auto)"] : ["send_with_atlas_lite", "remind_me"] };
    if (w.scene === "task") return { kind: "task", command: TASK.log[0].slice(2), log: TASK.log[1], attempts: Math.max(1, w.attempts), changed_files: 0, next: ["open_environment_settings", "retry"] };
    return null;
  })();
  const empty = w.scene === "new" ? { kind: "new_chat", suggestions: w.settings.suggestions ? SUGGESTIONS : [] }
    : w.scene === "nothing" && !w.fixed ? { kind: "no_results", query: "Northwnd", searched: ["google_drive", "notion"], next: ["search_northwind", "include_archived"] } : null;
  const recoveredHow = { new: null, cutoff: w.how, tool: "reconnected", limit: "sent_with_atlas_lite", nothing: "widened_search", task: "tests_passed_no_changes" }[w.scene];

  const signal = {
    type: "error-empty-states",
    state: stateOf(w),
    failure,
    empty,
    recovered: w.fixed ? { scene: w.scene, how: recoveredHow } : null,
    model: modelLabel(w.model),
    shown_as: "inline, where it happened; never a dialog",
    settings: { show_error_details: w.settings.details, new_chat_suggestions: w.settings.suggestions, on_usage_limit: w.settings.onLimit === "lite" ? "send with Atlas Lite" : "keep message and ask", task_environment: { node_20: w.settings.node } },
    shared: { channel: DIGEST.channel, digest: "not posted", reason: "salesforce session expired", viewer: "Jordan Lee", can_reconnect: false, asked_owner: w.shared.asked },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={600}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (p) => setPlace(p as Place) }}
      state={{ label: "State", options: STATES, value: stateOf(w), onChange: chip }}
    >
      <div ref={root} className="flex flex-col gap-4">
        {place === "Chat" && <ErrorEmptyStatesChat key={w.scene} w={w} a={a} />}
        {place === "Shared UI" && (
          <ErrorEmptyStatesShared w={w} onAsk={() => { want.current = "[data-shared-asked]"; set({ shared: { asked: true } }); setAnnounce("Asked Maya to reconnect Salesforce."); }} />
        )}
        {place === "Settings panel" && (
          <ErrorEmptyStatesSettings w={w} onSet={(p) => {
            set({ settings: { ...w.settings, ...p } });
            if (p.details !== undefined) setAnnounce(p.details ? "Error details shown." : "Error details hidden under Details.");
            if (p.suggestions !== undefined) setAnnounce(p.suggestions ? "New chats show suggestions." : "New chats show the greeting only.");
            if (p.onLimit) setAnnounce(p.onLimit === "lite" ? "At the limit, Atlas Lite answers and says so." : "At the limit, your message is kept and Atlas asks.");
            if (p.node !== undefined) setAnnounce(p.node ? "Node 20 added to the task environment." : "Node 20 removed from the task environment.");
          }} />
        )}
        {place === "State signal" && (
          <pre data-pattern="error-empty-states" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
