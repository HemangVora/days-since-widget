// Days Since: the factory sign "it has been N days since the last accident", for public status pages.
// SERVICES: the headline one first. Each has a keyless Statuspage-style feed at https://<host>/api/v2/incidents.json.
// To follow another service, change a line: its name, the host of that feed, the page that a tap opens, and whether
// the host also answers /api/v2/incidents/unresolved.json. Then put the host into "hosts" in widget.json.
// Widgets can neither read nor open claude.com, so Claude's page is read and opened at the address that Statuspage itself gives it: <page id>.statuspage.io.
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
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));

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
const num = v => (v.ok ? v.days + (v.more ? "+" : "") : "");

// The look: the whole widget is the safety-green sign, and the count stands on its white write-in plate. The sign is red while the headline service is down.
const M = Modifier, { Normal, SemiBold, Bold, ExtraBold } = FontWeight, mid = Alignment.CenterVertically, gap = Arrangement.spacedBy, P = ColorProvider;
const WHITE = "#FFFFFF", INK = "#0C1A13", RED = "#C4122F", PLATE = P("#FFFFFF", "#E3EBE6"), DIM = Color("#FFFFFF").copy({ alpha: 0.3 }), FAINT = Color("#FFFFFF").copy({ alpha: 0.1 });
const LOOKS = { up: { ground: P("#0B6B3C", "#0A4F2D"), soft: P("#D3EBDD", "#C6DFD1"), disc: P("#08552F", "#073D22") }, down: { ground: P("#C4122F", "#8A1024"), soft: P("#FFE1E5", "#F6D3D8"), disc: P("#9C0E25", "#6B0C1C") } };
const t = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 ? { lineHeight: size * 1.3 } : {}), ...more });
const wide = (s, size) => [...String(s)].reduce((w, c) => w + (c >= "A" && c <= "Z" ? 0.7 : c >= "0" && c <= "9" ? 0.6 : 0.55), 0) * size;   // the room that a line takes
const pick = (room, size, ...texts) => texts.find(x => wide(x, size) <= room * 0.97) ?? texts[texts.length - 1];   // the longest form that fits
// The motif: the plate into which the sign's number is written. Red digits while that service is down.
const plate = (v, m, w, h) => Box(m.background(v.ok ? PLATE : DIM, RoundedCornerShape(12)), { contentAlignment: Alignment.Center },
  v.ok ? Text(num(v), M.padding({ horizontal: 8 }), { autoSize: TextAutoSize.StepBased({ minFontSize: 20, maxFontSize: Math.max(22, Math.min(80, Math.floor(h / 1.25), Math.floor((w - 16) / (0.62 * num(v).length)))) }), fontWeight: ExtraBold, color: v.open ? RED : INK, letterSpacing: 0, maxLines: 1, fontFeatureSettings: "tnum" }) : null);
const mini = v => Box(M.size(38, 28).background(v.ok ? PLATE : DIM, RoundedCornerShape(8)), { contentAlignment: Alignment.Center }, v.ok ? t(num(v), num(v).length > 3 ? 13 : 15, Bold, v.open ? RED : INK, M, { fontFeatureSettings: "tnum" }) : null);
// How long it is down: a clock that runs through the first day, then whole days.
const clock = v => { const n = Math.floor((v.now - v.open[0]) / DAY); return n ? t(count(n, "day"), 13, SemiBold, WHITE) : Chronometer({ base: v.open[0], fontSize: 13, fontWeight: SemiBold, color: WHITE }); };
// The quiet line under a name: how long it is down, or when it was last down.
const note = (v, L, room, locale, zone, hero) => {
  const soft = (...texts) => t(pick(room, 13, ...texts), 13, Normal, L.soft);
  if (!v.ok) return soft("not read yet");
  if (v.open) return Row({ horizontalArrangement: gap(4), verticalAlignment: mid }, t(hero && room >= 125 ? "down for" : "down", 13, SemiBold, WHITE), clock(v));
  if (v.late) { const same = dayOf(v.at, zone) === dayOf(v.now, zone), at = same ? formatOf(locale, { hour: "numeric", minute: "2-digit", timeZone: zone }).format(new Date(v.at)) : sayDay(dayOf(v.at, zone), locale, { month: "short", day: "numeric" }); return soft("checked " + at, (same ? "at " : "on ") + at); }
  if (v.minor) return soft("minor issue now", "minor issue");
  if (v.last && v.days === 0) return soft("was down today", "down today");
  if (!v.last) return soft("no outage on record", "none on record");
  const on = " " + sayDay(v.lastDay, locale, { month: "short", day: "numeric" });
  return hero ? soft("was last down" + on, "last down" + on, "down" + on) : soft("last down" + on, "since" + on);
};
// 1 dot a day, today at the end with a ring: white on a day with an outage, pale on a clean one, faint before the feed starts.
const strip = (v, w) => Dots(M.size(w, w / WINDOW).semantics({ contentDescription: v.s.name + ": " + count(v.dots.filter(d => d === 1).length, "day") + " with an outage in the last " + WINDOW }),
  { data: v.dots.map(d => (d === 1 ? 1 : d === null ? 0 : 0.28)), columns: WINDOW, gap: 0.3, color: WHITE, empty: FAINT, today: WINDOW - 1 });
// A row of the list: its own small plate, the name and the quiet line. In a narrow cell the count stands under the name.
const row = (L, w, k, dots, locale, zone) => v => Column(M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(openUrl(v.url)), { verticalArrangement: gap(6, mid) },
  w >= 140 ? Row({ horizontalArrangement: gap(10), verticalAlignment: mid }, mini(v), Column(M.weight(1), { verticalArrangement: gap(2) }, t(v.s.name, 15, SemiBold, WHITE), note(v, L, w - 48, locale, zone)))
    : Column({ verticalArrangement: gap(2) }, t(v.s.name, 15, SemiBold, WHITE), v.ok && !v.open ? t(count(num(v), "day"), 13, SemiBold, WHITE) : note(v, L, w, locale, zone)),
  dots ? strip(v, w) : null);
// The run now against the longest run that the widget knows of.
const record = (L, unit) => v => Row(M.fillMaxWidth().heightIn({ min: 28 }), { verticalAlignment: mid, horizontalArrangement: gap(8) }, t(v.s.name, 13, SemiBold, WHITE, M.width(76)),
  LinearProgressIndicator(M.weight(1).height(6).semantics({ contentDescription: v.s.name + ": " + v.days + " of " + v.best + " days" }), { progress: v.best ? v.days / v.best : 0, color: WHITE, trackColor: DIM }),
  t(v.days + " of " + (unit ? count(v.best, "day") : v.best), 13, Normal, L.soft, M.width(unit ? 98 : 62), { textAlign: TextAlign.End }));

widget = {
  initialState: { by: {} },
  refreshMinutes: REFRESH,
  async load(ctx) {   // each service by itself: one page that fails keeps its last reading, and its line says since when
    const by = { ...ctx.state.by }, got = await Promise.all(SERVICES.map(s => readService(s, by[s.id], ctx.now).catch(() => null)));
    if (!got.some(Boolean)) throw new Error("no status page answered");
    got.forEach((g, n) => { if (g) by[SERVICES[n].id] = g; });
    ctx.state.by = by;
  },
  timeline(ctx) { return midnights(ctx.now); },   // the count goes up at midnight with no load
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { try { await widget.load(ctx); } catch (e) {} } },   // an action never throws
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = 16, w = W - 2 * E, h = H - 2 * E, fs = Math.min(ctx.fontScale || 1, 1.3), locale = ctx.locale, zone = ctx.timeZone;
    const all = SERVICES.map(s => view(s, ctx.state.by[s.id], ctx.now, zone)), v = all[0], rest = all.slice(1), any = all.some(a => a.ok), L = LOOKS[v.open ? "down" : "up"];
    const words = any ? "days since " + v.s.name : ctx.loadError ? "No status pages now" : "Reading the status pages";
    const lines = (room, size) => Math.min(any ? 2 : 3, Math.ceil(wide(words, size) / (room * 0.9))), high = (room, size) => (lines(room, size) > 1 ? lines(room, size) * size * 1.3 : size * 1.2) * fs;
    const noun = size => t(words, size, SemiBold, WHITE, M, { maxLines: any ? 2 : 3 }), meta = room => (any ? note(v, L, room, locale, zone, true) : null);
    const root = x => MaterialTheme({ colorScheme: { primary: WHITE, onPrimary: INK } }, Surface({ color: L.ground, contentColor: WHITE }, x));
    const again = FilledIconButton(M.size(36), { onClick: action("refresh"), colors: IconButtonDefaults.filledIconButtonColors({ containerColor: L.disc, contentColor: WHITE }) }, Icon("arrowClockwise", M.size(20), { bold: true, contentDescription: "Refresh" }));
    const title = (extra, size = 15) => Row(M.fillMaxWidth().heightIn({ min: extra ? 36 : 0 }), { verticalAlignment: mid, horizontalArrangement: gap(8) }, t("It has been", size, SemiBold, WHITE, M.weight(1), { maxLines: 2 }), extra);
    const list = (m, room, wide, pitch, dots) => LazyColumn(m, items(rest, { key: r => r.s.id }, row(L, wide, Math.min(rest.length, fits(room, pitch, ctx)), dots, locale, zone)));
    const open = M.clickable(openUrl(v.url));

    if (f === "small") {   // the label, the plate with the count, and the words that open the page
      const nh = high(w, 15), more = any && (v.open || lines(w, 15) < 2 || h >= 160), ph = h - 18 * fs - 12 - Math.max(32, nh + (more ? 18 * fs : 0));
      return root(Column(M.fillMaxSize().padding(E), title(null), Spacer(M.height(6)), plate(v, M.weight(1).fillMaxWidth(), w, ph), Spacer(M.height(6)),
        Column(M.fillMaxWidth().heightIn({ min: 32 }).then(open), { verticalArrangement: gap(2, mid) }, noun(15), more ? meta(w) : null)));
    }
    if (f === "wide" && H < 190) {   // a low cell: the plate beside its words, under the label where that has room, else all in 1 row
      const pad = H < 130 ? 12 : 16, hh = H - 2 * pad, top = hh >= 96, ph = Math.min(top ? hh - 42 : hh, 96), pw = Math.round(top ? Math.min(110, Math.max(72, w * 0.38)) : Math.min(96, Math.max(60, w * 0.28)));
      const head = Row(M.weight(1).then(open), { horizontalArrangement: gap(10), verticalAlignment: mid }, plate(v, M.size(pw, ph), pw, ph), Column(M.weight(1), { verticalArrangement: gap(2) }, noun(15), meta(w - pw - (top ? 10 : 54))));
      return root(top ? Column(M.fillMaxSize().padding(E), title(again), Spacer(M.height(6)), Row(M.weight(1).fillMaxWidth(), { verticalAlignment: mid }, head))
        : Row(M.fillMaxSize().padding({ horizontal: E, vertical: pad }), { horizontalArrangement: gap(8), verticalAlignment: mid }, head, again));
    }
    if (f === "wide") {   // the head beside the rows: the plate takes the height that the words leave
      const lw = Math.round(Math.min(150, Math.max(96, w * 0.4))), body = h - 42, more = any && (v.open || body - high(lw, 15) - 18 * fs - 6 >= 48);
      return root(Column(M.fillMaxSize().padding(E), title(again), Spacer(M.height(6)), Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: gap(12) },
        Column(M.width(lw).fillMaxHeight().then(open), plate(v, M.weight(1).fillMaxWidth(), lw, body - 24 * fs - (more ? 18 * fs : 0)), Spacer(M.height(6)), noun(15), more ? meta(lw) : null),
        list(M.weight(1).fillMaxHeight(), body, w - lw - 12, 42, false))));
    }
    if (f === "tall") {   // the head, then the rows
      const th = Math.max(36, (wide("It has been", 15) > (w - 44) * 0.97 ? 39 : 18) * fs), nh = high(w, 15), ph = Math.round(Math.min(92, Math.max(48, h * 0.2))), head = th + 6 + ph + 6 + nh + 18 * fs + 10;
      return root(Column(M.fillMaxSize().padding(E), title(again), Spacer(M.height(6)),
        Column(M.fillMaxWidth().then(open), plate(v, M.fillMaxWidth().height(ph), w, ph), Spacer(M.height(6)), noun(15), meta(w)), Spacer(M.height(10)),
        list(M.weight(1).fillMaxWidth(), h - head, w, 52, false)));
    }
    // large: the head, a month of days for the headline service, the rows with their own month, and from 480 high the record
    const pw = Math.round(Math.min(120, Math.max(72, w * 0.32))), ph = h >= 360 ? 72 : 64, best = any && h >= 448, unit = w >= 280, top = 42 + ph + 10 + w / WINDOW + 20 * fs + 12, low = best ? 10 + 20 * fs + 6 + all.length * 28 * fs : 0;
    return root(Column(M.fillMaxSize().padding(E), title(again, 17), Spacer(M.height(6)),
      Row(M.fillMaxWidth().then(open), { horizontalArrangement: gap(12), verticalAlignment: mid }, plate(v, M.size(pw, ph), pw, ph), Column(M.weight(1), { verticalArrangement: gap(4) }, noun(17), meta(w - pw - 12))), Spacer(M.height(10)),
      strip(v, w), Spacer(M.height(4)), Row(M.fillMaxWidth(), t("outage days, last " + WINDOW, 13, Normal, L.soft, M.weight(1)), t("today", 13, Normal, L.soft)), Spacer(M.height(12)),
      list(M.weight(1).fillMaxWidth(), h - top - low, w, 60, true),
      best ? [Spacer(M.height(10)), t(unit ? "Run against the record" : "Days against the record", 15, SemiBold, WHITE), Spacer(M.height(6)), all.map(record(L, unit))] : null));
  },
};
