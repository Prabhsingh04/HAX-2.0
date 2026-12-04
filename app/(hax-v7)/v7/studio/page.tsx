import type { Metadata } from "next";
import "@/components/hax/v7/vendor/app/v2.css";
import "@/components/hax/v7/studio.css";
import { SiteShell } from "@/components/hax/v7/SiteShell";
import { StudioPatternFlow } from "@/components/hax/v7/vendor/components/v2/StudioPatternFlow";
import { DATA } from "@/components/hax/v7/patterns/data";

export const metadata: Metadata = {
  title: "Studio · HAX v7",
  description: "Describe a situation, find the HAX pattern that fits, shape it on a canvas and export the interaction design.",
};

// Srishti's Studio (her v2 site, /v2/studio) under v6's nav and footer. Her v2.css is scoped to
// .v2; studio.css maps its tokens onto v6's look. The canvas links to a pattern's v6 page when
// one exists (pagedIds), otherwise to the patterns list.
export default function Page() {
  const pagedIds = DATA.patterns.filter((p) => p.page).map((p) => p.id);
  return (
    <SiteShell footer={false}>
      <div className="v2 hax-v6-studio">
        <main className="v2-studio">
          <StudioPatternFlow pagedIds={pagedIds} />
        </main>
      </div>
    </SiteShell>
  );
}
