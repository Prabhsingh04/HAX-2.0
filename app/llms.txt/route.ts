import { llmsTxt, originOf, textResponse } from "@/components/hax/v6/llms";

// /llms.txt for AI agents (components/hax/v6/llms.ts), with links on the host that served it.
export function GET(req: Request) {
  return textResponse(llmsTxt(originOf(req)));
}
