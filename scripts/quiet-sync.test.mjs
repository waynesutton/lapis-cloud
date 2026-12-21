// Exercise the exact Heap queries shipped to the device without touching a backup.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const prompt = readFileSync(new URL("../device/sync_prompt.md", import.meta.url), "utf8");
const queries = [...prompt.matchAll(/```sql\n([\s\S]+?)\n```/g)].map((match) => match[1]);
assert.equal(queries.length, 2);

for (const [index, table] of ["sessions", "messages"].entries()) {
  test(`${table} skip internal jobs and keep ordinary chats and unrelated tasks`, (t) => {
    const db = new DatabaseSync(":memory:");
    t.after(() => db.close());
    db.exec(`
      CREATE TABLE pi_visible_sessions(session_id TEXT, title TEXT, cwd TEXT, archived INTEGER, created_at INTEGER, updated_at INTEGER);
      CREATE TABLE pi_visible_messages(id TEXT, session_id TEXT, seq INTEGER, role TEXT, text TEXT, created_at INTEGER);
    `);
    const session = db.prepare("INSERT INTO pi_visible_sessions VALUES (?, ?, '', 0, 1, 2)");
    const message = db.prepare("INSERT INTO pi_visible_messages VALUES (?, ?, 1, ?, ?, 2)");
    for (const [id, title, text] of [
      ["a", "Scheduled: Lapis Convex Sync"],
      ["b", "Scheduled: Lapis Sync inbox"],
      ["c", "Lapis Convex Sync (internal)"],
      ["d", null, "[[LAPIS_SYNC_INTERNAL]]\nRun the check"],
      ["e", "Scheduled: Morning brief"],
      ["f", null, "New chat"],
      ["g", "How to use Lapis Sync inbox", "Question about sync"],
    ]) {
      session.run(id, title);
      message.run(id, id, text ? "user" : "assistant", text ?? "Result");
    }
    const query = db.prepare(queries[index]);
    const ids = (after_ts, after_id) => query.all({ since: 0, after_ts, after_id }).map((row) => row.id);
    assert.deepEqual(ids(0, ""), ["e", "f", "g"]);
    assert.deepEqual(ids(2, "e"), ["f", "g"]);
  });
}
