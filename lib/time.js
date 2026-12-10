import { CardError } from "./cache.js";

export function parseTz(q) {
  const tz = String(q.tz || process.env.DEFAULT_TZ || "UTC");
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    throw new CardError("that time zone isn't recognised, try tz=Europe/London", { cache: 3600 });
  }
}

/** Wall-clock fields for an instant in a time zone. */
export function zoned(ms, tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric", weekday: "long", timeZoneName: "shortOffset" })
      .formatToParts(new Date(ms))
      .map((p) => [p.type, p.value]),
  );
  return {
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: parts.weekday,
    offset: parts.timeZoneName === "GMT" ? "UTC" : parts.timeZoneName.replace("GMT", "UTC"),
  };
}

/** Commits per hour of the day, 0 to 23, in a time zone. */
export function hourCounts(times, tz) {
  const hourOf = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "numeric" });
  const counts = Array(24).fill(0);
  for (const ms of times) counts[Number(hourOf.format(ms)) % 24]++;
  return counts;
}

export const hour12 = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

/** "Asia/Kolkata" reads as "Kolkata". */
export const placeName = (tz) => tz.split("/").pop().replace(/_/g, " ");

/** "3h ago" for a past instant. */
export function ago(ms) {
  const mins = Math.max(1, Math.round((Date.now() - ms) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return days < 365 ? `${Math.round(days / 30)}mo ago` : `${Math.floor(days / 365)}y ago`;
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Commits per weekday and hour in a time zone: seven rows, Monday first, of 24. */
export function weekGrid(times, tz) {
  const format = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "numeric", weekday: "long" });
  const grid = WEEKDAYS.map(() => Array(24).fill(0));
  for (const ms of times) {
    const parts = Object.fromEntries(format.formatToParts(ms).map((p) => [p.type, p.value]));
    const day = WEEKDAYS.indexOf(parts.weekday);
    if (day >= 0) grid[day][Number(parts.hour) % 24]++;
  }
  return grid;
}
