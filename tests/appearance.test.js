import { test } from "node:test";
import assert from "node:assert/strict";
import { WeatherTilesCard, appearance } from "../weather-tiles-card.js";

const fields = WeatherTilesCard.getConfigForm().schema.flatMap((f) => f.schema ?? [f]);
const defaults = Object.fromEntries(fields.filter((f) => f.default !== undefined).map((f) => [f.name, f.default]));
const rgb = (css) => css.match(/rgba\(([^)]+)\)/)[1].split(",").slice(0,3).map(Number);
function ratio(first, second) {
  function light(channels) {
    const [r,g,b] = channels.map((c) => c / 255).map((x) => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
    return .2126*r + .7152*g + .0722*b + .05;
  }
  return Math.max(light(first)/light(second),light(second)/light(first));
}

test("empty YAML and editor defaults produce identical appearance", () => {
  assert.deepEqual(appearance(defaults), appearance());
  const { vars, warnings } = appearance();
  assert.deepEqual(warnings, []);
  assert.equal(vars.title, 18);
  assert.equal(vars.stamp, 9.5);
  assert.equal(vars.main, 30);
  assert.equal(vars.symbol, 27);
  assert.equal(vars["icon-gap"], "5px");
  assert.equal(vars.radius, "11px");
  assert.equal(vars.shadow, "none");
  assert.deepEqual(rgb(vars["now-foot"]), [9,77,140]);
  assert.match(vars["forecast-bg"], /154deg/);
});

test("native selector defaults are valid and conditional controls reference real fields", () => {
  const byName = new Map(fields.map((f) => [f.name, f]));
  for (const f of fields) {
    if (f.visible) assert.ok(byName.has(f.visible.field),f.name);
    if (f.selector.color_rgb) assert.equal(f.default.length,3);
    if (f.selector.select && !f.selector.select.multiple)
      assert.ok(f.selector.select.options.some((opt) => opt.value === f.default));
    if (f.selector.number) assert.ok(f.default >= f.selector.number.min && f.default <= f.selector.number.max);
  }
  for (const name of ["temperature_entity","wind_speed_entity","wind_bearing_entity","wind_gust_entity",
    "condition_entity","observation_time_entity","forecast_weather_entity"]) assert.ok(byName.get(name).selector.entity);
});

test("automatic colors and high contrast meet their targets across sampled opaque gradients", () => {
  const colors = [[0,0,0],[255,255,255],[115,115,115],[0,150,255],[250,220,0],[200,20,20],
    [11,111,180],[5,59,138],[120,0,200],[0,160,18]];
  for (const text_mode of ["auto","contrast"]) for (const color of colors) for (const strength of [0,100,150]) {
    const { vars } = appearance({ text_mode, now_color:color, forecast_color:color, gradient_strength:strength });
    const goal = text_mode === "auto" ? 4.5 : 7;
    for (const part of ["now","forecast"]) {
      const stops = vars[part+"-bg"].match(/rgba\([^)]+\)/g).map(rgb);
      for (const field of ["primary","secondary","icon","precip"]) {
        const ink = rgb(vars[part+"-"+field]);
        for (let step=0;step<2;step++) for (let f=0;f<=10;f++) {
          const bg = stops[step].map((v,i) => v + (stops[step+1][i]-v)*f/10);
          assert.ok(ratio(ink,bg) >= goal - 1e-8, [text_mode,color,strength,part,field].join(" "));
        }
      }
      assert.ok(ratio(rgb(vars[part+"-foot"]),rgb(vars[part+"-wind"])) >= goal);
    }
  }
});

test("custom colors support links, independent values, footer overrides and contrast warnings", () => {
  const cfg={text_mode:"custom",now_primary_color:[6,60,110],forecast_primary_color:[255,248,221],
    footer_mode:"custom",now_footer_color:[30,40,50]};
  const linked=appearance(cfg);
  assert.deepEqual(rgb(linked.vars["forecast-primary"]),cfg.now_primary_color);
  const { vars,warnings }=appearance({...cfg,link_colors:false});
  assert.deepEqual(rgb(vars["forecast-primary"]),cfg.forecast_primary_color);
  assert.deepEqual(rgb(vars["now-foot"]),cfg.now_footer_color);
  assert.ok(warnings.some((w)=>w.includes("NOW")));
});

test("opacity leaves text opaque, custom angles and zero values work", () => {
  const {vars,warnings}=appearance({background_opacity:65,gradient_direction:"custom",gradient_angle:0,
    corner_radius:0,icon_gap:0,gradient_strength:0});
  assert.match(vars["now-bg"],/0deg, rgba\(11,111,180,0.65\)/);
  assert.equal(vars["icon-gap"],"0px");
  assert.equal(vars.radius,"0px");
  assert.match(vars["now-primary"],/,1\)$/);
  assert.ok(warnings.length);
});

test("restoring defaults is reversible and isolated from data and layout", () => {
  const cfg=Object.freeze({entity:"weather.home",tile_size:"large",heading_size:12,icon_size:19,default_styles:["icons"]});
  assert.equal(appearance(cfg).vars.symbol,27);
  assert.equal(appearance(cfg).vars.title,12);
  assert.deepEqual(appearance({...cfg,default_styles:["all"]}),appearance());
  assert.equal(appearance({...cfg,default_styles:[]}).vars.symbol,19);
  assert.equal(cfg.entity,"weather.home");
  assert.equal(cfg.tile_size,"large");
});

test("invalid appearance values cannot pass through to CSS", () => {
  const {vars}=appearance({now_color:"url(bad)",border_color:[-1,999,0],heading_size:400,
    temperature_size:-3,temperature_weight:"url(bad)",gradient_direction:"bad"});
  assert.equal(vars.title,21);
  assert.equal(vars.main,22);
  assert.doesNotMatch(JSON.stringify(vars),/bad|NaN|undefined/);
});
