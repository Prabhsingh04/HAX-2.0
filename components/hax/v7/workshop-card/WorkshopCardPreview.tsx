"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { WorkshopCard, type WorkshopRsvp } from "@/components/hax/v7/workshop-card/WorkshopCard";

// Workshop Card's live preview (shadcn/ui), from the draft: the INC-2231 incident retro with four
// attendees. The answers switch from the side panel, which follows clicks inside the pattern.
// The lead-in line in chat is simulated; nothing is sent.

const PLACES = ["Chat", "Shared UI"] as const;
const STATES = ["Invited", "Going", "Maybe", "Declined"] as const;
const RSVPS: WorkshopRsvp[] = ["none", "going", "maybe", "declined"];
type Place = (typeof PLACES)[number];

export function WorkshopCardPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [rsvp, setRsvp] = useState<WorkshopRsvp>("none");
  const [announce, setAnnounce] = useState("");

  const card = (
    <WorkshopCard
      type="Postmortem"
      status="Confirmed"
      title="Incident retro: INC-2231"
      description="Walk the timeline, agree the fix, assign follow-ups."
      date="Oct 7, 2026"
      time="10:00"
      duration="45 min"
      place="War room / video"
      attendees={["ON", "SE", "SR"]}
      attendingCount={4}
      rsvp={rsvp}
      onRsvp={(r) => { setRsvp(r); setAnnounce(r === "going" ? "You joined the event." : r === "maybe" ? "Marked as maybe." : r === "declined" ? "You declined." : "Answer cleared."); }}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: STATES[RSVPS.indexOf(rsvp)], onChange: (v) => setRsvp(RSVPS[STATES.indexOf(v as (typeof STATES)[number])]) }}
    >
      {place === "Chat" ? (
        <AgentTurn>
          <p className="text-sm leading-5">I scheduled the retro for INC-2231. Tell me if you can make it.</p>
          {card}
        </AgentTurn>
      ) : card}
    </LiveStage>
  );
}
