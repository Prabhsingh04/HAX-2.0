"use client";
import { useId, type ReactNode } from "react";
import { CalendarDays, Check, Clock, MapPin, Users } from "@/components/hax/v7/ds/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Workshop Card (shadcn/ui): a scheduled session the agent coordinates for a group. One card shows
// the session type and its status, the title and purpose, the date, time and duration, the place,
// who is attending, and the three answers: Decline, Maybe or Join Event. The attendee count and
// the status line follow the person's answer.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/workshop-card/0-*): type badge
// and status, title and description, the four detail rows, then the buttons.

export type WorkshopRsvp = "none" | "going" | "maybe" | "declined";

export type WorkshopCardProps = {
  type: string;
  status: string;
  title: string;
  description: string;
  date: string;
  time: string;
  duration: string;
  place: string;
  /** Initials of the people already attending. */
  attendees: string[];
  /** The total attending before the person answers. */
  attendingCount: number;
  rsvp: WorkshopRsvp;
  onRsvp: (rsvp: WorkshopRsvp) => void;
  className?: string;
};

export function WorkshopCard({ type, status, title, description, date, time, duration, place, attendees, attendingCount, rsvp, onRsvp, className }: WorkshopCardProps) {
  const titleId = useId();
  const total = attendingCount + (rsvp === "going" ? 1 : 0);
  const shown = rsvp === "going" ? ["You", ...attendees] : attendees;
  const extra = total - shown.slice(0, 3).length;
  const line: Record<WorkshopRsvp, string> = {
    none: "Waiting for your answer.",
    going: `You're going. ${total} attending.`,
    maybe: "Marked as maybe. The group sees you as undecided.",
    declined: "You declined. The group sees you won't attend.",
  };
  const choose = (next: Exclude<WorkshopRsvp, "none">) => onRsvp(rsvp === next ? "none" : next);

  const row = (icon: ReactNode, children: ReactNode) => (
    <div className="flex items-center gap-3 text-sm leading-5"><span aria-hidden className="text-muted-foreground [&_svg]:size-4">{icon}</span>{children}</div>
  );

  return (
    <article data-pattern="workshop-card" aria-labelledby={titleId} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <Badge variant="secondary">{type}</Badge>
        <span className="text-xs font-medium leading-4 text-success">{status}</span>
      </div>
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="text-base font-semibold leading-6">{title}</h3>
        <p className="text-sm leading-5 text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-col gap-2">
        {row(<CalendarDays />, <span>{date}</span>)}
        {row(<Clock />, <span>{time} <span className="text-muted-foreground">· {duration}</span></span>)}
        {row(<MapPin />, <span>{place}</span>)}
        {row(<Users />, (
          <span className="flex items-center gap-2">
            <span>{total} attendees{rsvp === "maybe" ? <span className="text-muted-foreground"> · 1 maybe</span> : null}</span>
            <span aria-hidden className="flex -space-x-1.5">
              {shown.slice(0, 3).map((a) => <Avatar key={a} className="size-7 border-2 border-card"><AvatarFallback className="text-xs font-medium">{a === "You" ? "YO" : a}</AvatarFallback></Avatar>)}
              {extra > 0 && <span className="flex size-7 items-center justify-center rounded-full border-2 border-card bg-muted text-xs font-medium">+{extra}</span>}
            </span>
          </span>
        ))}
      </div>
      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", rsvp === "going" ? "text-success" : "text-muted-foreground")}>
        {rsvp === "going" && <Check aria-hidden className="size-3.5" />}
        {line[rsvp]}
      </p>
      <div role="group" aria-label="Your answer" className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" aria-pressed={rsvp === "declined"} className="aria-pressed:border-foreground aria-pressed:bg-accent" onClick={() => choose("declined")}>Decline</Button>
        <Button type="button" size="sm" variant="outline" aria-pressed={rsvp === "maybe"} className="aria-pressed:border-foreground aria-pressed:bg-accent" onClick={() => choose("maybe")}>Maybe</Button>
        <Button type="button" size="sm" aria-pressed={rsvp === "going"} onClick={() => choose("going")}>Join Event</Button>
      </div>
    </article>
  );
}
