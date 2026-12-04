import type { Page } from "@/components/hax/v7/patterns/data";

// v6 patterns rebuilt from v3's components (23 Nov).
//   preview: the same live component as v3's component page (/v3/pattern?id=<component>), drawn in
//     shadcn/ui under v6's "Appears in" tabs. Each place sets the component's options for that
//     context, and only the places the component belongs in are offered.
//   page: the documentation under the preview, in the structure of v6's full patterns (Disclosure
//     Gradient: what it solves, how the interaction works, who is involved, behavior spec, guiding
//     principles, related patterns), written from v3's page for the component (details.ts, catalog.ts,
//     setups.ts). It replaces the draft's page fields it names.
// (No React here: PatternPreview reads this on every pattern page, and loads V3Preview, with v3's
// kit, only where it is used.)
export type Set = Record<string, string | boolean>;
export type V3Spec = { component: string; places: { label: string; set: Set }[]; page?: Partial<Page> };

export const V3_SPECS: Record<string, V3Spec> = {
  // Example gallery: on an empty screen, before work starts. Chat starts from finished documents
  // (a dashboard, a comparison, a checklist); a creative canvas starts from images. A side panel,
  // a code editor or an email reply opens on work already in progress, where a gallery has no place.
  "example-gallery": {
    component: "example-gallery",
    places: [
      { label: "Chat", set: { kind: "Documents", filters: true, state: "Shown" } },
      { label: "Canvas", set: { kind: "Images", filters: true, state: "Shown" } },
    ],
    page: {
      kind: "agentic",
      solves: [
        "Faced with an empty input, people can't always picture what the agent can make, so they ask for too little or don't start at all. A few finished examples, each with a picture of the result, show what is possible and give them a starting point that runs on their own data.",
      ],
      steps: [
        { n: "01", title: "Show on an empty screen", text: "Offer the gallery on an empty screen, for tasks where the result is hard to picture, like charts, plans or images." },
        { n: "02", title: "Show finished results", text: "Show three to six finished examples, each with a picture of the result and a plain name, with filters when there are several kinds." },
        { n: "03", title: "Start from a pick", text: "Picking one puts its ask in the input, ready to edit, and starts the same kind of task with the person's own data." },
      ],
      whoIntro: "Where the pattern applies as agents and people take part.",
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "A person meets the agent on an empty screen and picks a finished example to start from." },
        { label: "Many agents only", marker: "", applies: false, note: "Agents hand each other tasks directly; there is no empty screen and no one to show examples to." },
        { label: "Many agents + one person", marker: "", applies: false, note: "The gallery comes before any work starts, so it works as it does with one agent; the team behind it makes no difference to what the person sees." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Teams work in shared work already under way, where a gallery for starting from scratch has no place." },
      ],
      spec: [
        { t: "When " }, { t: "a person opens an empty screen", slot: "trigger" }, { t: ", the agent " },
        { t: "offers finished examples", slot: "mode" }, { t: " to " }, { t: "that person", slot: "audience" },
        { t: " in " }, { t: "a one-agent setup", slot: "level" }, { t: ", through " }, { t: "chat or a canvas", slot: "channel" },
        { t: ", and expects " }, { t: "them to pick one to start from, or type their own ask", slot: "responses" }, { t: "." },
      ],
      specMore: {
        summary: "See triggers, actions, and spec parts",
        legend: [
          { slot: "trigger", label: "Trigger", text: "The moment that sets it off." },
          { slot: "mode", label: "Mode", text: "What kind of opening it is." },
          { slot: "audience", label: "Audience", text: "Who receives it." },
          { slot: "level", label: "Dimension", text: "The participant dimension for the exchange." },
          { slot: "channel", label: "Channel", text: "Chat, settings, shared UI, or a message between agents." },
          { slot: "responses", label: "Responses", text: "What the receiver can do back." },
        ],
        facts: [
          {
            title: "When it happens",
            items: [
              "A person opens an empty chat or canvas",
              "The result of the task is hard to picture, like a chart, a plan or an image",
              "Nothing has started yet; once work begins, the gallery goes",
            ],
          },
          {
            title: "What the agent does",
            text: "Shows three to six finished examples, each with a picture of the result and a plain name. When the person picks one, its ask fills the input, ready to edit, and the agent runs it on the person's own data, not the example's.",
          },
          {
            title: "What the receiver can do",
            text: "Filter the examples by kind, hover one to see its action (Remix, or Use prompt for an image), pick one to start from, see all examples, or ignore the gallery and type their own ask.",
          },
          {
            title: "States",
            items: ["Shown: three to six examples", "Picked: the example's ask fills the input, ready to edit"],
          },
          {
            title: "What it needs",
            text: "A title and three to six examples, each with a name and the kind of result it makes (a chart, a table, a checklist or an image).",
          },
          { title: "Do", items: ["Show real results, not illustrations.", "Switch to the person's own data the moment they pick one."] },
          { title: "Don't", items: ["Don't show examples the agent can't actually make.", "Don't keep the gallery on screen once work has started."] },
        ],
      },
      principles: [
        { role: "Primary", name: "Clarity", slug: "clarity", why: "Finished results show what the agent can make before anyone has to ask." },
        { role: "Also supports", name: "Control", slug: "control", why: "A pick only fills the input; the person edits the ask and decides when it runs." },
      ],
      // the rest of v3's Composers family, where v6 has a pattern for it
      related: [
        { id: "templates", name: "Templates" },
        { id: "suggested-prompts", name: "Suggested Prompts" },
        { id: "suggestions", name: "Suggestions" },
        { id: "open-input", name: "Open Input" },
      ],
      questions: [],
      code: null,
    },
  },
};
