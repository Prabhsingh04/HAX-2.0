// Voice & Tone's data: pure, with no React. Rebuilt on 10 Dec from how products set the voice of what an
// assistant writes for you to send:
//   · ChatGPT's Personalization has a Base style and tone menu (Default, Professional, Friendly, Candid,
//     Quirky, Efficient, Cynical), sliders for warmth, enthusiasm and emoji, and a “Reference my writing
//     style” switch that lets it use your chats, files and connected apps to write like you.
//   · Claude has styles (Normal, Concise, Explanatory, Formal) and custom styles made from writing samples
//     you upload or describe.
//   · Codex follows the rules in a repository's AGENTS.md, such as how to word commit messages.
//   So (and unlike Personality, which is how the agent talks to you): a few named voices for what it
//   writes for you to send, each with a sample sentence; a team voice with rules that says who set it; your
//   own voice learned only from samples you pick; every draft says which voice and which rules shaped it;
//   switching voice changes this draft only; and in a team channel the team voice applies, said out loud.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type VoiceId = "team" | "mine" | "formal" | "plain";
export type Voice = { id: VoiceId; name: string; note: string; sample: string };
export const VOICES: Voice[] = [
  { id: "team", name: "Team voice", note: "Set for the workspace by Priya Shah, Marketing", sample: "Your files are safe. We fixed the export bug, and here's how to get them." },
  { id: "mine", name: "My voice", note: "Learned from 3 emails you picked", sample: "Hi all, quick one: the export fix is in. Shout if anything looks off." },
  { id: "formal", name: "Formal", note: "Built in", sample: "We are writing to confirm that the export issue has been resolved." },
  { id: "plain", name: "Plain and short", note: "Built in", sample: "The export bug is fixed. Re-run your export to get the full file." },
];
export const voiceOf = (id: VoiceId) => VOICES.find((v) => v.id === id)!;

export const TEAM_RULES = [
  { id: "customers", rule: "Say “customers”, not “users”", did: "Changed “users” to “customers”" },
  { id: "bang", rule: "No exclamation marks", did: "Removed 2 exclamation marks" },
  { id: "lead", rule: "Lead with what changed for them", did: "Moved “your files are safe” to the start" },
  { id: "signoff", rule: "Sign off as “The Support team”", did: "Signed off as The Support team" },
];
export const MY_SAMPLES = ["Re: Q3 export numbers", "Welcome to the beta", "Launch week, day 3"];

export const ASK = "Draft the email to the six customers about the export fix";
export const DRAFTS: Record<VoiceId, string> = {
  team: "Your files are safe. We fixed the bug that cut CSV exports short for you and five other customers, and the fix ships Thursday. To get your full file, open Reports and choose Export again.\n\nThe Support team",
  mine: "Hi all, quick one: the CSV export fix ships Thursday. Your files are fine. Just hit Export again in Reports and you'll get the full thing. Shout if anything looks off.\n\nMaya",
  formal: "We are writing to confirm that the issue truncating CSV exports has been resolved, with the fix released on Thursday. To obtain a complete file, please select Export again from the Reports page.\n\nKind regards,\nMaya Chen",
  plain: "The CSV export bug is fixed as of Thursday. Open Reports and choose Export again to get the full file.\n\nMaya",
};

export type World = {
  voice: VoiceId; // the voice of this draft
  fallback: VoiceId; // settings: the voice things you send start in
  asked: boolean; // the request is sent and the draft is shown
  why: boolean; // the rules that shaped the draft are open
  sent: boolean;
  learn: boolean; // settings: learn My voice from the samples you picked
  samples: string[];
  shared: "draft" | "posted";
  sharedVoice: VoiceId; // in #support: the team voice, unless Maya picks her own for this one
  menu: boolean; // the voice flyout in the box is open
  rewrite: boolean; // the Rewrite flyout on the draft is open
};
export const START: World = { voice: "team", fallback: "team", asked: false, why: false, sent: false, learn: true, samples: MY_SAMPLES, shared: "draft", sharedVoice: "team", menu: false, rewrite: false };

export const NOTE_FOR_TEAM = "Heads up for anyone on support: the CSV export fix ships Thursday. If a customer asks, they can re-run Export from Reports to get the full file.";
export const NOTE_IN_MINE = "Heads up: export fix ships Thursday. If anyone asks, just hit Export again in Reports.";
