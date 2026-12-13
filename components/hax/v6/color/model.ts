// Color's data: pure, with no React. Rebuilt on 8 Dec from how AI products use color:
//   · Most give AI its own accent: Gemini's blue-to-purple gradient, Copilot's multicolor mark,
//     Notion AI's purple, Claude's orange spark. Apple Intelligence lights the screen edge with a
//     moving glow while Siri listens; ChatGPT's voice mode animates a blue orb.
//   · The accent marks two things: that the AI is working now, and which content it made.
//   · Where it goes wrong: an AI color close to a status color (an orange that reads as a warning,
//     a red that reads as an error), color as the only sign that text is AI-written, glows that
//     keep moving for people who asked for less motion, and highlights that never go away, so
//     reviewed and unreviewed AI text look the same.
//   · So: one AI accent, checked against the status colors; used only for "working now" and
//     "written by the agent, not reviewed yet", always with words; status keeps its own colors even
//     inside AI text; motion respects reduced-motion; highlights clear once a person reviews.
// The agent, the company and the doc are invented for the example. Everything is simulated.

export type Accent = "violet" | "teal" | "orange";
export const ACCENTS: { id: Accent; label: string; hex: string; ok: boolean }[] = [
  { id: "violet", label: "Violet", hex: "#7c3aed", ok: true },
  { id: "teal", label: "Teal", hex: "#0d9488", ok: true },
  { id: "orange", label: "Orange", hex: "#ea580c", ok: false },
];
export const hexOf = (a: Accent) => ACCENTS.find((x) => x.id === a)!.hex;
export const labelOf = (a: Accent) => ACCENTS.find((x) => x.id === a)!.label;
export const CLASH = "Too close to the warning color. People could read AI text as a warning.";

export const REQUEST = "Draft the Q3 customer update in the shared doc.";
export type Section = { id: string; title: string; text: string };
export const SECTIONS: Section[] = [
  { id: "summary", title: "Summary", text: "Q3 revenue grew 8% on Q2. Two new regions went live, and support replies got faster." },
  { id: "churn", title: "Churn", text: "Churn held at 1.9% in July and August." },
  { id: "next", title: "Next quarter", text: "We'll launch the Starter plan and open a support desk in Germany." },
];
export const WARNING = "September churn is missing from the sheet, so I left it out. Add it before this goes out.";

export type Step = "working" | "review" | "warning" | "reviewed";
export type World = { step: Step; reviewed: string[]; stopped: boolean; accent: Accent; pick: Accent; highlight: boolean; glow: boolean };
export const START: World = { step: "working", reviewed: [], stopped: false, accent: "violet", pick: "violet", highlight: true, glow: true };

/** The sections Atlas has written: two while it works on the third, or two if it was stopped. */
export const written = (w: Pick<World, "step" | "stopped">) => (w.step === "working" || w.stopped ? ["summary", "churn"] : SECTIONS.map((x) => x.id));
