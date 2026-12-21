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
    const entity = entities.find((state) => state.attributes?.supported_features & FORECAST_DAILY) ?? entities[0];
    return { entity: entity?.entity_id || "", all_days:true, minimum_card_width: 84, icon_style:"dimensional", precipitation_mode:"smart",studio:{mode:"auto",background:0} };
  }

  constructor() {
    super();
    this._sky = new SkyAnimator(this);
    this._feeds = new Map();
    this._tileCache = new Map();
    this._forecastStatus = "";
    this._width = 0;
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><ha-card>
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
    if(!equal(config,this._saved)){
      this._selection={};
      this._dialog?.close();
      this._saved={...config};
    }
    this._config = { ...config };
    this._applyLook();
    for (const key of WATCHED) this._config[key] = typeof config[key] === "string" ? config[key].trim() : "";
    this.toggleAttribute("manual-height", config.height_mode === "manual" && configured(this._config));
    this._queueRender();
  }

  _applyLook(){
    const config=this._config;
    const look = studioLook(config,this._hass,this,localizer(this._hass));
    for(const k of this._lastVars||[])if(!(k in look.vars))this._rows.style.removeProperty?.("--"+k);
    this._lastVars=Object.keys(look.vars);
    this._rows.className=config.studio?"":[config.follow_theme===true?"theme":"",preset(config)==="clear"?"clear":""].join(" ");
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
        this._queueRender();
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
    return setting(this._config?.minimum_card_width, 84, LOWEST_TILE, WIDEST_TILE);
  }

  _disconnectForecast() {
    for (const feed of this._feeds.values()) this._release(feed);
    this._feeds.clear();
    this._forecast = undefined;
    this._forecastStatus = "";
  }

  _release(feed) {
    feed.closed = true;
    if (feed.unsubscribe) Promise.resolve().then(() => feed.unsubscribe()).catch(() => {});
  }

  _subscribe(id, connection) {
    const feed = { status: "status.loading" };
    this._feeds.set(id, feed);
    Promise.resolve().then(() => {
      if (feed.closed) return;
      return connection.subscribeMessage((event) => {
        if (feed.closed) return;
        feed.data = { rows: Array.isArray(event?.forecast) ? event.forecast : [],
          issued: event?.issued_at ?? event?.generated_at };
        feed.status = "";
        this._queueRender();
      }, { type: "weather/subscribe_forecast", entity_id: id, forecast_type: "daily" });
    }).then((unsubscribe) => {
      if (feed.closed) return unsubscribe?.();
      feed.unsubscribe = unsubscribe;
    }).catch(() => {
      if (feed.closed) return;
      feed.retryAt = Date.now() + 60_000;
      feed.failedState = this._hass.states[id];
      feed.status = "status.failed";
      this._queueRender();
    });
    return feed;
  }

  // Prefer one complete dated feed. Keep higher-priority subscriptions listening for recovery.
  _syncForecast(now) {
    const { _config: config, _hass: hass } = this;
    if (!forecastDays(config)) return this._disconnectForecast();
    const connection = hass.connection;
    if (connection !== this._connection) this._disconnectForecast();
    this._connection = connection;
    const calendar = homeCalendar(hass.config?.time_zone || "UTC");
    const today = calendar.keyFor(now);
    const end = Date.parse(today) + DAY_MS * forecastDays(config);
    const usable = (data) => data?.rows?.some((row) => {
      const key = calendar.keyForValue(row?.datetime || row?.date, config.utc_midnight_is_date);
      return key && key >= today && Date.parse(key) < end && usableRow(row);
    });
    const sensor = config.forecast_entity && sensorForecast(hass.states[config.forecast_entity]);
    let chosen = usable(sensor) ? sensor : undefined;
    const keep = new Set();
    let status = "";
    for (const id of new Set([config.forecast_weather_entity, config.entity])) {
      if (chosen || !id) continue;
      const weather = hass.states[id];
      const attrs = weather?.attributes || {};
      let feed = this._feeds.get(id);
      if (feed?.retryAt && (now >= feed.retryAt || weather !== feed.failedState)) {
        this._release(feed);
        this._feeds.delete(id);
        feed = undefined;
      }
      if (!weather && !feed) {
        status = status || "status.missing";
        continue;
      }
      const flags = attrs.supported_features;
      if (!feed && typeof flags === "number" && !(flags & FORECAST_DAILY)) {
        status = status || "status.unsupported";
        continue;
      }
      if (!connection) continue;
      keep.add(id);
      feed = feed || this._subscribe(id, connection);
      if (attrs.temperature_unit) feed.temperatureUnit = attrs.temperature_unit;
      if (attrs.wind_speed_unit) feed.windUnit = attrs.wind_speed_unit;
      if (usable(feed.data)) chosen = { ...feed.data, temperatureUnit: feed.temperatureUnit, windUnit: feed.windUnit, meta:attrs };
      else status = status || feed.status;
    }
    for (const [id, feed] of this._feeds) {
      if (!keep.has(id)) {
        this._release(feed);
        this._feeds.delete(id);
      }
    }
    this._forecast = chosen;
    this._forecastStatus = chosen ? "" : status;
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
    if(config.studio)this._applyLook();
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
    this._expanded=alignRows(tiles,counts)+(tiles.some(t=>t.icon)?Math.max(0,styleOptions(config).icon_size-27):0);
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
