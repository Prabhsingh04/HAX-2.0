import { StudioWorkspace } from "@/components/hax/v7/vendor/components/v2/StudioWorkspace";

export function StudioPatternFlow({ pagedIds }: { pagedIds?: string[] }) {
  return <StudioWorkspace pagedIds={pagedIds} />;
}
