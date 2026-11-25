import { llmsFullTxt, originOf, textResponse } from "@/components/hax/v6/llms";

// /llms-full.txt: every HAX pattern page in one file (components/hax/v6/llms.ts).
export function GET(req: Request) {
  return textResponse(llmsFullTxt(originOf(req)));
}
