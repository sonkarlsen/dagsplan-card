import { LitElement, html } from "lit";

/**
 * Sidelengs blaing med nettleserens egen rulling, så det føles som resten av iOS.
 * Bare siden du ser og naboene tegnes. Ligger i kortets DOM, slik at kortets stil gjelder.
 */
export class DagsplanPager extends LitElement {
  static properties = { index: { type: Number }, count: { type: Number }, renderPage: { attribute: false }, live: { state: true } };
  createRenderRoot() { return this; }

  connectedCallback() {
    super.connectedCallback();
    this._onScroll ??= () => {
      const w = this.clientWidth;
      if (!w) return;
      const at = Math.round(this.scrollLeft / w);
      if (at !== this.live) this.live = at;
      clearTimeout(this._t);
      this._t = setTimeout(() => this._settle(), 90);
    };
    this.addEventListener("scroll", this._onScroll, { passive: true });
    this._ro = new ResizeObserver(() => {
      if (this.clientWidth === this._w) return;
      this._w = this.clientWidth;
      this._jump(false);
    });
    this._ro.observe(this);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener("scroll", this._onScroll);
    this._ro.disconnect();
    clearTimeout(this._t);
  }

  _settle() {
    const w = this.clientWidth;
    if (!w) return;
    const at = Math.round(this.scrollLeft / w);
    if (Math.abs(this.scrollLeft - at * w) > 2) return;
    if (at !== this.index) {
      this.index = at;
      this.dispatchEvent(new CustomEvent("page", { detail: at }));
    }
  }
  _jump(smooth) {
    this.scrollTo({ left: this.index * this.clientWidth, behavior: smooth ? "smooth" : "instant" });
  }
  willUpdate(ch) { if (ch.has("index")) this._from = ch.get("index"); }
  updated(ch) {
    if (!ch.has("index") || !this.clientWidth) return;
    if (Math.round(this.scrollLeft / this.clientWidth) === this.index) return;
    const near = this._from !== undefined && Math.abs(this._from - this.index) === 1;
    this._jump(near && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  render() {
    const c = this.live ?? this.index;
    return Array.from({ length: this.count }, (_, i) =>
      html`<div class="page">${Math.abs(i - c) <= 1 || Math.abs(i - this.index) <= 1 ? this.renderPage(i) : ""}</div>`);
  }
}
