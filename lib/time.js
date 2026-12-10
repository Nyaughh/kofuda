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
