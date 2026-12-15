'use strict';

const REFRESH_MS = 5 * 60 * 1000;
const DAY_LOAD_MS = 4 * 60 * 60 * 1000;
const EARLY = 30, RECENT = 28, MAX_SAMPLES = 72;
const EMPTY = Object.freeze({ days: 0, samples: Object.freeze([]), intensity: 0 });
const fraction = value => Math.max(0, Math.min(1, value));

// Sum each actor once per Hong Kong day before combining actors. The same
// active millisecond may be both a helper millisecond and a coding one.
// The composite key on activity_days supports the actor/day lookup, while
// actor_days_date lets a normal update restrict this read to today.
const DAILY = `WITH work AS (
  SELECT d.day, d.active_ms, a.parent_id <> '' AS helper,
    TOTAL(CASE WHEN k.activity IN ('coding','building','testing') THEN k.ms ELSE 0 END) AS code,
    TOTAL(CASE WHEN k.activity IN ('reading','searching') THEN k.ms ELSE 0 END) AS reading
  FROM actor_days d JOIN actors a ON a.id=d.actor_id
  LEFT JOIN activity_days k ON k.actor_id=d.actor_id AND k.day=d.day
  WHERE d.day BETWEEN ? AND ? AND d.active_ms>0
  GROUP BY d.day,d.actor_id
)
SELECT day, TOTAL(active_ms) AS active, TOTAL(active_ms*helper) AS helper,
  TOTAL(code) AS code, TOTAL(reading) AS reading
FROM work GROUP BY day ORDER BY day`;

function summarize(rows, today) {
  const days = rows.length;
  if (!days) return EMPTY;
  const samples = [];
  const stride = Math.max(1, (days - EARLY) / (MAX_SAMPLES - EARLY));
  let code = 0, read = 0, helper = 0, recentCode = 0, recentRead = 0, recentHelper = 0;
  // Every active day has equal weight, even if it included many parallel
  // sessions. Preserve the entire first month and the exact latest sample.
  for (let i = 0; i < days; i++) {
    const row = rows[i], day = i + 1;
    code += row.code; read += row.read; helper += row.helper;
    recentCode += row.code; recentRead += row.read; recentHelper += row.helper;
    if (i >= RECENT) {
      const prior = rows[i - RECENT];
      recentCode -= prior.code; recentRead -= prior.read; recentHelper -= prior.helper;
    }
    const next = samples.length + 1;
    if (day > EARLY && day !== EARLY + Math.round((next - EARLY) * stride)) continue;
    const n = Math.min(day, RECENT);
    samples.push({ day, code: code / day, read: read / day, helper: helper / day,
      recentCode: fraction(recentCode / n), recentRead: fraction(recentRead / n),
      recentHelper: fraction(recentHelper / n) });
  }
  const latest = rows.at(-1);
  return { days, samples, intensity: latest.day === today ? fraction(latest.active / DAY_LOAD_MS) : 0 };
}

// Reuse the existing archive. The local cache has no actor IDs or content.
// Only the sampled ratios, day count and a bounded intensity leave this module.
function createJarvisHistory(database) {
  let rows = [], from = '', lastDay = '', refreshed = -Infinity, cached = EMPTY;
  let retry = false;
  function changed(day = '') {
    if (from === null || day < from) from = day;
  }
  function snapshot(at, today) {
    if (!Number.isFinite(at)) return cached;
    if (today !== lastDay || at < refreshed) {
      if (today < lastDay) changed();
      else changed(lastDay);
    } else {
      // The first observed work on a new day should be visible immediately.
      if (from === null || (at - refreshed < REFRESH_MS && (retry || cached.intensity > 0))) return cached;
    }
    lastDay = today;
    refreshed = at;
    try {
      const updates = database().prepare(DAILY).all(from, today).map(row => ({
        day: row.day, active: row.active, helper: fraction(row.helper / row.active),
        code: fraction(row.code / row.active), read: fraction(row.reading / row.active)
      }));
      // Corrections can remove the last credited time on a day altogether.
      const next = rows.filter(row => row.day < from).concat(updates);
      cached = summarize(next, today);
      rows = next;
      from = null;
      retry = false;
    } catch {
      // A temporarily unreadable archive must not interrupt live monitoring.
      if (rows.at(-1)?.day !== today) cached = { ...cached, intensity: 0 };
      retry = true;
    }
    return cached;
  }
  return { changed, snapshot };
}

module.exports = { createJarvisHistory };
