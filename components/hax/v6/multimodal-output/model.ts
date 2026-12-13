// Multi-modal Output's data: pure, with no React. Rebuilt on 13 Dec from how assistants answer in more
// than text:
//   · ChatGPT draws an image in the answer: a blurred placeholder that sharpens as it renders
//     (“Creating image”), then Edit (select an area and describe the change) and Download; an edit
//     makes a new version and keeps the first.
//   · Claude draws charts and diagrams as artifacts, with Preview and Code side by side; ChatGPT draws
//     charts from data and lets you see the table behind them.
//   · Both read an answer aloud from the speaker button under it, with play and pause; the voice is a
//     setting. Codex attaches screenshots and diagrams to a task's result.
//   · The catalog's own brief: combine text, images, audio or video in one response, each easy to use.
//   So: one answer holds text, a chart, an image and Read aloud. Each non-text part says it was
//   generated and has a text version: the chart its data, the image its description, the audio the
//   text it reads. The image sharpens as it renders; Edit selects an area and makes version 2, keeping
//   version 1; Read aloud plays, pauses, and its voice and speed are in a menu; in a channel anyone can
//   switch the whole answer to text.
// The company, the agent and the people are invented for the example. Everything is simulated.

export const ASK = "Get me ready for Thursday's launch review: how Q1 sign-ups went, a cover image for the Aero desk, and something I can listen to on the way in.";

export const TEXT = [
  "Q1 sign-ups grew every month, from 1,240 in January to 2,180 in March, 76% in all. March's jump came after the Aero desk preview on 4 March.",
  "The chart shows the three months; the cover image shows the Aero desk in a sunlit office. Press Read aloud to hear this summary, about 30 seconds.",
];

export const MONTHS = [
  { m: "Jan", v: 1240 },
  { m: "Feb", v: 1610 },
  { m: "Mar", v: 2180 },
];
export const CHART_SOURCE = "signups_q1.csv";
export const CHART_ALT = "Bar chart of Q1 sign-ups: January 1,240, February 1,610, March 2,180. Each month is higher than the last.";

export const IMAGE_ALT = [
  "A standing desk with a light oak top in a sunlit office, a monitor on the desk and a plant beside it.",
  "The same office; the desk top is now dark walnut. Nothing else changed.",
] as const;
export const EDIT_ASK = "Make the desk top walnut";
export const IMG_TICKS = 6; // the image sharpens over these ticks

export const AUDIO_LEN = 31; // seconds
export const VOICES = [
  { id: "breeze", label: "Breeze", note: "Calm, mid pitch" },
  { id: "ember", label: "Ember", note: "Warm, lower" },
  { id: "juniper", label: "Juniper", note: "Bright, quicker" },
] as const;
export type Voice = (typeof VOICES)[number]["id"];
export const SPEEDS = [1, 1.25, 1.5] as const;
export type Speed = (typeof SPEEDS)[number];

export const fmt = (s: number) => `0:${String(Math.floor(s)).padStart(2, "0")}`;
/** What Read aloud is saying at second t: the text, then what the chart and the image show. */
export const SAYING = (t: number, describe: boolean) =>
  t < 11 ? "the summary" : t < 18 ? "the second paragraph" : !describe ? "the end of the answer" : t < 25 ? "the chart: what it shows" : "the image: what it shows";

export type World = {
  sent: boolean;
  img: number; // 0..IMG_TICKS: how far the image has rendered
  imgStopped: boolean; // Stop was pressed while it rendered
  view: "chart" | "data";
  editing: boolean; // the Edit panel is open
  area: boolean; // an area is selected on the image
  edit: string;
  versions: 1 | 2;
  shown: 1 | 2;
  audio: { on: boolean; playing: boolean; t: number };
  voice: Voice;
  speed: Speed;
  dataUnder: boolean; // settings: show each chart's data under it
  describe: boolean; // settings: Read aloud describes charts and images
  shared: { text: boolean };
};

export const START: World = {
  sent: false, img: 0, imgStopped: false, view: "chart", editing: false, area: false, edit: EDIT_ASK, versions: 1, shown: 1,
  audio: { on: false, playing: false, t: 0 }, voice: "breeze", speed: 1, dataUnder: false, describe: true, shared: { text: false },
};
export const ANSWERED: World = { ...START, sent: true, img: IMG_TICKS };
