function discover(rows){
  return [...new Set(rows.flatMap(row=>Object.keys(row||{}).filter(k=>extraKey(k)&&textValue(row[k]))))].sort();
}
class WeatherEditor extends ELEMENT {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this.tab = "Weather";
    this.open = new Set(["general","age"]);
    this.kind="now";
    this.page="body";
    this.history = [];this.future=[];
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
    if(this.tab==="Appearance"&&this.ready&&this.oldMode!==theme)studioPreview(this);
    this.oldMode=theme;
    if (this.config && (switched||!this.ready) && value) this.render();
    else if(this.ready&&value&&this.tab==="Weather"){
      if(!value.states)return;
      const refs=watchedIds(this.config).map(id=>value.states[id]);
      if(refs.some((ref,i)=>this.refs?.[i]!==ref)||this.connection!==value.connection){
        this.refs=refs;this.connection=value.connection;
        this.updateReadings();
      }
    }
  }
  setConfig(config) {
    if (equal(config, this.config)) return;
    if (this.config) {
      this.history = [];this.future=[];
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

    if(patch.forecast_days===7||patch.all_days===false&&next.forecast_days==null)next.forecast_days=7;
    if(patch.forecast_days===7&&patch.all_days!==true&&this.config.all_days!==true)next.all_days=false;
    if(equal(this.config,next))return;
    this.future=[];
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
    this.future.push(this.config);this.config = this.history.pop();
    this.values = editorValues(this.config);
    this.emit();
    this.render();
  }
  edit(key, value, continuous = false) {
    const patch = { [key]:value };
    if(key==="forecast_days")patch.all_days=false;
    const v = this.values;
    if (key === "forecast_days" && value === 0 && !v.show_current) {
      patch.show_current = true;
      this.$("row-show_current").querySelector("input").checked = true;
    }
    if (key === "show_current" && !value && !v.forecast_days&&!v.all_days) patch.forecast_days = defaults.forecast_days;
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
  entity(box,key,field,title,value=this.values[key],commit=id=>this.edit(key,id)){
    if (customElements.get("ha-form")) {
      const picker = document.createElement("ha-form");
      picker.hass = this._hass;
      picker.schema = [field];
      picker.data = value ? { [key]:value } : {};
      picker.computeLabel = () => title;
      picker.addEventListener("value-changed", event => {
        event.stopPropagation();
        const id = event.detail.value?.[key] || "";
        if (id !== value) commit(id);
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
    input.onchange = () => commit(input.value.trim());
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
    reset.onclick = () => key==="forecast_days"?this.edit(key,7):this.reset([key],title);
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
    this.$("redo").disabled=!this.future.length;
    for (const g of groups.filter(g => g.tab === this.tab)) {
      this.$("sum-"+g.id).textContent = summary(g,v,this.t);
      const hiddenSurface=v.follow_theme===true||preset(v)==="clear";
      const group=this.$("sum-"+g.id).closest?.("details");
      if(group)group.hidden=hiddenSurface&&["bg","edges"].includes(g.id);
      this.$("reset-"+g.id).disabled = !g.list.some(changed)&&!(g.id==="general"&&!allPeriods(this.config));
      for (const k of g.list) {
        const row = this.$("row-"+k);
        row.hidden = (k==="forecast_days"&&allPeriods(this.config))|| (this.config.studio&&k.endsWith("_icon_color")) || !visibleField(k,v) || (k==="border_color"&&preset(v)==="temperature") ||
          (v.follow_theme===true||preset(v)==="clear") &&
          (k.includes("color")||k.startsWith("gradient")||["text_mode","footer_mode","border_width","background_opacity","shadow_strength","divider_width","divider_opacity"].includes(k));
        row.querySelector(".reset").hidden = !changed(k);
      }
    }
    if (this.tab === "Appearance") {
      const { vars, warnings } = appearance(this.config,this.t);
      this.$("note").textContent = warnings.join(" ");
      this.$("all").disabled = !this.config.studio&&!this.config.range_position && !this.config.preset && !this.config.follow_theme && !styleKeys.some(changed) && !this.config.default_styles?.length;
      for (const kind of ["now","forecast"]) {
        const sample = this.$("sample-"+kind);
        sample.style.background = vars[kind+"-bg"];
        sample.style.color = vars[kind+"-primary"];
      }
      studioPreview(this);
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
    if(this.tab!=="Weather"||this.kind!=="forecast"||!ids.length||!hass.connection?.subscribeMessage){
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
      return key&&key>=today&&Date.parse(key)<end&&usableRow(row);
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
    const fields=sub.feeds=new Map();
    for(const id of ids){
      const flags=hass.states?.[id]?.attributes?.supported_features;
      if(typeof flags==="number"&&!(flags&FORECAST_DAILY))continue;
      Promise.resolve().then(()=>sub.closed?null:sub.connection.subscribeMessage(event=>{
        if(sub.closed)return;
        const rows=Array.isArray(event?.forecast)?event.forecast:[];
        if(!equal(rows,fields.get(id))){fields.set(id,rows);this.updateReadings()}
      },{type:"weather/subscribe_forecast",entity_id:id,forecast_type:"daily"}))
        .then(fn=>{if(sub.closed)return fn?.();if(typeof fn==="function")releases.push(fn)}).catch(()=>{});
    }
  }
  selectPreset(key){
    if(!hasOwn(PRESETS,key))return;
    const patch=Object.fromEntries(styleKeys.filter(k=>!["icon_style","icon_motion","icon_contrast"].includes(k)).map(k=>[k,null]));
    patch.preset=key==="signature"?null:key;
    this.change(patch,"",this.t("action.applied",{preset:this.t("preset."+key)}));
  }
  appearancePanel(){
    const pane=this.$("legacy-inner");
    pane.innerHTML=`      <div class="head">${html(this.t("editor.presets"))}</div>
      <small>${html(this.t("editor.presetHelp"))}</small>
      <div class="presets" id="presets"></div>
      <small>${this.config.follow_theme?html(this.t("editor.themeOverride")):""}</small>`;
    for(const key of [...Object.keys(PRESETS).slice(0,2),"theme",...Object.keys(PRESETS).slice(2)]){
      if(key==="theme"){
        const b=document.createElement("button");b.type="button";b.id="follow";
        b.setAttribute("aria-pressed",String(this.config.follow_theme===true));
        b.innerHTML=`<span style="background:var(--rule)">45°</span><span style="background:var(--badge);color:white">51°</span><b>${html(this.t("editor.follow"))}</b><small>${html(this.t("editor.themeHelp"))}</small>`;
        b.onclick=()=>this.change({follow_theme:this.config.follow_theme?null:true});
        this.$("presets").append(b);continue;
      }
      const title=this.t("preset."+key),caption=this.t("caption."+key);
      const button=document.createElement("button");
      button.type="button";
      button.id="preset-"+key;
      button.setAttribute("aria-pressed",String(preset(this.config)===key));
      const {vars}=appearance({preset:key});
      for(const kind of ["now","forecast"]){
        const chip=document.createElement("span");
        chip.textContent=kind==="now"?"45°":"51°";
        if(key==="temperature"){
          const f=kind==="now"?31:89;
          chip.style.boxShadow="inset 0 0 0 3px "+bandFor(f)[2];
          chip.textContent=Math.round(convertTemperature(f,"°F",temperatureUnit(this._hass?.config?.unit_system?.temperature)||"°F"))+"°";
        }
        chip.style.background=vars[kind+"-bg"];
        chip.style.color=vars[kind+"-primary"];
        button.append(chip);
      }
      button.insertAdjacentHTML("beforeend",`<b>${html(title)}</b><small>${html(caption)}</small>`);
      button.onclick=()=>this.selectPreset(key);
      this.$("presets").append(button);
    }
  }
  updateReadings(){
    if(this.tab!=="Weather")return;
    this.watchExtras();
    const old=this.$("readings");
    if(!old||!old.remove)return this.render();
    if(old.querySelector("#custom-add")?.open||old.contains(this.shadowRoot.activeElement)&&this.shadowRoot.activeElement?.matches?.("ha-form,input[type=text],select")){
      clearTimeout(this.sourceWake);this.sourceWake=setTimeout(()=>{if(this.isConnected)this.updateReadings()},1000);return;
    }
    this.pickers=this.pickers.filter(p=>!old.contains(p));
    old.remove();this.weatherPanel();
  }
  dropdown(box,id,label,choices,value,onchange){
    const field=document.createElement("label");
    field.className="wx-option";
    field.textContent=label;
    const input=document.createElement("select");
    input.id=id;
    for(const [k,v] of choices)input.add(new Option(v,k));
    input.value=value;
    input.onchange=()=>onchange(input.value);
    field.append(input);box.append(field);
  }
  picker(box,key,value,onchange){
    const title=this.t("wx.sensor");
    const field={name:key,selector:{entity:{filter:[{domain:["sensor","input_number"]}]}}};
    if(key==="custom_sensor"||key==="new_sensor")field.selector.entity.filter[0].domain="sensor";
    this.entity(box,key,field,title,value,onchange);
  }
  previewFeed(){
    const c=this.config,states=this._hass.states,cal=homeCalendar(this._hass.config?.time_zone||"UTC");
    const today=cal.keyFor(Date.now()),first=Date.parse(today);
    const ids=[c.forecast_entity,c.forecast_weather_entity,c.entity].filter(Boolean);
    let extras=[];
    for(const id of ids){
      const rows=id===c.forecast_entity?sensorForecast(states[id]).rows:this.pendingPreview?.feeds?.get(id)||[];
      extras.push(...discover(rows));
      const byDay=new Map();
      for(const row of rows){
        const date=cal.keyForValue(row?.datetime||row?.date,c.utc_midnight_is_date);
        const i=(Date.parse(date)-first)/DAY_MS;
        if(i>=0&&i<forecastDays(c)&&!byDay.has(i)&&usableRow(row))byDay.set(i,row);
      }
      if(byDay.size)return {id,byDay,extras:discover(rows)};
    }
    return {id:"",byDay:new Map(),extras};
  }
  weatherPanel(){
    const pane=this.$("entity-panel")||this.$("panels"),t=this.t,c=this.config,kind=this.kind,now=kind==="now",states=this._hass.states;
    const chosen=fieldsFor(c,kind),field=kind+"_elements",clock=now?"show_time":"show_dates";
    const footer=footerFor(c,kind),preview=now?null:this.previewFeed();
    const offsets=!now&&allPeriods(c)?[...preview.byDay.keys()].sort((a,b)=>a-b):[];
    if(!offsets.length)offsets.push(0);
    const day=this.day=!now&&allPeriods(c)?(offsets.includes(this.day)?this.day:offsets[0]):Math.min(this.day||0,Math.max(0,forecastDays(c)-1));
    const raw=now?states[c.entity]:preview.byDay.get(day);
    const provider=now?c.entity:preview.id;
    const {current,format,units}=weatherTiles(this._hass,c,null);
    const fmt=format||presentation(this._hass,this._hass.config?.time_zone||"UTC");
    const meta=states[provider]?.attributes||{};
    const daily=now?null:dailyData(raw||{},c,day,states,units,meta);
    const extras=[...new Set([...(now?discover([raw?.attributes]):preview.extras),
      ...Object.keys(now?c.attribute_sensors||{}:c.forecast_sensors?.[day]||{}).filter(k=>k.startsWith("attr:")).map(k=>k.slice(5))])].filter(extraKey);
    const menu=this.page==="footer";
    const choices=["wind","condition",...detailKeys(kind),now?"rain_today":"precipitation_probability",...extras.map(k=>"attr:"+k)];
    const list=menu?choices:[clock,...BASE_FIELDS[kind]];
    const hiddenKey=kind+"_hidden",hidden=new Set(Array.isArray(c[hiddenKey])?c[hiddenKey]:[]);
    const custom=customItems(c,kind),customKey=customList(kind);
    const title=k=>k===clock?t(now?"editor.clock":"editor.date"):nameFor(c,kind,k,k.startsWith("attr:")?weatherLabel(k.slice(5)):t("reading."+k));
    const root=document.createElement("div");root.id="readings";pane.append(root);
    root.innerHTML=`<button type="button" id="overview">${html(t(this.overview?"wx.edit":"wx.sources"))}</button>`;
    this.$("overview").onclick=()=>{this.overview=!this.overview;this.render()};
    if(!now){
      const start=Date.parse(homeCalendar(this._hass.config?.time_zone||"UTC").keyFor(Date.now()));
      this.dropdown(root,"day",t("wx.day"),(allPeriods(c)?offsets:Array.from({length:Math.max(1,forecastDays(c))},(_,i)=>i)).map(i=>{
        const d=new Date(start+i*DAY_MS);return [String(i),(i?fmt.weekday(d):t.header("today"))+" "+fmt.date(d)];
      }),String(day),v=>{this.day=+v;this.render()});
    }
    const note=(parent,msg)=>{const e=document.createElement("small");e.textContent=msg;parent.append(e)};
    note(root,t(this.overview?"edit.overview":menu?"foot.help":"foot.bodyHelp"));
    if(!now)note(root,t("wx.daily"));
    const footerKeys=["none",...choices.filter(k=>!hidden.has(k)),...custom.filter(a=>a.enabled!==false).map(customId)];
    const friendly=a=>a.name||states[a.entity]?.attributes?.friendly_name||a.entity;
    if(menu&&!this.overview)this.dropdown(root,"footer-content",t("foot.default"),footerKeys.map(k=>[k,k==="none"?t("wx.none"):k.startsWith("sensor:")?friendly(custom.find(a=>customId(a)===k)):title(k)]),footer,v=>this.change({[kind+"_footer"]:v}));
    const nameInput=(box,value,hint,cb)=>{
      const input=document.createElement("input");input.type="text";input.className="wide";input.maxLength=80;
      input.value=value||"";input.placeholder=hint;input.setAttribute("aria-label",t("wx.name"));
      note(box,t("wx.name"));input.onchange=()=>cb(input.value.trim());box.append(input);
    };
    const makeRow=(k,label,enabled,info,change,expandable)=>{
      const box=document.createElement("div");box.className="wx-entry";root.append(box);
      const line=document.createElement("div");line.className="line";box.append(line);
      if(!this.overview){
        const check=document.createElement("input");check.type="checkbox";check.id="field-"+k;
        check.setAttribute("aria-label",label);check.checked=enabled;
        check.onchange=()=>change(check.checked);line.append(check);
      }
      const button=document.createElement("button");button.type="button";button.id="edit-"+k;
      const expanded=!this.overview&&expandable&&this.expanded===k;
      button.textContent=label+(menu&&footer===k?" · "+t("wx.footer"):"");
      button.disabled=this.overview||!expandable;
      if(!button.disabled){button.setAttribute("data-action",expanded?"Done":t("wx.edit"));button.setAttribute("aria-expanded",String(expanded));button.onclick=()=>{this.expanded=expanded?"":k;this.render()} }
      line.append(button);
      note(box,info||t("source.noReading"));
      return expanded?box:null;
    };
    const toggleChoice=(k,on)=>{
      if(on)hidden.delete(k);else hidden.add(k);
      const patch={[hiddenKey]:hidden.size?[...hidden]:null};
      if(!on&&footer===k)patch[kind+"_footer"]=footerKeys.find(x=>x!=="none"&&x!==k)||"none";
      this.change(patch);
    };
    const sourceEditor=(box,k)=>{
      const key=sensorKey(k),attr=k.startsWith("attr:"),native=sourceField(k);
      const id=now?(attr?c.attribute_sensors?.[k]:c[key+"_entity"]):c.forecast_sensors?.[day]?.[key];
      const valid=canSupply(kind,k,raw),fallbackKey=kind+"_fallback",fallback=c[fallbackKey]?.[key]!==false;
      if(valid)note(box,provider+" · "+(now&&key==="condition"?t("wx.state"):native));
      else note(box,t(observedOnly.includes(key)?"wx.observed":"wx.only"));
      if(now&&!attr)box.append(this.field(key+"_entity"));
      else this.picker(box,"override_"+key.replace(/[^a-z0-9_]/gi,"_"),id||"",v=>{
        if(now)this.change({attribute_sensors:{...c.attribute_sensors,[k]:v}});
        else this.change({forecast_sensors:{...c.forecast_sensors,[day]:{...c.forecast_sensors?.[day],[key]:v}}});
      });
      if(valid&&id){
        const label=document.createElement("label"),cb=document.createElement("input");
        cb.type="checkbox";cb.id="fallback-"+k;cb.checked=fallback;
        cb.onchange=()=>this.change({[fallbackKey]:{...c[fallbackKey],[key]:cb.checked}});
        label.append(cb,t("wx.fallback",{provider}));box.append(label);
      }
    };
    for(const k of list){
      const key=sensorKey(k),attr=k.startsWith("attr:"),native=sourceField(k);
      const enabled=menu?!hidden.has(k):k===clock?c[k]!==false:chosen.has(k);
      const id=now?(attr?c.attribute_sensors?.[k]:c[key+"_entity"]):c.forecast_sensors?.[day]?.[key];
      const valid=canSupply(kind,k,raw);
      const sourced=now?current?.sources[key]:null;
      const fallbackKey=kind+"_fallback",fallback=c[fallbackKey]?.[key]!==false;
      const selected=now?(attr?available(states[id]):sourced?.sensor):daily.sources[key]?.ok;
      const src=selected?id:sourced?sourced.source:(!id||fallback)&&valid?provider:"";
      const value=now?(attr?selected?states[id].state:src?raw.attributes[native]:null:sourced?.display??sourced?.value):daily.data[native];
      let info=[value==null?"":String(value),src||t("source.noReading"),sourced?.reason||(!selected&&id?id+" · "+t("reason.invalid"):"")].filter(Boolean).join(" · ");
      if(!now&&value!=null){
        const unit=["low","high","dew_point","apparent_temperature"].includes(k)?daily.data[native+"_override_unit"]||daily.data[native+"_unit"]||daily.data.temperature_unit||meta.temperature_unit:
          percentages.includes(k)?"%":k==="wind_bearing"?"°":k.startsWith("wind_")?daily.data[native+"_override_unit"]||daily.data.wind_speed_unit||meta.wind_speed_unit:
          daily.data[native+"_unit"]||meta[native+"_unit"];
        if(unit)info=String(value)+" "+unit+info.slice(String(value).length);
      }
      if(sourced?.value!=null&&!sourced.display&&fmt){
        const v=sourced.value;
        let display;
        if(["observed_low","observed_high","temperature"].includes(k))display=degrees(v,fmt);
        if(["wind_speed","wind_gust"].includes(k))display=fmt.number(v,0,1)+" "+sourced.unit;
        if(k==="rain_today")display=fmt.number(v,0,2)+" "+units.rain;
        if(display)info=display+info.slice(String(v).length);
      }
      if(k===clock)info=t(now?"editor.clock":"editor.date");
      if(k==="wind")info=[now?current?.wind:groupedWind(daily.data,meta.wind_speed_unit||units.wind,units.wind,fmt),
        ...new Set(WINDS.slice(1).map(id=>now?current?.sources[id]?.source:daily.sources[id]?.ok?daily.sources[id].id:canSupply(kind,id,raw)?provider:"").filter(Boolean))].filter(Boolean).join(" · ");
      const box=makeRow(k,title(k),enabled,info,v=>{
        if(menu)return toggleChoice(k,v);
        if(k===clock)return this.change({[clock]:v});
        const set=new Set(chosen);if(v)set.add(k);else set.delete(k);
        const patch={[field]:[...set]};
        if(!now&&k==="precipitation_probability"&&v&&c.precipitation_mode==="off")patch.precipitation_mode="smart";
        this.change(patch);
      },k!==clock||now);
      if(!box)continue;
      if(k===clock){box.append(this.field("observation_time_entity"));continue}
      if(!now&&k==="precipitation_probability")this.dropdown(box,"chance-mode",t("wx.chance"),[["smart",t("wx.smart")],["always",t("wx.always")],["off",t("wx.off")]],c.precipitation_mode||"smart",v=>this.change({precipitation_mode:v}));
      if(menu&&k!=="wind")nameInput(box,c[kind+"_labels"]?.[k],title(k),v=>this.change({[kind+"_labels"]:{...c[kind+"_labels"],[k]:v}}));
      if(k==="wind"){
        note(box,t("foot.wind"));
        for(const part of WINDS.slice(1)){
          if(!now)note(box,t("reading."+part));
          sourceEditor(box,part);
        }
      }else sourceEditor(box,k);
    }
    if(menu){
      const save=items=>{
        const patch={[customKey]:items.length?items:null};
        if(footer.startsWith("sensor:")&&!items.some(a=>customId(a)===footer&&a.enabled!==false))
          patch[kind+"_footer"]=choices.find(k=>!hidden.has(k))||items.filter(x=>x.enabled!==false).map(customId)[0]||"none";
        this.change(patch);
      };
      const date=new Date(Date.parse(homeCalendar(this._hass.config?.time_zone||"UTC").keyFor(Date.now()))+day*DAY_MS).toISOString().slice(0,10);
      const link=(box,initial,cb)=>{
        note(box,t("foot.link"));
        const input=document.createElement("input");input.className="wide";input.type="text";
        input.placeholder="soil_temperature";input.value=initial||"";
        input.onchange=()=>{
          const v=input.value.trim().toLowerCase();
          if(v&&(!/^[a-z][a-z0-9_]{0,39}$/.test(v)||custom.some(a=>a.link===v&&a.link!==initial))){
            input.value=initial||"";this.$("message").textContent=t("foot.badLink");return;
          }
          cb(v);
        };
        box.append(input);
      };
      custom.forEach((item,i)=>{
        const sensor=states[item.entity],value=now?sensorText(sensor,fmt):dateValue(sensor,date,fmt);
        const update=patch=>save(custom.map((a,j)=>i===j?{...a,...patch}:a));
        const box=makeRow(customId(item),friendly(item),item.enabled!==false,(value||t("source.noReading"))+" · "+item.entity,v=>update({enabled:v}),true);
        if(box){
          nameInput(box,item.name,sensor?.attributes?.friendly_name||item.entity,name=>update({name}));
          link(box,item.link,v=>update({link:v}));
          this.picker(box,"custom_sensor",item.entity,entity=>{
            if(!entity?.startsWith("sensor.")||custom.some(a=>a.entity===entity))return;
            const patch={[customKey]:custom.map((a,j)=>i===j?{...a,entity}:a)};
            if(footer===customId(item))patch[kind+"_footer"]="sensor:"+entity;
            this.change(patch);
          });
          const remove=document.createElement("button");remove.textContent=t("wx.remove");remove.onclick=()=>save(custom.filter(a=>a!==item));box.append(remove);
        }
      });
      if(!this.overview){
        const add=document.createElement("details");add.id="custom-add";
        add.innerHTML=`<summary>+ ${html(t("wx.add"))}</summary><div class="body"></div>`;root.append(add);
        const box=add.lastElementChild;
        if(!now)note(box,t("foot.series",{date}));
        let name="",entity="",sync="";
        nameInput(box,"",t("wx.friendly"),v=>name=v);
        link(box,"",v=>sync=v);
        const button=document.createElement("button");button.disabled=true;button.textContent=t("wx.add");
        this.picker(box,"new_sensor","",id=>{entity=id;button.disabled=!id.startsWith("sensor.")||custom.some(x=>x.entity===id)});
        button.onclick=()=>save([...custom,{entity,name,link:sync}]);box.append(button);
      }
    }
    if(!this.overview){
      const reset=document.createElement("button");reset.type="button";
      reset.textContent=t("foot.reset");
      reset.onclick=()=>this.change(menu?{[hiddenKey]:null,[kind+"_footer"]:"wind"}:{[field]:null,[clock]:null});
      root.append(reset);
    }
  }

  entitySections(parent,kind){
    for(const page of ["body","footer"]){
      const d=studioNode(parent,"details",null,"entity-group");
      const title=studioNode(d,"summary",this.t(page==="body"?"foot.body":"foot.choices"));
      title.id=kind+"-"+page;
      const selected=this.kind===kind&&this.page===page;
      d.open=selected&&!!this.sectionOpen;
      if(selected)studioNode(d,"div",null,"body").id="entity-panel";
      title.onclick=event=>{
        event?.preventDefault();
        this.sectionOpen=!d.open;
        this.kind=kind;this.page=page;this.overview=false;this.expanded="";
        this.open.add(kind);
        this.render();
      };
    }
  }
  render() {
    const active = this.shadowRoot.activeElement?.id;
    // Preserve scroll through shadow boundaries when replacing editor controls.
    const scroll=[];
    for(let el=this;el;el=el.parentElement||el.getRootNode?.()?.host){
      if(el.scrollTop)scroll.push([el,el.scrollTop]);
    }
    const doc=this.ownerDocument?.scrollingElement;
    if(doc?.scrollTop)scroll.push([doc,doc.scrollTop]);
    this.ready = true;
    this.pickers = [];
    this.shadowRoot.innerHTML = `<style>${EDITOR_CSS} ${studioCss}</style>
      <nav aria-label="${html(this.t("aria.editor"))}"></nav>
      <div class="tools"><small id="message" role="status">Weather Tiles · ${WeatherTilesCard.version}</small><button type="button" id="redo">Redo</button><button type="button" id="undo">${html(this.t("action.undo"))}</button></div>
      <small id="note" class="note"></small><div id="panels"></div>`;
    this.$("undo").onclick = () => this.undo();
    this.$("redo").onclick=()=>{
      if(!this.future.length)return;
      this.history.push(this.config);this.config=this.future.pop();this.last="";
      this.values=editorValues(this.config);this.emit();this.render();
    };
    for (const tab of ["Weather","Appearance","Behavior"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = this.t("tab."+tab);
      button.id = "tab-" + tab;
      button.setAttribute("aria-pressed", String(tab === this.tab));
      button.onclick = () => { this.tab = tab; this.render(); };
      this.shadowRoot.querySelector("nav").append(button);
    }
    this.watchExtras();
    if(this.tab==="Appearance"){
      const pane=this.$("panels");
      if(!this.config.studio&&this.studioPage==="custom")this.studioPage="";
      studioPanel(this,pane);
      const legacy=studioNode(pane,"details");legacy.id="legacy";
      legacy.hidden=!!this.config.studio;
      studioNode(legacy,"summary","Previous appearance controls · 0.4.1");
      studioNode(legacy,"div").id="legacy-inner";
      this.appearancePanel();
      const group=document.createElement("div");group.className="range-options";
      this.$("legacy").append(group);
      this.dropdown(group,"range-position",this.t("wx.position"),
        ["auto","body","divider","wind","off"].map(v=>[v,this.t(v==="wind"?"wx.windRange":"wx."+v)]),
        this.config.range_position||"auto",v=>this.change({range_position:v==="auto"?null:v}));
      const hint=document.createElement("small");
      hint.textContent=this.t("edit.range");group.append(hint);
    }
    const sections=groups.filter(g=>g.tab===this.tab);
    if(this.tab==="Weather")sections.sort((a,b)=>["general","forecast","daily"].indexOf(a.id)-["general","forecast","daily"].indexOf(b.id));
    for(const g of sections){
      const panel = document.createElement("details");
      panel.open = this.open.has(g.id);
      panel.ontoggle = () => {
        if (panel.isConnected) panel.open ? this.open.add(g.id) : this.open.delete(g.id);
      };
      panel.innerHTML = `<summary><span class="glyph" aria-hidden="true">${g.glyph}</span><span>${html(this.t("section."+g.id))}<small id="sum-${g.id}"></small></span></summary><div class="body"></div>`;
      const body = panel.lastElementChild;
      if (knows("hint."+g.id)) body.append(Object.assign(document.createElement("p"), {textContent:this.t("hint."+g.id)}));
      for (const k of g.list) {
        if(this.studioPage==="type"&&this.tab==="Appearance"&&["heading_size","stamp_size","temperature_size","secondary_size","precip_size","wind_size"].includes(k))continue;
        if(k==="corner_radius"){
          const shape=this.$("sum-layout")?.closest?.("details")?.querySelector(".body");
          if(shape){shape.append(this.field(k));continue}
        }
        if(k==="forecast_days"){
          this.dropdown(body,"periods","Forecast periods",[["all","All available"],["custom","Custom"]],allPeriods(this.config)?"all":"custom",val=>{
            const patch={all_days:val==="all"};
            if(val==="custom"&&(!this.values.show_current&&!this.values.forecast_days||this.config.forecast_days==null))patch.forecast_days=7;
            this.change(patch);
          });
        }
        body.append(this.field(k));
        if (k === "text_mode") body.insertAdjacentHTML("beforeend",
          `<div class="pair"><span id="sample-now">${html(this.t.header("now"))} 42°</span><span id="sample-forecast">${html(this.t.header("today"))} 48°</span></div>`);
      }
      const end = document.createElement("div");
      end.className = "end";
      end.innerHTML = `<button type="button" id="reset-${g.id}">${html(this.t("action.resetSection"))}</button>`;
      end.firstChild.onclick = () => this.reset(g.id==="general"?[...g.list,"all_days"]:g.list,this.t("section."+g.id));
      body.append(end);
      if(g.id==="general"){
        this.$("panels").append(panel);
        const current=studioNode(this.$("panels"),"details");
        current.open=this.open.has("now");
        current.ontoggle=()=>{if(current.isConnected)current.open?this.open.add("now"):this.open.delete("now")};
        current.innerHTML='<summary><span class="glyph" aria-hidden="true">☀</span><span>Current Conditions (NOW) Entities</span></summary><div class="body"></div>';
        this.entitySections(current.lastElementChild,"now");
      }else if(g.id==="forecast"){
        this.$("panels").append(panel);
        this.entitySections(body,"forecast");
      }else if(g.tab==="Appearance"&&!["layout","icon"].includes(g.id)){
        this.$("legacy").append(panel);
      }else this.$("panels").append(panel);
    }
    if (this.tab === "Appearance") {
      this.$("panels").insertAdjacentHTML("beforeend",
        `<button type="button" id="all">${html(this.t("action.resetAll"))}</button><small>${html(this.t("editor.resetHelp"))}</small>`);
      this.$("all").onclick = () => this.reset([...styleKeys,"follow_theme","preset","range_position","studio"],this.t("tab.Appearance"));
    }
    if(this.tab==="Weather")this.weatherPanel();
    this.refresh();
    if(active)this.$(active)?.focus({preventScroll:true});
    for(const [el,top] of scroll)el.scrollTop=top;
  }
}
