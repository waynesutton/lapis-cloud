// Mirrors REDACTION_RULES in device/lapis_common.py. The Lapis filters chats before
// upload; this covers a Lapis with older scripts and chats stored before the filter.
// Change both files together, then run scripts/redact.test.mjs.
const WORDS =
  "api[_-]?keys?|apikeys?|secret[_-]?keys?|secrets?|client[_-]?secrets?|" +
  "access[_-]?tokens?|refresh[_-]?tokens?|auth[_-]?tokens?|id[_-]?tokens?|tokens?|" +
  "passwords?|passwd|private[_-]?keys?|access[_-]?keys?";

const TOKENS: RegExp[] = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|(?![\s\S]))/g,
  /\bsk-[A-Za-z0-9_-]{16,}/g,
  /\blps_[A-Za-z0-9_-]{8,}/g,
];
const BEARER = /\b(Bearer)\s+[A-Za-z0-9._~+/=-]{8,}/gi;
const PROVIDER_KEYS: RegExp[] = [
  /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
];
// Each captures (before)(quote)(value). Order matters: quoted, inline, then line start.
const ASSIGNMENTS: RegExp[] = [
  new RegExp(`((?:${WORDS})["']?\\s*(?::|=|:=|=>)\\s*)(["'\`])([^"'\`\\n]{4,})\\2`, "gi"),
  new RegExp(`((?:${WORDS})=)()((?=[^\\s&"'\`]*\\d)[^\\s&"'\`#,;]{6,})`, "gi"),
  new RegExp(`^([ \\t]*(?:export[ \\t]+)?[A-Za-z0-9_.-]*(?:${WORDS})\\s*[:=]\\s*)()((?=[^\\s"'\`]*\\d)[^\\s"'\`#,;]{8,})`, "gim"),
];
const MASK = "[REDACTED]";

/** Replace anything that looks like a key, token or password with [REDACTED]. */
export function redactSecrets(text: string): string {
  for (const rx of TOKENS) text = text.replace(rx, MASK);
  text = text.replace(BEARER, `$1 ${MASK}`);
  for (const rx of PROVIDER_KEYS) text = text.replace(rx, MASK);
  for (const rx of ASSIGNMENTS) {
    text = text.replace(rx, (all: string, before: string, quote: string, value: string) =>
      value === MASK || value.startsWith("$") || value.includes("process.env") ? all : before + quote + MASK + quote,
    );
  }
  return text;
}
