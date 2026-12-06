// MENS v0.6 · Mentor guide: the year of mentors, the Do / Read / Go / Leave recommendations and the
// "Start the day" morning cards, all generated from a date and that day's calendar entries.
// Pure and self-contained (no imports, no I/O, no personal data): scripts/build-mens.mjs transpiles this
// file and inlines it into the MENS page, and tests/unit/mentor-guide.test.ts runs it directly.
// Honesty rules carried over from Mentor Calendar 2026 v2: a mentor's counsel is a distilled teaching in our
// words, never a quotation; a leave-by time is a planning assumption, never a measured route.

export type GuideOcc = { title: string; time: string | null; end: string | null; allDay: boolean; location?: string; source?: string; endDate?: string; mins?: number; continued?: boolean };
export type Basis = "observed" | "guidance" | "computed" | "curated" | "assumption";
export type RecLine = { label: "DO" | "READ" | "GO" | "LEAVE"; text: string; why: string; basis: Basis };
export type Mentor = { name: string; domain: string; color: string; counsel: string };
export type School = { name: string; tag: string };
export type MentorWeek = { week: number; mentor: Mentor; school: School; closing: boolean; monday: string; sunday: string };
export type Card = {
  id: string; kicker: string; title: string; basis: Basis;
  lines: { label?: string; text: string; why?: string }[];
  note?: string; reveal?: string; sport?: { preset?: string; cardio?: number };
};

export const GUIDE_VERSION = "mens-guide/0.6.0";
export const TRAVEL_MIN = 45; // planning assumption, labelled wherever it is used
export const DAY_START = "08:00";
export const DAY_END = "20:00";
export const ASSUMED_EVENT_MIN = 60; // an event with no end is assumed to take an hour (labelled)

export const SCHOOLS: School[] = [
  { name: "The Builders", tag: "Craft · Measure · Foundations" },
  { name: "The Thinkers", tag: "Strategy · Number · Judgment" },
  { name: "The Artists", tag: "Beauty · Seeing · Taste" },
  { name: "The Stewards", tag: "Review · Money · Closing Well" },
];

const M = (name: string, domain: string, color: string, counsel: string): Mentor => ({ name, domain, color, counsel });
// One mentor per week, thirteen per school, in the order of Mentor Calendar 2026 v2.
export const MENTORS: Mentor[] = [
  M("Imhotep", "Step-pyramid architect · Egypt", "#c98a3d", "Build so the work outlives the builder: raise each course true, and let the structure teach the next hand."),
  M("Vitruvius", "De Architectura · Rome", "#cd9342", "Hold three accounts at once — firmness, usefulness, beauty. A work that drops any one of them is not finished."),
  M("Archimedes", "Geometry & machines · Syracuse", "#d29e4b", "Find the point where the lever rests, and a small force, patiently applied, moves the heavy thing."),
  M("Mimar Sinan", "Chief architect · Ottoman court", "#d6a854", "Serve the load honestly: let every arch say where its weight goes, and hide nothing in the structure."),
  M("Filippo Brunelleschi", "The Dome · Florence", "#daaf5d", "When no known method reaches, invent the machine the work requires — then build the work."),
  M("Christopher Wren", "St Paul’s · London", "#c98a3d", "After the fire, survey before you mourn. A clear plan drawn from ruins beats a perfect memory of what stood."),
  M("Emily Warren Roebling", "Brooklyn Bridge · New York", "#cd9342", "When the chief engineer cannot reach the site, carry the drawings, the decisions and the crew’s trust yourself — daily."),
  M("Isambard Kingdom Brunel", "Railways & ships · Britain", "#d29e4b", "Design for the largest version of the problem you can honestly foresee; timid spans need rebuilding."),
  M("Joseph Paxton", "Crystal Palace · London", "#d6a854", "Let the leaf teach the roof: a structure copied from nature’s own engineering arrives light and strong."),
  M("Gustave Eiffel", "The Tower · Paris", "#daaf5d", "Calculate until the wind is a number, then build until the number is iron."),
  M("Antoni Gaudí", "Sagrada Família · Barcelona", "#c98a3d", "Hang the model upside down and let gravity draw the curve; the right line is the one the load chooses."),
  M("Fazlur Rahman Khan", "Tube structures · Chicago", "#cd9342", "The tall building is a vertical city: give it a skeleton like a body, not a stack of floors."),
  M("Pier Luigi Nervi", "Concrete shells · Italy", "#d29e4b", "Thin, rightly curved, beats thick and straight. Economy of material is a form of honesty."),
  M("Socrates", "The examined life · Athens", "#8f7bd8", "Begin by admitting what you do not know; a question honestly carried is worth more than an answer borrowed."),
  M("Aristotle", "Logic & causes · Lyceum", "#9987de", "Name the kind of cause before you argue: material, form, maker, purpose — most disputes are two causes talking past each other."),
  M("Al-Khwarizmi", "Algebra · Baghdad", "#a393e4", "Turn the problem into a procedure: restore, balance, reduce — until any careful hand can finish what you started."),
  M("Ibn Khaldun", "Cycles of societies · Tunis", "#8f7bd8", "Read the season a thing is in. What rises by solidarity decays by comfort; plan for the phase, not the slogan."),
  M("Francis Bacon", "Method of inquiry · London", "#9987de", "Do not let a favourite theory gather evidence like a court. Test the instance that would embarrass it."),
  M("René Descartes", "Method · France", "#a393e4", "Divide every difficulty into as many parts as you can, and solve the simplest part first, in order."),
  M("Blaise Pascal", "Probability & pressure · France", "#8f7bd8", "Weigh what you can count, and write down what you cannot; a decision is honest only when both columns show."),
  M("Ada Lovelace", "The Analytical Engine · London", "#9987de", "A machine — or a plan — does only what we know how to order it to do. The art is in the ordering."),
  M("Charles Babbage", "Difference Engine · London", "#a393e4", "Errors creep in at the copying hand. Build the check into the process, not into the apology after."),
  M("Marie Curie", "Radioactivity · Paris–Warsaw", "#8f7bd8", "Patient measurement outlasts opinion. Repeat the experiment until the result has nowhere left to hide."),
  M("Alan Turing", "Computation · Bletchley", "#9987de", "State the problem so exactly that a tireless clerk could run it; then your judgment is free for the parts that matter."),
  M("Claude Shannon", "Information theory · Bell Labs", "#a393e4", "Strip the message from the noise. Half of every hard problem is deciding what does not need to be sent."),
  M("Daniel Kahneman", "Judgment under uncertainty · Princeton", "#8f7bd8", "Your first number is an anchor, not a finding. Ask what the base rate says before you admire your own estimate."),
  M("Leonardo da Vinci", "Workshop & notebooks · Florence", "#3f9e78", "Study the thing from every side and write what you see, not what you expect; the notebook is the second memory."),
  M("Michelangelo", "Sculpture & the Sistine ceiling · Rome", "#48a982", "Work as if the figure already exists inside the block and your task is only to remove what is not it."),
  M("Raphael", "The Stanze · Rome", "#52b48c", "Grace is not softness; it is every figure in its right place, nothing competing, nothing missing."),
  M("Albrecht Dürer", "Measure & proportion · Nuremberg", "#3f9e78", "Beauty has a geometry. Learn the ruler and the compass so well that the hand can finally forget them."),
  M("Rembrandt van Rijn", "Light & portraiture · Amsterdam", "#48a982", "Put the light where the truth is and let the rest fall into shadow; not everything deserves equal brightness."),
  M("Katsushika Hokusai", "Thirty-six Views · Edo", "#52b48c", "Draw the same mountain at every age of your life. Mastery is the same subject, seen longer."),
  M("J. M. W. Turner", "Sea & storm · London", "#3f9e78", "Do not paint the ship; paint the weather it is in. Atmosphere is the real subject of most scenes."),
  M("Claude Monet", "The series paintings · Giverny", "#48a982", "Return to the same view at another hour before you judge it. A thing is its light as much as its shape."),
  M("Vincent van Gogh", "Colour & correspondence · Arles", "#52b48c", "Put the intense colour where the feeling is, and write the people you love an honest account of the work."),
  M("Gustav Klimt", "Pattern & gold · Vienna", "#3f9e78", "Ornament is not the enemy of depth when every pattern is placed like a decision."),
  M("Georgia O’Keeffe", "The desert & the flower · New Mexico", "#48a982", "Look at the small thing until it becomes large enough to fill the frame — and the day."),
  M("Frida Kahlo", "The painted diary · Mexico City", "#52b48c", "Paint what happened to you without flinching; the personal record, kept honestly, becomes universal."),
  M("Johann Sebastian Bach", "The Well-Tempered Clavier · Leipzig", "#3f9e78", "Master the rules of counterpoint so completely that many voices can move at once and none is lost."),
  M("Laozi", "The Tao Te Ching · Zhou China", "#c2a03f", "Govern the year lightly: do the work early, in small amounts, before it becomes a crisis demanding force."),
  M("Confucius", "Ritual & record · Lu", "#c9a947", "Keep the records straight and the names correct; when names are wrong, accounts and duties soon follow."),
  M("Cicero", "The Republic & the letters · Rome", "#d0b254", "A budget, a letter, a promise — a steward is judged by whether all three agree with each other."),
  M("Seneca the Younger", "Letters on time · Rome", "#c2a03f", "Count time as the one true currency. Audit where the days actually went before you ask for more of them."),
  M("Epictetus", "The Handbook · Nicopolis", "#c9a947", "Separate what is yours to command from what is not, every morning; spend only on the first column."),
  M("Marcus Aurelius", "Meditations · the Danube frontier", "#d0b254", "Write the day’s review to yourself, without audience or excuse. The private ledger is the honest one."),
  M("Benjamin Franklin", "The Junto & the almanac · Philadelphia", "#c2a03f", "Track the small leaks — a penny, an hour, a habit — in a book you actually open. What is written gets mended."),
  M("Adam Smith", "The Wealth of Nations · Kirkcaldy", "#c9a947", "Know what your work is worth to others, and specialise where your hand adds the most; trade for the rest."),
  M("Abraham Lincoln", "The law & the Union · Springfield", "#d0b254", "Prepare the case completely, then speak briefly. Thoroughness in private buys calm in public."),
  M("Florence Nightingale", "The ward & the diagram · London", "#c2a03f", "Turn suffering into a table and a chart a minister cannot unsee; good data is a form of care."),
  M("Peter Drucker", "Management · Claremont", "#c9a947", "Ask of every recurring task: if we were not already doing it, would we start it now? Retire what fails the test."),
  M("Charlie Munger", "Mental models · Omaha", "#d0b254", "Invert: before asking how the year succeeds, list how it could fail — and remove one cause at a time."),
  M("Warren Buffett", "Partnership letters · Omaha", "#c2a03f", "Price is a fact, value is a judgment; keep a margin between them wide enough for your own errors."),
];

export const SCHOOL_DO: Record<string, string> = {
  "The Builders": "Put one measured thing on the ground today — a dimension checked, a quantity counted, a course laid true",
  "The Thinkers": "Decide the one open question that has been carried longest — write the options, pick, and record why",
  "The Artists": "Make one thing with your hands today, however small, and finish it before the day ends",
  "The Stewards": "Close one open loop today — a bill, a file, a promise — and write down that it is closed",
};
export const SCHOOL_READ: Record<string, string> = {
  "The Builders": "Read the governing spec section or drawing note for the work in front of you — first source, not summary",
  "The Thinkers": "Read one chapter on judgment and base rates — then re-check one of your own recent estimates against it",
  "The Artists": "Read about one building or one painting slowly — a catalogue entry, start to finish, looking longer than feels necessary",
  "The Stewards": "Read your own ledger first — last week’s actual hours and spend — before any other page today",
};
export const SCHOOL_GO: Record<string, string> = {
  "The Builders": "Go to the work itself — walk the site, the shop floor, or the drawing at full size",
  "The Thinkers": "Go somewhere quiet enough to think in — a walk without a phone is the Thinkers’ site visit",
  "The Artists": "Go see one real thing in person — a building, a gallery room, a harbour light — not a picture of it",
  "The Stewards": "Go back to one finished thing and inspect it honestly — a closed job, a kept room, a settled account",
};

// ---------- dates (civil YYYY-MM-DD strings, no time zone) ----------
const pad2 = (n: number) => String(n).padStart(2, "0");
const toUTC = (s: string) => new Date(`${s}T00:00:00Z`);
const fromUTC = (d: Date) => `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
export function gAddDays(s: string, n: number): string { const d = toUTC(s); d.setUTCDate(d.getUTCDate() + n); return fromUTC(d); }
export function gDayDiff(a: string, b: string): number { return Math.round((+toUTC(b) - +toUTC(a)) / 864e5); }
const DOWF = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const weekdayName = (s: string) => DOWF[toUTC(s).getUTCDay()];
export const shortDate = (s: string) => `${weekdayName(s).slice(0, 3)} ${Number(s.slice(8))} ${MON3[Number(s.slice(5, 7)) - 1]}`;
const dow = (s: string) => toUTC(s).getUTCDay(); // 0 = Sunday

/** Monday of the week that holds 1 January of the date's year: station 1 of the road. */
export function roadStart(year: number): string {
  const jan1 = `${year}-01-01`;
  return gAddDays(jan1, -((dow(jan1) + 6) % 7));
}
/** The week's station on the road of the year (1-based). Weeks past 52 are the closing days, held by the last mentor. */
export function mentorWeek(date: string): MentorWeek {
  const start = roadStart(Number(date.slice(0, 4)));
  const idx = Math.floor(gDayDiff(start, date) / 7);
  const k = Math.min(Math.max(idx, 0), 51);
  const monday = gAddDays(start, idx * 7);
  return { week: idx + 1, mentor: MENTORS[k], school: SCHOOLS[Math.floor(k / 13)], closing: idx > 51, monday, sunday: gAddDays(monday, 6) };
}

// ---------- times ----------
export function toMin(t: string | null | undefined): number | null {
  const m = t ? /^(\d{1,2}):(\d{2})/.exec(t) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
export function fmt12(min: number): string {
  const m = ((min % 1440) + 1440) % 1440; let h = Math.floor(m / 60); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return `${h}:${pad2(m % 60)} ${ap}`;
}
/** A leave-by time; one that falls before midnight says so, since it belongs to the evening before. */
export function leaveBy(startMin: number): string { const t = startMin - TRAVEL_MIN; return t < 0 ? `${fmt12(t)} the evening before` : fmt12(t); }
const dur = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}` : `${min} min`);

/** Timed entries that start on this day (a booking carried over from an earlier day is left out; it still blocks time). */
export const timed = (occ: GuideOcc[]) => occ.filter((o) => !o.allDay && !o.continued && toMin(o.time) !== null).sort((a, b) => toMin(a.time)! - toMin(b.time)!);
export const allDay = (occ: GuideOcc[]) => occ.filter((o) => o.allDay);

// word edges that understand letters like ü and ş (JavaScript's \b does not)
const W0 = "(?<![\\p{L}\\p{N}])", W1 = "(?![\\p{L}\\p{N}])";
const DEADLINE = new RegExp(`${W0}(due|deadline|bid|bids|submit|submission|appeal|renew|renewal|expir\\p{L}*|pay|payment|invoice|file|filing|tax|taxes|closing|exam|interview|rsvp|hearing|inspection|freeze|gate)${W1}`, "iu");
const OCCASION = new RegExp(`${W0}(birthday|anniversary|doğum günü|dogum gunu|yıldönümü|yildonumu)${W1}`, "iu");
// online if the place names a meeting service or says so; a map or other link is still a place to go
const VIRTUAL = new RegExp(`${W0}(zoom|teams|webex|google meet|whereby|gotomeeting|online|virtual|phone)${W1}|(zoom\\.us|meet\\.google\\.com|teams\\.microsoft\\.com|teams\\.live\\.com|webex\\.com|whereby\\.com|gotomeeting\\.com|chime\\.aws)`, "iu");
export const isDeadline = (o: GuideOcc) => DEADLINE.test(o.title);
export const isOccasion = (o: GuideOcc) => OCCASION.test(o.title);
export const isVirtual = (o: GuideOcc) => VIRTUAL.test(o.location || "") || new RegExp(`${W0}(zoom|teams|webex|call)${W1}`, "iu").test(o.title);

/** End of an entry that starts and ends on the same New York date. An end clock at or before the start means a clock change
 *  (the autumn hour repeats), so the real length decides; with no length known it is read as running past midnight. */
function spanEnd(o: GuideOcc, s: number, e0: number | null): number {
  if (e0 === null) return s + (o.mins ?? ASSUMED_EVENT_MIN);
  if (e0 > s) return e0;
  return o.mins !== undefined && !o.continued ? s + o.mins : e0 + 1440;
}
/** Open stretches between timed entries inside the working day (default 08:00 to 20:00), longest first. */
export function freeBlocks(occ: GuideOcc[], dayStart = DAY_START, dayEnd = DAY_END, minLen = 30): { from: number; to: number; minutes: number }[] {
  const lo = toMin(dayStart)!, hi = toMin(dayEnd)!;
  const busy = occ.filter((o) => !o.allDay && toMin(o.time) !== null).map((o) => { const s = toMin(o.time)!; const e0 = toMin(o.end); const e = o.endDate ? 1440 : spanEnd(o, s, e0); return [Math.max(lo, s), Math.min(hi, e)] as [number, number]; })
    .filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0]);
  const out: { from: number; to: number; minutes: number }[] = [];
  let cur = lo;
  for (const [s, e] of busy) { if (s - cur >= minLen) out.push({ from: cur, to: s, minutes: s - cur }); cur = Math.max(cur, e); }
  if (hi - cur >= minLen) out.push({ from: cur, to: hi, minutes: hi - cur });
  return out.sort((a, b) => b.minutes - a.minutes || a.from - b.from);
}
export const busyMinutes = (occ: GuideOcc[]) => { const lo = toMin(DAY_START)!, hi = toMin(DAY_END)!; return hi - lo - freeBlocks(occ, DAY_START, DAY_END, 1).reduce((s, b) => s + b.minutes, 0); };

/** When an entry ends, in minutes from this day's midnight (past 1440 means after midnight). */
export function endMin(o: GuideOcc): number { const s = toMin(o.time)!, e0 = toMin(o.end); if (o.endDate) return 1440 + (e0 ?? 0); if (e0 !== null && e0 <= s && o.mins !== undefined && !o.continued) return e0; /* the autumn hour repeats: same day, and the clock reads the end as shown */ return spanEnd(o, s, e0); }
const label = (o: GuideOcc) => `${o.title}${o.allDay ? "" : o.time ? ` at ${fmt12(toMin(o.time)!)}` : ""}`;

// ---------- Do / Read / Go / Leave ----------
export function leaveFor(occ: GuideOcc[]): RecLine {
  const first = timed(occ).find((o) => !isVirtual(o));
  const online = timed(occ).find((o) => isVirtual(o));
  if (first) {
    const st = toMin(first.time)!;
    return { label: "LEAVE", text: `Leave by about ${leaveBy(st)} for ${first.title}${first.location ? ` (${first.location})` : ""}`,
      why: `Planning assumption: ${TRAVEL_MIN} minutes allowed to reach the ${fmt12(st)} start. Not a measured route, so set it to your real journey.`, basis: "assumption" };
  }
  if (online) return { label: "LEAVE", text: `No departure needed: ${online.title} looks like a call or online meeting`, why: `Be at your desk by ${fmt12(toMin(online.time)! - 5)}. Read from its title or place on your calendar, so check the invite.`, basis: "observed" };
  return { label: "LEAVE", text: "No departure today: nothing timed holds the day", why: "No timed entry on your calendars, so the mentor sets no leave-by; place the hours yourself.", basis: "observed" };
}

export function recommend(date: string, occ: GuideOcc[], opts: { hasCalendar?: boolean } = {}): RecLine[] {
  const { mentor, school } = mentorWeek(date);
  const t = timed(occ), dl = occ.find((o) => !o.continued && isDeadline(o)), /* a carried-over segment starts at a synthetic midnight, not a deadline */ occasion = occ.find(isOccasion), free = freeBlocks(occ)[0];
  const weekday = dow(date) >= 1 && dow(date) <= 5;
  let doL: RecLine;
  if (dl) doL = { label: "DO", text: `Finish and close ${dl.title}${dl.allDay ? "" : ` before ${fmt12(toMin(dl.time)!)}`}`, why: "A dated item that reads like a deadline is on your calendar today; the rest of the day bends around it.", basis: "observed" };
  else if ((t.length || occ.some((o) => o.continued)) && free && free.minutes >= 90) doL = { label: "DO", text: `Protect ${fmt12(free.from)}–${fmt12(free.to)} for one piece of deep work`, why: `The longest open stretch between your entries today (${dur(free.minutes)}). Unclaimed time gets spent by other people’s priorities.`, basis: "computed" };
  else if (!t.length && occ.some((o) => o.continued)) { const c = occ.find((o) => o.continued)!; doL = { label: "DO", text: `Give the day to ${c.title}${c.end ? `, which runs until ${fmt12(toMin(c.end)!)}` : ""}`, why: "A booking carried over from an earlier day holds most of today; no long open stretch is left.", basis: "observed" }; }
  else if (t.length) doL = { label: "DO", text: `Be fully ready for ${label(t[0])}`, why: "Today is mostly booked; the mentor’s rule is to prepare the first fixed point well and let it carry the rest.", basis: "observed" };
  else if (weekday) doL = { label: "DO", text: "Protect one deep-work block before anything else touches the day", why: `${opts.hasCalendar ? "Nothing timed is on your calendars today." : "No calendar is connected."} A weekday with no protected block is spent by other people’s priorities.`, basis: "guidance" };
  else doL = { label: "DO", text: SCHOOL_DO[school.name], why: `Standing guidance from ${mentor.name} and ${school.name} for a day with no fixed entry.`, basis: "guidance" };
  if (occasion && !dl) doL = { ...doL, text: `${doL.text}; and send a word for ${occasion.title}` };

  const readL: RecLine = { label: "READ", text: SCHOOL_READ[school.name], why: `Reading matched to ${school.name}, the school holding this week.`, basis: "guidance" };
  let goL: RecLine;
  const firstOut = t.find((o) => !isVirtual(o));
  if (firstOut) goL = { label: "GO", text: `Go to ${firstOut.title}${firstOut.location ? ` at ${firstOut.location}` : ""}, ${fmt12(toMin(firstOut.time)!)}`, why: "The day’s first timed entry away from the desk sets the destination.", basis: "observed" };
  else if ([1, 3, 5, 6].includes(dow(date))) goL = { label: "GO", text: `Go train: ${workoutOf(date).title}`, why: "The movement block falls today in the weekly rhythm (Mon, Wed, Fri, Sat). The body is the first structure.", basis: "guidance" };
  else goL = { label: "GO", text: SCHOOL_GO[school.name], why: `A place chosen by ${school.name}, not by habit.`, basis: "guidance" };
  return [doL, readL, goL, leaveFor(occ)];
}

/** The week's plan: the first dated entry, the first departure, and the school's standing reading and place. */
export function weekPlan(monday: string, occFor: (d: string) => GuideOcc[], refDate: string = gAddDays(monday, 3)): RecLine[] {
  let first: [string, GuideOcc] | null = null, firstOut: [string, GuideOcc] | null = null, dlCount = 0;
  for (let i = 0; i < 7; i++) {
    const d = gAddDays(monday, i), xs = occFor(d);
    for (const o of xs) if (!o.continued && isDeadline(o)) dlCount++;
    if (!first && xs.length) first = [d, timed(xs)[0] || xs[0]];
    const out = timed(xs).find((o) => !isVirtual(o)); if (!firstOut && out) firstOut = [d, out];
  }
  const rec = recommend(refDate, []); // the selected date's school, so a week that crosses New Year matches the station shown
  return [
    first ? { label: "DO", text: `${first[1].title} · ${shortDate(first[0])}${first[1].allDay ? "" : `, ${fmt12(toMin(first[1].time)!)}`}`, why: `The week’s first fixed point${dlCount ? `; ${dlCount} deadline-like ${dlCount === 1 ? "entry" : "entries"} this week` : ""}.`, basis: "observed" }
      : { label: "DO", text: rec[0].text, why: "Nothing is dated this week on your calendars.", basis: "guidance" },
    rec[1], rec[2],
    firstOut ? { label: "LEAVE", text: `Earliest departure: ${toMin(firstOut[1].time)! < TRAVEL_MIN ? shortDate(gAddDays(firstOut[0], -1)) : shortDate(firstOut[0])}, by about ${fmt12(toMin(firstOut[1].time)! - TRAVEL_MIN)}`, why: `Planning assumption: ${TRAVEL_MIN} minutes of travel to ${firstOut[1].title}; not a measured route.`, basis: "assumption" }
      : { label: "LEAVE", text: "No fixed departure this week", why: "No timed entry away from the desk this week.", basis: "observed" },
  ];
}

// ---------- seeded picks (the same date always gives the same cards) ----------
export function seedOf(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed: number): () => number { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pickOf = <T,>(r: () => number, xs: T[]): T => xs[Math.floor(r() * xs.length)];
const dayOfYear = (s: string) => gDayDiff(`${s.slice(0, 4)}-01-01`, s) + 1;

export const WORDS: [string, string][] = [
  ["liminal", "at a threshold; between two states"], ["palimpsest", "something reused or altered that still shows traces of its earlier form"],
  ["entasis", "the slight outward curve given to a column shaft so it does not look pinched"], ["cantilever", "a projecting beam or slab supported at one end only"],
  ["tessellate", "to fit shapes together in a repeating pattern with no gaps or overlaps"], ["laconic", "using very few words"],
  ["sanguine", "cheerfully optimistic, especially when things are difficult"], ["perspicacious", "quick to notice and understand; shrewd"],
  ["equanimity", "calm and even temper, especially under pressure"], ["parsimony", "great frugality; in reasoning, preferring the simplest explanation"],
  ["verisimilitude", "the quality of seeming true or real"], ["ephemeral", "lasting a very short time"],
  ["assiduous", "showing great care and steady effort"], ["quotidian", "daily; ordinary"],
  ["sinuous", "having many curves and turns"], ["fenestration", "the arrangement of windows in a building"],
  ["oculus", "a round opening, especially at the crown of a dome"], ["keystone", "the central stone at the top of an arch that locks the others in place"],
  ["lacuna", "a gap or missing part"], ["magnanimous", "generous or forgiving, especially toward a rival"],
  ["prescient", "seeing what is coming before it happens"], ["recondite", "little known; hard to understand"],
  ["stoic", "enduring hardship without complaint"], ["serendipity", "finding something good without looking for it"],
];
export const PROVERBS: [string, string, string][] = [
  ["Damlaya damlaya göl olur.", "Drop by drop, a lake forms.", "Small, steady efforts add up."],
  ["Sakla samanı, gelir zamanı.", "Keep the straw; its time will come.", "What looks useless now may be needed later."],
  ["Ağaç yaşken eğilir.", "A tree is bent while it is young.", "Habits are shaped early."],
  ["Acele işe şeytan karışır.", "The devil meddles in hasty work.", "Haste invites mistakes."],
  ["Bir elin nesi var, iki elin sesi var.", "What has one hand? Two hands make a sound.", "Working together achieves more."],
  ["Ayağını yorganına göre uzat.", "Stretch your feet as far as your quilt.", "Live within your means."],
  ["Bugünün işini yarına bırakma.", "Don't leave today's work for tomorrow.", "Do it now."],
  ["Sabır acıdır, meyvesi tatlıdır.", "Patience is bitter; its fruit is sweet.", "Waiting well pays."],
  ["Taşıma suyla değirmen dönmez.", "A mill won't turn on carried water.", "Lasting work needs a steady source of its own."],
  ["Üzüm üzüme baka baka kararır.", "A grape darkens by looking at another grape.", "We take on the habits of those around us."],
  ["Ak akçe kara gün içindir.", "White coin is for the dark day.", "Save for hard times."],
  ["Dokuz ölç, bir biç.", "Measure nine times, cut once.", "Check before you commit."],
  ["Az olsun, öz olsun.", "Let it be little, but let it be the essence.", "Quality over quantity."],
  ["Bilmemek ayıp değil, öğrenmemek ayıp.", "Not knowing is no shame; not learning is.", "Keep learning."],
  ["Komşu komşunun külüne muhtaçtır.", "A neighbour needs even the neighbour's ashes.", "Everyone depends on others sometimes."],
];
export const MEDITATIONS: [string, string][] = [
  ["Name the one thing", "Before the screen, say aloud the one thing that would make today count. Breathe in on the name, out on the first step."],
  ["Three slow breaths", "In for four, hold for four, out for six, three times. Then look at the day’s first entry and let it be only that."],
  ["Walk the day once", "Close your eyes and walk the day in order, entry by entry. Where you feel a snag, that is the thing to prepare."],
  ["What is yours", "Write two columns: what you command today, what you do not. Spend the morning only on the first."],
  ["The finished room", "Picture the evening with the day’s work closed. Notice what had to happen first. Start there."],
  ["Weight on the ground", "Stand, feel both feet, let the shoulders drop. A steady body makes steadier decisions."],
  ["Look longer", "Pick one ordinary object near you and look at it for a full minute. Attention is trained like any muscle."],
  ["Invert the day", "Ask how today could go badly. Remove one cause before nine o’clock."],
  ["Gratitude, specific", "Name one person and one concrete thing they did for you this week. Consider telling them."],
  ["Quiet before the first message", "Give the first ten minutes to nothing but the plan. Messages can wait for the plan to exist."],
  ["One honest line", "Write one sentence about yesterday without excuse or audience. Then let yesterday go."],
  ["Presence on purpose", "Choose the moment today when you will be fully where you are, with no screen. Protect it like a meeting."],
];

/** The day's training in a simple weekly rhythm built on the Sport library's quick picks and cardio sessions. */
export function workoutOf(date: string): { title: string; preset?: string; cardio?: number; note: string } {
  switch (dow(date)) {
    case 1: return { title: "Push · chest, shoulders, triceps", preset: "Push", note: "Strength day one of three." };
    case 2: return { title: "Easy run, 30–45 min at conversational pace", cardio: 0, note: "Zone 2: you can still talk in full sentences." };
    case 3: return { title: "Pull · upper back, biceps, forearms", preset: "Pull", note: "Strength day two of three." };
    case 4: return { title: "Core · abs, obliques, lower back", preset: "Core", note: "A shorter session; good on a full day." };
    case 5: return { title: "Legs · quads, hamstrings, glutes, calves", preset: "Legs", note: "Strength day three of three." };
    case 6: return { title: "Long run, 60–90 min, easy", cardio: 1, note: "Build endurance slowly." };
    default: return { title: "Rest · an easy walk outside", note: "Recovery is part of the training." };
  }
}

/** Trade arithmetic with the answer computed, never typed in. */
export function tradeMath(date: string): { q: string; a: string } {
  const r = rng(seedOf(`math|${date}`)), kind = Math.floor(r() * 3);
  if (kind === 0) {
    const L = 40 + 10 * Math.floor(r() * 27), Wd = pickOf(r, [2, 2.5, 3, 4]), D = 3 + Math.floor(r() * 8);
    const cy = (L * Wd * D) / 27;
    return { q: `A trench runs ${L} ft long, ${Wd} ft wide and ${D} ft deep. How many cubic yards of excavation is that, before swell?`, a: `${L} × ${Wd} × ${D} = ${L * Wd * D} cu ft; ÷ 27 = ${cy.toFixed(1)} CY.` };
  }
  if (kind === 1) {
    const L = 20 + 2 * Math.floor(r() * 21), Wd = 10 + 2 * Math.floor(r() * 11), t = pickOf(r, [4, 6, 8]);
    const cy = (L * Wd * (t / 12)) / 27, order = Math.ceil(cy * 1.05 * 2) / 2;
    return { q: `A slab is ${L} ft × ${Wd} ft, ${t} in thick. With 5% waste, how much concrete do you order (to the next half yard)?`, a: `${L} × ${Wd} × ${t}/12 = ${(L * Wd * t / 12).toFixed(1)} cu ft = ${cy.toFixed(2)} CY; × 1.05 = ${(cy * 1.05).toFixed(2)} CY; order ${order.toFixed(1)} CY.` };
  }
  const L = 12 + Math.floor(r() * 49), s = pickOf(r, [12, 16, 18]);
  const spaces = Math.ceil((L * 12) / s), n = spaces + 1;
  return { q: `A wall is ${L} ft long with vertical bars at no more than ${s} in on centre, one at each end. How many bars?`, a: `${L} ft = ${L * 12} in; ${L * 12} ÷ ${s} = ${((L * 12) / s).toFixed(2)}, rounded up to ${spaces} spaces so no gap exceeds ${s} in; + 1 = ${n} bars.` };
}

export const SOLIDS: [string, number, number, number][] = [ // name, V, E, F (V − E + F = 2)
  ["tetrahedron", 4, 6, 4], ["cube", 8, 12, 6], ["octahedron", 6, 12, 8], ["dodecahedron", 20, 30, 12], ["icosahedron", 12, 30, 20],
  ["truncated octahedron", 24, 36, 14], ["cuboctahedron", 12, 24, 14], ["rhombic dodecahedron", 14, 24, 12], ["truncated icosahedron", 60, 90, 32], ["icosidodecahedron", 30, 60, 32],
];
export function geometry(date: string): { q: string; a: string } {
  const r = rng(seedOf(`geo|${date}`)), [name, V, E, F] = pickOf(r, SOLIDS);
  return { q: `A ${name} has ${F} faces and ${E} edges. How many vertices does it have?`, a: `Euler: V − E + F = 2, so V = ${E} − ${F} + 2 = ${V}.` };
}
export function sequence(date: string): { q: string; a: string } {
  const r = rng(seedOf(`seq|${date}`)), kind = Math.floor(r() * 3);
  if (kind === 0) { const a = 2 + Math.floor(r() * 20), d = 3 + Math.floor(r() * 9); const xs = [0, 1, 2, 3, 4].map((i) => a + i * d); return { q: `What comes next: ${xs.join(", ")}, …?`, a: `${a + 5 * d} (add ${d} each time).` }; }
  if (kind === 1) { const a = 1 + Math.floor(r() * 5), k = pickOf(r, [2, 3]); const xs = [0, 1, 2, 3, 4].map((i) => a * k ** i); return { q: `What comes next: ${xs.join(", ")}, …?`, a: `${a * k ** 5} (multiply by ${k} each time).` }; }
  const c = Math.floor(r() * 6); const xs = [1, 2, 3, 4, 5].map((n) => n * n + c); return { q: `What comes next: ${xs.join(", ")}, …?`, a: `${36 + c} (n² ${c ? `+ ${c}` : ""} for n = 6).` };
}

// ---------- the briefing ----------
export function briefing(date: string, occFor: (d: string) => GuideOcc[], opts: { hasCalendar?: boolean; partial?: boolean } = {}): { headline: string; text: string } {
  const occ = occFor(date), t = timed(occ), a = allDay(occ), { mentor, school } = mentorWeek(date), free = freeBlocks(occ)[0];
  const parts: string[] = [];
  let headline: string;
  if (!opts.hasCalendar) { headline = "No calendar connected"; parts.push("No calendar is connected, so this briefing works from the date alone."); }
  else if (t.length) {
    const lastEnd = Math.max(...occ.filter((o) => !o.allDay && toMin(o.time) !== null).map(endMin)); // the latest end of anything booked today, carried-over bookings included
    headline = `${t.length} timed ${t.length === 1 ? "entry" : "entries"}, the first at ${fmt12(toMin(t[0].time)!)}`;
    parts.push(`Today holds ${t.length} timed ${t.length === 1 ? "entry" : "entries"}: the first is ${t[0].title} at ${fmt12(toMin(t[0].time)!)}, and the last ends around ${fmt12(lastEnd)}${lastEnd >= 1440 ? " after midnight" : ""}.`);
  } else if (occ.some((o) => o.continued)) { const c = occ.find((o) => o.continued)!; headline = `${c.title} continues${c.end ? ` until ${fmt12(toMin(c.end)!)}` : ""}`; parts.push(`${c.title} carries over from an earlier day${c.end ? ` and runs until ${fmt12(toMin(c.end)!)}` : ""}.`); }
  else if (opts.partial) { headline = "Nothing timed on the calendars that could be read"; parts.push("Nothing timed is on the calendars that could be read today; at least one calendar could not be read, so the day may not be as open as it looks."); }
  else { headline = "An open day: nothing timed"; parts.push("Nothing timed is on your calendars today, so the day’s schedule is yours to write."); }
  if (a.length) parts.push(`All day: ${a.map((o) => o.title).join("; ")}.`);
  if (opts.hasCalendar && free && t.length) parts.push(`Longest open stretch between 8 AM and 8 PM: ${fmt12(free.from)}–${fmt12(free.to)} (${dur(free.minutes)}).`);
  if (opts.hasCalendar) {
    const ahead: [string, GuideOcc][] = [];
    for (let i = 1; i <= 7; i++) { const d = gAddDays(date, i); for (const o of occFor(d)) if (!o.continued) ahead.push([d, o]); }
    if (ahead.length) { const [d, o] = ahead[0]; parts.push(`The next seven days hold ${ahead.length} more ${ahead.length === 1 ? "entry" : "entries"}; next is ${o.title} on ${shortDate(d)}${o.allDay ? "" : ` at ${fmt12(toMin(o.time)!)}`}.`); }
    else parts.push(opts.partial ? "No new entries start in the next seven days on the calendars that could be read." : "No new entries start in the next seven days on your calendars.");
    const dl = upcomingDeadlines(date, occFor, 14).find((x) => x.kind === "deadline");
    if (dl) parts.push(`Nearest deadline-like entry: ${dl.occ.title}, ${dl.days === 0 ? "today" : dl.days === 1 ? "tomorrow" : `in ${dl.days} days (${shortDate(dl.date)})`}.`);
  }
  parts.push(`The week is held by ${mentor.name}, ${school.name}.`);
  return { headline, text: parts.join(" ") };
}

export function upcomingDeadlines(date: string, occFor: (d: string) => GuideOcc[], days = 14): { date: string; days: number; occ: GuideOcc; kind: "deadline" | "occasion" }[] {
  const out: { date: string; days: number; occ: GuideOcc; kind: "deadline" | "occasion" }[] = [];
  for (let i = 0; i <= days; i++) { const d = gAddDays(date, i); for (const o of occFor(d)) { if (o.continued) continue; if (isDeadline(o)) out.push({ date: d, days: i, occ: o, kind: "deadline" }); else if (isOccasion(o) && i <= 7) out.push({ date: d, days: i, occ: o, kind: "occasion" }); } }
  return out;
}

// ---------- the morning deck ----------
export type MorningCtx = { occFor: (d: string) => GuideOcc[]; hasCalendar: boolean; partial?: boolean; readAt?: string | null; sky?: { moon: string; illum: number; daylight: string } | null };
export function morningCards(date: string, ctx: MorningCtx): Card[] {
  const occ = ctx.occFor(date), { week, mentor, school, closing } = mentorWeek(date), rec = recommend(date, occ, { hasCalendar: ctx.hasCalendar });
  const r = rng(seedOf(`deck|${date}`)), y = Number(date.slice(0, 4)), nDays = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365, doy = dayOfYear(date);
  const brief = briefing(date, ctx.occFor, { hasCalendar: ctx.hasCalendar, partial: ctx.partial }), w = workoutOf(date), math = tradeMath(date), geo = geometry(date), seq = sequence(date);
  const [word, def] = pickOf(r, WORDS), [tr, en, gist] = pickOf(r, PROVERBS), [mt, mtext] = MEDITATIONS[doy % MEDITATIONS.length];
  const t = timed(occ), a = allDay(occ), loose = upcomingDeadlines(date, ctx.occFor, 14), free = ctx.hasCalendar ? freeBlocks(occ) : [];
  const schedule: Card["lines"] = [
    ...t.map((o) => ({ label: fmt12(toMin(o.time)!), text: o.title + (o.location ? ` · ${o.location}` : ""), why: o.end ? `until ${fmt12(toMin(o.end)!)}${o.endDate ? ` on ${shortDate(o.endDate)}` : ""}${o.source ? ` · ${o.source}` : ""}` : o.source })),
    ...a.map((o) => ({ label: "All day", text: o.title, why: o.source })),
    ...occ.filter((o) => o.continued).map((o) => ({ label: "Ongoing", text: o.title, why: `continues from an earlier day${o.end ? `, until ${fmt12(toMin(o.end)!)}` : ""}` })),
  ];
  if (!schedule.length) schedule.push({ text: ctx.hasCalendar ? "No entries on your calendars for this date." : "Connect your calendar to see your day here." });
  const gap = ctx.partial ? " At least one calendar could not be read, so entries may be missing." : "";
  const readNote = (ctx.hasCalendar ? `Observed: read live from your Google calendars${ctx.readAt ? ` at ${ctx.readAt}` : ""}.` : "No calendar connected.") + gap;
  const cards: Card[] = [
    { id: "counsel", kicker: `Week ${week}${closing ? " · closing days" : ""} · ${school.name}`, title: `Begin with ${mentor.name}`, basis: "curated",
      lines: [{ text: mentor.counsel }, { label: "Domain", text: mentor.domain }], note: "Counsel is a distilled teaching in our words, not a quotation." },
    { id: "plan", kicker: "Mentor’s plan · Do · Read · Go · Leave", title: "The day, recommended", basis: "guidance",
      lines: rec.map((x) => ({ label: x.label, text: x.text, why: x.why })), note: "Recommendations are standing guidance worked out from your calendar, not facts about your life. Leave-by times are planning assumptions." },
    { id: "schedule", kicker: "Schedule · as booked", title: schedule.length && (t.length || a.length || occ.some((o) => o.continued)) ? "Your day, as booked" : "Nothing booked today", basis: ctx.hasCalendar ? "observed" : "guidance",
      lines: schedule,
      note: readNote },
    { id: "loose", kicker: "Loose ends · next 14 days", title: loose.length ? "Chase these" : "No dated loose ends", basis: ctx.hasCalendar ? "observed" : "guidance",
      lines: loose.length ? loose.slice(0, 6).map((x) => ({ label: x.days === 0 ? "Today" : x.days === 1 ? "Tomorrow" : `${x.days} days`, text: x.kind === "occasion" ? `${x.occ.title}: send a word` : x.occ.title, why: shortDate(x.date) + (x.occ.allDay || !x.occ.time ? "" : `, ${fmt12(toMin(x.occ.time)!)}`) }))
        : [{ text: ctx.hasCalendar ? "Nothing on your calendars reads like a deadline in the next two weeks." : "Connect your calendar and deadlines will appear here." }],
      note: "Picked by words in the titles (due, deadline, bid, submit, appeal, renew, pay, file, birthday and similar). A title that doesn’t say it won’t be caught." },
    { id: "brief", kicker: "Briefing · the day in one paragraph", title: brief.headline, basis: ctx.hasCalendar ? "observed" : "guidance", lines: [{ text: brief.text }], note: "Written from your calendar entries by rule, not by a person." },
  ];
  if (free.length && t.length) cards.push({ id: "free", kicker: "Open stretches · 8 AM to 8 PM", title: `${dur(free[0].minutes)} free at best`, basis: "computed",
    lines: free.slice(0, 4).map((b) => ({ label: dur(b.minutes), text: `${fmt12(b.from)} – ${fmt12(b.to)}` })), note: `Computed from start and end times; an entry with no end is counted as ${ASSUMED_EVENT_MIN} minutes.${gap}` });
  cards.push(
    { id: "meditate", kicker: "Meditation point · two quiet minutes", title: mt, basis: "curated", lines: [{ text: mtext }] },
    { id: "workout", kicker: "Workout of the day", title: w.title, basis: "guidance", lines: [{ text: w.note }, ...(busyMinutes(occ) >= 300 ? [{ text: "A full calendar today: do the first two moves and stop there." }] : [])],
      note: "General fitness guidance, not medical advice.", sport: w.preset ? { preset: w.preset } : w.cardio !== undefined ? { cardio: w.cardio } : undefined },
    { id: "math", kicker: "Trade math · your numbers", title: "Question of the day", basis: "computed", lines: [{ text: math.q }], reveal: math.a },
    { id: "geometry", kicker: "Geometry · solids", title: "Count the corners", basis: "computed", lines: [{ text: geo.q }], reveal: geo.a },
    { id: "logic", kicker: "Logic · sequences", title: "Find the next term", basis: "computed", lines: [{ text: seq.q }], reveal: seq.a },
    { id: "word", kicker: "Word of the day · English", title: word, basis: "curated", lines: [{ text: def }] },
    { id: "proverb", kicker: "Proverb of the day · Turkish", title: tr, basis: "curated", lines: [{ text: en }, { label: "Meaning", text: gist }] },
    { id: "year", kicker: "The day in the year", title: `Day ${doy} of ${nDays}`, basis: "computed",
      lines: [{ text: `${nDays - doy} days to go · week ${week} on the road · ${weekdayName(date)}` }, ...(ctx.sky ? [{ text: `${ctx.sky.moon}, ${Math.round(ctx.sky.illum * 100)}% lit · ${ctx.sky.daylight}` }] : [])],
      note: ctx.sky ? "Moon and daylight computed from the date with standard approximations." : undefined },
    { id: "close", kicker: "Closing · the day in one line", title: "One thing, done fully", basis: "guidance", lines: [{ text: rec[0].text + "." }], note: `Deck generated for ${shortDate(date)} from the date${ctx.hasCalendar ? " and your calendar" : ""}. Same date, same deck.` },
  );
  return cards;
}
