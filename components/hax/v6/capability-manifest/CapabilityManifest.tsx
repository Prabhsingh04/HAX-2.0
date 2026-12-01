"use client";
import { useId, type ReactNode } from "react";
import { Check, CircleAlert, Clock, Lock } from "@/components/hax/v6/ds/icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Capability Manifest (shadcn/ui): what an agent can do before anyone relies on it. Each capability
// is available, waiting for approval or restricted; conditions such as a rate limit and the live
// connection state qualify them. Approving a waiting capability updates the manifest.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/capability-manifest/0-*): the
// agent name and version, connection status, the three counts, the capability list, the rate-limit
// alert and the session. CapabilitySummary is the compact form the agent replies with in a
// conversation, with "View full manifest".

export type CapabilityStatus = "enabled" | "pending" | "disabled";
export type Capability = { id: string; name: string; note: string; status: CapabilityStatus };
export type ManifestAlert = { title: string; text: string };

export type CapabilityManifestProps = {
  agent: string;
  version: string;
  /** "Capability handshake initiated · Ready for interaction". */
  subtitle: string;
  capabilities: Capability[];
  alert?: ManifestAlert;
  session: string;
  /** Approve a capability that is waiting. */
  onApprove?: (id: string) => void;
  /** Extra content under the list, e.g. connection details. */
  children?: ReactNode;
  className?: string;
};

export function counts(caps: Capability[]) {
  return { enabled: caps.filter((c) => c.status === "enabled").length, pending: caps.filter((c) => c.status === "pending").length, disabled: caps.filter((c) => c.status === "disabled").length };
}

export function ConnectionStatus() {
  return <span className="flex items-center gap-1.5 text-xs leading-4 text-success"><span aria-hidden className="size-1.5 rounded-full bg-success" />Connected</span>;
}

const ICON = { enabled: <Check aria-hidden className="size-4 text-success" />, pending: <Clock aria-hidden className="size-4 text-warning" />, disabled: <Lock aria-hidden className="size-4 text-muted-foreground" /> };
const LABEL = { enabled: "Available", pending: "Needs approval", disabled: "Restricted" };

export function CapabilityManifest({ agent, version, subtitle, capabilities, alert, session, onApprove, children, className }: CapabilityManifestProps) {
  const id = useId();
  const n = counts(capabilities);
  return (
    <section data-pattern="capability-manifest" aria-labelledby={id} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 id={id} className="text-base font-semibold leading-6">Agent: {agent}</h3>
            <Badge variant="secondary">{version}</Badge>
          </div>
          <ConnectionStatus />
        </div>
        <p className="text-xs leading-4 text-muted-foreground">{subtitle}</p>
      </div>

      <ul aria-label="Capability summary" className="flex flex-wrap gap-x-4 gap-y-1 text-sm leading-5 text-muted-foreground">
        <li><strong className="font-semibold text-foreground">{n.enabled}</strong> available</li>
        <li><strong className="font-semibold text-foreground">{n.pending}</strong> needs approval</li>
        <li><strong className="font-semibold text-foreground">{n.disabled}</strong> restricted</li>
      </ul>

      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Capabilities</h4>
        <ul className="flex flex-col divide-y rounded-lg border">
          {capabilities.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-3 py-2.5">
              {ICON[c.status]}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium leading-5">{c.name}</span>
                <span className="text-xs leading-4 text-muted-foreground">{c.note}</span>
              </span>
              <span className="sr-only">{LABEL[c.status]}</span>
              {c.status === "pending" && onApprove && <Button type="button" size="sm" variant="outline" onClick={() => onApprove(c.id)}>Approve</Button>}
            </li>
          ))}
        </ul>
      </div>

      {alert && (
        <Alert>
          <CircleAlert aria-hidden />
          <AlertTitle>{alert.title}</AlertTitle>
          <AlertDescription>{alert.text}</AlertDescription>
        </Alert>
      )}
      {children}
      <p className="text-xs leading-4 text-muted-foreground">Session: {session}</p>
    </section>
  );
}

// the compact form in a conversation
export type CapabilitySummaryProps = {
  agent: string;
  capabilities: Capability[];
  alert?: ManifestAlert;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  className?: string;
};

export function CapabilitySummary({ agent, capabilities, alert, expanded, onExpandedChange, className }: CapabilitySummaryProps) {
  const id = useId();
  const n = counts(capabilities);
  return (
    <section data-pattern="capability-manifest" aria-label={`${agent} capability summary`} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold leading-5">Capabilities for this session</h3>
        <ConnectionStatus />
      </div>
      <p className="text-xs leading-4 text-muted-foreground">{n.enabled} available · {n.pending} needs approval · {n.disabled} restricted</p>
      <ul aria-label="Available capabilities" className="flex flex-col gap-1">
        {capabilities.filter((c) => c.status === "enabled").map((c) => (
          <li key={c.id} className="flex items-center gap-2 text-sm leading-5"><Check aria-hidden className="size-4 text-success" />{c.name}</li>
        ))}
      </ul>
      <div className="flex flex-col gap-1 text-sm leading-5">
        {capabilities.filter((c) => c.status !== "enabled").map((c) => (
          <p key={c.id}><span className="font-medium">{c.name}:</span> <span className="text-muted-foreground">{c.note}</span></p>
        ))}
        {alert && <p><span className="font-medium">{alert.title}:</span> <span className="text-muted-foreground">{alert.text}</span></p>}
      </div>
      {expanded && (
        <ul id={id} aria-label="Full manifest" className="flex flex-col divide-y rounded-lg border">
          {capabilities.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-3 py-2">
              {ICON[c.status]}
              <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm leading-5">{c.name}</span><span className="text-xs leading-4 text-muted-foreground">{c.note}</span></span>
              <span className="text-xs leading-4 text-muted-foreground">{LABEL[c.status]}</span>
            </li>
          ))}
        </ul>
      )}
      <div>
        <Button type="button" size="sm" variant="outline" aria-expanded={expanded} aria-controls={expanded ? id : undefined} onClick={() => onExpandedChange(!expanded)}>{expanded ? "Hide full manifest" : "View full manifest"}</Button>
      </div>
    </section>
  );
}
