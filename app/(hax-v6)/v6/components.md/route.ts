import { componentsIndexMd } from "@/components/hax/v6/componentsMd";
import { originOf, textResponse } from "@/components/hax/v6/llms";

// Every HAX component, as a Markdown index for AI agents (components/hax/v6/componentsMd.ts).
export function GET(req: Request) {
  return textResponse(componentsIndexMd(originOf(req)));
}
