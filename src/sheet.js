import { LitElement, html, css } from "lit";

/** Ark som glir opp fra bunnen. Dras ned for å lukke, og flytter seg over tastaturet. */
export class DagsplanSheet extends LitElement {
  static properties = { label: {}, tall: { type: Boolean, reflect: true } };
  static styles = css`
    dialog {
      position: fixed; inset: auto 0 var(--kb, 0px); margin: 0 auto; padding: 0; border: 0; box-sizing: border-box;
      width: 100%; max-width: 560px; max-height: calc(var(--vvh, 100dvh) - 28px);
      background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--card-background-color, #fff)));
      color: var(--primary-text-color); font-family: inherit;
      border-radius: var(--ha-dialog-border-radius, 24px) var(--ha-dialog-border-radius, 24px) 0 0;
      overflow: hidden; outline: none; transition: transform .28s cubic-bezier(.2, .8, .2, 1);
    }
    dialog[open] { display: flex; flex-direction: column; animation: up .3s cubic-bezier(.2, .8, .2, 1); }
    :host([tall]) dialog { height: calc(var(--vvh, 100dvh) - 28px); }
    dialog::backdrop { background: rgba(0, 0, 0, .42); animation: fade .25s; }
    .grab { flex: none; touch-action: none; cursor: grab; }
    .grab::before { content: ""; display: block; width: 36px; height: 5px; border-radius: 3px; margin: 8px auto 4px; background: var(--divider-color); }
    .body { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; flex: 1 1 auto; min-height: 0;
      padding: 0 16px calc(20px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))); }
    @keyframes up { from { transform: translateY(100%); } }
    @keyframes fade { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { dialog, dialog[open], dialog::backdrop { animation: none; transition: none; } }
  `;
  firstUpdated() {
    const d = (this.dialog = this.renderRoot.querySelector("dialog"));
    d.showModal();
    this._vv = () => {
      const v = window.visualViewport;
      if (!v) return;
      this.style.setProperty("--vvh", `${Math.round(v.height)}px`);
      this.style.setProperty("--kb", `${Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop))}px`);
    };
    window.visualViewport?.addEventListener("resize", this._vv);
    window.visualViewport?.addEventListener("scroll", this._vv);
    this._vv();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    window.visualViewport?.removeEventListener("resize", this._vv);
    window.visualViewport?.removeEventListener("scroll", this._vv);
  }
  close() {
    if (this._closing) return;
    this._closing = true;
    this.dialog.style.transform = "translateY(105%)";
    setTimeout(() => this.dispatchEvent(new CustomEvent("closed")), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 200);
  }
  _down(e) {
    if (e.target.closest?.("button, input, a")) return;
    this._y = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
    this.dialog.style.transition = "none";
  }
  _move(e) {
    if (this._y === undefined) return;
    this._dy = Math.max(0, e.clientY - this._y);
    this.dialog.style.transform = `translateY(${this._dy}px)`;
  }
  _up() {
    if (this._y === undefined) return;
    this._y = undefined;
    this.dialog.style.transition = "";
    if (this._dy > 90) this.close();
    else this.dialog.style.transform = "";
    this._dy = 0;
  }
  render() {
    return html`<dialog aria-label=${this.label || ""} @cancel=${(e) => { e.preventDefault(); this.close(); }} @click=${(e) => e.target === this.dialog && this.close()}>
      <div class="grab" @pointerdown=${this._down} @pointermove=${this._move} @pointerup=${this._up} @pointercancel=${this._up}><slot name="head"></slot></div>
      <div class="body"><slot></slot></div>
    </dialog>`;
  }
}
