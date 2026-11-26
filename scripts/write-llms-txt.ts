// Writes llms.txt at the repo root: a copy of what the site serves at /llms.txt
// (components/hax/v6/llms.ts), for people reading the repo on GitHub. The site itself
// doesn't use this file. Rerun after a pattern sync:  npm run llms:txt
// Links use SITE (HAX's own domain); pass another origin to change it:  npm run llms:txt -- https://example.com
import { writeFileSync } from "node:fs";
import { llmsTxt } from "../components/hax/v6/llms";

const SITE = (process.argv[2] ?? "https://ioc-patterns.intelligaia.com").replace(/\/$/, "");
const out = new URL("../llms.txt", import.meta.url);
writeFileSync(out, llmsTxt(SITE));
console.log(`llms.txt written with links on ${SITE}`);
