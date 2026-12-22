const STYLES = `
:host { display: block; width: 100%; min-width: 0; }
ha-card { background: none; border: 0; box-shadow: none; }
#rows { display: grid; gap: var(--row-gap); grid-auto-rows: var(--tile-height); grid-template-columns: minmax(0,1fr); }
.wx-row { display: flex; justify-content: center; min-width: 0; }
.wx-tile + .wx-tile {margin-inline-start:var(--column-gap)}
:host([manual-height]) { height: 100%; min-height: 0; }
:host([manual-height]) ha-card {
  display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: auto;
}
:host([manual-height]) #rows {
  flex: 1 1 auto; height: var(--preferred-height); min-height: var(--minimum-height);
  grid-auto-rows: minmax(calc(80px + var(--expanded, 0px)), 1fr);
}
:host([manual-height]) #status { flex: none; }
.wx-tile {
  display: block;
  flex: 0 1 var(--tile-width);
  max-width: var(--tile-max);
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
#status {
  margin: 0;
  padding: 8px 4px;
  color: var(--secondary-text-color);
  font-size: 0.875rem;
}
/* All measurements have pixel fallbacks. The inner grid scales with its actual tile. */
.wx-frame {
  width: 100%; height: 100%;
  position: relative;
  box-shadow: var(--shadow);
  border-radius: var(--radius);
  overflow: hidden;
  container-type: size;
}
.wx {
  display: grid;
  grid-template-rows: 24fr 26fr 32fr 17fr 21fr;
  grid-template-columns: minmax(0,1fr);
  width: 100%; height: 100%;
  --primary: var(--forecast-primary);
  --secondary: var(--forecast-secondary);
  --icon: var(--forecast-icon);
  --precip: var(--forecast-precip);
  --wind-color: var(--forecast-wind);
  --foot: var(--forecast-foot);
  --surface: var(--forecast-bg);
  position: relative;
  isolation: isolate; z-index:0;
  color: var(--primary);
  text-align: center;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
  box-sizing: border-box;
  --scale: min(1.3px, calc((100cqh - var(--expanded, 0px)) / var(--base-rows,120)), 1.064cqw);
}
/* Paint the body and footer independently so opacity is applied only once. */
.wx::before {
  content: ""; grid-row: 1 / var(--end); grid-column: 1; position: absolute;
  top:0;right:0;bottom:0;left:0; z-index: -1; background: var(--surface);
}
.wx-frame::after {
  content: ""; position: absolute; top:0;right:0;bottom:0;left:0; pointer-events: none;
  border: var(--outline); border-radius: inherit;
}
.wx-frame[style*="--temp-accent"]::after {
  border:var(--accent-width,3px) solid var(--temp-accent);
  box-shadow:inset 0 0 0 1px #06193388;
}
.wx-now {
  --primary: var(--now-primary);
  --secondary: var(--now-secondary);
  --icon: var(--now-icon);
  --precip: var(--now-precip);
  --wind-color: var(--now-wind);
  --foot: var(--now-foot);
  --surface: var(--now-bg);
}
.wx > div {
  display: flex; align-items: center; justify-content: center;
  min-height: 0; min-width: 0;
}
.wx-header {
  font-size: var(--wt-title,calc(var(--title) * 1px)); font-weight: var(--title-weight); letter-spacing: .07em;
  gap: 5px;
}
.wx .wx-header { letter-spacing: .01em; gap:0; }
.wx-header>span{margin-inline-start:3px}
.wx-header > span { white-space: nowrap; }
.wx-time, .wx-stale {
  font-size: var(--wt-stamp,calc(var(--stamp) * 1px)); font-weight: var(--body-weight); color: var(--secondary); letter-spacing: 0;
}
.wx-stale { color: var(--primary); font-weight: 700; }
/* The icon gets a fixed box. Only the content-width pair is centered. */
.wx .wx-sky {
  display: grid !important; grid-template-columns: max-content;
  place-content: center !important; place-items: center;
  font-size: var(--wt-amount,calc(var(--amount) * 1px)); font-weight: var(--body-weight); color: var(--precip);
  --wx-ico: calc(var(--symbol) * 1px);
}
.wx .wx-sky .wx-pair {
  display: inline-grid !important; grid-auto-flow: column;
  grid-auto-columns: max-content; align-items: center; justify-content: center;
  width: max-content !important; gap: var(--icon-gap); margin: 0; padding: 0;
}
.wx .wx-pair .wx-symbol {
  display: block; position: relative; line-height: 0;
  width: var(--wx-ico) !important; height: var(--wx-ico) !important;
}
.wx .wx-symbol > svg { display:block;width:100%;height:100%;overflow:visible;pointer-events:none }
.wx .wx-symbol > ha-icon {
  position: absolute !important; top:0!important;left:0!important;
  display: block !important; margin: 0 !important; padding: 0 !important;
  width: var(--wx-ico) !important; height: var(--wx-ico) !important;
  --mdc-icon-size: var(--wx-ico) !important; color: var(--icon) !important;
  --state-icon-color:var(--icon);--paper-item-icon-color:var(--icon);--icon-primary-color:var(--icon);
}
.wx .wx-pair .wx-pop {
  display: inline-block; margin: 0 !important; padding: 0 !important;
  width: max-content !important; text-align: left; line-height: 1;
}
.wx-main { font-size: var(--wt-main,calc(var(--main) * 1px)); font-weight: var(--main-weight); letter-spacing: -.025em; }
.wx-sub { font-size: var(--wt-subsize,calc(var(--low) * 1px)); font-weight: var(--body-weight); color: var(--secondary); padding-bottom: 3px; }
.wx-max { color: var(--primary); }
.wx-wind {
  font-size: min(var(--wt-wind,calc(var(--wind) * 1px)),var(--foot-max,100px)); font-weight: var(--body-weight); font-style: normal;
  color: var(--wind-color); background: var(--foot); border-top: var(--local-divider,var(--divider)); box-sizing: border-box;
}
.wx-track{position:relative;width:86%;height:8px;border-radius:6px;background:#8da3ba54}
.wx-track span{box-shadow:0 0 0 1px #061933aa,0 0 0 2px #ffffff66}
.wx-track span,.wx-track i{display:block;position:absolute;height:100%;border-radius:6px}
.wx-track span{background:linear-gradient(90deg,#7ed7ff,#ffd700)}
.wx-track i{height:10px;width:10px;top:50%;transform:translate(-50%,-50%);background:white;border:1px solid #071a40}
#rows.theme .wx-track span{background:var(--primary-color,#0085ca)}
#rows.theme .wx-now .wx-header,#rows.clear .wx-now .wx-header{color:var(--primary-color,#007bb5)}
#rows.theme:not(.clear) .wx-now{box-shadow:inset 0 0 0 2px var(--primary-color,#0085ca);border-radius:var(--radius)}
@supports(width:1cqw){
  .wx-main{max-height:100%}
}
#contrast-note { font-size: .875rem; color: var(--primary-text-color); padding: 6px; }
@supports (width: 1cqw) {
  .wx-header { font-size: min(var(--wt-title,calc(var(--title) * var(--scale))), var(--fit-title)); gap:0; }
  .wx-time, .wx-stale { font-size: var(--wt-stamp,calc(var(--stamp) * var(--scale))); }
  /* Give two-digit local times a margin and reserve room for the age label. */
  .wx-time { font-size: min(var(--wt-stamp,calc(var(--stamp) * var(--scale))), var(--fit-stamp)); }
  .wx-now .wx-time { font-size: min(var(--wt-stamp,calc(var(--stamp) * var(--scale))), var(--fit-stamp), 9.7cqw); }
  .wx .wx-sky { font-size: var(--wt-amount,calc(var(--amount) * var(--scale))); --wx-ico: min(calc(var(--symbol) * var(--scale)),calc(29px + var(--icon-extra,0px)),54px); }
  .wx .wx-sky .wx-pair:has(.wx-pop){--wx-ico:min(calc(var(--symbol) * var(--scale)),calc(29px + var(--icon-extra,0px)),54px,56cqw)}
  .wx .wx-sky .wx-pair { gap: min(var(--icon-gap), 14cqw); }
  .wx-main { font-size: min(var(--wt-main,calc(var(--main) * var(--scale))), var(--fit-main), calc(var(--main) * 1.3px), 54px); }
  .wx-sub { font-size: min(var(--wt-subsize,calc(var(--low) * var(--scale))), calc(var(--scale)*16.3), var(--fit-sub)); }
  .wx-now .wx-sub { font-size: min(var(--wt-subsize,calc(var(--low) * var(--scale) * .933)), calc(var(--scale)*16.3), var(--fit-sub)); }
  .wx-wind { font-size: min(var(--wt-wind,calc(var(--wind) * var(--scale))), var(--fit-wind)); }
}

.wx-header .wx-title{margin-inline-start:0;min-width:0;overflow:hidden;text-overflow:ellipsis}
.wx-header .wx-stale,.wx-header .wx-time{flex:none;max-width:50%;overflow:hidden;text-overflow:ellipsis}
.wx-header .wx-title,.wx-wind,.wx-sub{unicode-bidi:isolate}
.wx-wind{overflow:hidden;text-overflow:ellipsis}
/* Keep the time visible below long translated headings on narrow tiles. */
.wx .wx-header.wx-stacked{flex-direction:column;font-size:min(var(--wt-title,calc(var(--title) * 1px)),13px);line-height:1.05}
.wx-stacked>span{max-width:96%;margin-inline-start:0}
.wx-header.wx-stacked .wx-time,.wx-header.wx-stacked .wx-stale{max-width:96%;font-size:min(var(--wt-stamp,calc(var(--stamp) * 1px)),10px)}
@supports(width:1cqw){
  .wx .wx-header.wx-stacked{font-size:min(var(--wt-title,calc(var(--title) * var(--scale))),var(--fit-title),10cqh)}
  .wx-header.wx-stacked .wx-time,.wx-header.wx-stacked .wx-stale{font-size:min(var(--wt-stamp,calc(var(--stamp) * var(--scale))),9cqw,8cqh)}
}

.wx-link{position:absolute;inset:0;top:0;bottom:0;left:0;right:0;z-index:1;border-radius:inherit}
.wx .wx-wind{z-index:2;position:relative}
button.wx-wind{appearance:none;display:block;cursor:pointer;line-height:1.2;font-family:inherit;border-radius:0;padding:0 1px;min-width:0;width:100%;border-left:0;border-right:0;border-bottom:0;white-space:nowrap}
.wx-link:focus-visible,button.wx-wind:focus-visible{outline:2px solid var(--primary-color,#0085ca);outline-offset:-3px}
button.wx-wind:hover{box-shadow:inset 0 -3px #ffcd32}
.wx-picker{background:var(--card-background-color,#fff);color:var(--primary-text-color,#10294a);border:none;border-radius:18px;width:min(420px,92vw);max-height:82vh;overflow:auto;overscroll-behavior:contain;padding:18px;box-sizing:border-box;box-shadow:0 12px 38px #031b4255}
.wx-picker::backdrop{background:#00143388}
.wx-picker .picker-top,.wx-pick{display:flex;align-items:center;justify-content:space-between;gap:12px}
.wx-picker button{cursor:pointer;background:transparent;color:inherit;font:inherit;border:1px solid var(--divider-color,#b8cee2);border-radius:10px;padding:9px 12px}
.wx-picker button:hover,.wx-picker button[aria-pressed=true]{border-color:var(--primary-color,#0085ca);box-shadow:inset 0 0 0 1px var(--primary-color,#0085ca)}
.wx-picker button[aria-pressed=true] span:before{content:"✓  "}
.wx-picker p,.wx-picker small{display:block;color:var(--secondary-text-color,#4d657f);font-size:.88em}
.wx-pick{width:100%;margin-top:6px;text-align:start;overflow-wrap:anywhere}
.wx-pick b{text-align:end}
@media(max-width:520px){.wx-picker{margin:auto 0 0;width:100vw;max-width:100vw;max-height:90vh;border-radius:18px 18px 0 0;padding-bottom:calc(16px + env(safe-area-inset-bottom))}}


.wx-now{--local-divider:var(--now-divider,var(--divider));--title-color:var(--now-heading,var(--primary));--stamp-color:var(--now-stamp,var(--secondary))}
.wx-future{--local-divider:var(--forecast-divider,var(--divider));--title-color:var(--forecast-heading,var(--primary));--stamp-color:var(--forecast-stamp,var(--secondary))}
.wx .wx-header{color:var(--title-color)}
.wx-time{color:var(--stamp-color);font-weight:var(--stamp-weight,var(--body-weight))}
.wx-sub,.wx-max{font-weight:var(--sub-weight,var(--body-weight))}
.wx-pop{font-weight:var(--pop-weight,var(--body-weight))}
.wx-wind{font-weight:var(--foot-weight,var(--body-weight))}
`;
