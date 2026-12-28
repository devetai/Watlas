// Commands for authors. The rules live next to this file and are the same as on the site.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkLinks, compareDirectories, createDraft, lintDirectory, outline, parseArguments } from "./authoring.ts";

process.on("uncaughtException", error => { console.error(error.message); process.exit(1); });
const root = fileURLToPath(new URL("../", import.meta.url));
const [command = "", ...rest] = process.argv.slice(2);
const known: Record<string, [string[], number]> = {
  new: [["content", "topic"], 3], lint: [["content"], 0], outline: [["content"], 1], links: [["content"], 1], compare: [["content", "base"], 0],
};
const { options, values: [id, domain, title] } = parseArguments(rest, ...(known[command] ?? [[], 0]));
const content = resolve(options.get("content") ?? join(root, "content"));

switch (command) {
  case "new":
    if (!id || !domain || !title) throw new Error('Usage: pnpm content:new <id> <domain> "<title>" --topic=<topic>');
    console.log(createDraft(content, { id, domain, title, topic: options.get("topic") ?? "" }));
    break;
  case "lint": lintDirectory(content, JSON.parse(readFileSync(join(root, "validator/exceptions.json"), "utf8"))); break;
  case "outline":
    if (!id) throw new Error("Usage: pnpm content:outline <id>");
    console.log(outline(content, id));
    break;
  case "links": await checkLinks(content, id); break;
  case "compare": {
    const base = options.get("base");
    if (!base) throw new Error("Usage: pnpm content:compare --base=<content directory of the earlier version>");
    compareDirectories(resolve(base), content);
    break;
  }
  default: throw new Error("Expected new, lint, outline, links or compare");
}
