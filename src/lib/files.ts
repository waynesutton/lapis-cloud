import type { ConvexReactClient } from "convex/react";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { ZipWriter } from "./zip";

/** Matches NO_FOLDER in convex/files.ts. */
export const NO_FOLDER = "(none)";

/** A folder's real name is a long id, so show the chat it belongs to. */
export function folderName(workspace: string, title?: string | null): string {
  if (workspace === NO_FOLDER) return "Settings snapshots";
  if (title) return title;
  const id = /^workspace-([0-9a-f]{8})[0-9a-f]{8,}$/.exec(workspace);
  return id ? `Folder ${id[1]}` : workspace;
}

/** The path inside its project folder, without the file name. */
export function innerDir(path: string, workspace?: string): string {
  const inside = workspace && path.startsWith(workspace + "/") ? path.slice(workspace.length + 1) : path;
  return inside.split("/").slice(0, -1).join("/");
}

export type FileLook = "image" | "document" | "code" | "audio" | "video" | "other";
type Info = { ext: string; look: FileLook; label: string };

const LABELS: Record<string, [FileLook, string]> = {
  md: ["document", "Markdown"],
  txt: ["document", "Text"],
  pdf: ["document", "PDF"],
  csv: ["document", "CSV"],
  eml: ["document", "Email"],
  docx: ["document", "Word"],
  xlsx: ["document", "Excel"],
  py: ["code", "Python"],
  pyi: ["code", "Python types"],
  js: ["code", "JavaScript"],
  mjs: ["code", "JavaScript"],
  ts: ["code", "TypeScript"],
  tsx: ["code", "TypeScript"],
  json: ["code", "JSON"],
  html: ["code", "HTML"],
  css: ["code", "CSS"],
  sh: ["code", "Shell script"],
  toml: ["code", "TOML"],
  yml: ["code", "YAML"],
  yaml: ["code", "YAML"],
  rs: ["code", "Rust"],
  c: ["code", "C"],
  h: ["code", "C header"],
  zip: ["other", "Zip"],
  gz: ["other", "Archive"],
  so: ["other", "Library"],
  ttf: ["other", "Font"],
};

export function fileInfo(name: string, mime?: string): Info {
  const dot = name.lastIndexOf(".");
  // Longer endings are version numbers or whole names, not a type.
  const ext = dot > 0 && name.length - dot <= 6 ? name.slice(dot + 1).toLowerCase() : "";
  const group = mime?.split("/")[0];
  const known = LABELS[ext];
  if (known) return { ext, look: known[0], label: known[1] };
  if (group === "image") return { ext: ext || "img", look: "image", label: `${(ext || "").toUpperCase()} image`.trim() };
  if (group === "audio") return { ext: ext || "audio", look: "audio", label: `${ext.toUpperCase()} audio`.trim() };
  if (group === "video") return { ext: ext || "video", look: "video", label: `${ext.toUpperCase()} video`.trim() };
  if (group === "text") return { ext: /^[a-z]+$/.test(ext) ? ext : "txt", look: "code", label: "Text" };
  return { ext: /^[a-z]\w*$/.test(ext) ? ext : "", look: "other", label: "File" };
}

export type PreviewAs = "image" | "markdown" | "text" | "audio" | "video" | null;
const TEXT_LIMIT = 1024 * 1024;

export function previewAs(name: string, mime: string | undefined, size: number): PreviewAs {
  const { ext, look } = fileInfo(name, mime);
  if (look === "image" || look === "audio" || look === "video") return look;
  const readable = mime?.startsWith("text/") || /^application\/(json|javascript|xml|x-sh|toml|yaml)/.test(mime ?? "") || ext === "eml";
  if (!readable || size > TEXT_LIMIT) return null;
  return ext === "md" ? "markdown" : "text";
}

export async function fetchFile(convex: ConvexReactClient, fileId: Id<"files">, signal?: AbortSignal): Promise<Blob> {
  const url = await convex.query(api.files.downloadUrl, { fileId });
  if (!url) throw new Error("This file is missing from storage. It will upload again if you change it on the Lapis.");
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Couldn't read this file. Try again.");
  return await res.blob();
}

/**
 * An address an <img>, <audio> or <video> can use. Storage URLs work for
 * anyone, so they stay out of the page. An SVG can hold scripts that would run
 * as this site if its blob: address were opened in a tab; data: addresses can't.
 */
export async function mediaUrl(blob: Blob, name: string, mime?: string): Promise<string> {
  if (mime === "image/svg+xml" || name.toLowerCase().endsWith(".svg")) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(await blob.text());
  }
  return URL.createObjectURL(new Blob([blob], { type: mime }));
}

export const releaseUrl = (url: string) => {
  if (url.startsWith("blob:")) URL.revokeObjectURL(url);
};

/** Saves from memory. Browsers ignore a.download on another site's URL and open the file instead. */
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(new Blob([blob], { type: "application/octet-stream" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function fileSlug(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "lapis-files";
}

/** Past this the browser may run out of memory, so point people at restore.py. */
export const ZIP_LIMIT = 1024 * 1024 * 1024;

/** Downloads a folder, or a whole device when workspace is undefined, into one zip. */
export async function zipFiles(
  convex: ConvexReactClient,
  args: { deviceId: Id<"devices">; workspace?: string; root: string },
  onProgress: (files: number) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; files: number; missing: string[] }> {
  const zip = new ZipWriter();
  const missing: string[] = [];
  let files = 0;
  let bytes = 0;
  let cursor: string | null = null;
  for (;;) {
    signal.throwIfAborted();
    const page: { isDone: boolean; continueCursor: string; files: { path: string; size: number; capturedAt: number; url: string | null }[] } =
      await convex.query(api.files.zipPage, { deviceId: args.deviceId, workspace: args.workspace, cursor });
    bytes += page.files.reduce((n, f) => n + f.size, 0);
    if (bytes > ZIP_LIMIT) throw new Error("This is over 1 GB, too big for a zip in the browser. Download one folder at a time.");
    // Six at a time is what browsers allow per site anyway.
    for (let i = 0; i < page.files.length; i += 6) {
      const batch = page.files.slice(i, i + 6);
      const data = await Promise.all(
        batch.map(async (f) => {
          if (!f.url) return null;
          const res = await fetch(f.url, { signal });
          return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
        }),
      );
      batch.forEach((f, j) => {
        const body = data[j];
        if (!body || body.length !== f.size) return void missing.push(f.path);
        const inside = args.workspace && f.path.startsWith(args.workspace + "/") ? f.path.slice(args.workspace.length + 1) : f.path;
        zip.add(`${args.root}/${inside}`, body, f.capturedAt);
        files++;
      });
      onProgress(files + missing.length);
    }
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  return { blob: zip.finish(), files, missing };
}
