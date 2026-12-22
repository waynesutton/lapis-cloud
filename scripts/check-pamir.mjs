// Compare official content outside the app. Never execute or publish fetched text.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const base = "https://docs.pamir.ai";
const baseline = new URL("../docs/pamir.json", import.meta.url);
const official = new URL("../docs/cloud/official-docs.md", import.meta.url);
const hash = (s) => createHash("sha256").update(s.trim()).digest("hex");
async function load(file) {
  const response = await fetch(base + file, {
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok || new URL(response.url).origin !== base)
    throw Error("Check " + file);
  return response.text();
}

const [index, full] = await Promise.all([
  load("/llms.txt"),
  load("/llms-full.txt"),
]);
const pages = full.split(/^# .+? \(\/(.*?)\)\s*$/m);
const snapshot = { index: hash(index) };
for (let i = 1; i < pages.length; i += 2)
  snapshot["/" + pages[i]] = hash(pages[i + 1]);
const directory = [
  "# Official Pamir docs",
  "Pamir maintains the device and hardware references linked here. Lapis Cloud is an independent backup project.",
  "[Pamir home](https://docs.pamir.ai/) · [Markdown index](https://docs.pamir.ai/llms.txt) · [Full reference](https://docs.pamir.ai/llms-full.txt)",
];
for (const line of index.split("\n")) {
  const group = line.match(/^- \*\*([^*]+)\*\*/);
  const link = line.match(/^\s*- \[([^\]]+)\]\((\/[a-z0-9/-]+)\)/i);
  if (group) directory.push("## " + group[1]);
  if (link) directory.push("- [" + link[1] + "](" + base + link[2] + ")");
}
if (
  directory.length < 35 ||
  !snapshot["/hardware/window-protocol"] ||
  !snapshot["/hardware/screen"]
) {
  throw Error(
    "Pamir source format changed. Inspect both indexes before updating.",
  );
}
const markdown =
  directory
    .join("\n\n")
    .replaceAll("\n\n- ", "\n- ")
    .replace(/^(## .+)\n-/gm, "$1\n\n-") + "\n";
if (process.argv.includes("--accept")) {
  await writeFile(official, markdown);
  await writeFile(baseline, JSON.stringify(snapshot, null, 2) + "\n");
} else {
  const before = JSON.parse(await readFile(baseline, "utf8"));
  const changes = [
    ...new Set([...Object.keys(before), ...Object.keys(snapshot)]),
  ].filter((k) => before[k] !== snapshot[k]);
  if (markdown !== (await readFile(official, "utf8")))
    changes.push("official-docs.md");
  if (changes.length) {
    console.error("Review Pamir changes before accepting:", changes.join(", "));
    process.exitCode = 1;
  }
}
if (!process.exitCode)
  console.log(
    "Pamir index and",
    Object.keys(snapshot).length - 1,
    "source pages checked.",
  );
