import { componentMd } from "@/components/hax/v7/componentsMd";
import { originOf, textResponse } from "@/components/hax/v7/llms";

// One HAX component as Markdown for AI agents: /v7/components/<name>.md (components/hax/v6/componentsMd.ts).
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const md = file.endsWith(".md") ? componentMd(file.slice(0, -3), originOf(req)) : null;
  return md ? textResponse(md) : new Response("Component not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}
