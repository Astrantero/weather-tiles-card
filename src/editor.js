function discover(rows){
  return [...new Set(rows.flatMap(row=>Object.keys(row||{}).filter(k=>extraKey(k)&&textValue(row[k]))))].sort();
}
class WeatherEditor extends ELEMENT {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this.tab = "Weather";
    this.open = new Set(["general","age","now-group-0","forecast-group-0"]);
    this.kind="now";
    this.history = [];
    this.ages = {};
    this.pickers = [];
    this.$ = id => this.shadowRoot.getElementById(id);
  }
  set hass(value) {
    const next=languageFor(value);
    const switched=next!==this.t?.language||this._hass?.localize!==value?.localize;
    this._hass = value;
    if(switched){
      this.t=localizer(value);
      this.form=configForm(this.t);
      this.fields=indexForm(this.form);
      this.setAttribute("lang",next);
    }
    const mode = value?.themes?.darkMode;
    const theme = typeof mode === "boolean" ? (mode ? "dark" : "light") : "";
    if (theme !== this.editorTheme) {
      this.editorTheme = theme;
      if (theme) this.setAttribute("data-theme", theme);
      else this.removeAttribute?.("data-theme");
    }
    for (const picker of this.pickers) picker.hass = value;
    if (this.config && (switched||!this.ready) && value) this.render();
    else if(this.ready&&value&&this.tab==="Sources")this.sourcesPanel();
    else if(this.ready&&value&&this.tab==="Elements"){
      const provider=value.states?.[this.config.entity];
      const daily=value.states?.[this.config.forecast_entity]?.attributes?.daily;
      const ids=this.kind==="now"?discover([provider?.attributes]):discover(Array.isArray(daily)?daily:[]);
      if(!equal(ids,this.availableExtras)){this.availableExtras=ids;this.render()}
      else this.watchExtras();
    }
  }
  setConfig(config) {
    if (equal(config, this.config)) return;
    if (this.config) {
      this.history = [];
      this.last = "";
      this.ages = {};
    }
    this.config = { ...config };
    this.values = editorValues(config);
    if (this._hass) this.render();
  }
  emit() {
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail:{config:{...this.config}}, bubbles:true, composed:true,
    }));
  }
  change(patch, key = "", message = "") {
    const next = { ...this.config };
    // Retire the two obsolete source keys on the first saved edit.
    delete next.alert_entity;
    delete next.secondary_alert_entity;
    // Convert legacy group bypasses only when the corresponding styles are edited.
    if (Array.isArray(next.default_styles) && Object.keys(patch).some(k => styleKeys.includes(k))) {
      for (const {name:group,schema:list} of APPEARANCE) {
        if (next.default_styles.includes("all") || next.default_styles.includes(group)) {
          for (const field of list) delete next[field.name];
        }
      }
      delete next.default_styles;
    }
    for (const [name, value] of Object.entries(patch)) {
      if (value == null || value === "" || equal(value, PRESETS[preset(next)][name] ?? defaults[name])) delete next[name];
      else next[name] = value;
    }
    if (equal(this.config, next)) return;
    if (!key || key !== this.last || Date.now() - this.time > 1200) {
      this.history.push(this.config);
      if (this.history.length > 40) this.history.shift();
    }
    this.last = key;
    this.time = Date.now();
    this.config = next;
    this.values = editorValues(next);
    this.emit();
    if (key) this.refresh();
    else this.render();
    if (message) this.$("message").textContent = message;
  }
  undo() {
    if (!this.history.length) return;
    this.last = "";
    this.config = this.history.pop();
    this.values = editorValues(this.config);
    this.emit();
    this.render();
  }
  edit(key, value, continuous = false) {
    const patch = { [key]:value };
    const v = this.values;
    if(value && overrideKeys.includes(key) && Array.isArray(this.config.now_elements)){
      patch.now_elements=[...new Set([...this.config.now_elements,key.slice(0,-7)])];
    }
    if (key === "forecast_days" && value === 0 && !v.show_current) {
      patch.show_current = true;
      this.$("row-show_current").querySelector("input").checked = true;
    }
    if (key === "show_current" && !value && !v.forecast_days) patch.forecast_days = defaults.forecast_days;
    const vars = appearance(this.config).vars;
    const rgb = name => (vars[name].match(/\d+/g)||[]).slice(0,3).map(Number);
    if (key === "text_mode" && value === "custom" &&
        !styleKeys.some(k => /_(primary|secondary|wind|icon|precip)_color$/.test(k) && k in this.config)) {
      for (const kind of ["now","forecast"]) {
        for (const [role] of roles) patch[kind+"_"+role+"_color"] = rgb(kind+"-"+role);
      }
      patch.link_colors = false;
    }
    if (key === "footer_mode" && value === "custom") {
      for (const kind of ["now","forecast"]) {
        const name = kind+"_footer_color";
        if (!(name in this.config)) patch[name] = rgb(kind+"-foot");
      }
    }
    this.change(patch, continuous ? key : "");
  }
  reset(list, title) {
    this.change(Object.fromEntries(list.map(k => [k,null])), "", this.t("action.restored",{name:title}));
  }
  entity(box, key, field, title) {
    const value = this.values[key];
    if (customElements.get("ha-form")) {
      const picker = document.createElement("ha-form");
      picker.hass = this._hass;
      picker.schema = [field];
      picker.data = value ? { [key]:value } : {};
      picker.computeLabel = () => title;
      picker.addEventListener("value-changed", event => {
        event.stopPropagation();
        const id = event.detail.value?.[key] || "";
        if (id !== this.values[key]) this.edit(key, id);
      });
      box.append(picker);
      this.pickers.push(picker);
      return;
    }
    // Searchable fallback for frontends that lazy-load the native form.
    const input = document.createElement("input");
    const list = document.createElement("datalist");
    list.id = "source-" + key;
    input.setAttribute("list", list.id);
    input.className = "wide";
    input.value = value;
    input.placeholder = this.t("editor.search");
    const domains = [field.selector.entity.filter[0].domain].flat();
    input.onfocus = () => {
      if (list.childElementCount) return;
      for (const [id, state] of Object.entries(this._hass.states)) {
        if (domains.includes(id.split(".")[0])) list.append(new Option(state.attributes?.friendly_name || id, id));
      }
    };
    input.onchange = () => this.edit(key, input.value.trim());
    box.append(input,list);
  }
  field(key) {
    const f=this.fields[key], s=f.selector, value=this.values[key];
    const title=knows("editor."+key)?this.t("editor."+key):this.form.computeLabel(f);
    const row = document.createElement("div");
    row.className = "field";
    row.id = "row-" + key;
    row.innerHTML = `<div class="head"><label for="input-${key}"></label><button type="button" class="reset">${html(this.t("action.reset"))}</button></div><div class="line"></div>`;
    const head = row.firstElementChild, box = row.lastElementChild, reset = head.lastElementChild;
    const native = s.entity && customElements.get("ha-form");
    head.firstElementChild.textContent = native ? "" : title;
    const d = PRESETS[preset(this.config)][key] ?? defaults[key];
    const defaultLabel = s.color_rgb ? hex(d) : s.select ? s.select.options.find(opt => opt.value === d)?.label :
      key.endsWith("_stale_minutes") ? duration(d,this.t) : d === "" ? this.t("editor.empty") : String(d);
    reset.title = this.t("action.restore",{value:defaultLabel});
    reset.setAttribute("aria-label", this.t("action.resetField",{name:title,value:defaultLabel}));
    reset.onclick = () => this.reset([key],title);
    if (s.number) {
      const age = key.endsWith("_stale_minutes");
      const hours = key === "forecast_stale_minutes";
      const spec = s.number;
      const unit = age ? (hours ? this.t("unit.hours") : this.t("unit.minutes")) : spec.unit_of_measurement || (key === "forecast_days" ? this.t("unit.days") : "px");
      const factor = hours ? 60 : 1;
      box.innerHTML = '<input type="range"><input type="number"><small></small>';
      const [slider, number, suffix] = box.children;
      suffix.textContent = unit;
      for (const input of [slider, number]) {
        input.min = age ? (hours ? (input === slider ? 0.25 : 1/60) : 1) : spec.min;
        input.max = spec.max / factor;
        input.step = hours ? (input === slider ? 0.25 : "any") : spec.step;
        input.value = +(value / factor).toFixed(4);
        input.setAttribute("aria-label", this.t("aria.input",{name:title,unit}));
      }
      const update = raw => this.edit(key, hours ? Math.round(raw * 60) : raw, true);
      slider.oninput = () => {
        const n = hours ? Math.max(1/60,Math.round(+slider.value * 4)/4) : +slider.value;
        number.value = +n.toFixed(4);
        update(n);
      };
      number.oninput = () => {
        if (number.value && number.validity.valid) {
          slider.value = number.value;
          update(+number.value);
        }
      };
      number.onblur = () => {
        if (!number.value || !number.validity.valid) this.$("message").textContent = this.t("editor.badNumber");
        number.value = +(this.values[key] / factor).toFixed(4);
      };
      number.onkeydown = e => { if (e.key === "Enter") number.blur(); };
      if (age) {
        const toggle = document.createElement("input");
        toggle.type = "checkbox";
        toggle.checked = !!value;
        toggle.setAttribute("aria-label",this.t("aria.enable",{name:title}));
        toggle.onchange = () => {
          if (!toggle.checked) this.ages[key] = this.values[key];
          this.edit(key, toggle.checked ? this.ages[key] || d : 0);
        };
        head.append(toggle);
        box.hidden = !value;
      }
    } else if (s.color_rgb) {
      box.innerHTML = '<input type="color"><input class="hex" type="text" maxlength="7">';
      const [swatch, code] = box.children;
      swatch.value = hex(value);
      code.value = hex(value);
      code.setAttribute("aria-label",this.t("aria.hex",{name:title}));
      const setColor = str => this.edit(key, str.slice(-6).match(/../g).map(n => parseInt(n,16)), true);
      swatch.oninput = () => { code.value = swatch.value.toUpperCase(); setColor(code.value); };
      code.oninput = () => {
        if (/^#?[\da-f]{6}$/i.test(code.value)) {
          swatch.value = "#" + code.value.slice(-6);
          setColor(code.value);
        }
      };
      code.onblur = () => { code.value = hex(this.values[key]); };
    } else if (s.boolean) {
      box.innerHTML = '<input type="checkbox">';
      box.firstChild.checked = value;
      box.firstChild.onchange = e => this.edit(key, e.target.checked);
      head.append(box);
    } else if (s.entity) {
      this.entity(box,key,f,title);
    } else if (s.select) {
      const select = document.createElement("select");
      for (const opt of s.select.options) select.add(new Option(opt.label, opt.value));
      select.value = value;
      select.onchange = () => this.edit(key, select.value);
      box.append(select);
    } else {
      const input = document.createElement("input");
      input.className = "wide";
      input.value = value;
      input.placeholder = "/dashboard-home/weather";
      input.oninput = () => this.edit(key, input.value, true);
      box.append(input);
    }
    box.firstChild.id = "input-" + key;
    if (native) head.hidden = !value;
    return row;
  }
  refresh() {
    const v = this.values;
    const changed = k => styleKeys.includes(k)?k in this.config:!equal(v[k],defaults[k]);
    this.$("undo").disabled = !this.history.length;
    for (const g of groups.filter(g => g.tab === this.tab)) {
      this.$("sum-"+g.id).textContent = summary(g,v,this.t);
      const hiddenSurface=v.follow_theme===true||preset(v)==="clear";
      const group=this.$("sum-"+g.id).closest?.("details");
      if(group)group.hidden=hiddenSurface&&["bg","edges"].includes(g.id);
      this.$("reset-"+g.id).disabled = !g.list.some(changed);
      for (const k of g.list) {
        const row = this.$("row-"+k);
        row.hidden = !visibleField(k,v) ||
          (v.follow_theme===true||preset(v)==="clear") &&
          (k.includes("color")||k.startsWith("gradient")||["text_mode","footer_mode","border_width","background_opacity","shadow_strength","divider_width","divider_opacity"].includes(k));
        row.querySelector(".reset").hidden = !changed(k);
      }
    }
    if (this.tab === "Appearance") {
      const { vars, warnings } = appearance(this.config,this.t);
      this.$("note").textContent = warnings.join(" ");
      this.$("all").disabled = !this.config.preset && !this.config.follow_theme && !styleKeys.some(changed) && !this.config.default_styles?.length;
      for (const kind of ["now","forecast"]) {
        const sample = this.$("sample-"+kind);
        sample.style.background = vars[kind+"-bg"];
        sample.style.color = vars[kind+"-primary"];
      }
    }
  }
  disconnectedCallback(){
    this.stopPreview();
    clearTimeout(this.sourceWake);
  }
  connectedCallback(){
    if(this.ready)this.render();
  }
  stopPreview(){
    if(!this.pendingPreview)return;
    const session=this.pendingPreview;
    this.pendingPreview=null;
    session.closed=true;
    if(session.release)Promise.resolve().then(session.release).catch(()=>{});
  }
  // Inspect provider-specific daily fields only while the forecast panel is open.
  watchExtras(){
    const hass=this._hass, c=this.config;
    const ids=[...new Set([c.forecast_weather_entity,c.entity].filter(Boolean))];
    if(this.tab!=="Elements"||this.kind!=="forecast"||!ids.length||!hass.connection?.subscribeMessage){
      this.stopPreview();
      return;
    }
    const sensor=hass.states?.[c.forecast_entity];
    const rows=sensorForecast(sensor).rows;
    const calendar=homeCalendar(hass.config?.time_zone||"UTC");
    const today=calendar.keyFor(Date.now());
    const end=Date.parse(today)+forecastDays(c)*DAY_MS;
    if(rows.some(row=>{
      const key=calendar.keyForValue(row?.datetime||row?.date,c.utc_midnight_is_date);
      return key&&key>=today&&Date.parse(key)<end&&usableRow(row,c);
    })){
      this.stopPreview();
      return;
    }
    const key=ids.join(",");
    if(this.pendingPreview?.id===key&&this.pendingPreview.connection===hass.connection)return;
    this.stopPreview();
    const sub=this.pendingPreview={id:key,connection:hass.connection,keys:[]};
    const releases=[];
    sub.release=()=>Promise.allSettled(releases.map(fn=>Promise.resolve().then(fn)));
    const fields=new Map();
    for(const id of ids){
      const flags=hass.states?.[id]?.attributes?.supported_features;
      if(typeof flags==="number"&&!(flags&FORECAST_DAILY))continue;
      Promise.resolve().then(()=>sub.closed?null:sub.connection.subscribeMessage(event=>{
        if(sub.closed)return;
        fields.set(id,discover(Array.isArray(event?.forecast)?event.forecast:[]));
        const next=[...new Set([...fields.values()].flat())].sort();
        if(!equal(next,sub.keys)){sub.keys=next;this.render()}
      },{type:"weather/subscribe_forecast",entity_id:id,forecast_type:"daily"}))
        .then(fn=>{if(sub.closed)return fn?.();if(typeof fn==="function")releases.push(fn)}).catch(()=>{});
    }
  }
  selectPreset(key){
    if(!hasOwn(PRESETS,key))return;
    const patch=Object.fromEntries(styleKeys.filter(k=>!["icon_style","icon_motion","icon_contrast"].includes(k)).map(k=>[k,null]));
    patch.preset=key==="signature"?null:key;
    if(key==="station"){
      for(const kind of ["now","forecast"]){
        const k=kind+"_elements";
        if(Array.isArray(this.config[k]))patch[k]=[...new Set([...this.config[k],...STATION])];
      }
    }
    this.change(patch,"",this.t("action.applied",{preset:this.t("preset."+key)}));
  }
  appearancePanel(){
    const pane=this.$("panels");
    pane.innerHTML=`<label class="switchline"><span>${html(this.t("editor.follow"))}<small>${html(this.t("editor.themeHelp"))}</small></span><input id="follow" type="checkbox"></label>
      <div class="head">${html(this.t("editor.presets"))}</div>
      <small>${html(this.t("editor.presetHelp"))}</small>
      <div class="presets" id="presets"></div>
      <small>${this.config.follow_theme?html(this.t("editor.themeOverride")):""}${html(this.t("editor.stationHelp"))}</small>`;
    this.$("follow").checked=this.config.follow_theme===true;
    this.$("follow").onchange=e=>this.change({follow_theme:e.target.checked||null});
    for(const key of Object.keys(PRESETS)){
      const title=this.t("preset."+key),caption=this.t("caption."+key);
      const button=document.createElement("button");
      button.type="button";
      button.id="preset-"+key;
      button.setAttribute("aria-pressed",String(preset(this.config)===key));
      const {vars}=appearance({preset:key});
      for(const kind of ["now","forecast"]){
        const chip=document.createElement("span");
        chip.textContent=kind==="now"?"45°":"51°";
        chip.style.background=vars[kind+"-bg"];
        chip.style.color=vars[kind+"-primary"];
        button.append(chip);
      }
      button.insertAdjacentHTML("beforeend",`<b>${html(title)}</b><small>${html(caption)}</small>`);
      button.onclick=()=>this.selectPreset(key);
      this.$("presets").append(button);
    }
  }
  elementsPanel(){
    const pane=this.$("panels"),kind=this.kind,now=kind==="now",c=this.config;
    const field=kind+"_elements",clock=now?"show_time":"show_dates";
    const selected=fieldsFor(c,kind);
    pane.innerHTML=`<div class="choose"><button id="now-fields" type="button">${html(this.t.header("now"))}</button><button id="forecast-fields" type="button">${html(this.t("editor.forecasts"))}</button></div>
    <small>${html(this.t("editor.elementHelp"))}</small>`;
    for(const k of ["now","forecast"]){
      const b=this.$(k+"-fields");
      b.setAttribute("aria-pressed",String(kind===k));
      b.onclick=()=>{this.kind=k;this.render()};
    }
    const states=this._hass.states||{};
    const days=states[c.forecast_entity]?.attributes?.daily;
    this.availableExtras=now?discover([states[c.entity]?.attributes]):discover(Array.isArray(days)?days:[]);
    const keys=now?this.availableExtras:[...this.availableExtras,...(this.pendingPreview?.keys||[])];
    const extras=new Set([...keys.map(k=>"attr:"+k),...[...selected].filter(k=>k.startsWith("attr:")&&extraKey(k.slice(5)))]);
    const menus=[
      [this.t("menu.main"),[clock,...BASE_FIELDS[kind].filter(k=>!WINDS.includes(k)),"condition"]],
      [this.t("menu.wind"),WINDS],
      [this.t("menu.extra"),[...detailKeys(kind)]],
      [this.t("menu.provider"),[...extras]]
    ];
    for(const [i,[title,options]] of menus.entries()){
      if(!options.length)continue;
      const id=kind+"-group-"+i, section=document.createElement("details");
      section.open=this.open.has(id);
      section.ontoggle=()=>{if(section.isConnected)section.open?this.open.add(id):this.open.delete(id)};
      const on=k=>k===clock?c[k]!==false:selected.has(k);
      section.innerHTML=`<summary>${html(title)}<small>${options.filter(on).length} / ${options.length}</small></summary>`;
      for(const key of options){
        const label=document.createElement("label");
        label.className="switchline";
        const name=key===clock?(now?this.t("editor.clock"):this.t("editor.date")):(knows("reading."+key)?this.t("reading."+key):weatherLabel(key.slice(5)));
        const box=document.createElement("input");
        box.type="checkbox";box.id="field-"+key;box.checked=on(key);
        box.disabled=key!=="wind"&&WINDS.includes(key)&&!selected.has("wind");
        box.onchange=()=>{
          if(key===clock)this.edit(key,box.checked);
          else{
            if(box.checked)selected.add(key);else selected.delete(key);
            this.change({[field]:[...selected]});
          }
        };
        label.textContent=name;
        label.append(box);
        section.append(label);
      }
      pane.append(section);
    }
    const reset=document.createElement("button");
    reset.type="button";reset.textContent=this.t(now?"action.restoreNow":"action.restoreForecast");
    reset.onclick=()=>this.reset([field,clock],this.t("tab.Elements"));
    pane.append(reset);
  }
  sourcesPanel(){
    clearTimeout(this.sourceWake);
    const pane=this.$("panels"), hass=this._hass;
    const {current,units,format}=weatherTiles(hass,this.config,null);
    if(!current){pane.textContent=this.t("source.empty");return}
    const rows=[];
    const item=(name,value,source,label,detail)=>{
      rows.push(`<div class="reading"><div><strong>${html(name)} · ${html(value)}</strong><span>${html(label)}</span></div>
        <small>${html(source||this.t("source.noReading"))}${detail?" · "+html(detail):""}</small></div>`);
    };
    for(const [key,entry] of Object.entries(current.sources)){
      const {value,source,sensor,reason}=entry;
      if(!source&&!reason&&!this.config[key+"_entity"]&&key!=="condition")continue;
      let display=value==null?"—":value;
      if(value!=null){
        if(entry.display!=null)display=entry.display;
        else if(key==="observation_time")display=presentation(hass,hass.config?.time_zone||"UTC").time(value);
        else if(["temperature","observed_high","observed_low"].includes(key))display=degrees(value,format);
        else if(["wind_speed","wind_gust"].includes(key))display=format.number(Math.round(value))+" "+(entry.unit||units.wind);
        else if(key==="wind_bearing")display=format.t.wind(String(value));
        else if(key==="rain_today")display=format.number(value,0,2)+" "+units.rain;
      }
      const role=!source?this.t("source.missing"):reason?this.t("source.fallback"):source===this.config.entity?this.t("source.provider"):this.t("source.sensor");
      item(key==="condition"?this.t("source.sky"):this.t("reading."+key),key==="condition"&&value?this.t.condition(value,hass.states[this.config.entity]):display,source,role,reason||
        (current.readings[key]?.expires<=Date.now()?this.t("source.stale"):key==="condition"?this.t("source.icon"):""));
    }
    for(const [name,value] of current.extras)item(name,value,this.config.entity,this.t("source.provider"),"");
    const output=`<p>${html(this.t("source.help"))}</p>${rows.join("")}`;
    if(pane!==this.sourcePane||this.sourceHTML!==output){
      pane.innerHTML=output;this.sourcePane=pane;this.sourceHTML=output;
    }
    if(this.isConnected)this.sourceWake=setTimeout(()=>{if(this.tab==="Sources")this.sourcesPanel()},Math.min(60000,Math.max(30,current.expires-Date.now()+20)));
  }

  render() {
    const active = this.shadowRoot.activeElement?.id;
    this.ready = true;
    this.pickers = [];
    this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>
      <nav aria-label="${html(this.t("aria.editor"))}"></nav>
      <div class="tools"><small id="message" role="status">Weather Tiles · ${WeatherTilesCard.version}</small><button type="button" id="undo">${html(this.t("action.undo"))}</button></div>
      <small id="note" class="note"></small><div id="panels"></div>`;
    this.$("undo").onclick = () => this.undo();
    for (const tab of ["Weather","Elements","Appearance","Behavior","Sources"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = this.t("tab."+tab);
      button.id = "tab-" + tab;
      button.setAttribute("aria-pressed", String(tab === this.tab));
      button.onclick = () => { this.tab = tab; this.render(); };
      this.shadowRoot.querySelector("nav").append(button);
    }
    this.watchExtras();
    if(this.tab==="Elements")this.elementsPanel();
    if(this.tab==="Sources")this.sourcesPanel();
    if(this.tab==="Appearance")this.appearancePanel();
    for (const g of groups.filter(g => g.tab === this.tab)) {
      const panel = document.createElement("details");
      panel.open = this.open.has(g.id);
      panel.ontoggle = () => {
        if (panel.isConnected) panel.open ? this.open.add(g.id) : this.open.delete(g.id);
      };
      panel.innerHTML = `<summary><span class="glyph" aria-hidden="true">${g.glyph}</span><span>${html(this.t("section."+g.id))}<small id="sum-${g.id}"></small></span></summary><div class="body"></div>`;
      const body = panel.lastElementChild;
      if (knows("hint."+g.id)) body.append(Object.assign(document.createElement("p"), {textContent:this.t("hint."+g.id)}));
      for (const k of g.list) {
        body.append(this.field(k));
        if (k === "text_mode") body.insertAdjacentHTML("beforeend",
          `<div class="pair"><span id="sample-now">${html(this.t.header("now"))} 42°</span><span id="sample-forecast">${html(this.t.header("today"))} 48°</span></div>`);
      }
      const end = document.createElement("div");
      end.className = "end";
      end.innerHTML = `<button type="button" id="reset-${g.id}">${html(this.t("action.resetSection"))}</button>`;
      end.firstChild.onclick = () => this.reset(g.list,this.t("section."+g.id));
      body.append(end);
      this.$("panels").append(panel);
    }
    if (this.tab === "Appearance") {
      this.$("panels").insertAdjacentHTML("beforeend",
        `<button type="button" id="all">${html(this.t("action.resetAll"))}</button><small>${html(this.t("editor.resetHelp"))}</small>`);
      this.$("all").onclick = () => this.reset([...styleKeys,"follow_theme","preset"],this.t("tab.Appearance"));
    }
    this.refresh();
    if (active) this.$(active)?.focus({preventScroll:true});
  }
}
