import { describe, expect, it } from "vitest";
import fs from "node:fs";
import {
  MENTORS, SCHOOLS, SOLIDS, TRAVEL_MIN, briefing, leaveFor, timed, fmt12, freeBlocks, geometry, mentorWeek, morningCards, recommend, roadStart, sequence, tradeMath, upcomingDeadlines, weekPlan, type GuideOcc,
} from "@/lib/mentor/guide";

// MENS v0.6 mentor guide: made-up calendar entries only; nothing personal is in the repo.
const at = (title: string, time: string | null, end: string | null = null, location = ""): GuideOcc => ({ title, time, end, allDay: time === null, location });

describe("the road of the year", () => {
  it("has 52 mentors, thirteen in each of four schools", () => {
    expect(MENTORS).toHaveLength(52);
    expect(SCHOOLS).toHaveLength(4);
    expect(new Set(MENTORS.map((m) => m.name)).size).toBe(52);
  });
  it("starts on the Monday of the week holding 1 January and gives the closing days to the last mentor", () => {
    expect(roadStart(2026)).toBe("2025-12-29");
    expect(roadStart(2029)).toBe("2029-01-01");
    expect(mentorWeek("2026-01-01")).toMatchObject({ week: 1, closing: false, monday: "2025-12-29" });
    expect(mentorWeek("2026-01-01").mentor.name).toBe("Imhotep");
    const dec6 = mentorWeek("2026-12-06");
    expect(dec6.week).toBe(49);
    expect(dec6.mentor.name).toBe("Florence Nightingale");
    expect(dec6.school.name).toBe("The Stewards");
    const last = mentorWeek("2026-12-31");
    expect(last.closing).toBe(true);
    expect(last.mentor.name).toBe("Warren Buffett");
    expect(mentorWeek("2028-02-29").week).toBeGreaterThan(8); // leap day works
  });
});

describe("Do · Read · Go · Leave", () => {
  it("builds the day around a deadline-like entry and a labelled leave-by time", () => {
    const recs = recommend("2026-12-09", [at("Permit renewal due", "10:00", "10:30", "Borough office")], { hasCalendar: true });
    expect(recs.map((r) => r.label)).toEqual(["DO", "READ", "GO", "LEAVE"]);
    expect(recs[0].text).toContain("Permit renewal due");
    expect(recs[0].basis).toBe("observed");
    expect(recs[3].text).toContain(fmt12(10 * 60 - TRAVEL_MIN));
    expect(recs[3].basis).toBe("assumption");
    expect(recs[3].why).toMatch(/not a measured route/i);
  });
  it("sets no departure for a call and protects the longest open stretch on a booked day", () => {
    const occ = [at("Team call", "09:00", "10:00", "Zoom"), at("Review call", "15:00", "16:00", "https://example.com/meet")];
    const recs = recommend("2026-12-08", occ, { hasCalendar: true });
    expect(recs[3].text).toMatch(/No departure needed/);
    expect(recs[0].text).toBe(`Protect ${fmt12(600)}–${fmt12(900)} for one piece of deep work`);
    expect(recs[0].basis).toBe("computed");
  });
  it("falls back to the school's standing guidance on an empty weekend day", () => {
    const recs = recommend("2026-12-06", [], { hasCalendar: true });
    expect(recs[0].basis).toBe("guidance");
    expect(recs[3].text).toMatch(/No departure today/);
  });
  it("finds open stretches between entries, longest first, counting an entry with no end as an hour", () => {
    const blocks = freeBlocks([at("A", "09:00", "10:00"), at("B", "13:00", "14:30"), at("C", "18:00")]);
    expect(blocks.map((b) => [b.from, b.to])).toEqual([[870, 1080], [600, 780], [480, 540], [1140, 1200]]);
  });
  it("counts an entry that ends at or before its start as running past midnight", () => {
    expect(freeBlocks([at("Night shift", "09:00", "00:00")])).toEqual([{ from: 480, to: 540, minutes: 60 }]);
  });
  it("reads an end clock before the start on the autumn clock change by the entry's real length", () => {
    const repeat = { ...at("Early call", "01:30", "01:15"), mins: 45 };
    expect(freeBlocks([repeat])).toEqual([{ from: 480, to: 1200, minutes: 720 }]);
    expect(briefing("2026-11-01", () => [repeat], { hasCalendar: true }).text).toContain("the last ends around 1:15 AM.");
  });
  it("never takes a carried-over segment's midnight start for a deadline", () => {
    const night = { ...at("Night inspection", "00:00", "10:00"), continued: true };
    expect(recommend("2026-12-08", [night])[0].text).not.toMatch(/before 12:00 AM|Finish and close/);
  });
  it("treats a booking that runs into the next day as busy on both days, and names the latest end", () => {
    expect(freeBlocks([{ ...at("Site shift", "09:00", "10:00"), endDate: "2026-12-08" }])).toEqual([{ from: 480, to: 540, minutes: 60 }]);
    expect(freeBlocks([{ ...at("Site shift", "00:00", "10:00"), continued: true }]).map((b) => [b.from, b.to])).toEqual([[600, 1200]]);
    expect(timed([{ ...at("Site shift", "00:00", "10:00"), continued: true }])).toEqual([]);
    expect(briefing("2026-12-07", () => [at("Shift", "09:00", "18:00"), at("Review", "15:00", "16:00")], { hasCalendar: true }).text).toContain("the last ends around 6:00 PM");
  });
  it("lets a carried-over booking set the closing time and the Do line, and shows a booking's end day", () => {
    const shift = { ...at("Site shift", "00:00", "18:00"), continued: true };
    expect(briefing("2026-12-08", () => [shift, at("Review", "15:00", "16:00")], { hasCalendar: true }).text).toContain("the last ends around 6:00 PM");
    expect(recommend("2026-12-08", [{ ...shift, end: "23:59" }])[0].text).toContain("Give the day to Site shift");
    const cards = morningCards("2026-12-07", { occFor: (d) => (d === "2026-12-07" ? [{ ...at("Night pour", "18:00", "10:00"), endDate: "2026-12-08" }] : []), hasCalendar: true });
    expect(cards.find((c) => c.id === "schedule")!.lines[0].why).toContain("until 10:00 AM on Tue 8 Dec");
  });
  it("describes a day held by a carried-over booking as booked", () => {
    const occ = [{ ...at("Site shift", "00:00", "18:00"), continued: true }];
    expect(briefing("2026-12-08", () => occ, { hasCalendar: true }).headline).toBe("Site shift continues until 6:00 PM");
    expect(morningCards("2026-12-08", { occFor: () => occ, hasCalendar: true }).find((c) => c.id === "schedule")!.title).toBe("Your day, as booked");
  });
  it("gives a week that crosses New Year the selected date's school", () => {
    const plan = weekPlan("2025-12-29", () => [], "2026-01-01");
    expect(plan[1].why).toContain("The Builders");
  });
  it("reads Turkish occasion titles and treats a map link as a place to go", () => {
    expect(upcomingDeadlines("2026-12-01", (d) => (d === "2026-12-03" ? [at("Ali’nin doğum günü", null)] : []), 14).map((x) => x.kind)).toEqual(["occasion"]);
    expect(recommend("2026-12-08", [at("Site walk", "09:00", "10:00", "https://maps.google.com/?q=Pier+36")])[3].text).toContain("Leave by about 8:15 AM");
    expect(recommend("2026-12-08", [at("Design review", "09:00", "10:00", "https://us02web.zoom.us/j/123")])[3].text).toMatch(/No departure needed/);
    expect(upcomingDeadlines("2026-12-01", (d) => (d === "2026-12-02" ? [at("Payroll filing", null), at("Paying guests arrive", null)] : []), 3).map((x) => x.occ.title)).toEqual(["Payroll filing"]);
  });
  it("puts a leave-by before midnight on the evening before", () => {
    expect(leaveFor([at("Night flight", "00:30", null, "JFK")]).text).toContain("11:45 PM the evening before");
    expect(weekPlan("2026-12-07", (d) => (d === "2026-12-10" ? [at("Night flight", "00:30", null, "JFK")] : []))[3].text).toContain("Wed 9 Dec, by about 11:45 PM");
  });
  it("makes no open-day claim when a calendar could not be read", () => {
    expect(briefing("2026-12-07", () => [], { hasCalendar: true, partial: true }).headline).toMatch(/could be read/);
    expect(morningCards("2026-12-07", { occFor: () => [], hasCalendar: true, partial: true }).find((c) => c.id === "schedule")!.note).toMatch(/could not be read/);
  });
  it("plans the week from its first dated entry and first departure", () => {
    const occFor = (d: string) => (d === "2026-12-10" ? [at("Site walk", "08:30", "10:00", "Pier 36")] : []);
    const plan = weekPlan("2026-12-07", occFor);
    expect(plan[0].text).toContain("Site walk");
    expect(plan[3].text).toContain(fmt12(8 * 60 + 30 - TRAVEL_MIN));
  });
});

describe("Start the day: the morning deck", () => {
  const occFor = (d: string) => (d === "2026-12-07" ? [at("Dentist", "09:30", "10:15", "Main St"), at("Mom's birthday", null)] : d === "2026-12-10" ? [at("Bid due", "10:00")] : []);
  it("is generated from the date and calendar, the same every time", () => {
    const a = morningCards("2026-12-07", { occFor, hasCalendar: true, readAt: "6:00 AM" });
    const b = morningCards("2026-12-07", { occFor, hasCalendar: true, readAt: "6:00 AM" });
    expect(a).toEqual(b);
    expect(a.map((c) => c.id)).toEqual(expect.arrayContaining(["counsel", "plan", "schedule", "loose", "brief", "free", "workout", "math", "geometry", "logic", "word", "proverb", "year", "close"]));
    expect(a.find((c) => c.id === "counsel")!.note).toMatch(/not a quotation/);
    const sched = a.find((c) => c.id === "schedule")!;
    expect(sched.basis).toBe("observed");
    expect(sched.lines[0].text).toContain("Dentist");
    const loose = a.find((c) => c.id === "loose")!;
    expect(loose.lines.map((l) => l.text).join(" ")).toContain("Bid due");
    expect(loose.lines.map((l) => l.text).join(" ")).toContain("send a word");
  });
  it("says plainly when no calendar is connected", () => {
    const c = morningCards("2026-12-07", { occFor: () => [], hasCalendar: false });
    expect(c.find((x) => x.id === "schedule")!.lines[0].text).toMatch(/Connect your calendar/);
    expect(briefing("2026-12-07", () => [], { hasCalendar: false }).headline).toBe("No calendar connected");
  });
  it("names the nearest deadline, not a birthday, in the briefing", () => {
    const b = briefing("2026-12-01", (d) => (d === "2026-12-02" ? [at("Ali birthday", null)] : d === "2026-12-09" ? [at("Tax filing", null)] : []), { hasCalendar: true });
    expect(b.text).toContain("Nearest deadline-like entry: Tax filing");
  });
  it("lists deadlines up to 14 days ahead and occasions up to 7", () => {
    const list = upcomingDeadlines("2026-12-01", (d) => (d === "2026-12-15" ? [at("Tax filing", null)] : d === "2026-12-12" ? [at("Ali birthday", null)] : []), 14);
    expect(list.map((x) => [x.kind, x.days])).toEqual([["deadline", 14]]);
  });
  it("computes every puzzle answer instead of storing it", () => {
    for (const s of SOLIDS) expect(s[1] - s[2] + s[3]).toBe(2);
    for (let i = 0; i < 60; i++) {
      const d = `2026-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`;
      const m = tradeMath(d), g = geometry(d), q = sequence(d);
      for (const x of [m, g, q]) { expect(x.q.length).toBeGreaterThan(10); expect(x.a.length).toBeGreaterThan(3); }
      const trench = /runs (\d+) ft long, ([\d.]+) ft wide and (\d+) ft deep/.exec(m.q);
      if (trench) expect(m.a).toContain(`${((+trench[1] * +trench[2] * +trench[3]) / 27).toFixed(1)} CY`);
      const wall = /wall is (\d+) ft long with vertical bars at no more than (\d+) in/.exec(m.q);
      if (wall) expect(m.a).toContain(`= ${Math.ceil((+wall[1] * 12) / +wall[2]) + 1} bars`);
    }
  });
});

describe("no personal data in the guide", () => {
  it("keeps the owner's events out of the repo: the guide only reads entries passed to it", () => {
    const src = fs.readFileSync("lib/mentor/guide.ts", "utf8");
    expect(src).not.toMatch(/\bOVERRIDES\s*=|\bEVENTS\s*=\s*\{/);
    expect(src).not.toMatch(/^import /m);
  });
});
