import test from "node:test";
import assert from "node:assert/strict";
import { rank, streaks } from "../lib/github.js";
import { resolveTheme } from "../lib/themes.js";
import { esc, truncate } from "../lib/card.js";
import { hour12, hourCounts, placeName, zoned } from "../lib/time.js";
import { persona } from "../cards/hours.js";
import { clockCard } from "../cards/clock.js";
import { calendarCard } from "../cards/calendar.js";
import { mix } from "../lib/themes.js";

const days = (counts, start = "2026-01-01") =>
  counts.map((count, i) => {
    const d = new Date(`${start}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return { date: d.toISOString().slice(0, 10), count };
  });

test("current streak counts back from today", () => {
  const { current, longest } = streaks(days([1, 0, 2, 3, 1]));
  assert.equal(current.length, 3);
  assert.equal(current.start, "2026-01-03");
  assert.equal(current.end, "2026-01-05");
  assert.equal(longest.length, 3);
});

test("an empty today does not break the streak", () => {
  assert.equal(streaks(days([1, 1, 0])).current.length, 2);
});

test("two empty days end the streak", () => {
  assert.equal(streaks(days([1, 1, 0, 0])).current.length, 0);
});

test("longest streak is kept when it is in the past", () => {
  const { current, longest } = streaks(days([1, 1, 1, 1, 0, 1]));
  assert.equal(longest.length, 4);
  assert.equal(longest.end, "2026-01-04");
  assert.equal(current.length, 1);
});

test("no contributions at all", () => {
  const s = streaks(days([0, 0]));
  assert.equal(s.current.length, 0);
  assert.equal(s.longest.length, 0);
});

test("theme overrides only accept hex colours", () => {
  const t = resolveTheme({ theme: "dark", accent: "ff69b4", text_color: '"/><script>', bg: "transparent" });
  assert.equal(t.accent, "#ff69b4");
  assert.equal(t.text, "#e6edf3");
  assert.equal(t.bg, "none");
});

test("rank grades run from C for an empty account to S for a huge one", () => {
  const empty = { commits: 0, prs: 0, issues: 0, reviews: 0, stars: 0, followers: 0 };
  assert.equal(rank(empty).grade, "C");
  assert.equal(rank({ commits: 50000, prs: 5000, issues: 2000, reviews: 500, stars: 500000, followers: 100000 }).grade, "S");
  assert.ok(rank({ ...empty, stars: 100 }).percentile < rank(empty).percentile);
});

test("text is escaped and truncated", () => {
  assert.equal(esc(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.ok(truncate("a very long track title that keeps going", 80, 13).endsWith("…"));
});

test("times are read in the requested zone", () => {
  const ms = Date.UTC(2026, 0, 15, 20, 45, 10); // a Thursday
  assert.deepEqual(zoned(ms, "Asia/Kolkata"), { hour: 2, minute: 15, second: 10, weekday: "Friday", offset: "UTC+5:30" });
  assert.equal(zoned(ms, "UTC").offset, "UTC");
  assert.equal(placeName("America/New_York"), "New York");
  assert.equal(hour12(0), "12 AM");
  assert.equal(hour12(15), "3 PM");
});

test("commits are bucketed by local hour", () => {
  const counts = hourCounts([Date.UTC(2026, 0, 15, 20, 45), Date.UTC(2026, 0, 16, 21, 5), Date.UTC(2026, 0, 15, 3, 0)], "Asia/Kolkata");
  assert.equal(counts[2], 2);
  assert.equal(counts[8], 1);
  assert.equal(counts.reduce((a, b) => a + b), 3);
});

test("persona follows the busiest stretch of the day", () => {
  const at = (hours) => Array.from({ length: 24 }, (_, h) => (hours.includes(h) ? 5 : 0));
  assert.equal(persona(at([23, 0, 1, 2])), "Night Owl");
  assert.equal(persona(at([6, 7, 8])), "Early Bird");
  assert.equal(persona(at([19, 20])), "Evening Coder");
});

test("clock hands start at the right angles", () => {
  const svg = clockCard(Date.UTC(2026, 0, 15, 15, 30, 0), "UTC", resolveTheme({}), {});
  assert.match(svg, /rotate\(105\.00\)/); // hour hand at half past three
  assert.match(svg, /rotate\(180\.00\)/); // minute hand at thirty
  assert.match(svg, /Probably awake/);
  assert.match(clockCard(Date.UTC(2026, 0, 15, 3, 0, 0), "UTC", resolveTheme({}), {}), /Probably asleep/);
});

test("colours mix to solid hex", () => {
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(mix("#fff", "#ff0000", 1), "#ff0000");
});

test("3d calendar draws one tile per day and a column per active day", () => {
  // 40 days ending on a Saturday, every fourth one active.
  const days = Array.from({ length: 40 }, (_, i) => ({ date: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10), count: i % 4 ? 0 : i + 1 }));
  const svg = calendarCard({ days }, resolveTheme({}), {});
  assert.equal(svg.match(/<path class="a\d"/g).length, 40);
  assert.equal(svg.match(/<path class="b\d"/g).length, 10);
  assert.match(svg, /width="460" height="190"/);
  assert.match(svg, /Busiest Day:<\/text><text[^>]*>37</);
  assert.match(calendarCard({ days }, resolveTheme({}), { range: "year" }), /width="800" height="300"/);
  assert.match(calendarCard({ days: [] }, resolveTheme({}), {}), /Nothing here yet/);
});
