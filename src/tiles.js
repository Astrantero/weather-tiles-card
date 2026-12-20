// Each list entry is a row length. Short rows come first.
export function balancedRows(count, width, minimum = 84, gap = GAP) {
  if (count < 1) return [];
  const capacity = Math.max(1, Math.floor((width + gap) / (minimum + gap)));
  const rows = Math.ceil(count / capacity);
  const base = Math.floor(count / rows);
  const extra = count % rows;
  return Array.from({ length: rows }, (_, i) => base + (i >= rows - extra ? 1 : 0));
}

function normalizedPath(path) {
  return typeof path === "string" && /^\/(?!\/)[^\\\s]*$/.test(path) ? path : null;
}

const degrees = (value,format) => value === null ? "" : format.number(Math.round(value)) + "°";

function tileElement(doc, tile, unit, existing, format) {
  const t=format.t;
  const path = normalizedPath(tile.path);
  const el = existing || doc.createElement(path ? "a" : "article");
  if (path) el.setAttribute("href", path);
  el.className = "wx-tile";
  const high = degrees(tile.high,format);
  const low = degrees(tile.low,format);
  const obs = degrees(tile.observedHigh ?? null,format);
  const range = !tile.current ? low : obs && low
    ? `<span class="wx-max">${obs}</span><span class="wx-slash"> / </span>${low}`
    : obs ? html(t("tile.high",{value:obs})) : low ? html(t("tile.low",{value:low})) : "";
  const rangeLength = Math.max(1,obs&&low?obs.length+low.length+3:range.length);
  const mainFit = high.length >= 5 ? 29 : high.length === 4 ? 36 : 40;
  const stacked = (tile.stale || tile.stamp) && tile.label.length > 6;
  const titleFit = Math.min(19, (stacked ? 136 : tile.stale || tile.stamp ? 90 : 130) / Math.max(1, tile.label.length));
  const stampFit = Math.min(10.5, (tile.current ? 78 : 64) / Math.max(1, tile.stamp.length));
  const timeOrDate = tile.stale
    ? `<span class="wx-stale" title="${html(t("tile.old"))}">${html(t("tile.stale"))}</span>`
    : tile.stamp ? `<span class="wx-time">${tile.stamp}</span>` : "";
  el.setAttribute("aria-label", [
    tile.label, tile.stamp, tile.stale ? t("aria.stale") : "",
    tile.high === null ? "" : t(tile.current?"aria.temperature":"tile.high",{value:format.number(Math.round(tile.high))+" "+unit}),
    tile.low === null ? "" : t("tile.low",{value:format.number(Math.round(tile.low))+" "+unit}),
    tile.precip ? t(tile.current?"aria.rain":"aria.chance",{value:tile.precip}) : "",
    obs ? t("aria.observedHigh",{value:obs}) : "", tile.condition || tile.skyLabel, ...tile.details.map(d=>d.join(" ")), tile.wind ? t("aria.wind",{value:tile.wind}) : "",
  ].filter(Boolean).join(", "));
  const tracks=["minmax(0,24fr)"];
  const parts=[];
  function row(enabled,size,content) {
    if(!enabled)return;
    tracks.push(size);
    parts.push(content);
  }
  row(tile.icon||tile.precip,"minmax(0,26fr)",`<div class="wx-sky"><span class="wx-pair">${tile.icon ? `<span class="wx-symbol">${tile.sky?"":`<ha-icon icon="${tile.icon}"></ha-icon>`}</span>` : ""}${tile.precip ? '<span class="wx-pop">' + tile.precip + '</span>' : ''}</span></div>`);
  row(tile.condition,"17px",`<div class="wx-desc">${html(tile.condition)}</div>`);
  row(high,"minmax(0,32fr)",`<div class="wx-main">${high}</div>`);
  row(range,"minmax(0,17fr)",`<div class="wx-sub" style="--fit-sub:${Math.min(17,155/rangeLength)}cqw">${range}</div>`);
  const bar=tile.range;
  if(bar)row(true,"16px",`<div><div class="wx-track"><span style="left:${bar.left}%;width:${bar.width}%"></span>${bar.dot===null?"":`<i style="left:${bar.dot}%"></i>`}</div></div>`);
  for(const [label,value] of tile.details){
    row(true,"21px",`<div class="wx-detail"><span title="${html(label)}">${html(label)}</span><b title="${html(value)}">${html(value)}</b></div>`);
  }
  row(tile.wind,"minmax(0,21fr)",`<div class="wx-wind" style="--fit-wind:${Math.min(12.8,154/Math.max(1,tile.wind.length))}cqw">${html(tile.wind)}</div>`);
  el.innerHTML = `
    <div class="wx-frame" style="--fit-main:${mainFit}cqw;--fit-title:${titleFit}cqw;--fit-stamp:${stampFit}cqw">
    <div class="wx ${tile.current?"wx-now":"wx-future"}" style="grid-template-rows:${tracks.join(" ")};--end:${tile.wind?-2:-1}" aria-hidden="true">
    <div class="wx-header${stacked?" wx-stacked":""}${tile.stale?" wx-expired":""}"><span class="wx-title" title="${html(tile.label)}">${html(tile.label)}</span>${timeOrDate}</div>
    ${parts.join("")}</div></div>`;
  return el;
}
