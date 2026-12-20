if (globalThis.customElements && globalThis.window) {
  if (!customElements.get(CARD_TYPE + "-editor")) customElements.define(CARD_TYPE + "-editor", WeatherEditor);
  if (!customElements.get(CARD_TYPE)) customElements.define(CARD_TYPE, WeatherTilesCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === CARD_TYPE)) {
    window.customCards.push({
      type: CARD_TYPE, name: CARD_NAME, preview: true,
      description: english("picker.description"),
    });
  }
}
