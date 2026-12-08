// Workshop Card's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agent tools schedule a session for a group):
//   · Claude's Google Calendar connector searches events, checks availability and finds free time;
//     its documentation says it can't create or change events (the directory listing says it can).
//   · ChatGPT's calendar connector reads events; creating them takes a third-party action.
//   · Copilot in Outlook reschedules a meeting on its own only for one-to-ones; it stops with more
//     than one attendee, can't tell whether a decline means cancel or move, and attendees aren't
//     told it moved the meeting. Codex doesn't schedule.
//   · Agents find a slot and stop. None ties the agenda to the people it needs, so nobody can see
//     whether the session can still do its job as replies come in. Here each agenda item names who
//     it needs; a decline says whether the time is the problem; the card says whether the session
//     can run; and when someone it needs can't come, the agent brings the organiser times when
//     everyone needed is free, or the option to run without that item, and tells everyone why.
// The incident, people and times are invented for the example. Everything is simulated.

export const SESSION = {
  type: "Postmortem",
  title: "Incident retro: INC-2231",
  purpose: "Walk the timeline, agree the fix, and assign follow-ups.",
  when: "Tue 8 Dec, 10:00",
  duration: "45 min",
  place: "War room and video",
  agent: "Retro agent",
  channel: "#inc-2231",
};

export type Person = { id: string; name: string; initials: string; role: string; required: boolean; agent?: boolean };
export const PEOPLE: Person[] = [
  { id: "priya", name: "Priya Shah (you)", initials: "PS", role: "Organiser · runs item 3", required: true },
  { id: "omar", name: "Omar Nasser", initials: "ON", role: "On call that night · needed for item 1", required: true },
  { id: "sofia", name: "Sofia Reyes", initials: "SR", role: "Owns the payments fix · needed for item 2", required: true },
  { id: "sean", name: "Sean Ellis", initials: "SE", role: "Support · optional", required: false },
  { id: "agent", name: "Retro agent", initials: "RA", role: "Takes notes and drafts the follow-ups", required: false, agent: true },
];

export const AGENDA = [
  { n: 1, text: "Walk the timeline", needs: "omar" },
  { n: 2, text: "Agree the fix", needs: "sofia" },
  { n: 3, text: "Assign follow-ups", needs: "priya" },
];

export type Answer = "going" | "maybe" | "none" | "cant" | "notes";
export const ANSWER: Record<Answer, { label: string; tone: "success" | "secondary" | "warning" | "outline" }> = {
  going: { label: "Going", tone: "success" },
  maybe: { label: "Maybe", tone: "secondary" },
  none: { label: "No reply", tone: "outline" },
  cant: { label: "Can't make this time", tone: "warning" },
  notes: { label: "Taking notes", tone: "secondary" },
};

export type Choice = "wed" | "thu" | "without";
export const CHOICES: { id: Choice; label: string; when?: string; text: string }[] = [
  { id: "wed", label: "Wed 9 Dec, 14:00", when: "Wed 9 Dec, 14:00", text: "Omar, Sofia and you are all free. Sean has a conflict; he's optional." },
  { id: "thu", label: "Thu 10 Dec, 09:30", when: "Thu 10 Dec, 09:30", text: "Everyone, Sean included, is free." },
  { id: "without", label: "Keep Tuesday, without item 2", text: "Run as planned. I'll send Sofia the fix proposal to review on her own and bring her answer to the follow-ups." },
];

export const SOFIA_NOTE = "On a flight Tuesday morning. Any time Wednesday or Thursday works.";
