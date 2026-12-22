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

// Each wrapped row reserves the same slots for all its tiles.
function collapsedHeight(c){
  const now=c.show_current!==false?fieldsFor(c,"now"):new Set();
  const future=forecastDays(c)>0?fieldsFor(c,"forecast"):new Set();
  const sky=now.has("icon")||now.has("rain_today")||future.has("icon")||
    (future.has("precipitation_probability")&&c.precipitation_mode!=="off");
  const main=now.has("temperature")||future.has("high");
  const sub=now.has("observed_high")||now.has("observed_low")||future.has("low");
  const foot=(c.show_current!==false&&footerFor(c,"now")!=="none")||
    (forecastDays(c)>0&&footerFor(c,"forecast")!=="none");
  return (sky?0:27)+(main?0:30)+(sub?0:17)+(foot?0:24);
}
function alignRows(tiles,counts){
  let start=0,extra=0;
  for(const count of counts){
    const group=tiles.slice(start,start+count);
    start+=count;
    const slots={sky:group.some(t=>t.icon||t.precip),main:group.some(t=>t.high!==null),
      sub:group.some(t=>t.low!==null||t.observedHigh!=null),bar:group.some(t=>t.range),
      foot:group.some(t=>t.hasFooter)};
    for(const tile of group)tile.slots=slots;
    extra=Math.max(extra,slots.bar?16:0);
  }
  return extra;
}
function tileElement(doc, tile, unit, existing, format) {
  const t=format.t;
  if(!tile.slots)alignRows([tile],[1]);
  const slots=tile.slots;
  const path = normalizedPath(tile.path);
  const el = existing || doc.createElement("article");
  el.className = "wx-tile";
  const high = degrees(tile.high,format);
  const low = degrees(tile.low,format);
  const obs = degrees(tile.observedHigh ?? null,format);
  const range = !tile.current ? low : obs && low
    ? `<span class="wx-max">${html(t("short.h"))} ${obs}</span> &nbsp; ${html(t("short.l"))} ${low}`
    : obs ? html(t("tile.high",{value:obs})) : low ? html(t("tile.low",{value:low})) : "";
  const rangeLength = Math.max(1,obs&&low?obs.length+low.length+5:range.length);
  const mainFit = high.length >= 5 ? 29 : high.length === 4 ? 36 : 40;
  const stacked = (tile.stale || tile.stamp) && tile.label.length > 6;
  const titleFit = Math.min(19, (stacked ? 136 : tile.stale || tile.stamp ? 77 : 130) / Math.max(1, tile.label.length));
  const stampFit = Math.min(10.5, (tile.current ? 78 : 64) / Math.max(1, tile.stamp.length));
  const timeOrDate = tile.stale
    ? `<span class="wx-time wx-stale" title="${html(t("tile.old"))}">${html(t("tile.stale"))}</span>`
    : tile.stamp ? `<span class="wx-time">${tile.stamp}</span>` : "";
  el.setAttribute("aria-label", [
    tile.label, tile.stamp, tile.rangeLabel, tile.stale ? t("aria.stale") : "",
    tile.high === null ? "" : t(tile.current?"aria.temperature":"tile.high",{value:format.number(Math.round(tile.high))+" "+unit}),
    tile.low === null ? "" : t("tile.low",{value:format.number(Math.round(tile.low))+" "+unit}),
    tile.precip ? t(tile.current?"aria.rain":"aria.chance",{value:tile.precip}) : "",
    obs ? t("aria.observedHigh",{value:obs}) : "", tile.skyLabel,tile.footerTitle,
  ].filter(Boolean).join(", "));
  const tracks=["minmax(0,24fr)"];
  const parts=[];
  function row(enabled,size,content,reserved) {
    if(!enabled&&reserved){tracks.push(size);parts.push("<div></div>");return}
    if(!enabled)return;
    tracks.push(size);
    parts.push(content);
  }
  row(tile.icon||tile.precip,"minmax(calc(27px + var(--icon-extra,0px)),29fr)",`<div class="wx-sky"><span class="wx-pair">${tile.icon ? `<span class="wx-symbol">${tile.sky?"":`<ha-icon icon="${tile.icon}"></ha-icon>`}</span>` : ""}${tile.precip ? '<span class="wx-pop">' + html(tile.precip) + '</span>' : ''}</span></div>`,slots.sky);
  row(high,"minmax(0,32fr)",`<div class="wx-main">${high}</div>`,slots.main);
  row(range,"minmax(0,17fr)",`<div class="wx-sub${obs&&!low?" only-high":""}" style="--fit-sub:${Math.min(17,145/rangeLength)}cqw">${range}</div>`,slots.sub);
  const bar=tile.range;
  row(bar,"16px",`<div><div class="wx-track" title="${html(tile.rangeLabel||"")}"><span style="left:${bar?.left}%;width:${bar?.width}%;${bar?.paint?"background:"+bar.paint:""}"></span>${bar?.dot==null?"":`<i style="left:${bar.dot}%"></i>`}</div></div>`,slots.bar);
  const label=tile.footer||"";
  const action=t("foot.open",{day:tile.label,reading:tile.footerTitle||t("source.noReading")});
  const footStyle="--foot-max:"+(label.length>11?11:100)+"px;--fit-wind:"+Math.max(8,Math.min(12.8,154/Math.max(1,label.length)))+"cqw;";
  const foot=tile.choices.length
    ? `<button type="button" class="wx-wind" aria-haspopup="dialog" aria-label="${html(action)}" title="${html(action)}" style="${footStyle}">${html(label||"⋯")}</button>`
    : `<div class="wx-wind"></div>`;
  row(tile.hasFooter,"minmax(var(--wt-foot-height,21px),20fr)",foot,slots.foot);
  const link=path?`<a class="wx-link" href="${html(path)}" aria-label="${html(tile.label)}"></a>`:"";
  el.innerHTML = `
    <div class="wx-frame" style="${tile.accent?"--temp-accent:"+tile.accent+";":""}--fit-main:${mainFit}cqw;--fit-title:${titleFit}cqw;--fit-stamp:${stampFit}cqw">
    <div class="wx ${tile.current?"wx-now":"wx-future"}" style="grid-template-rows:${tracks.join(" ")};--end:${tile.hasFooter?-2:-1}">
    <div class="wx-header${stacked?" wx-stacked":""}${tile.stale?" wx-expired":""}"><span class="wx-title" title="${html(tile.label)}">${html(tile.label)}</span>${timeOrDate}</div>
    ${parts.join("")}${link}</div></div>`;
  return el;
}
