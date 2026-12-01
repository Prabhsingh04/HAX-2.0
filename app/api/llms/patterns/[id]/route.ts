import { originOf, patternMd, textResponse } from "@/components/hax/v6/llms";

// One pattern page as Markdown, served at /v6/interaction-patterns/<id>.md (rewrite in next.config.ts).
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const md = patternMd(id.replace(/\.md$/, ""), originOf(req));
  return md ? textResponse(md) : new Response("Pattern not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}
