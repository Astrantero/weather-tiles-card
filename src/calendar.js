function instant(value) {
  const text = String(value ?? "").trim();
  let ms;
  if (typeof value === "number" || /^\d{10,13}$/.test(text)) {
    const n = Number(value);
    ms = n < 1e11 ? n * 1000 : n;
  } else if (/[T ]\d\d:\d\d.*(?:Z|[+-]\d\d:?\d\d)$/i.test(text)) {
    ms = Date.parse(text);
  }
  return Number.isFinite(ms) && ms > 0 && ms < 8.64e15 ? ms : null;
}

function homeCalendar(zone) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  });
  const keyFor = (ms) => {
    const parts = Object.fromEntries(format.formatToParts(ms).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const keyForValue = (value, utcMidnightIsDate = false) => {
    const text = String(value ?? "").trim();
    if (/^\d{4}-\d\d-\d\d(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?)?$/.test(text)) {
      return text.slice(0, 10);
    }
    if (utcMidnightIsDate && /^\d{4}-\d\d-\d\dT00:00(?::00(?:\.0+)?)?(?:Z|\+00:?00)$/i.test(text)) {
      return text.slice(0, 10);
    }
    const ms = instant(value);
    return ms === null ? null : keyFor(ms);
  };
  return { keyFor, keyForValue };
}

function presentation(hass, zone) {
  const locale = hass.locale || {};
  const language=languageFor(hass);
  const formatter = (lang, options) => {
    try { return new Intl.DateTimeFormat(lang, options); }
    catch { return new Intl.DateTimeFormat("en-US", options); }
  };
  const timeMode = String(locale.time_format ?? "language").toLowerCase();
  const dateMode = String(locale.date_format ?? "language").toUpperCase();
  const time = formatter(timeMode === "system" ? undefined : language, {
    hour: "numeric", minute: "2-digit",
    timeZone: locale.time_zone === "local" ? undefined : zone,
    ...(["12", "12h"].includes(timeMode) ? { hourCycle: "h12" } :
      ["24", "24h"].includes(timeMode) ? { hourCycle: "h23" } : {}),
  });
  // A daily forecast is a calendar date. Do not shift it into the viewer's time zone.
  const dates = formatter(dateMode === "SYSTEM" ? undefined : language,
    { timeZone: "UTC", month: "numeric", day: "numeric" });
  const weekdays = formatter(language, { weekday: "short", timeZone: "UTC" });
  return {
    t:localizer(hass),number:numberPresenter(locale,language),
    time: (ms) => time.format(ms).replace(/\s+/g, " "),
    date: (date) => {
      const order = dateMode.replace(/[^MDY]/g, "").replace(/([MDY])\1+/g, "$1");
      if (!["DMY", "MDY", "YMD", "YDM"].includes(order)) return dates.format(date);
      const parts = Object.fromEntries(dates.formatToParts(date).map((p) => [p.type, p.value]));
      const separator = dateMode.match(/[-./]/)?.[0] || (order === "YMD" ? "-" : "/");
      return (order.indexOf("D") < order.indexOf("M") ? [parts.day, parts.month] : [parts.month, parts.day]).join(separator);
    },
    weekday: (date) => weekdays.format(date).toLocaleUpperCase(weekdays.resolvedOptions().locale),
  };
}

// Locate the next home date even on 23-hour and 25-hour days.
export function nextMidnight(zone, now) {
  const calendar = homeCalendar(zone);
  const today = calendar.keyFor(now);
  let lo = Math.floor(now / 1000);
  let hi = lo + 36 * 3600;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (calendar.keyFor(mid * 1000) === today) lo = mid;
    else hi = mid;
  }
  return hi * 1000;
}

function staleAt(stamp, minutes, fallback, maximum) {
  const limit = setting(minutes, fallback, 0, maximum);
  return stamp !== null && limit > 0 ? stamp + limit * 60000 : Infinity;
}

function firstValidStamp(now, values) {
  return values.map(instant).find((ms) => ms !== null && ms <= now + 300_000) ?? null;
}

function dayHelper(entity, today, calendar) {
  if (!available(entity)) return null;
  const attrs = entity.attributes || {};
  const date = [attrs.measurement_date, attrs.date, attrs.observation_time,
    attrs.last_reset, entity.last_updated].map((value) => calendar.keyForValue(value)).find(Boolean);
  return date === today ? attrs : null;
}
