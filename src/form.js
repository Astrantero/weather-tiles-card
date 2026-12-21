// Labels are resolved for each editor. Values and config keys are always stable.
function configForm(t=english){
  const schema=JSON.parse(JSON.stringify(SCHEMA_SPEC));
  for(const group of schema){
    if(group.schema){
      group.title=t("field."+group.name);
      group.type="expandable";
      group.flatten=true;
    }
    for(const field of group.schema||[group]){
      for(const opt of field.selector.select?.options||[])
        opt.label=t("option."+field.name+"."+opt.value);
    }
  }
  function computeHelper(field){
    const {name,selector,default:initial}=field;
    if(knows("help."+name))return t("help."+name);
    if(!APPEARANCE.some(g=>g.schema.some(f=>f.name===name)))return undefined;
    const value=selector.select?.options.find(opt=>opt.value===initial)?.label ??
      (selector.color_rgb?hex(initial):selector.boolean?t(initial?"action.on":"action.off"):
        initial+" "+selector.number.unit_of_measurement);
    const note=name==="background_opacity"?t("help.opacity"):name==="text_mode"?t("help.text"):"";
    return [t("help.default",{value}),note].filter(Boolean).join(" ");
  }
  return {schema,computeLabel:field=>t("field."+field.name),computeHelper};
}
const indexForm=form=>Object.fromEntries(form.schema.flatMap(g=>g.schema||[g]).map(f=>[f.name,f]));
const controls=indexForm(configForm());
const defaults = Object.fromEntries(Object.values(controls).map(f => [f.name, f.default ?? ""]));
const hex = rgb => "#" + rgb.map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase();
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function editorValues(config) {
  const values = { ...defaults, ...config, ...styleOptions(config),all_days:allPeriods(config) };
  for (const [key, field] of Object.entries(controls)) {
    const spec = field.selector.number;
    if (spec) values[key] = Math.max(spec.min, Math.min(spec.max, numeric(values[key]) ?? defaults[key]));
  }
  return values;
}

function visibleField(key, v) {
  if (key === "icon_motion"||key === "icon_contrast")return v.icon_style==="dimensional";
  if (key.endsWith("_icon_color")&&v.icon_style==="dimensional")return false;
  if (key === "gradient_angle") return v.gradient_strength > 0 && v.gradient_direction === "custom";
  if (key === "gradient_direction") return v.gradient_strength > 0;
  if (key === "border_color") return v.border_width > 0;
  if (key === "divider_opacity") return v.divider_width > 0;
  if (key === "show_time") return v.show_current;
  if (key === "tile_size") return v.height_mode === "auto";
  if (key === "tile_height") return v.height_mode === "auto" && v.tile_size === "custom";
  if (key.endsWith("_footer_color")) return v.footer_mode === "custom";
  if (key === "link_colors") return v.text_mode === "custom";
  if (/^(now|forecast)_.+_color$/.test(key)) return v.text_mode === "custom" && (!v.link_colors || key.startsWith("now"));
  return true;
}


function duration(m,t){
  return !m?t("action.off"):m%60?m+" "+t("unit.minutes"):m/60+" "+t("unit.hours");
}
function summary(g,v,t){
  const count=g.list.filter(k=>v[k]).length;
  const option=k=>t("option."+k+"."+v[k]);
  const join=(...parts)=>parts.filter(Boolean).join(" · ");
  switch(g.id){
    case "general":return join(v.entity||t("summary.sensors"),v.all_days?t("studio.all"):v.forecast_days?t.count("summary.days",v.forecast_days):t("summary.now"));
    case "current":case "more":return t.count("summary.overrides",count);
    case "daily":return join(v.observed_high_entity&&t("summary.high"),v.observed_low_entity&&t("summary.low"),v.rain_today_entity&&t("summary.rain"))||t("summary.noDaily");
    case "forecast":return v.forecast_entity||v.forecast_weather_entity||v.entity||t("summary.noSource");
    case "layout":return join(option("height_mode"),option("tile_size"),t("summary.gap",{value:v.column_gap}));
    case "bg":return t("summary.background",{gradient:v.gradient_strength,opacity:v.background_opacity});
    case "type":return join(option("text_mode"),t("summary.temperature",{value:v.temperature_size}));
    case "icon":return join(option("icon_style"),v.icon_style==="dimensional"&&option("icon_motion"),v.icon_size+" px");
    case "edges":return t("summary.edges",{radius:v.corner_radius,border:v.border_width});
    case "footer":return join(option("footer_mode"),t("summary.wind",{value:v.wind_size}));
    case "paths":return t.count("summary.paths",count);
    case "age":return join(duration(v.now_stale_minutes,t),duration(v.forecast_stale_minutes,t));
    default:return "";
  }
}
