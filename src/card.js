const ELEMENT = globalThis.HTMLElement ?? class {};

export class WeatherTilesCard extends ELEMENT {
  static get version() { return BUILD_VERSION; }
  static getConfigElement() {
    return document.createElement(CARD_TYPE + "-editor");
  }

  static getConfigForm(hass) {
    return configForm(localizer(hass));
  }

  static getStubConfig(hass) {
    const entities = Object.values(hass?.states || {}).filter((state) => state.entity_id?.startsWith("weather."));
    const entity = entities.find((state) => state.attributes?.supported_features & FORECAST_DAILY) ?? entities.find(state=>state.attributes?.supported_features&2) ?? entities.find(state=>state.attributes?.supported_features&4) ?? entities[0];
    return { entity: entity?.entity_id || "", all_days:true,...tileBase("signature") };
  }

  constructor() {
    super();
    this._sky = new SkyAnimator(this);
    this._session=new ForecastSession(()=>this._queueRender());
    this._feeds=this._session._feeds;
    this._tileCache = new Map();
    this._forecastStatus = "";
    this._width = 0;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}${TILE_CSS}</style><ha-card>
      <div id="rows" role="group" aria-label="${html(english("aria.group"))}"></div>
      <p id="status" role="status" hidden></p>
      <div id="contrast-note" role="status" hidden></div>
    </ha-card>`;
    this._note = this.shadowRoot.getElementById("contrast-note");
    this._rows = this.shadowRoot.getElementById("rows");
    this._selection={};
    this._rows.addEventListener("click",event=>{
      const button=event.target.closest?.("button.wx-wind");
      if(!button)return;
      event.stopPropagation();
      openFooter(this,button.closest(".wx-tile").weatherKey);
    });
    this._status = this.shadowRoot.getElementById("status");
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error(localizer(this._hass)("error.config"));
    if(equal(config,this._saved))return;
    this._selection={};
    this._dialog?.close();
    this._saved={...config};
    this._config = normalizedStyle(config);
    this._applyLook();
    for (const key of WATCHED) this._config[key] = typeof config[key] === "string" ? config[key].trim() : "";
    this.toggleAttribute("manual-height", config.height_mode === "manual" && configured(this._config));
    this._queueRender();
  }

  _applyLook(){
    const config=this._config;
    if(this.setAttribute)this.setAttribute("data-theme",studioMode({},this._hass)?"dark":"light");
    const look = themeLook(config,this._hass,this,localizer(this._hass));
    for(const k of this._lastVars||[])if(!(k in look.vars))this._rows.style.removeProperty?.("--"+k);
    this._lastVars=Object.keys(look.vars);
    this._rows.className=config.studio?"":[config.follow_theme===true?"theme":"",preset(config)==="clear"?"clear":""].join(" ");
    if(config.tile_theme||config.design){
      const paint=config.design?.paint;
      this._rows.className+=" wt "+(paint==="Home Assistant accent"?"accent":paint==="Custom gradient"?"smooth":"");
    }
    for (const [key, value] of Object.entries(look.vars)) this._rows.style.setProperty("--" + key, String(value));
    this._note.textContent = look.warnings.join(" ");
    this._note.hidden = !this.preview || !look.warnings.length;
    this._tones=look.tones;
  }
  set preview(value) {
    this._preview = Boolean(value);
    if (this._note) this._note.hidden = !this._preview || !this._note.textContent;
  }

  get preview() { return this._preview; }

  set hass(hass) {
    const previous = this._hass;
    this._hass = hass;
    const language=languageFor(hass);
    const languageChanged=this._language!==language||previous?.localize!==hass.localize;
    this._language=language;
    if(languageChanged){
      const t=localizer(hass);
      this._rows.setAttribute("aria-label",t("aria.group"));
      this._rows.setAttribute("lang",language);
      this._note.textContent=appearance(this._config||{},t).warnings.join(" ");
      this._note.hidden=!this.preview||!this._note.textContent;
      // Reuse mounted nodes. The render signature includes the viewer language.
    }
    if(this._config&&(languageChanged||this._dark!==hass.themes?.darkMode||previous?.themes!==hass.themes)){this._dark=hass.themes?.darkMode;this._applyLook()}
    if (languageChanged || !previous || previous.config !== hass.config || previous.connection !== hass.connection ||
        previous.themes !== hass.themes || previous.locale !== hass.locale || previous.language !== hass.language || watchedIds(this._config).some((id) => {
      return id && previous.states[id] !== hass.states[id];
    })) this._queueRender();
  }

  connectedCallback() {
    this._sky.connect();
    this._width = this.getBoundingClientRect().width;
    this._resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width !== this._width) {
        this._width = width;
        // Moving tiles changes the height of the observed element. Defer that
        // write until after the observer delivery phase, once per frame.
        if(!globalThis.requestAnimationFrame)this._queueRender();
        else if(this._resizeFrame==null)this._resizeFrame=requestAnimationFrame(()=>{
          this._resizeFrame=null;
          if(this.isConnected)this._queueRender();
        });
      }
    });
    this._resize.observe(this);
    this._onVisible = () => {
      this._sky.schedule();
      if (!this.ownerDocument.hidden) {
        this._midnight = undefined;
        this._queueRender();
      }
    };
    this.ownerDocument.addEventListener?.("visibilitychange", this._onVisible);
    this._queueRender();
  }

  disconnectedCallback() {
    this._dialog?.close();
    this._sky.disconnect();
    this._resize?.disconnect();
    if(this._resizeFrame!=null)globalThis.cancelAnimationFrame?.(this._resizeFrame);
    this._resizeFrame=null;
    this.ownerDocument.removeEventListener?.("visibilitychange", this._onVisible);
    clearTimeout(this._clockTimer);
    this._clockTimer = undefined;
    this._disconnectForecast();
  }

  getGridOptions() {
    const manual = this._config?.height_mode === "manual";
    return { columns: "full", rows: manual ? 4 : "auto", min_columns: 3, min_rows: manual ? 2 : 1 };
  }

  getCardSize() {
    const tiles = this._lastTileCount ?? 1;
    const n = balancedRows(tiles, this._width, this._minimumWidth, this._gap).length;
    const extra = (this._status.offsetHeight || 0);
    return Math.max(1, Math.ceil((n * this._tileHeight + Math.max(0, n - 1) * this._rowGap + extra) / 50));
  }

  get _gap() { return setting(this._config?.column_gap, GAP, 0, 32); }
  get _rowGap() { return setting(this._config?.row_gap, GAP, 0, 32); }
  get _tileHeight() {
    const size = this._config?.tile_size;
    const base=size==="custom"?setting(this._config.tile_height,120,80,320):
      hasOwn(HEIGHTS,size)?HEIGHTS[size]:HEIGHTS.standard;
    return Math.max(25,Math.round(base*(120-collapsedHeight(this._config||{}))/120))+(this._expanded||0);
  }

  get _minimumWidth() {
    return setting(this._config?.minimum_card_width, 84, LOWEST_TILE, WIDEST_TILE)+2*(this._config?.design?.padding||0);
  }

  _disconnectForecast() {
    this._session.close();
    this._forecast=undefined;
    this._forecastStatus="";
  }
  _syncForecast(now){
    this._session.sync(this._hass,this._config,now);
    this._forecast=this._session.chosen||(this._session.hasPeriods?{rows:[],type:"incomplete"}:undefined);
    this._forecastStatus=this._session.status;
  }

  _queueRender() {
    if (this._queued) return;
    this._queued = true;
    queueMicrotask(() => {
      this._queued = false;
      if (this.isConnected) this._render();
    });
  }

  _render() {
    clearTimeout(this._clockTimer);
    this._clockTimer = undefined;
    const config = this._config;
    const hass = this._hass;
    if (!hass || !configured(config)) {
      this._disconnectForecast();
      this._sky.clear();
      this._rows.replaceChildren();
      this._status.hidden = this._note.hidden = true;
      this._status.textContent = "";
      this._lastTileCount = 0;
      this._tileCache.clear();
      this._layout = undefined;
      return;
    }
    if(config.studio&&!config.tile_theme)this._applyLook();
    const now = Date.now();
    const doc = this.ownerDocument;
    const zone = hass.config?.time_zone || "UTC";
    if (zone !== this._zone || !this._midnight || now >= this._midnight) {
      this._zone = zone;
      this._midnight = nextMidnight(zone, now);
    }
    let wake = this._midnight;
    this._syncForecast(now);
    for (const feed of this._feeds.values()) if (feed.retryAt) wake = Math.min(wake, feed.retryAt);
    const { tiles, temperatureUnit, hasForecast, format } = weatherTiles(hass,{...config,...this._selection},this._forecast,now);
    this._tiles=tiles;
    const gap=this._gap,counts=balancedRows(tiles.length,this._width,this._minimumWidth,gap);
    const iconExtra=tiles.some(t=>t.icon)?Math.max(0,styleOptions(config).icon_size-27):0;
    const d=config.design||{};
    const bars=alignRows(tiles,counts);
    const spaces=tiles.reduce((max,t)=>Math.max(max,Object.values(t.slots).filter(Boolean).length),0);
    this._expanded=bars+iconExtra+2*(d.padding||0)+spaces*(d.spacing||0)+(tiles.some(t=>t.hasFooter)?2*(d.footSpace||0):0);
    this._rows.style.setProperty("--wt-foot-height",21+2*(d.footSpace||0)+"px");
    this._rows.style.setProperty("--icon-extra",iconExtra+"px");
    this._rows.style.setProperty("--base-rows",String(120-collapsedHeight(config)));
    this._rows.style.setProperty("--expanded",this._expanded+"px");
    // Keep links and unchanged icon nodes alive while temperatures or timestamps change.
    const cache = new Map();
    const elements = tiles.map((tile) => {
      if (tile.expires > now) wake = Math.min(wake, tile.expires);
      const prior = this._tileCache.get(tile.key);
      const signature = JSON.stringify([tile, temperatureUnit, hass.locale?.number_format, hass.locale?.language, hass.language]);
      const path = normalizedPath(tile.path);
      const element = prior?.signature === signature ? prior.element :
        tileElement(doc, tile, temperatureUnit, prior?.path === path ? prior?.element : undefined,format);
      element.weatherKey=tile.key;
      cache.set(tile.key, { signature, element, path });
      return element;
    });
    this._tileCache = cache;
    this._lastTileCount = tiles.length;
    const longest = Math.max(1, ...counts);
    const maxWidth = setting(config.maximum_card_width, WIDEST_TILE, this._minimumWidth, 360);
    const style = this._rows.style;
    // With no fixed parent (e.g. masonry), keep the chosen preset as the natural height.
    const between = Math.max(0, counts.length - 1) * this._rowGap;
    style.setProperty("--preferred-height", counts.length * this._tileHeight + between + "px");
    style.setProperty("--minimum-height", counts.length * (80+this._expanded) + between + "px");
    style.setProperty("--column-gap", gap + "px");
    style.setProperty("--row-gap", this._rowGap + "px");
    style.setProperty("--tile-max", maxWidth + "px");
    style.setProperty("--tile-height", this._tileHeight + "px");
    style.setProperty("--tile-width", `calc((100% - ${(longest - 1) * gap}px) / ${longest})`);
    const layout = JSON.stringify([counts, tiles.map((t) => [t.key, normalizedPath(t.path)])]);
    if (layout !== this._layout) {
      const focused = this.shadowRoot.activeElement;
      this._layout = layout;
      let start = 0;
      this._rows.replaceChildren(...counts.map((count) => {
        const row = doc.createElement("div");
        row.className = "wx-row";
        row.append(...elements.slice(start, start + count));
        start += count;
        return row;
      }));
      if (focused && elements.includes(focused)) focused.focus({ preventScroll: true });
    }
    this._sky.update(tiles,elements,config);
    let status = "";
    if (forecastDays(config) && FORECAST_KEYS.some((key) => config[key]) && !hasForecast) {
      status = format.t(this._forecastStatus || "status.empty");
    }
    if (this._status.textContent !== status) this._status.textContent = status;
    this._status.hidden = !status;
    // The time shown is the observation time. Only wake for a change in meaning.
    this._clockTimer = setTimeout(() => this._queueRender(), Math.max(20, wake - Date.now() + 10));
  }
}
