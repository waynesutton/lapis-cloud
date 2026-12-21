// Scheduled task times as structured data. The Lapis stores a schedule as
// plain English ("every Monday at 09:00"), so the site builds that text from
// a form and reads it back for the calendar. Text the parser can't read
// stays as it is and is edited as free text.

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type Sched =
  | { kind: "interval"; minutes: number }
  /** days: 0 is Monday, 6 is Sunday. time: 24 hour "HH:MM". */
  | { kind: "days"; days: number[]; time: string }
  /** date: "YYYY-MM-DD". */
  | { kind: "once"; date: string; time: string };

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4];

const pad = (n: number) => String(n).padStart(2, "0");
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** "2:00 AM", "09:00", "5pm", "noon" to "HH:MM". */
export function parseTime(text: string): string | null {
  const t = text.trim().toLowerCase();
  if (t === "noon") return "12:00";
  if (t === "midnight") return "00:00";
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?$/.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  const ap = m[3]?.replace(/\./g, "");
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
  }
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

export function parseSchedule(text: string): Sched | null {
  const s = text.trim().toLowerCase().replace(/\s+/g, " ").replace(/\.$/, "");
  let m = /^every (\d+)? ?(minute|min|hour|hr)s?$/.exec(s);
  if (m) {
    const n = Number(m[1] ?? 1);
    const minutes = m[2].startsWith("h") ? n * 60 : n;
    return minutes > 0 && minutes <= 24 * 60 ? { kind: "interval", minutes } : null;
  }
  if (s === "hourly") return { kind: "interval", minutes: 60 };

  m = /^(?:once )?on (\d{4}-\d{2}-\d{2}) at (.+)$/.exec(s);
  if (m) {
    const time = parseTime(m[2]);
    return time && !Number.isNaN(Date.parse(m[1])) ? { kind: "once", date: m[1], time } : null;
  }

  m = /^(?:every |each )?(.+?) at (.+)$/.exec(s);
  if (!m) return null;
  const time = parseTime(m[2]);
  if (!time) return null;
  const what = m[1].trim();
  if (what === "day" || what === "daily") return { kind: "days", days: ALL, time };
  if (what === "weekday" || what === "weekdays") return { kind: "days", days: WEEKDAYS, time };
  if (what === "weekend" || what === "weekends") return { kind: "days", days: [5, 6], time };
  const days: number[] = [];
  for (const part of what.split(/,| and |&/).map((p) => p.trim()).filter(Boolean)) {
    const i = DAY_NAMES.findIndex((d) => {
      const name = d.toLowerCase();
      return part === name || part === name + "s" || (part.length >= 3 && name.startsWith(part.replace(/\.$/, "")));
    });
    if (i < 0) return null;
    if (!days.includes(i)) days.push(i);
  }
  return days.length ? { kind: "days", days: days.sort((a, b) => a - b), time } : null;
}

/** The plain English the Lapis gets. Matches the formats in device_prompt.md. */
export function buildSchedule(s: Sched): string {
  if (s.kind === "interval") {
    if (s.minutes === 60) return "every hour";
    return s.minutes % 60 === 0 ? `every ${s.minutes / 60} hours` : `every ${s.minutes} minutes`;
  }
  if (s.kind === "once") return s.date ? `once on ${s.date} at ${s.time}` : "";
  if (!s.days.length) return "";
  if (same(s.days, ALL)) return `every day at ${s.time}`;
  if (same(s.days, WEEKDAYS)) return `every weekday at ${s.time}`;
  const names = s.days.map((d) => DAY_NAMES[d]);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `every ${list} at ${s.time}`;
}

/** "09:00" to "9:00 AM". */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
}

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Monday is 0. */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/** The time this schedule runs on that calendar day, if it does. Intervals run all day and return null. */
export function runTimeOn(s: Sched, day: Date): string | null {
  if (s.kind === "days") return s.days.includes(weekdayIndex(day)) ? s.time : null;
  if (s.kind === "once") return s.date === dateKey(day) ? s.time : null;
  return null;
}

/** The next few runs after `from`, as wall-clock dates. */
export function nextRuns(s: Sched, from: Date, count: number): Date[] {
  const out: Date[] = [];
  if (s.kind === "interval") {
    const step = s.minutes * 60_000;
    let t = Math.ceil((from.getTime() + 1) / step) * step;
    for (let i = 0; i < count; i++, t += step) out.push(new Date(t));
    return out;
  }
  const day = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let i = 0; i < 370 && out.length < count; i++) {
    const time = runTimeOn(s, day);
    if (time) {
      const [h, m] = time.split(":").map(Number);
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
      if (at > from) out.push(at);
    }
    day.setDate(day.getDate() + 1);
  }
  return out;
}

export function formatRun(d: Date, now: Date): string {
  const key = dateKey(d);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const dayText =
    key === dateKey(now)
      ? "Today"
      : key === dateKey(tomorrow)
        ? "Tomorrow"
        : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  return `${dayText}, ${formatTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`)}`;
}
