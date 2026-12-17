// Watermark's data: pure, with no React. Built on 17 Dec from how AI tools mark what they made today:
//   · ChatGPT's images carry C2PA Content Credentials in the file's metadata: which tool made it, when,
//     and the edits since. Viewers show them behind a small "CR" pin on the image.
//   · An invisible watermark (Google's SynthID, OpenAI's own) sits in the pixels, so a copy whose
//     metadata was stripped by a screenshot or an upload can still be checked.
//   · Social platforms read the credentials and show a "Made with AI" or "AI info" label on the post.
//   · Text and code carry a plain line: "Generated with…", or a commit's "Co-authored-by:" trailer, as
//     Codex and Claude Code add.
//   · A checker reads an image and says what it found, and never claims "made by a person" from silence.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Scene = "image" | "check" | "email";
export type Open = null | "credentials" | "download";
export type Found = "found" | "watermark" | "none";

export type World = {
  scene: Scene;
  /** the flyout open on the image: its credentials (the CR pin) or the download menu */
  open: Open;
  /** the download menu's choices, which start from Settings */
  download: { keep: boolean; label: boolean };
  /** the last copy downloaded, and what it carried */
  downloaded: null | { keep: boolean; label: boolean };
  /** Check an image: the file being checked, whether Atlas is still reading it, and what it found */
  check: null | { file: string; reading: boolean; found: Found };
  /** the email draft's "Drafted with Atlas" line */
  footer: boolean;
  settings: { keep: boolean; label: boolean; footer: boolean; trailer: boolean };
};

export const START: World = {
  scene: "image", open: null, download: { keep: true, label: false }, downloaded: null, check: null, footer: true,
  settings: { keep: true, label: false, footer: true, trailer: true },
};

export const FILE = "northwind-cover.png";
export const SIZE_PX = "1920 × 1080";
export const ASK = "A cover image for the Northwind renewal deck: a lighthouse over a calm harbour, in navy and amber";
export const SHOWN = "Here's the cover: a lighthouse on the cliff over a calm harbour at dusk. Maya's edit to the sky is in it.";

/** The image's Content Credentials: how it was made, and every edit since, newest last. */
export const CREDENTIALS = {
  made: { label: "Made with Atlas", detail: "Atlas Image · 16 Dec, 10:42" },
  edits: [{ label: "Edited by Maya Chen", detail: "Sky recoloured · 17 Dec, 09:15" }],
  mark: { label: "Invisible watermark", detail: "In the pixels. Survives screenshots and resizing." },
  signed: "Signed by Atlas for Northwind's workspace",
};
export const LABEL_TEXT = "Made with AI";

// Check an image: three sample files, one for each thing Atlas can find.
export const SAMPLES: { file: string; from: string; found: Found }[] = [
  { file: "northwind-cover.png", from: "From Dana's email", found: "found" },
  { file: "cover-screenshot.png", from: "A screenshot from Slack", found: "watermark" },
  { file: "harbour-photo.jpg", from: "From a stock photo site", found: "none" },
];
/** What a dropped file is found to be: by name, since everything here is simulated. */
export const foundFor = (file: string): Found =>
  SAMPLES.find((s) => s.file === file)?.found ?? (/screenshot|screen shot/i.test(file) ? "watermark" : /northwind-cover/i.test(file) ? "found" : "none");

export const RESULT: Record<Found, { title: string; rows: { label: string; value: string; ok: boolean }[]; note: string }> = {
  found: {
    title: "Content Credentials found",
    rows: [
      { label: "Made with", value: "Atlas · 16 Dec", ok: true },
      { label: "Edited", value: "Maya Chen: sky recoloured · 17 Dec", ok: true },
      { label: "Atlas watermark", value: "Found", ok: true },
    ],
    note: "The credentials are signed and haven't changed since Maya's edit.",
  },
  watermark: {
    title: "Made with Atlas, but the credentials were removed",
    rows: [
      { label: "Content Credentials", value: "None in this file", ok: false },
      { label: "Atlas watermark", value: "Found", ok: true },
    ],
    note: "A screenshot drops the file's metadata. The watermark shows Atlas made it, but not who edited it or when.",
  },
  none: {
    title: "No credentials found",
    rows: [
      { label: "Content Credentials", value: "None in this file", ok: false },
      { label: "Atlas watermark", value: "Not found", ok: false },
    ],
    note: "That doesn't prove a person made it. Uploads often strip credentials, and other AI tools may not add a watermark Atlas can read.",
  },
};
export const ASK_CHECK = "Where did this image come from?";

// Email: a draft to Dana with the cover attached, and an optional line saying Atlas drafted it.
export const ASK_EMAIL = "Write Dana a short note with the new cover attached";
export const EMAIL = {
  to: "Dana (Northwind)",
  subject: "The cover for Thursday's renewal deck",
  body: ["Hi Dana,", "Here's the cover we'll use for Thursday's renewal deck. Happy to change the colours if they clash with your brand.", "Best, Maya"],
  footer: "Drafted with Atlas",
};
export const TRAILER = "Co-authored-by: Atlas <atlas@northwind.example>";

// Shared UI: #brand, where Maya posted the copy she downloaded.
export const SHARED = { channel: "#brand", people: "5 people · you're Jordan Lee", text: "Cover for Thursday's Northwind deck. Thoughts?" };
