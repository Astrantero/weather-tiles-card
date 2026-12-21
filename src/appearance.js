const html = v => String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");


function styleOptions(config) {
  const options = {};
  for (const {name:group,schema:fields} of APPEARANCE) {
    const reset = Array.isArray(config.default_styles) &&
      (config.default_styles.includes("all") || config.default_styles.includes(group));
    for (const { name, default:initial, selector } of fields) {
      const value = reset ? initial : (config[name] ?? PRESETS[preset(config)][name]);
      let result = initial;
      if (selector.number) {
        const { min, max, step } = selector.number;
        result = Math.min(max, Math.max(min, Math.round((numeric(value) ?? initial) / step) * step));
      } else if (selector.color_rgb && Array.isArray(value) && value.length === 3 &&
          value.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) result = value;
      else if (selector.boolean && typeof value === "boolean") result = value;
      else if (selector.select?.options.some((opt) => opt.value === String(value))) result = String(value);
      options[name] = result;
    }
  }
  return options;
}

const rgba = (color, alpha = 1) => `rgba(${color.join(",")},${alpha})`;
const shade = (color, delta, amount) => color.map((n, i) => Math.max(0, Math.min(255, Math.round(n + amount * delta[i]))));
const blend = (a, b, t) => shade(a, b.map((x, i) => x - a[i]), t);
function luminance(color) {
  return color.reduce((sum, channel, i) => {
    const s = channel / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
}
function contrast(a, b) {
  const x = luminance(a) + 0.05, y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}

// Check each color stop. The gradient uses these colors directly.
// A translucent card may sit above an arbitrary image, so never claim a guaranteed ratio.
function palette(o, kind) {
  const current = kind === "now";
  const base = o[kind + "_color"];
  const strength = o.gradient_strength / 100;
  const stops = [shade(base, current ? [0,0,0] : [6,24,34], strength), base,
    shade(base, current ? [-3,-28,-28] : [-3,-9,-18], strength)];
  const footer = o.footer_mode === "custom" ? o[kind + "_footer_color"] :
    o.text_mode === "contrast" ? base :
    base.every(channel => channel > 180) ? shade(base, [-14,-12,-6], 1) :
    shade(base, current ? [-2,-34,-40] : [2,-15,-38], 1);
  const custom = o.text_mode === "custom";
  const target = o.text_mode === "contrast" ? 7 : 4.5;
  const score = (text, surfaces) => Math.min(...surfaces.map((bg) => contrast(text, bg)));
  function ink(surfaces) {
    const color = score(WHITE, surfaces) >= score(BLACK, surfaces) ? WHITE : BLACK;
    if (!custom) {
      // A channel-wise bound covers intermediate shades, even when a channel
      // reverses direction. Shift every stop together to keep the gradient.
      const bound = color === WHITE ? Math.max : Math.min;
      const opposite = color === WHITE ? BLACK : WHITE;
      const edge = base.map((_, i) => bound(...surfaces.map((rgb) => rgb[i])));
      let amount = 0;
      while (amount < 100 && contrast(color, blend(edge, opposite, amount / 100)) < target) amount++;
      if (amount) for (let i = 0; i < surfaces.length; i++) surfaces[i] = blend(surfaces[i], opposite, amount / 100);
    }
    return color;
  }
  const foot = [footer];
  const main = ink(stops), wind = ink(foot);
  const text = {};
  const prefix = o.link_colors ? "now" : kind;
  const warnings = [];
  for (const [role, hint] of roles) {
    const surfaces = role === "wind" ? foot : stops;
    const primary = role === "wind" ? wind : main;
    let color = primary;
    if (custom) {
      color = o[prefix + "_" + role + "_color"];
      if (score(color, surfaces) < (role === "icon" ? 3 : 4.5)) warnings.push(role);
    } else if (o.text_mode === "auto" && !["primary","icon"].includes(role)) {
      const tint = primary === WHITE ? hint : [34, 61, 87];
      for (let i = 0; i <= 20; i++) {
        color = blend(tint, primary, i / 20);
        if (score(color, surfaces) >= target) break;
      }
    }
    if (!current && role === "icon" && o.text_mode === "auto" &&
        ["7,26,64","10,37,76","16,43,78"].includes(base.join(",")) && score([255,215,0], surfaces) >= target) {
      color = [255,215,0];
    }
    text[role] = color;
  }
  return { stops, footer: foot[0], text, warnings };
}

export function appearance(config = {},t=english) {
  const o = styleOptions(config);
  const angles = { original:154, vertical:180, horizontal:90, diagonal:135, reverse:225, custom:o.gradient_angle };
  const alpha = o.background_opacity / 100;
  const vars = {
    title:o.heading_size, stamp:o.stamp_size, main:o.temperature_size, low:o.secondary_size,
    amount:o.precip_size, wind:o.wind_size, symbol:o.icon_size, "icon-gap":o.icon_gap + "px",
    "title-weight":o.heading_weight, "main-weight":o.temperature_weight, "body-weight":o.support_weight,
    radius:o.corner_radius + "px", outline:`${o.border_width}px solid ${rgba(o.border_color)}`,
    shadow: o.shadow_strength ? `0 4px 12px ${rgba(BLACK, o.shadow_strength / 100)}` : "none",
    divider:`${o.divider_width}px solid ${rgba([255, 215, 0], o.divider_opacity / 100)}`,
  };
  const warnings = [];
  for (const kind of ["now", "forecast"]) {
    const p = palette(o, kind);
    const colors = p.stops.map((c) => rgba(c, alpha));
    vars[kind + "-bg"] = `linear-gradient(${angles[o.gradient_direction]}deg, ${colors[0]}, ${colors[1]} 51%, ${colors[2]})`;
    vars[kind + "-foot"] = rgba(p.footer, alpha);
    for (const [role, color] of Object.entries(p.text)) vars[kind + "-" + role] = rgba(color);
    if (p.warnings.length) warnings.push(t("warning.contrast",{tile:t("warning."+kind),roles:p.warnings.map(k=>t("role."+k)).join(", ")}));
  }
  if (alpha < 1) warnings.push(t("warning.opacity"));
  vars["accent-width"]=o.border_width+"px";
  const mode=preset(config), theme=config.follow_theme===true, clear=mode==="clear";
  if(mode==="gold" && o.text_mode==="auto"){
    for(const kind of ["now","forecast"]){
      if(o[kind+"_color"][0]<64&&o[kind+"_color"][1]<100&&o[kind+"_color"][2]<150) vars[kind+"-icon"]=rgba([255,215,0]);
    }
    if(o.now_color.join(",")==="7,26,64") vars["now-primary"]=rgba([255,215,0]);
  }
  if(theme || clear) {
    const ink="var(--primary-text-color, #202d3c)";
    const accent="var(--primary-color, #0085ca)";
    for(const k of ["now","forecast"]){
      vars[k+"-bg"]=clear?"transparent":"var(--ha-card-background, var(--card-background-color, #ffffff))";
      vars[k+"-foot"]=clear?"transparent":"var(--secondary-background-color, var(--card-background-color, #ffffff))";
      for (const [role] of roles) vars[k+"-"+role]=role==="icon"?accent:ink;
    }
    vars.shadow="none";
    vars.divider=vars.outline=clear?"none":"1px solid var(--divider-color, #8999aa)";
    warnings.length=0;
  }
  return { vars, warnings };
}
