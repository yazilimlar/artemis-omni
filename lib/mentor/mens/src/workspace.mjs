// MENS-001 · Claude lane (UIE-002) · workspace logic v0.1
// MENS-04 window engine, MENS-05 editorial model, MENS-11 goal seed, CHRONOS date bus, NEXVS envelope.
// Pure logic, no DOM. Builds on GPT's contract (core.mjs: civilDate, EventLog) without modifying it.
// All generated content is SYNTHETIC (basis "simulated"); nothing here reads live or private data.
import { civilDate, EventLog } from './core.mjs';
import { LAND_W, LAND_H, LAND_B64 } from './landmask.mjs';

export const VERSION = 'mens-workspace/0.6.0';
export const NEXVS_PROTOCOL = 'nexvs/0.1';
export const LAYOUT_SCHEMA = 'forvm-layout/1';
export const BASES = ['observed', 'declared', 'estimated', 'simulated']; // mirrors core.mjs EventLog
export const MODES = ['newspaper', 'magazine', 'tablet'];
export const SYNTHETIC_SOURCE = 'mens-synthetic-fixture/0.1';

// ---------- CHRONOS: civil-date arithmetic (UTC-anchored, no local-time drift) ----------
const toUTC = (s) => new Date(civilDate(s) + 'T00:00:00Z');
const fromUTC = (d) => d.toISOString().slice(0, 10);
export function addDays(s, n) { const d = toUTC(s); d.setUTCDate(d.getUTCDate() + n); return fromUTC(d); }
export function addMonths(s, n) {
  const d = toUTC(s), day = d.getUTCDate();
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(day, last)); return fromUTC(t);
}
export function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
export function daysInMonth(y, m1) { return new Date(Date.UTC(y, m1, 0)).getUTCDate(); }
export function weekdayMon0(s) { return (toUTC(s).getUTCDay() + 6) % 7; } // Mon=0 … Sun=6
export function dayOfYear(s) { const d = toUTC(s); return Math.round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1; }
export function isoWeek(s) {
  const d = toUTC(s); const wd = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - wd + 3); // Thursday of this week
  const y = d.getUTCFullYear(); const jan4 = new Date(Date.UTC(y, 0, 4));
  const week = 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return { year: y, week };
}
// Month grid derived from the selected date (no hard-coded year): 6 rows x 7 cols, Monday first.
export function monthGrid(s) {
  const d = toUTC(s); const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
  const first = `${y}-${String(m).padStart(2, '0')}-01`;
  const start = addDays(first, -weekdayMon0(first));
  const cells = [];
  for (let i = 0; i < 42; i++) { const c = addDays(start, i); cells.push({ date: c, inMonth: c.slice(0, 7) === first.slice(0, 7), selected: c === s }); }
  return { year: y, month: m, days: daysInMonth(y, m), cells };
}
const ROMAN = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
export function toRoman(n) { if (!Number.isInteger(n) || n < 1 || n > 3999) throw Error('roman range'); let o = ''; for (const [v, r] of ROMAN) while (n >= v) { o += r; n -= v; } return o; }
export const LATIN_MONTHS = ['IANVARIIS','FEBRVARIIS','MARTIIS','APRILIBVS','MAIIS','IVNIIS','IVLIIS','AVGVSTIS','SEPTEMBRIBVS','OCTOBRIBVS','NOVEMBRIBVS','DECEMBRIBVS'];
export function tabletDate(s) { const [y, m, d] = civilDate(s).split('-').map(Number); return `${toRoman(d)} · ${LATIN_MONTHS[m - 1]} · ${toRoman(y)}`; }

// ---------- Synthetic data (deterministic per date; every record labelled simulated) ----------
function seedOf(s) { let h = 2166136261; for (const ch of civilDate(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const SUBJ = ['Sala Rotonda study', 'DODECA face index', 'MONOLITH challenge', 'Forum minutes', 'ARCHÆON block draft', "King's Highway atlas note", 'Türkiye Atlas entry', 'CHRONOS X dial'];
const VERB = ['revised', 'annotated', 'drafted', 'reviewed', 'catalogued', 'sketched'];
const LANE_NAMES = ['GPT', 'Claude', 'Muse', 'Gemini', 'Grok', 'DeepSeek'];
const GOALS = ['Walk 30 minutes', 'Read one chapter', 'Sketch one geometry figure', 'Write 200 words', 'Rest and recover', 'Tidy one folder', 'Learn one Latin word'];
export function synthDay(s) {
  civilDate(s); const r = rng(seedOf(s)); const n = 3 + Math.floor(r() * 3);
  const events = [];
  for (let i = 0; i < n; i++) {
    const hh = String(8 + Math.floor(r() * 12)).padStart(2, '0'), mm = String(Math.floor(r() * 60)).padStart(2, '0');
    events.push({ id: `syn-${s}-${i}`, basis: 'simulated', source: SYNTHETIC_SOURCE, timestamp: `${s}T${hh}:${mm}:00Z`, date: s,
      lane: pick(r, LANE_NAMES), title: `${pick(r, SUBJ)} ${pick(r, VERB)}` });
  }
  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const lead = events[0];
  const goals = []; const pool = [...GOALS];
  for (let i = 0; i < 3; i++) goals.push({ key: `g${i}`, text: pool.splice(Math.floor(r() * pool.length), 1)[0], basis: 'simulated' });
  return { date: s, basis: 'simulated', source: SYNTHETIC_SOURCE,
    headline: `${lead.title} — ${lead.lane} lane (synthetic)`, standfirst: `A synthetic edition for ${s}: ${n} simulated council events, none of them live.`,
    events, goals, restDay: weekdayMon0(s) === 6 };
}
export function loadDay(log, s) { const day = synthDay(s); let added = 0; for (const e of day.events) if (log.append(e)) added++; return { day, added }; }

// ---------- NEXVS envelope ----------
const NEXVS_TYPES = ['chronos.date.set', 'chronos.calendar.live', 'sport.anatomy.load', 'mane.card.view', 'editorial.mode.set', 'atrium.node.open', 'atrium.view.set', 'sport.select', 'sport.pick', 'sport.plan.add', 'chronos.calendar.import', 'chronos.calendar.clear', 'dodeca.day.pick', 'atrium.motion.set', 'forvm.window.open', 'forvm.window.move', 'forvm.window.resize', 'forvm.window.minimize', 'forvm.window.restore', 'forvm.window.focus', 'lvdvs.goal.toggle'];
let seq = 0;
export function nexvsMessage(type, payload, { basis = 'declared', source = 'forvm-ui', ts } = {}) {
  const m = { protocol: NEXVS_PROTOCOL, id: `nx-${Date.now().toString(36)}-${(++seq).toString(36)}`, type, basis, source, ts: ts || new Date().toISOString(), payload };
  validateNexvs(m); return m;
}
export function validateNexvs(m) {
  if (!m || typeof m !== 'object') throw Error('nexvs: not an object');
  if (m.protocol !== NEXVS_PROTOCOL) throw Error('nexvs: protocol mismatch');
  if (typeof m.id !== 'string' || !m.id) throw Error('nexvs: id');
  if (!NEXVS_TYPES.includes(m.type)) throw Error('nexvs: unknown type');
  if (!BASES.includes(m.basis)) throw Error('nexvs: invalid basis');
  if (typeof m.source !== 'string' || !m.source) throw Error('nexvs: source');
  if (!Number.isFinite(Date.parse(m.ts))) throw Error('nexvs: ts');
  if (m.type === 'chronos.date.set') civilDate(m.payload && m.payload.date);
  if (m.type === 'editorial.mode.set' && !MODES.includes(m.payload && m.payload.mode)) throw Error('nexvs: mode');
  return true;
}

// ---------- CHRONOS date bus: one shared date, every window follows ----------
export class DateBus {
  #date; #subs = new Set(); #log = [];
  constructor(initial) { this.#date = civilDate(initial); }
  get date() { return this.#date; }
  get messages() { return [...this.#log]; }
  subscribe(fn) { this.#subs.add(fn); fn(this.#date); return () => this.#subs.delete(fn); }
  set(s, source = 'forvm-ui') {
    const msg = nexvsMessage('chronos.date.set', { date: s }, { source }); // validates the date
    if (s === this.#date) return false;
    this.#date = s; this.#log.push(msg); for (const f of this.#subs) f(s); return true;
  }
  step(n) { return this.set(addDays(this.#date, n)); }
}

// ---------- FORVM window engine (MENS-04) ----------
export const MIN_W = 220;
export const MIN_H = 140;
export const TITLE_H = 30;
export class WindowManager {
  #wins = new Map(); #z = 0;
  constructor(bounds) { this.bounds = { w: bounds.w, h: bounds.h }; }
  #clamp(w) {
    w.w = Math.max(MIN_W, Math.min(w.w, this.bounds.w)); w.h = Math.max(MIN_H, Math.min(w.h, this.bounds.h));
    w.x = Math.max(0, Math.min(w.x, this.bounds.w - w.w)); w.y = Math.max(0, Math.min(w.y, this.bounds.h - w.h)); // the whole window stays on screen, grip included
    return w;
  }
  open(id, app, rect) {
    if (this.#wins.has(id)) { this.restore(id); return this.get(id); }
    const w = this.#clamp({ id, app, x: rect.x, y: rect.y, w: rect.w, h: rect.h, z: ++this.#z, minimized: false });
    this.#wins.set(id, w); return { ...w };
  }
  get(id) { const w = this.#wins.get(id); if (!w) throw Error('no window ' + id); return { ...w }; }
  list() { return [...this.#wins.values()].map((w) => ({ ...w })).sort((a, b) => a.z - b.z); }
  move(id, x, y) { const w = this.#wins.get(id); if (!w) throw Error('no window ' + id); w.x = x; w.y = y; this.#clamp(w); return { ...w }; }
  resize(id, wd, ht) { const w = this.#wins.get(id); if (!w) throw Error('no window ' + id); w.w = wd; w.h = ht; this.#clamp(w); return { ...w }; }
  focus(id) { const w = this.#wins.get(id); if (!w) throw Error('no window ' + id); if (w.z !== this.#z) w.z = ++this.#z; return { ...w }; }
  minimize(id) { const w = this.#wins.get(id); if (!w) throw Error('no window ' + id); w.minimized = true; return { ...w }; }
  restore(id) { const w = this.#wins.get(id); if (!w) throw Error('no window ' + id); w.minimized = false; return this.focus(id); }
  setBounds(b) { this.bounds = { w: b.w, h: b.h }; for (const w of this.#wins.values()) this.#clamp(w); }
  serialize() { return JSON.stringify({ schema: LAYOUT_SCHEMA, windows: this.list() }); }
  static deserialize(json, bounds) {
    const o = JSON.parse(json);
    if (!o || o.schema !== LAYOUT_SCHEMA || !Array.isArray(o.windows)) throw Error('layout: schema');
    const wm = new WindowManager(bounds);
    for (const w of o.windows) {
      for (const k of ['x', 'y', 'w', 'h']) if (!Number.isFinite(w[k])) throw Error('layout: ' + k);
      if (typeof w.id !== 'string' || typeof w.app !== 'string') throw Error('layout: id/app');
      wm.open(w.id, w.app, w); if (w.minimized) wm.minimize(w.id);
    }
    return wm;
  }
}

// ---------- ATRIUM (home): "One Mind, One World" concentric scene model ----------
// Concept follows /brain "04 Unified" (artemis-omni #544/#546): a brain shell nested around the Earth,
// spinning together inside a unity halo. Geometry here is generated independently; no code copied.
export const NEST = 1.38;            // brain shell scale relative to Earth radius 1 (same default as /brain)
export const AXIAL_TILT_DEG = 23.44;
export const EARTH_FACE_OFFSET = 1.22; // rad: with the brain in left profile, Africa and Europe face the viewer
const DEG = Math.PI / 180;
export function latLonToVec(lat, lon, r = 1) { const a = lat * DEG, b = lon * DEG; return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)]; }
export function fibonacciSphere(n, r = 1) {
  const out = []; const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, rr = Math.sqrt(1 - y * y), t = ga * i; out.push([r * rr * Math.cos(t), r * y, r * rr * Math.sin(t)]); }
  return out;
}
export function slerp(a, b, t) {
  const la = Math.hypot(...a), lb = Math.hypot(...b); const ua = a.map((v) => v / la), ub = b.map((v) => v / lb);
  const dot = Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2])); const om = Math.acos(dot);
  if (om < 1e-6) return ua.map((v) => v * la);
  const s = Math.sin(om), k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s, r = la + (lb - la) * t;
  return ua.map((v, i) => (k1 * v + k2 * ub[i]) * r);
}
// Procedural brain shell: two folded hemispheres, cerebellum and stem. Every node lies outside the Earth.
export const BRAIN_SCALE = 1.32; // brain outline relative to NEST, so the Earth reads at about 60% of the brain's width
export function brainShell(n = 2400, seed = 1913) {
  const r = rng(seed >>> 0), out = [], ga = Math.PI * (3 - Math.sqrt(5)), K = NEST * BRAIN_SCALE;
  const cortex = Math.floor(n * 0.82), cereb = Math.floor(n * 0.12), stem = n - cortex - cereb;
  for (let i = 0; i < cortex; i++) {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2), m = Math.ceil(cortex / 2);
    const y0 = 1 - (2 * k + 1) / m, rr = Math.sqrt(1 - y0 * y0), t = ga * k;
    let x = rr * Math.cos(t), y = y0, z = rr * Math.sin(t);
    x = Math.abs(x) * 0.66 * side + side * 0.05; y = y * 0.8 + 0.06; z = z * 1.08; // hemisphere ellipsoid
    const fold = 0.055 * Math.sin(9 * Math.atan2(y, z) + 3.1 * x) * Math.cos(7 * y + 2 * z) + 0.02 * (r() - 0.5);
    const len = Math.hypot(x, y, z); const f = 1 + fold / len;
    const region = z > 0.38 ? 'frontal' : z < -0.5 ? 'occipital' : (y < 0 && Math.abs(x) > 0.3) ? 'temporal' : 'parietal';
    out.push({ p: [x * f * K, y * f * K, z * f * K], region, hemi: side });
  }
  for (let i = 0; i < cereb; i++) { const u = r() * Math.PI * 2, v = Math.acos(2 * r() - 1); out.push({ p: [0.46 * Math.sin(v) * Math.cos(u) * K, (-0.62 + 0.2 * Math.cos(v)) * K, (-0.66 + 0.26 * Math.sin(v) * Math.sin(u)) * K], region: 'cerebellum', hemi: 0 }); }
  for (let i = 0; i < stem; i++) { const u = r() * Math.PI * 2, h = r(); out.push({ p: [0.1 * Math.cos(u) * K, (-0.7 - 0.45 * h) * K, (-0.2 + 0.1 * Math.sin(u)) * K], region: 'brainstem', hemi: 0 }); }
  return out;
}
// Push any node that would sit inside the Earth (plus margin) back out to the shell.
export function enclose(nodes, minR = 1.08) {
  for (const n of nodes) { const l = Math.hypot(...n.p); if (l < minR) n.p = n.p.map((v) => (v / (l || 1)) * minR); }
  return nodes;
}
// k-nearest-neighbour synapses over a deterministic sample (same-region links favour the lobe colours).
export function synapses(nodes, sample = 1200, k = 2, seed = 7) {
  const r = rng(seed), idx = [...new Set(Array.from({ length: sample }, () => Math.floor(r() * nodes.length)))];
  const edges = [];
  for (const a of idx) {
    const p = nodes[a].p, best = [];
    for (const b of idx) { if (a === b) continue; const q = nodes[b].p; const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < 1e-6) continue;
      if (best.length < k) { best.push([d, b]); best.sort((x, y) => x[0] - y[0]); } else if (d < best[k - 1][0]) { best[k - 1] = [d, b]; best.sort((x, y) => x[0] - y[0]); } }
    for (const [, b] of best) if (a < b || !best.length) edges.push([a, b]); else edges.push([b, a]);
  }
  const seen = new Set(); return edges.filter(([a, b]) => { const key = a + ':' + b; if (seen.has(key)) return false; seen.add(key); return true; });
}
// Land lookup from the embedded Natural Earth grid.
let LAND_BITS = null;
export function isLand(lat, lon) {
  if (!LAND_BITS) { const s = atob(LAND_B64); LAND_BITS = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) LAND_BITS[i] = s.charCodeAt(i); }
  const row = Math.max(0, Math.min(LAND_H - 1, Math.floor(90 - lat))); const col = ((Math.floor(lon + 180) % LAND_W) + LAND_W) % LAND_W;
  const i = row * LAND_W + col; return ((LAND_BITS[i >> 3] >> (i & 7)) & 1) === 1;
}
export function vecToLatLon(v) { const l = Math.hypot(...v); return { lat: Math.asin(v[1] / l) / DEG, lon: Math.atan2(v[0], v[2]) / DEG }; }
// Solar declination (deg) for a civil date (Cooper's approximation, about ±0.5°).
export function solarDeclination(s) { return 23.44 * Math.sin((2 * Math.PI / 365) * (284 + dayOfYear(s))); }
// Moon phase for noon UTC of a date: age in days since new moon (reference 2000-01-06 18:14 UTC), illumination 0..1.
export const SYNODIC = 29.530588853;
export function moonPhase(s) {
  const t = (Date.parse(civilDate(s) + 'T12:00:00Z') - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  const age = ((t % SYNODIC) + SYNODIC) % SYNODIC; const illum = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  return { age, illum, name: names[Math.floor(((age / SYNODIC) * 8 + 0.5)) % 8] };
}
// Approximate day length (hours) at a latitude for a date, from solar declination.
export function dayLengthHours(lat, s) {
  const d = solarDeclination(s) * DEG, x = -Math.tan(lat * DEG) * Math.tan(d);
  if (x <= -1) return 24; if (x >= 1) return 0; return (2 * Math.acos(x) / DEG) / 15;
}
// Places that tie the world view to the ideas (public city coordinates only).
export const PLACES = [
  { id: 'nyc', name: 'New York', lat: 40.71, lon: -74.01, idea: 'Artemis Construction' },
  { id: 'rome', name: 'Rome', lat: 41.9, lon: 12.45, idea: 'Sala Rotonda' },
  { id: 'ist', name: 'Istanbul', lat: 41.01, lon: 28.98, idea: 'Türkiye Atlas' },
  { id: 'gokova', name: 'Gökova', lat: 37.05, lon: 28.33, idea: 'Akıl Atlası' },
  { id: 'nic', name: 'Nicosia', lat: 35.19, lon: 33.38, idea: 'Artemis team' },
  { id: 'amman', name: 'Amman', lat: 31.95, lon: 35.93, idea: "King's Highway" },
  { id: 'athens', name: 'Athens', lat: 37.98, lon: 23.73, idea: 'ARCHÆON' },
];
export const ROUTES = [['nyc', 'rome'], ['nyc', 'ist'], ['rome', 'athens'], ['ist', 'gokova'], ['gokova', 'nic'], ['nic', 'amman'], ['athens', 'ist']];
// The six MENS subsystems orbit on the unity halo; each opens a window.
export const SUBSYSTEMS = [
  { id: 'CHRONOS', role: 'Time & goals', win: 'chronos' }, { id: 'MEMORIA', role: 'Knowledge & archives', win: 'provenance' },
  { id: 'NEXVS', role: 'Communication', win: 'log' }, { id: 'FORVM', role: 'Desktop & apps', win: 'edition' },
  { id: 'LVDVS', role: 'Games & learning', win: 'goals' }, { id: 'SPECVLA', role: 'Science & astronomy', win: 'sky' },
];
// The plan we build together: gates G0..G6 (PLAN.md) and lanes. Status is a dated snapshot, declared, not live.
export const PLAN_SNAPSHOT = { asOf: '2026-12-05T16:00-05:00', basis: 'declared', source: 'Muse registrar ACK 20261205T2050Z + Claude ACK 20261205T2100Z' };
export const GATES = [
  { id: 'G0', name: 'Source recovery', status: 'started' }, { id: 'G1', name: 'Contracts', status: 'started' },
  { id: 'G2', name: 'Workspace', status: 'candidate' }, { id: 'G3', name: 'Live intelligence', status: 'open' },
  { id: 'G4', name: 'Calendar & academy', status: 'open' }, { id: 'G5', name: 'Integration', status: 'open' }, { id: 'G6', name: 'Release', status: 'open' },
];
export const LANES = [
  { id: 'GPT', role: 'contracts, SDK', status: 'kickoff filed' }, { id: 'Claude', role: 'PM, workspace', status: 'return filed' },
  { id: 'Muse', role: 'registrar', status: 'registered' }, { id: 'Grok', role: 'workbank, geometry', status: 'pending' },
  { id: 'Gemini', role: 'art, atlas, sky', status: 'pending' }, { id: 'DeepSeek', role: 'verification', status: 'pending' },
];
// Rotation by yaw (about Y) then pitch (about X); perspective with camera on +Z at distance dist.
export function rotateYP(p, yaw, pitch) {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = p[0] * cyw + p[2] * syw, z1 = -p[0] * syw + p[2] * cyw;
  return [x1, p[1] * cp - z1 * sp, p[1] * sp + z1 * cp];
}
export function perspective(c, dist, scale, cx, cy) { const k = dist / (dist - c[2]); return { x: cx + c[0] * k * scale, y: cy - c[1] * k * scale, z: c[2], k }; }
export function project(p, yaw, pitch, dist, scale, cx, cy) { return perspective(rotateYP(p, yaw, pitch), dist, scale, cx, cy); }
// Spin about Y then axial tilt about Z (Earth's frame into scene frame).
export function spinTilt(p, spin, tiltDeg = AXIAL_TILT_DEG) {
  const cs = Math.cos(spin), ss = Math.sin(spin), x = p[0] * cs + p[2] * ss, z = -p[0] * ss + p[2] * cs, t = -tiltDeg * DEG, ct = Math.cos(t), st = Math.sin(t);
  return [x * ct - p[1] * st, x * st + p[1] * ct, z];
}

// ---------- SPORT: anatomy model, muscle groups, workout library, glass heart ----------
export const MUSCLE_GROUPS = [
  { id: 'chest', name: 'Chest', color: '#ff6b6b', side: 'front' }, { id: 'shoulders', name: 'Shoulders', color: '#ffa94d', side: 'both' },
  { id: 'biceps', name: 'Biceps', color: '#ffd43b', side: 'front' }, { id: 'triceps', name: 'Triceps', color: '#a9e34b', side: 'back' },
  { id: 'forearms', name: 'Forearms', color: '#69db7c', side: 'both' }, { id: 'abs', name: 'Abs', color: '#38d9a9', side: 'front' },
  { id: 'obliques', name: 'Obliques', color: '#3bc9db', side: 'both' }, { id: 'upperback', name: 'Upper back', color: '#4dabf7', side: 'back' },
  { id: 'lowerback', name: 'Lower back', color: '#748ffc', side: 'back' }, { id: 'glutes', name: 'Glutes', color: '#9775fa', side: 'back' },
  { id: 'quads', name: 'Quads', color: '#da77f2', side: 'front' }, { id: 'hamstrings', name: 'Hamstrings', color: '#f783ac', side: 'back' },
  { id: 'calves', name: 'Calves', color: '#ff8787', side: 'back' },
];
export const PRESETS = { Push: ['chest', 'shoulders', 'triceps'], Pull: ['upperback', 'biceps', 'forearms'], Legs: ['quads', 'hamstrings', 'glutes', 'calves'], Core: ['abs', 'obliques', 'lowerback'] };
// Which side of the body to show for a selection: 'back' when back-side groups outnumber front-side ones, 'front' for the reverse, null when even.
export function facingFor(groups) {
  let f = 0, b = 0; for (const id of groups) { const g = MUSCLE_GROUPS.find((m) => m.id === id); if (!g) continue; if (g.side === 'front') f++; else if (g.side === 'back') b++; }
  return b > f ? 'back' : f > b ? 'front' : null;
}
// Real anatomy: Z-Anatomy / BodyParts3D surface meshes (CC BY-SA 4.0), simplified by tools/anatomy/bake.py into anatomy-data.mjs.
// Sport frame: y up, z forward (the person faces +z), +x = the person's left, feet at y = -1.465, about 2.93 units tall.
// v0.6: the anatomy data loads on demand (the live page fetches it only when Sport opens), so it is installed with setAnatomy().
let ANATOMY = null;
export const ANATOMY_INFO = Object.freeze({ version: 'mens-anatomy/1.0', license: 'CC BY-SA 4.0', attribution: 'Meshes derived from Z-Anatomy (Kervyn, Zielinski, Vinent; CC BY-SA 4.0), itself derived from BodyParts3D, \u00a9 The Database Center for Life Science (CC BY-SA 2.1 JP; now CC BY 4.0). Simplified for MENS-001; this derived data is shared under CC BY-SA 4.0. Education only, not for clinical use.' });
export function anatomyReady() { return !!ANATOMY; }
export function setAnatomy(a) {
  if (!a || !a.muscle || !a.skin || !a.heart) throw Error('anatomy data incomplete');
  ANATOMY = a; const H = a.heart;
  CHAMBERS.splice(0, CHAMBERS.length, { id: 'lv', name: 'Left ventricle', p: H.anchors.lv }, { id: 'rv', name: 'Right ventricle', p: H.anchors.rv }, { id: 'ra', name: 'Right atrium', p: H.anchors.ra }, { id: 'la', name: 'Left atrium', p: H.anchors.la });
  VESSELS.splice(0, VESSELS.length, ...[
    { id: 'aorta', name: 'Aorta', tint: '#ff4d6d', flow: H.flow.aorta, p: H.labels.aorta },
    { id: 'svc', name: 'Superior vena cava', tint: '#748ffc', flow: H.flow.svc, p: H.labels.svc },
    { id: 'ivc', name: 'Inferior vena cava', tint: '#748ffc', flow: H.flow.ivc, p: H.labels.ivc },
  ].filter((v) => v.flow && v.p));
  return true;
}
export function b64bytes(s) {
  if (typeof atob === 'function') { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  return new Uint8Array(Buffer.from(s, 'base64'));
}
const u16 = (s) => { const b = b64bytes(s); return new Uint16Array(b.buffer, b.byteOffset, b.byteLength >> 1); };
function dequant(q, lo, qs) { const p = new Float32Array(q.length); for (let i = 0; i < q.length; i += 3) { p[i] = lo[0] + q[i] * qs[0]; p[i + 1] = lo[1] + q[i + 1] * qs[1]; p[i + 2] = lo[2] + q[i + 2] * qs[2]; } return p; }
export function faceNormals(pos, tri) {
  const fn = new Float32Array(tri.length);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    fn[t] = nx / l; fn[t + 1] = ny / l; fn[t + 2] = nz / l;
  }
  return fn;
}
const MESHES = {};
export function muscleMesh(lod = 'hi') { if (!ANATOMY) throw Error('anatomy not loaded');
  if (MESHES['m' + lod]) return MESHES['m' + lod];
  const A = ANATOMY.muscle, L = A[lod]; if (!L) throw Error('lod ' + lod);
  const pos = dequant(u16(L.V), ANATOMY.lo, ANATOMY.qs), tri = u16(L.T), sid = b64bytes(L.S);
  const structs = A.names.map((name, i) => ({ name, group: A.group[i] >= 0 ? MUSCLE_GROUPS[A.group[i]].id : null, rank: A.rank[i], tendon: !!A.tendon[i], two: !!(A.two && A.two[i]) }));
  return (MESHES['m' + lod] = { lod, pos, tri, sid, structs, fn: faceNormals(pos, tri), nv: L.nv, nt: L.nt });
}
export function skinMesh() { if (!ANATOMY) throw Error('anatomy not loaded');
  if (MESHES.skin) return MESHES.skin;
  const L = ANATOMY.skin, pos = dequant(u16(L.V), ANATOMY.lo, ANATOMY.qs), tri = u16(L.T);
  return (MESHES.skin = { pos, tri, fn: faceNormals(pos, tri), nv: L.nv, nt: L.nt });
}
// Heart in its own frame: same axes as the body, myocardium scaled to fit [-1, 1].
export function heartMesh() { if (!ANATOMY) throw Error('anatomy not loaded');
  if (MESHES.heart) return MESHES.heart;
  const H = ANATOMY.heart, pos = dequant(u16(H.V), H.hlo, H.hqs), tri = u16(H.T), kind = b64bytes(H.K);
  return (MESHES.heart = { pos, tri, kind, kinds: H.kinds, fn: faceNormals(pos, tri), parts: H.parts, anchors: H.anchors, flow: H.flow, labels: H.labels, mid: H.frame_mid, half: H.frame_half, nv: H.nv, nt: H.nt });
}
// Area-weighted centroid of each group, for the whole group and for each side (+x = the person's left).
export function meshGroupCentroids(mesh) {
  const acc = {};
  for (let t = 0; t < mesh.tri.length; t += 3) {
    const g = mesh.structs[mesh.sid[t / 3]].group; if (!g) continue;
    const a = mesh.tri[t] * 3, b = mesh.tri[t + 1] * 3, c = mesh.tri[t + 2] * 3, P = mesh.pos;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const w = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    const m = [(P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3];
    const o = (acc[g] ||= { c: [0, 0, 0, 0], l: [0, 0, 0, 0], r: [0, 0, 0, 0] });
    for (const k of ['c', m[0] >= 0 ? 'l' : 'r']) { o[k][0] += m[0] * w; o[k][1] += m[1] * w; o[k][2] += m[2] * w; o[k][3] += w; }
  }
  const fin = (v) => (v[3] ? [v[0] / v[3], v[1] / v[3], v[2] / v[3]] : null);
  return Object.fromEntries(Object.entries(acc).map(([g, o]) => [g, { c: fin(o.c), l: fin(o.l) || fin(o.c), r: fin(o.r) || fin(o.c) }]));
}
// Pick: front-most front-facing triangle containing (x, y). proj = [sx, sy, depth] per vertex (depth larger = nearer); facing[t] > 0 = faces the camera.
export function pickMesh(mesh, proj, facing, x, y) {
  let best = -1, bz = -Infinity;
  for (let t = 0, f = 0; t < mesh.tri.length; t += 3, f++) {
    if (!(facing[f] > 0)) continue;
    const a = mesh.tri[t] * 3, b = mesh.tri[t + 1] * 3, c = mesh.tri[t + 2] * 3;
    const ax = proj[a], ay = proj[a + 1], bx = proj[b], by = proj[b + 1], cx = proj[c], cy = proj[c + 1];
    const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by), d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy), d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
    if ((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) continue;
    // depth interpolated at the cursor (barycentric), so where slanted surfaces overlap the one in front wins
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (!den) continue;
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den;
    const z = u * proj[a + 2] + v * proj[b + 2] + (1 - u - v) * proj[c + 2]; if (z > bz) { bz = z; best = f; }
  }
  if (best < 0) return null;
  const s = mesh.structs[mesh.sid[best]], a = mesh.tri[best * 3] * 3;
  return { tri: best, name: s.name, group: s.group, side: mesh.pos[a] >= 0 ? 'left' : 'right' };
}
// Generic point pick kept for label hit-tests: nearest-to-camera point within radius px.
export function pickGroup(projected, x, y, radius = 12) {
  let best = null; for (const q of projected) { if (!q.group) continue; const d = Math.hypot(q.x - x, q.y - y); if (d <= radius && (!best || q.z > best.z)) best = q; }
  return best ? best.group : null;
}
// Workout library: general fitness guidance, not medical advice and not personal data.
const X = (name, dose, kit, level) => ({ name, dose, kit, level });
export const WORKOUTS = {
  chest: [X('Push-up', '3 × 10–15', 'Bodyweight', 'Beginner'), X('Barbell bench press', '4 × 6–10', 'Barbell', 'Intermediate'), X('Incline dumbbell press', '3 × 8–12', 'Dumbbells', 'Intermediate'), X('Cable fly', '3 × 12–15', 'Cable', 'Beginner'), X('Dip, chest lean', '3 × 8–12', 'Parallel bars', 'Intermediate')],
  shoulders: [X('Overhead press', '4 × 6–10', 'Barbell', 'Intermediate'), X('Lateral raise', '3 × 12–15', 'Dumbbells', 'Beginner'), X('Face pull', '3 × 12–15', 'Cable or band', 'Beginner'), X('Arnold press', '3 × 10–12', 'Dumbbells', 'Intermediate'), X('Pike push-up', '3 × 8–12', 'Bodyweight', 'Beginner')],
  biceps: [X('Barbell curl', '3 × 8–12', 'Barbell', 'Beginner'), X('Hammer curl', '3 × 10–12', 'Dumbbells', 'Beginner'), X('Incline dumbbell curl', '3 × 10–12', 'Dumbbells', 'Intermediate'), X('Chin-up', '3 × 6–10', 'Pull-up bar', 'Intermediate')],
  triceps: [X('Close-grip bench press', '3 × 6–10', 'Barbell', 'Intermediate'), X('Rope pushdown', '3 × 12–15', 'Cable', 'Beginner'), X('Overhead extension', '3 × 10–12', 'Dumbbell or cable', 'Beginner'), X('Bench dip', '3 × 12–15', 'Bench', 'Beginner')],
  forearms: [X("Farmer's carry", '3 × 40 m', 'Dumbbells or kettlebells', 'Beginner'), X('Wrist curl', '3 × 15', 'Dumbbells', 'Beginner'), X('Reverse curl', '3 × 12', 'EZ bar', 'Beginner'), X('Dead hang', '3 × 30–45 s', 'Pull-up bar', 'Beginner')],
  abs: [X('Plank', '3 × 30–60 s', 'Bodyweight', 'Beginner'), X('Hanging knee raise', '3 × 10–15', 'Pull-up bar', 'Intermediate'), X('Dead bug', '3 × 10 per side', 'Bodyweight', 'Beginner'), X('Cable crunch', '3 × 12–15', 'Cable', 'Beginner'), X('Ab wheel rollout', '3 × 8–12', 'Ab wheel', 'Advanced')],
  obliques: [X('Side plank', '3 × 30 s per side', 'Bodyweight', 'Beginner'), X('Pallof press', '3 × 10 per side', 'Cable or band', 'Beginner'), X('Cable woodchop', '3 × 12 per side', 'Cable', 'Intermediate'), X('Russian twist', '3 × 20', 'Plate or ball', 'Beginner')],
  upperback: [X('Pull-up', '4 × 5–10', 'Pull-up bar', 'Intermediate'), X('Bent-over row', '4 × 8–10', 'Barbell', 'Intermediate'), X('Lat pulldown', '3 × 10–12', 'Cable', 'Beginner'), X('Seated cable row', '3 × 10–12', 'Cable', 'Beginner'), X('Shrug', '3 × 12–15', 'Dumbbells', 'Beginner')],
  lowerback: [X('Back extension', '3 × 12–15', 'Roman chair', 'Beginner'), X('Romanian deadlift', '3 × 8–10', 'Barbell', 'Intermediate'), X('Bird dog', '3 × 10 per side', 'Bodyweight', 'Beginner'), X('Superman hold', '3 × 20–30 s', 'Bodyweight', 'Beginner')],
  glutes: [X('Hip thrust', '4 × 8–12', 'Barbell and bench', 'Intermediate'), X('Bulgarian split squat', '3 × 8–10 per side', 'Dumbbells', 'Intermediate'), X('Glute bridge', '3 × 15', 'Bodyweight', 'Beginner'), X('Step-up', '3 × 10 per side', 'Box', 'Beginner'), X('Cable kickback', '3 × 12 per side', 'Cable', 'Beginner')],
  quads: [X('Back squat', '4 × 5–8', 'Barbell', 'Intermediate'), X('Goblet squat', '3 × 10–12', 'Kettlebell', 'Beginner'), X('Leg press', '3 × 10–12', 'Machine', 'Beginner'), X('Walking lunge', '3 × 10 per side', 'Dumbbells', 'Beginner'), X('Leg extension', '3 × 12–15', 'Machine', 'Beginner')],
  hamstrings: [X('Romanian deadlift', '4 × 8–10', 'Barbell', 'Intermediate'), X('Lying leg curl', '3 × 10–12', 'Machine', 'Beginner'), X('Nordic curl', '3 × 4–6', 'Partner or anchor', 'Advanced'), X('Kettlebell swing', '3 × 15', 'Kettlebell', 'Intermediate')],
  calves: [X('Standing calf raise', '4 × 12–15', 'Machine or step', 'Beginner'), X('Seated calf raise', '3 × 15–20', 'Machine', 'Beginner'), X('Single-leg calf raise', '3 × 12 per side', 'Step', 'Beginner'), X('Jump rope', '3 × 60 s', 'Rope', 'Beginner')],
};
// Cardio: sessions by heart-rate zone (% of maximum heart rate). General guidance only.
export const HR_ZONES = [
  { z: 1, name: 'Recovery', lo: 50, hi: 60 }, { z: 2, name: 'Endurance', lo: 60, hi: 70 }, { z: 3, name: 'Tempo', lo: 70, hi: 80 },
  { z: 4, name: 'Threshold', lo: 80, hi: 90 }, { z: 5, name: 'Max effort', lo: 90, hi: 100 },
];
export const CARDIO = [
  { name: 'Easy run', dose: '30–45 min', zone: 2, note: 'Conversational pace' }, { name: 'Long run', dose: '60–90 min', zone: 2, note: 'Build endurance slowly' },
  { name: 'Tempo run', dose: '20 min after warm-up', zone: 3, note: 'Comfortably hard' }, { name: 'Intervals', dose: '6 × 400 m, 90 s rest', zone: 4, note: 'Warm up first' },
  { name: 'Hill sprints', dose: '8 × 10 s, walk back', zone: 5, note: 'Full recovery between' }, { name: 'Cycling', dose: '30–60 min', zone: 2, note: 'Low impact' },
  { name: 'Rowing', dose: '5 × 500 m, 2 min rest', zone: 4, note: 'Drive with the legs' },
];
// Illustrative beat tempo for the glass heart: midpoint of the zone as % of a nominal 180 bpm maximum. Not measured.
export function illustrativeBpm(zone) { const Z = HR_ZONES.find((h) => h.z === zone) || HR_ZONES[0]; return Math.round(((Z.lo + Z.hi) / 2 / 100) * 180); }
export function workoutsFor(groups) { return groups.filter((g) => WORKOUTS[g]).map((g) => ({ group: g, name: (MUSCLE_GROUPS.find((m) => m.id === g) || {}).name, items: WORKOUTS[g] })); }
// Glass heart from the real heart mesh (myocardium, valves, coronary vessels, great vessels). The source has no pulmonary trunk or pulmonary veins.
export const CHAMBERS = []; // filled by setAnatomy()
export const VESSELS = [];  // filled by setAnatomy()
// Point at fraction t along a polyline (by length).
export function alongPolyline(pts, t) {
  const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); seg.push(l); L += l; }
  let d = Math.max(0, Math.min(1, t)) * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? Math.min(1, d / seg[i]) : 0; return [0, 1, 2].map((k) => pts[i][k] + (pts[i + 1][k] - pts[i][k]) * u); } d -= seg[i]; }
  return pts[0].slice();
}
// Lub-dub beat envelope in [0,1] for phase in beats.
export function beat(phase) { const f = phase - Math.floor(phase); return Math.exp(-((f - 0.05) ** 2) / 0.002) + 0.6 * Math.exp(-((f - 0.3) ** 2) / 0.003); }

// ---------- CHRONOS: calendar import (.ics, RFC 5545 subset) ----------
// Parsed in the browser only. Recurring events (RRULE: DAILY, WEEKLY with BYDAY, MONTHLY by day or nth weekday, YEARLY) are expanded; EXDATE honoured.
// Times with Z are converted to local wall time by `localize`; times with TZID or no zone are kept as written (wall time).
const ICS_MAX = 5 * 1024 * 1024;
export function unfoldICS(text) { return String(text).replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, ''); }
const icsText = (v) => v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
const pad2 = (n) => String(n).padStart(2, '0');
export function localDeviceTime(d) { return { date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`, time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}` }; }
export function icsTime(params, value, localize = localDeviceTime) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z?))?$/.exec(value.trim()); if (!m) return null;
  const date = `${m[1]}-${m[2]}-${m[3]}`; civilDate(date);
  if (!m[4] || /VALUE=DATE(?!-)/i.test(params)) return { date, time: null };
  if (m[7] === 'Z') return localize(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))));
  return { date, time: `${m[4]}:${m[5]}` };
}
export function parseICS(text, { localize = localDeviceTime } = {}) {
  if (String(text).length > ICS_MAX) throw Error('ics: file larger than 5 MB');
  const lines = unfoldICS(text).split('\n'); const events = []; let cur = null, skipped = 0, depth = 0;
  for (const raw of lines) {
    const line = raw.trimEnd(); if (!line) continue;
    if (/^BEGIN:VEVENT$/i.test(line)) { cur = { uid: '', title: '', location: '', start: null, end: null, rrule: null, exdates: [] }; continue; }
    if (/^BEGIN:/i.test(line) && cur) { depth++; continue; }
    if (/^END:/i.test(line) && cur && depth) { depth--; continue; }
    if (/^END:VEVENT$/i.test(line)) { if (cur && cur.start) events.push(cur); else skipped++; cur = null; continue; }
    if (!cur || depth) continue;
    const i = line.indexOf(':'); if (i < 0) continue; const head = line.slice(0, i), value = line.slice(i + 1); const [name, ...ps] = head.split(';'); const params = ps.join(';');
    try {
      switch (name.toUpperCase()) {
        case 'UID': cur.uid = value.trim(); break;
        case 'SUMMARY': cur.title = icsText(value); break;
        case 'LOCATION': cur.location = icsText(value); break;
        case 'DTSTART': cur.start = icsTime(params, value, localize); break;
        case 'DTEND': cur.end = icsTime(params, value, localize); break;
        case 'RRULE': cur.rrule = Object.fromEntries(value.split(';').map((kv) => kv.split('=')).map(([k, v]) => [k.toUpperCase(), v])); break;
        case 'EXDATE': for (const v of value.split(',')) { const t = icsTime(params, v, localize); if (t) cur.exdates.push(t.date); } break;
      }
    } catch { /* a malformed property drops only itself */ }
  }
  for (const e of events) { if (!e.title) e.title = '(untitled)'; if (!e.uid) e.uid = `${e.start.date}T${e.start.time || ''}|${e.title}`; }
  return { events, skipped };
}
const DOW = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
const ymd = (s) => s.split('-').map(Number);
const mk = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
function nthWeekday(y, m, wd, n) { const dim = daysInMonth(y, m); const days = []; for (let d = 1; d <= dim; d++) if (weekdayMon0(mk(y, m, d)) === wd) days.push(d); const d = n > 0 ? days[n - 1] : days[days.length + n]; return d ? mk(y, m, d) : null; }
// Occurrence dates of one event inside [from, to] (inclusive, YYYY-MM-DD), at most `max`.
export function occurrences(ev, from, to, max = 1000) {
  const out = [], start = ev.start.date, R = ev.rrule, ex = new Set(ev.exdates || []);
  const push = (d) => { if (d >= from && d <= to && !ex.has(d)) out.push(d); };
  if (!R) { push(start); return out; }
  const freq = (R.FREQ || '').toUpperCase(), iv = Math.max(1, parseInt(R.INTERVAL || '1', 10) || 1), count = R.COUNT ? parseInt(R.COUNT, 10) : Infinity;
  const until = R.UNTIL ? (/^\d{8}/.test(R.UNTIL) ? `${R.UNTIL.slice(0, 4)}-${R.UNTIL.slice(4, 6)}-${R.UNTIL.slice(6, 8)}` : null) : null;
  const end = until && until < to ? until : to; let n = 0, guard = 0;
  const emit = (d) => { if (d < start) return true; if (d > end || n >= count) return false; n++; push(d); return out.length < max; };
  const [y0, m0, d0] = ymd(start);
  if (freq === 'DAILY') { for (let d = start; guard++ < 40000; d = addDays(d, iv)) if (!emit(d)) break; }
  else if (freq === 'WEEKLY') {
    const by = (R.BYDAY ? R.BYDAY.split(',').map((x) => DOW[x.slice(-2).toUpperCase()]).filter((x) => x !== undefined) : [weekdayMon0(start)]).sort((a, b) => a - b);
    for (let wk = addDays(start, -weekdayMon0(start)); guard++ < 8000; wk = addDays(wk, 7 * iv)) { let go = true; for (const wd of by) { if (!emit(addDays(wk, wd))) { go = false; break; } } if (!go || wk > end) break; }
  } else if (freq === 'MONTHLY') {
    const nth = R.BYDAY && /^([+-]?\d)(MO|TU|WE|TH|FR|SA|SU)$/i.exec(R.BYDAY);
    for (let k = 0; guard++ < 3000; k += iv) { const t = (m0 - 1) + k, y = y0 + Math.floor(t / 12), m = (t % 12) + 1; if (mk(y, m, 1) > end) break;
      const d = nth ? nthWeekday(y, m, DOW[nth[2].toUpperCase()], +nth[1]) : d0 <= daysInMonth(y, m) ? mk(y, m, d0) : null; if (d && !emit(d)) break; }
  } else if (freq === 'YEARLY') { for (let y = y0; guard++ < 500; y += iv) { if (mk(y, 1, 1) > end) break; if (m0 === 2 && d0 === 29 && !isLeap(y)) continue; if (!emit(mk(y, m0, d0))) break; } }
  else push(start); // unsupported frequency: first occurrence only
  return out;
}
export function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
// All occurrences in [from, to], grouped by date, sorted by time (all-day first).
export function calendarIndex(events, from, to) {
  const idx = {};
  for (const e of events) for (const d of occurrences(e, from, to)) (idx[d] ||= []).push({ uid: e.uid, title: e.title, location: e.location, date: d, time: e.start.time, end: e.end && e.end.time, allDay: !e.start.time });
  for (const d in idx) idx[d].sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
  return idx;
}
// Imported events enter the GPT EventLog as declared, from the Director's own local input. Content-addressed ids: a changed event gets a new id.
export function calendarEvent(o, nowIso = new Date().toISOString()) {
  return { id: `cal-${hash32([o.uid, o.date, o.time || '', o.title].join('|'))}`, basis: 'declared', source: 'director-local-input', timestamp: o.time ? `${o.date}T${o.time}:00` : `${o.date}T00:00:00`, date: o.date, title: `${o.time || 'All day'} · ${o.title}`, imported: nowIso.slice(0, 10) };
}

// v0.6: entries read live from Google Calendar by the server enter the EventLog as observed (read, not typed in).
export function liveEvent(o, readAt) {
  return { id: `live-${hash32([o.date, o.time || '', o.title, o.source || ''].join('|'))}`, basis: 'observed', source: 'google-calendar-live', timestamp: o.time ? `${o.date}T${o.time}:00` : `${o.date}T00:00:00`, date: o.date, title: `${o.time || 'All day'} · ${o.title}`, read: readAt || null };
}

// ---------- DODECA: the year on a dodecahedron (12 faces = 12 months; days spiral out from each face's centre) ----------
export function dodecahedron() {
  const p = (1 + Math.sqrt(5)) / 2, q = 1 / p, V = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) V.push([a, b, c]); V.push([0, a * q, b * p], [a * q, b * p, 0], [a * p, 0, b * q]); }
  const N = []; for (const a of [-1, 1]) for (const b of [-1, 1]) N.push([0, a * p, b], [a * p, b, 0], [a, 0, b * p]);
  // turn the solid so one face sits on top
  const top = N[3].map((v) => v / Math.hypot(...N[3])), ang = Math.acos(top[1]), ax = [top[2], 0, -top[0]], al = Math.hypot(...ax), k = ax.map((v) => v / al);
  const rot = (v) => { const c = Math.cos(ang), s = Math.sin(ang), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], cr = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]]; return [0, 1, 2].map((i) => v[i] * c + cr[i] * s + k[i] * d * (1 - c)); };
  const r = Math.hypot(1, 1, 1), verts = V.map((v) => rot(v.map((x) => x / r)));
  const faces = N.map((n0) => { const n = rot(n0.map((v) => v / Math.hypot(...n0))); const dots = verts.map((v) => v[0] * n[0] + v[1] * n[1] + v[2] * n[2]); const mx = Math.max(...dots);
    const ids = dots.map((d, i) => [d, i]).filter(([d]) => d > mx - 1e-6).map(([, i]) => i); const c = [0, 1, 2].map((j) => ids.reduce((s, i) => s + verts[i][j], 0) / 5);
    const u = verts[ids[0]].map((v, j) => v - c[j]), ul = Math.hypot(...u); u.forEach((v, j) => (u[j] = v / ul)); const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    ids.sort((a, b) => { const A = verts[a].map((v, j) => v - c[j]), B = verts[b].map((v, j) => v - c[j]); return Math.atan2(A[0] * w[0] + A[1] * w[1] + A[2] * w[2], A[0] * u[0] + A[1] * u[1] + A[2] * u[2]) - Math.atan2(B[0] * w[0] + B[1] * w[1] + B[2] * w[2], B[0] * u[0] + B[1] * u[1] + B[2] * u[2]); });
    return { n, c, ids, u, w };
  });
  // order: top, upper ring, lower ring, bottom; rings by azimuth
  faces.sort((a, b) => (Math.round(b.n[1] * 4) - Math.round(a.n[1] * 4)) || (Math.atan2(a.n[0], a.n[2]) - Math.atan2(b.n[0], b.n[2])));
  return { verts, faces };
}
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
export function yearDodeca(year) {
  const { verts, faces } = dodecahedron(), days = [];
  const rin = Math.hypot(...faces[0].c.map((v, j) => v - (verts[faces[0].ids[0]][j] + verts[faces[0].ids[1]][j]) / 2));
  faces.forEach((f, mi) => { f.month = mi + 1; const n = daysInMonth(year, mi + 1);
    for (let d = 1; d <= n; d++) { const a = (d - 1) * GOLDEN, rr = Math.sqrt((d - 0.5) / 31) * rin * 0.86; days.push({ date: mk(year, mi + 1, d), month: mi + 1, day: d, face: mi, p: [0, 1, 2].map((j) => f.c[j] + (Math.cos(a) * f.u[j] + Math.sin(a) * f.w[j]) * rr) }); } });
  return { year, verts, faces, days };
}
// yaw/pitch that bring direction n to face the camera (+z) under rotateYP
export function faceAngles(n) { const yaw = Math.atan2(-n[0], n[2]), r = Math.hypot(n[0], n[2]); return { yaw, pitch: Math.atan2(n[1], r) }; }
export const SEASON_TINT = ['#7aa2ff', '#86b7ff', '#7fd6a0', '#8fdc7a', '#b9e36a', '#ffd166', '#ffc04d', '#ffad5a', '#ff9f68', '#f08a5d', '#c99a7a', '#9fb4ff'];

// ---------- Rooms: real Artemis pages each subsystem opens (declared; each page loaded on 2026-12-06) ----------
export const ARTEMIS_BASE = 'https://artemis.agoraxai.com';
export const ROOMS = [
  { sub: 'SPECVLA', name: 'ARCHÆON · Noösphere', path: '/brain' }, { sub: 'SPECVLA', name: 'Diana Moonshot', path: '/labs/diana-moonshot' }, { sub: 'SPECVLA', name: 'Frequency Sound', path: '/labs/sound-frequency' },
  { sub: 'LVDVS', name: 'George Aegean Quest', path: '/labs/george-aegean-quest' }, { sub: 'LVDVS', name: 'Girih · Turkish Geometry', path: '/labs/turkish-geometry-explorer' }, { sub: 'LVDVS', name: 'LEGO Build Studio', path: '/labs/lego-build-studio' },
  { sub: 'FORVM', name: 'ArtLoop', path: '/labs/artloop' }, { sub: 'FORVM', name: 'ArtPlex', path: '/labs/artplex' }, { sub: 'FORVM', name: 'CivicBid', path: '/labs/civicbid-intelligence-bridge' },
  { sub: 'MEMORIA', name: 'Türkiye Atlas', path: '/labs/turkiye-atlas' }, { sub: 'MEMORIA', name: "King's Highway Atlas", path: '/standalone/artemis-atlas-kings-highway-v0.html' }, { sub: 'MEMORIA', name: 'Troy Time Atlas', path: '/labs/troy-time-atlas' },
  { sub: 'MEMORIA', name: 'Octavian Rotunda (Sala Rotonda)', path: '/departments/art/sala-rotonda' }, { sub: 'LABS', name: 'All Artemis Labs', path: '/labs' },
];
export const ROOMS_CHECKED = '2026-12-06';

export { civilDate, EventLog };
