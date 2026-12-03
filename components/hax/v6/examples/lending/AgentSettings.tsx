"use client";
import { Lock, ShieldCheck } from "@/components/hax/v6/ds/icons";
import { AuthorityGradient, type AuthorityArea, type AuthorityLevel } from "../../authority-gradient/AuthorityGradient";
import { AGENTS, NEVER } from "./model";
import { Card, Pattern } from "./shared";

// The agents' settings: how much each agent may do on its own, set per area of work to match its
// risk (Authority Gradient), and what none of them may ever do (Presence Boundary). Changing a level
// changes what happens on the application pages: the intake agent's document requests and appraisal
// orders, and who sends the letters after a decision.

export function AgentSettings({ areas, setLevel, updated }: { areas: AuthorityArea[]; setLevel: (id: string, l: AuthorityLevel) => void; updated: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold leading-8">Agent settings</h1>
        <p className="text-sm leading-5 text-muted-foreground">How much each underwriting agent may do on its own. Changes apply to the next thing it does.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <Pattern id="authority-gradient">
          <Card title="Autonomy by area">
            <AuthorityGradient areas={areas} onLevelChange={setLevel}
              note="Suggest: it recommends, you act. Ask first: it waits for your OK. Act + review: it acts and shows you what it did. Act alone: it acts and logs it. Try setting document requests to Act alone, then open L-2211."
              updated={updated} />
          </Card>
        </Pattern>

        <Pattern id="presence-boundary">
          <Card title="What the agents can see and never do">
            <ul className="flex flex-col gap-2 text-sm leading-5">
              {AGENTS.map((a) => (
                <li key={a.id} className="flex items-start gap-2"><ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" /><span><span className="font-medium">{a.name}:</span> <span className="text-muted-foreground">{a.job}</span></span></li>
              ))}
            </ul>
            <div className="flex flex-col gap-1.5 border-t pt-3 text-sm leading-5">
              {NEVER.map((x) => <p key={x} className="flex items-start gap-2 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" />Never: {x.charAt(0).toLowerCase() + x.slice(1)}</p>)}
            </div>
          </Card>
        </Pattern>
      </div>
    </div>
  );
}
