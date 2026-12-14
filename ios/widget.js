// Days Since: the factory sign "it has been N days since the last accident", for public status pages.
// SERVICES: the headline one first. Each has a keyless Statuspage-style feed at https://<host>/api/v2/incidents.json.
// To follow another service, change a line: its name, the host of that feed, the page that a tap opens, and whether
// the host also answers /api/v2/incidents/unresolved.json. Then put the host into "hosts" in widget.json.
// Widgets can neither read nor (on Android) open claude.com, so Claude's page is read and opened at the address that Statuspage itself gives it: <page id>.statuspage.io.
const SERVICES = [
  { id: "claude", name: "Claude", host: "tymt9n04zgry.statuspage.io", page: "https://tymt9n04zgry.statuspage.io", unresolved: true },
  { id: "openai", name: "OpenAI", host: "status.openai.com", page: "https://status.openai.com", unresolved: false },
  { id: "github", name: "GitHub", host: "www.githubstatus.com", page: "https://www.githubstatus.com", unresolved: true },
  { id: "cloudflare", name: "Cloudflare", host: "www.cloudflarestatus.com", page: "https://www.cloudflarestatus.com", unresolved: true },
];
const OUTAGE = ["major", "critical"];   // an outage is an incident to which the vendor itself gave this impact
const REFRESH = 15, WINDOW = 30, KEEP = 120;   // minutes between loads, days of dots, days of outages kept

// Dates and counts, from the builder's tested functions, as they are.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };

// The feed. An outage is kept as [start ms, end ms or 0 while it is open, id, title].
const getJSON = async url => { const r = await fetch(url); if (!r.ok) throw new Error("status page " + r.status); return r.json(); };
const listOf = j => (j && Array.isArray(j.incidents) ? j.incidents : null);
const readService = async (s, old, now) => {
  const base = "https://" + s.host + "/api/v2/", ms = v => Date.parse(v) || 0;
  const [feed, open] = await Promise.all([getJSON(base + "incidents.json").then(listOf, () => null), s.unresolved ? getJSON(base + "incidents/unresolved.json").then(listOf, () => null) : null]);
  if (!feed && !open) throw new Error("no reply from " + s.host);
  const seen = new Map(), spans = new Map(((old && old.spans) || []).map(p => [p[2], p]));
  for (const i of [...(open || []), ...(feed || [])]) if (i && i.id && !seen.has(i.id)) seen.set(i.id, i);
  let minor = false, from = (old && old.from) || now;
  for (const i of feed || []) from = Math.min(from, ms(i.created_at) || from);   // the feed holds only the newest incidents: the day where it starts
  for (const i of seen.values()) {
    const start = ms(i.started_at || i.created_at), over = !!i.resolved_at || i.status === "resolved" || i.status === "postmortem";
    if (OUTAGE.includes(i.impact) && start) spans.set(i.id, [start, over ? Math.max(start, ms(i.resolved_at || i.updated_at) || now) : 0, i.id, String(i.name || "").slice(0, 60)]);
    else { spans.delete(i.id); minor = minor || (!over && i.impact === "minor"); }
  }
  if (s.unresolved ? open : feed) for (const p of spans.values()) if (!p[1] && !seen.has(p[2])) p[1] = now;   // it was open, and the page lists it no more
  return { at: now, from, minor, spans: [...spans.values()].sort((a, b) => b[0] - a[0]).filter((p, n) => n === 0 || !p[1] || p[1] > now - KEEP * DAY).slice(0, 60) };
};

// What the sign says about 1 service at the moment `now`: whole calendar days in the person's zone.
const view = (s, st, now, zone) => {
  const spans = (st && st.spans) || [], today = dayOf(now, zone), page = s.page;
  const open = spans.filter(p => !p[1]).sort((a, b) => a[0] - b[0])[0], last = spans.filter(p => p[1]).sort((a, b) => b[1] - a[1])[0];
  const first = st && st.from ? dayOf(st.from, zone) : today, lastDay = last ? dayOf(last[1], zone) : first, bad = new Set();
  for (const p of spans) for (let d = dayOf(p[0], zone), end = Math.min(today, dayOf(p[1] || now, zone)); d <= end; d++) bad.add(d);
  const days = open ? 0 : Math.max(0, today - lastDay);
  return { s, ok: !!st, now, open, last, lastDay, days, more: !open && !last, minor: !!(st && st.minor) && !open, late: !!st && now - st.at > 2 * REFRESH * 60000, at: st ? st.at : 0,
    best: Math.max(days, bestStreak(d => !bad.has(d), first + 1, today)), dots: Array.from({ length: WINDOW }, (_, n) => { const d = today - WINDOW + 1 + n; return bad.has(d) ? 1 : d <= first ? null : 0; }),   // the feed's first day is not whole: it counts as not known
    url: open ? page + "/incidents/" + open[2] : page };
};
const say = v => (v.ok ? v.days + (v.more ? "+" : "") : "–");

// The look: a white enamel board, a safety-green band, black ink. Red only while a service is down.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = (light, dark) => ({ light, dark });
const GROUND = P("#FFFFFF", "#121514"), INK = P("#111111", "#F2F4F3"), GRAY = P("#111111B3", "#F2F4F3B3"), TRACK = P("#11111126", "#F2F4F333");
const GREEN = "#0B7A43", RED = "#C4122F", ALERT = P("#C4122F", "#FF6B5E"), LEAF = P("#0B7A43", "#34B872"), WHITE = "#FFFFFF";
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
// The motif: the write-in number box of the sign, ruled in the ink. While the service is down it is solid red with a white 0.
// On a tinted Home Screen the rule and the number stay apart: the box is open, and a fill takes the tint under white words.
const plate = (v, w, h, font) => ZStack({ width: w, height: h },
  v.open ? RoundedRectangle({ radius: 10, fill: RED, accentable: true }) : RoundedRectangle({ radius: 8.5, stroke: INK, lineWidth: 3, width: w - 3, height: h - 3 }),
  t(say(v), say(v).length > 2 ? (font > 34 ? 34 : 28) : font, "bold", { color: v.open ? WHITE : INK, minScale: 0.7, contentTransition: "numericText", accentable: !v.open }));
// How long it is down: a clock that runs through the first day, then whole days.
const clock = (v, font) => { const n = Math.floor((v.now - v.open[0]) / DAY), o = { font, weight: "semibold", color: ALERT, lineLimit: 1, ...LEFT };
  return n ? Text(count(n, "day"), o) : Text({ date: v.open[0], style: "timer", monospacedDigit: true, ...o }); };
// The quiet line under the name: how long it is down, or when it was last down.
const state = (v, font, locale) => {
  if (!v.ok) return t("not read yet", font, "regular", { color: GRAY });
  if (v.open) return HStack({ spacing: 4, ...LEFT }, Text("down for", { font, weight: "semibold", color: ALERT, lineLimit: 1, fixedSize: true }), clock(v, font));
  if (v.late) return HStack({ spacing: 4, ...LEFT }, Text("checked", { font, color: GRAY, lineLimit: 1, fixedSize: true }), Text({ date: v.at, style: "relative", font, color: GRAY, lineLimit: 1, maxWidth: "infinity" }));
  if (v.minor) return Text("minor issue now", { font, color: GRAY, lineLimit: 1, ...LEFT });
  return t(v.last && v.days === 0 ? "was down today" : "was last down" + (v.last ? " " + sayDay(v.lastDay, locale, { month: "short", day: "numeric" }) : ""), font, "regular", { color: GRAY, minScale: 0.87, ...LEFT });
};
// The sign: the band from edge to edge, and the board under it.
const sign = (down, f, extra, ...body) => VStack({ fullBleed: true, padding: 0, spacing: 0, containerBackground: { linear: [GROUND, GROUND] }, tint: LEAF, color: INK, lineGap: 3, ...FULL },
  ZStack({ height: 52, maxWidth: "infinity" }, Rectangle({ fill: down ? RED : GREEN, accentable: true }),
    HStack({ spacing: 8, padding: { horizontal: 20 }, maxWidth: "infinity" }, Text("It has been", { font: f === "small" || f === "medium" ? 15 : 17, weight: "semibold", color: WHITE, lineLimit: 1, ...LEFT }), extra)),
  VStack({ align: "leading", spacing: 0, padding: { top: 12, horizontal: 20, bottom: 20 }, ...FULL }, body));
const lead = (v, w, h, font, size, locale) => Link(v.url, HStack({ spacing: 12, height: h, margin: { leading: -4 }, maxWidth: "infinity" }, plate(v, w, h, font),
  VStack({ align: "leading", spacing: 6, ...LEFT }, t("days since " + v.s.name, size, "semibold"), state(v, 15, locale))));
// 1 dot a day, today at the right with a ring: red on a day with an outage, faint on a clean one, a small one for a day before the feed starts.
const strip = (v, w) => HStack({ spacing: (w - WINDOW * 7) / (WINDOW - 1), height: 10, label: v.s.name + ": " + count(v.dots.filter(d => d === 1).length, "day") + " with an outage in the last " + WINDOW },
  v.dots.map((d, n) => { const dot = Circle({ fill: d === 1 ? ALERT : TRACK, padding: d === null ? 2 : 0, width: 7, height: 7 });
    return n < WINDOW - 1 ? dot : ZStack({ width: 7, height: 7 }, dot, Circle({ stroke: INK, lineWidth: 1.5, width: 5.5, height: 5.5 })); }));
const row = (v, w) => Link(v.url, VStack({ align: "leading", spacing: 6, height: 34, maxWidth: "infinity" },
  HStack({ spacing: 6, height: 18, maxWidth: "infinity" }, t(v.s.name, 15, "semibold", { fixedSize: true }),
    v.open ? Text("down", { font: 15, weight: "semibold", color: ALERT, lineLimit: 1, fixedSize: true }) : v.minor ? Text("minor issue", { font: 15, color: GRAY, lineLimit: 1, fixedSize: true }) : null,
    v.open ? clock(v, 15) : null, Spacer({ minLength: 4 }), t(count(say(v), "day"), 15, "semibold", { color: v.open ? ALERT : INK, fixedSize: true })), strip(v, w)));   // a live text takes the row: the Spacer keeps the count at the far end
// The run now against the longest run that the widget knows of.
const record = (v, w) => HStack({ spacing: 8, height: 36, maxWidth: "infinity" }, t(v.s.name, 15, "semibold", { width: 92, frameAlign: "leading" }),
  ZStack({ align: "leading", clip: "capsule", width: w - 216, height: 8, label: v.s.name + ": " + v.days + " of " + v.best + " days" }, Rectangle({ fill: TRACK }), Rectangle({ fill: LEAF, width: Math.max(v.days > 0 ? 8 : 0, (w - 216) * (v.best ? v.days / v.best : 0)), accentable: true })),
  t(v.days + " of " + count(v.best, "day"), 15, "regular", { color: GRAY, width: 108, frameAlign: "trailing" }));

widget = {
  layout: 2,
  initialState: { by: {} },
  refreshMinutes: REFRESH,
  async load(ctx) {   // each service by itself: one page that fails keeps its last reading, and its line says since when
    const by = { ...ctx.state.by }, got = await Promise.all(SERVICES.map(s => readService(s, by[s.id], ctx.now).catch(() => null)));
    if (!got.some(Boolean)) throw new Error("no status page answered");
    got.forEach((g, n) => { if (g) by[SERVICES[n].id] = g; });
    ctx.state.by = by;
  },
  timeline(ctx) { return midnights(ctx.now); },   // the count goes up at midnight with no load
  relevantNow(ctx) { return SERVICES.some(s => ((ctx.state.by[s.id] || {}).spans || []).some(p => !p[1])); },
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, w = ctx.width - 40, all = SERVICES.map(s => view(s, ctx.state.by[s.id], ctx.now, ctx.timeZone)), v = all[0], rest = all.slice(1), down = !!v.open;
    const again = Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Refresh", font: 17, style: "bold", color: "#FFFFFFD9", width: 32, height: 32, frameAlign: "trailing" }));
    if (!all.some(a => a.ok)) return sign(false, f, f === "small" ? null : again, VStack({ align: "leading", spacing: 4, ...FULL, frameAlign: "leading" }, t(ctx.loadError ? "No status pages now" : "Reading the status pages", f === "small" ? 13 : 15, "semibold", { lineLimit: 2 })));
    if (f === "small") { const short = v.s.name.length <= 6, live = down && ctx.now - v.open[0] < DAY;   // 1 line holds a short name and 2 words, or a clock
      return sign(down, f, null, VStack({ align: "leading", spacing: 0, ...FULL },
        HStack({ spacing: 8, height: 54, margin: { leading: -4 } }, Link(v.url, plate(v, 68, 54, 34)), t("days\nsince", 15, "semibold", { lineLimit: 2 })), Spacer({ minLength: 8 }),
        HStack({ spacing: 4, height: 16, ...LEFT }, t(v.s.name, 13, "semibold", { fixedSize: true }),
          !short ? null : live ? Text({ date: v.open[0], style: "timer", font: 13, weight: "semibold", color: ALERT, monospacedDigit: true, lineLimit: 1, maxWidth: "infinity" })
            : down ? Text("is down", { font: 13, weight: "semibold", color: ALERT, lineLimit: 1 }) : Text("was down", { font: 13, color: GRAY, lineLimit: 1 })))); }
    if (f === "medium") { const room = r => r.s.name.length + 4, sum = rest.reduce((n, r) => n + room(r), 0), one = rest.length && room(rest[0]) <= 11 ? 84 : 0;   // the 2nd name stands under the hero's words
      return sign(down, f, again, lead(v, 76, 44, 34, 15, ctx.locale), HStack({ spacing: 0, height: 32, margin: { top: 2 }, maxWidth: "infinity" }, rest.map((r, n) => Link(r.url,
        HStack({ spacing: 4, height: 32, width: one ? (n ? (w - one) * room(r) / (sum - room(rest[0])) : one) : w * room(r) / sum, frameAlign: "leading" }, t(r.s.name, 13, "regular", { color: GRAY }), t(say(r), 13, "semibold", { color: r.open ? ALERT : INK }),
          r.open ? Icon("warning", { label: "Down now", font: 17, style: "fill", color: ALERT }) : null))))); }
    const xl = f === "extraLarge";
    return sign(down, f, again, lead(v, 100, 64, 48, 17, ctx.locale),
      VStack({ spacing: 6, margin: { top: 14 }, maxWidth: "infinity" }, strip(v, w), HStack({ maxWidth: "infinity" }, t(WINDOW + " days ago", 13, "regular", { color: GRAY }), Spacer({ minLength: 8 }), t("today", 13, "regular", { color: GRAY }))),
      VStack({ spacing: 20, margin: { top: 22 }, maxWidth: "infinity" }, rest.map(r => row(r, w))),
      xl ? VStack({ align: "leading", spacing: 0, margin: { top: 24 }, maxWidth: "infinity" }, t("Run against the record", 17, "semibold", { height: 28 }), all.map(a => record(a, w))) : null);
  },
};
