import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DAY_SHORT, dateKey, formatTime, weekdayIndex } from "../lib/taskSchedule";

const pad = (n: number) => String(n).padStart(2, "0");

/** The six weeks shown for a month, starting on Monday. */
function monthCells(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - weekdayIndex(first));
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/**
 * A month grid. `size="sm"` is the date picker; `size="lg"` is the schedule
 * view, where `renderDay` fills each cell.
 */
export function MonthCalendar({
  month,
  onMonthChange,
  selected,
  onSelect,
  renderDay,
  dayLabel,
  minDate,
  size = "sm",
}: {
  /** Any date inside the month to show. */
  month: Date;
  onMonthChange: (d: Date) => void;
  selected?: string | null;
  onSelect: (key: string, date: Date) => void;
  renderDay?: (date: Date) => ReactNode;
  /** Extra words for the screen reader label of a day, such as "2 tasks". */
  dayLabel?: (date: Date) => string;
  minDate?: string;
  size?: "sm" | "lg";
}) {
  const today = dateKey(new Date());
  const cells = monthCells(month.getFullYear(), month.getMonth());
  const title = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const shift = (n: number) => onMonthChange(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <div className={`cal cal-${size}`}>
      <div className="cal-head">
        <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month" data-tip="Previous month">
          <ChevronLeft size={16} />
        </button>
        <div className="cal-title" aria-live="polite">
          {title}
        </div>
        <button type="button" className="btn sm" onClick={() => onMonthChange(new Date())}>
          Today
        </button>
        <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Next month" data-tip="Next month">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="cal-grid" role="grid" aria-label={title}>
        {DAY_SHORT.map((d) => (
          <div key={d} className="cal-dow" role="columnheader">
            {d}
          </div>
        ))}
        {cells.map((d) => {
          const key = dateKey(d);
          const outside = d.getMonth() !== month.getMonth();
          const disabled = !!minDate && key < minDate;
          const extra = dayLabel?.(d);
          return (
            <button
              type="button"
              key={key}
              role="gridcell"
              className="cal-day"
              data-outside={outside}
              data-today={key === today}
              aria-selected={key === selected}
              aria-label={d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) + (extra ? `, ${extra}` : "")}
              disabled={disabled}
              onClick={() => onSelect(key, d)}
            >
              <span className="cal-num">{d.getDate()}</span>
              {renderDay?.(d)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const QUICK = ["08:00", "09:00", "12:00", "17:00", "20:00"];

/** Hour, minute and AM/PM. Value is 24 hour "HH:MM". */
export function TimePicker({ value, onChange, idPrefix }: { value: string; onChange: (v: string) => void; idPrefix: string }) {
  const [h24, min] = value.split(":").map(Number);
  const pm = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const set = (hour12: number, minute: number, isPm: boolean) => onChange(`${pad((hour12 % 12) + (isPm ? 12 : 0))}:${pad(minute)}`);
  const minutes = Array.from({ length: 12 }, (_, i) => i * 5);
  if (!minutes.includes(min)) minutes.push(min);
  return (
    <div className="timepick">
      <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
        <label className="sr-only" htmlFor={`${idPrefix}-h`}>
          Hour
        </label>
        <select id={`${idPrefix}-h`} className="select time-part" value={h12} onChange={(e) => set(Number(e.target.value), min, pm)}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <span aria-hidden="true">:</span>
        <label className="sr-only" htmlFor={`${idPrefix}-m`}>
          Minute
        </label>
        <select id={`${idPrefix}-m`} className="select time-part" value={min} onChange={(e) => set(h12, Number(e.target.value), pm)}>
          {minutes
            .sort((a, b) => a - b)
            .map((m) => (
              <option key={m} value={m}>
                {pad(m)}
              </option>
            ))}
        </select>
        <div className="seg" role="group" aria-label="AM or PM">
          <button type="button" aria-pressed={!pm} onClick={() => set(h12, min, false)}>
            AM
          </button>
          <button type="button" aria-pressed={pm} onClick={() => set(h12, min, true)}>
            PM
          </button>
        </div>
      </div>
      <div className="chips" role="group" aria-label="Common times">
        {QUICK.map((q) => (
          <button type="button" key={q} className="chip" aria-pressed={q === value} onClick={() => onChange(q)}>
            {formatTime(q)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A calendar for the date and a time picker beside it. */
export function DateTimePicker({
  date,
  time,
  onDate,
  onTime,
  idPrefix,
}: {
  date: string;
  time: string;
  onDate: (d: string) => void;
  onTime: (t: string) => void;
  idPrefix: string;
}) {
  const [month, setMonth] = useState(() => (date ? new Date(`${date}T00:00`) : new Date()));
  return (
    <div className="dtp">
      <MonthCalendar month={month} onMonthChange={setMonth} selected={date || null} onSelect={(key) => onDate(key)} minDate={dateKey(new Date())} />
      <div className="dtp-time">
        <div className="field-label">Time</div>
        <TimePicker value={time} onChange={onTime} idPrefix={idPrefix} />
        <p className="small muted" style={{ margin: "10px 0 0" }}>
          {date
            ? `${new Date(`${date}T00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${formatTime(time)}`
            : "Pick a day on the calendar."}
        </p>
      </div>
    </div>
  );
}
