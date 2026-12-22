// Zips, file labels and the restore message are built in the browser, so check them here.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import { createServer } from "vite";

// lapisChat.ts reads the deployment address at load time.
process.env.VITE_CONVEX_URL = "https://example.convex.cloud";
const vite = await createServer({ appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const { ZipWriter, crc32 } = await vite.ssrLoadModule("/src/lib/zip.ts");
const files = await vite.ssrLoadModule("/src/lib/files.ts");
const { restoreFolderMessage } = await vite.ssrLoadModule("/src/lib/lapisChat.ts");

test("a zip opens with a standard unzip tool and keeps every byte", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lapis-zip-"));
  try {
    const every = Uint8Array.from({ length: 70_000 }, (_, i) => (i * 7) % 256);
    const wanted = { "studio/notes.md": new TextEncoder().encode("# Hi ✓\n"), "studio/empty.txt": new Uint8Array(), "studio/a/b/raw.bin": every, "studio/café menu.txt": every.slice(0, 5) };
    const zip = new ZipWriter();
    for (const [path, bytes] of Object.entries(wanted)) zip.add(path, bytes, Date.UTC(2026, 11, 22, 8));
    writeFileSync(join(dir, "t.zip"), new Uint8Array(await zip.finish().arrayBuffer()));
    const script = "import sys,zipfile,json,base64;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps({i.filename:[base64.b64encode(z.read(i)).decode(),i.date_time[0]] for i in z.infolist()}))";
    const read = JSON.parse(execFileSync("python3", ["-I", "-c", script, join(dir, "t.zip")], { encoding: "utf8" }));
    assert.deepEqual(Object.keys(read).sort(), Object.keys(wanted).sort());
    for (const [path, bytes] of Object.entries(wanted)) {
      assert.deepEqual(new Uint8Array(Buffer.from(read[path][0], "base64")), new Uint8Array(bytes), path);
      assert.equal(read[path][1], 2026);
    }
    assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("folders show their chat title, not an id", () => {
  assert.equal(files.folderName("workspace-10a81f7e12d34867988918d16fe3e5b3", "Clock app"), "Clock app");
  assert.equal(files.folderName("workspace-10a81f7e12d34867988918d16fe3e5b3", null), "Folder 10a81f7e");
  assert.equal(files.folderName("studio"), "studio");
  assert.equal(files.folderName("(none)"), "Settings snapshots");
  assert.equal(files.innerDir("workspace-1/a/b/c.md", "workspace-1"), "a/b");
  assert.equal(files.innerDir("workspace-1/c.md", "workspace-1"), "");
  assert.equal(files.fileSlug("ElevenLabs voice chat on device: PRD + build guide"), "elevenlabs-voice-chat-on-device-prd-build-guide");
  assert.equal(files.fileSlug("///"), "lapis-files");
});

test("labels and previews match what the file is", () => {
  assert.equal(files.fileInfo("a.md", "text/markdown").label, "Markdown");
  assert.equal(files.fileInfo("a.PNG", "image/png").label, "PNG image");
  assert.equal(files.fileInfo("LICENSE", "text/plain").label, "Text");
  assert.equal(files.fileInfo("libssl.so.3", "application/octet-stream").ext, "");
  assert.equal(files.previewAs("a.md", "text/markdown", 10), "markdown");
  assert.equal(files.previewAs("page.html", "text/html", 10), "text");
  assert.equal(files.previewAs("a.png", "image/png", 10), "image");
  assert.equal(files.previewAs("a.zip", "application/zip", 10), null);
  assert.equal(files.previewAs("huge.txt", "text/plain", 5e6), null);
});

test("an SVG never gets an address that could run its scripts as this site", async () => {
  const svg = new Blob(["<svg onload='alert(1)'/>"]);
  assert.match(await files.mediaUrl(svg, "a.svg", "image/svg+xml"), /^data:image\/svg/);
  assert.match(await files.mediaUrl(svg, "a.svg", undefined), /^data:image\/svg/);
});

test("the restore command is one line, never overwrites, and refuses unsafe names", () => {
  const message = restoreFolderMessage("workspace-1a2b", "lapis-one");
  const command = message.split("```sh\n")[1].split("\n```")[0];
  assert.ok(!command.includes("\n"));
  assert.match(command, /restore\.py --files --workspace workspace-1a2b --device lapis-one < \/dev\/null$/);
  assert.ok(!command.includes("--yes"));
  assert.equal(restoreFolderMessage("workspace-1; rm -rf ~", "lapis-one"), null);
  assert.equal(restoreFolderMessage("workspace-1", "$(id)"), null);
  assert.match(readFileSync("device/restore.py", "utf8"), /add_argument\("--workspace"/);
});
