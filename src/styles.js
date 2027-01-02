import { css } from "lit";
// Alle farger, skrifter og hjørner kommer fra Home Assistants egne variabler.
export const styles = css`
  :host {
    display: block; --ink: var(--primary-text-color); --mute: var(--secondary-text-color); --line: var(--divider-color);
    --bg: var(--ha-card-background, var(--card-background-color, #fff)); --act: var(--primary-color); --on-act: var(--text-primary-color, #fff);
    --soft: color-mix(in srgb, var(--primary-text-color) 7%, transparent); --r: var(--ha-border-radius-lg, 12px);
    --xs: var(--ha-font-size-s, 12px); --s: 13px; --m: var(--ha-font-size-m, 14px); --l: var(--ha-font-size-l, 16px); --xl: 22px;
    --safe-b: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
    -webkit-tap-highlight-color: transparent; -webkit-text-size-adjust: 100%;
  }
  * { box-sizing: border-box; }
  ha-card { position: relative; display: flex; overflow: hidden; height: var(--h, auto); background: var(--bg);
    color: var(--ink); font-family: var(--ha-font-family-body, inherit); font-size: var(--l); line-height: 1.35; }
  .auto ha-card { min-height: 480px; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; text-align: inherit; cursor: pointer; touch-action: manipulation; -webkit-user-select: none; user-select: none; }
  button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, a:focus-visible { outline: 2px solid var(--act); outline-offset: 2px; }
  .i { width: 20px; height: 20px; fill: currentColor; flex: none; display: block; }
  .i.sm { width: 14px; height: 14px; }
  .grow { flex: 1; min-width: 0; }
  .cut { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mute { color: var(--mute); }
  /* Tekst som er delt i linjer på forhånd, og enkeltlinjer som tones ut der de slutter. */
  .ln { display: block; white-space: nowrap; overflow: hidden; }
  .run { display: block; min-width: 0; white-space: nowrap; overflow: hidden; }
  .run.over { -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 9px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 9px), transparent); }
  .run.pad { flex: 1; padding-right: 12px; margin-right: -8px; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 12px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 12px), transparent); }
  .probe { position: absolute; visibility: hidden; font-size: var(--m); }

  .cal { flex: 1 1 auto; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
  .beside { flex: none; display: flex; flex-direction: column; min-height: 0; border-left: 1px solid var(--line); }

  /* Øverst */
  .title { font: 600 var(--xl)/1.2 var(--ha-font-family-heading, inherit); padding: 12px 16px 0; }
  .tabs { display: flex; align-items: center; gap: 2px; padding: 4px 8px 0; flex: none; }
  .tabs button { flex: 1 1 auto; text-align: center; height: 40px; padding: 0 6px; border-radius: 20px; font-size: 15px; font-weight: 500; color: var(--mute); white-space: nowrap; }
  .tabs button[aria-selected="true"] { background: color-mix(in srgb, var(--ink) 12%, transparent); color: var(--ink); }
  .tabs .i { width: 24px; height: 24px; display: inline-block; vertical-align: middle; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .tabs .sep { width: 1px; height: 18px; background: var(--line); margin: 0 3px; flex: none; }
  .tabs .n { display: inline-block; min-width: 18px; padding: 0 5px; margin-left: 4px; border-radius: 9px; font-size: 11px; line-height: 18px; background: var(--act); color: var(--on-act); text-align: center; vertical-align: 1px; }
  .tools { display: flex; align-items: center; padding: 6px 6px 0 16px; flex: none; }
  .tools h2 { flex: 1; min-width: 0; margin: 0; font: 700 21px/1.15 var(--ha-font-family-heading, inherit); white-space: nowrap; }
  .tools .wk { display: block; font-size: var(--s); font-weight: 400; color: var(--mute); margin-top: 1px; font-family: var(--ha-font-family-body, inherit); }
  .tools button { width: 44px; height: 46px; display: grid; place-items: center; position: relative; flex: none; } .tools .i { width: 24px; height: 24px; }
  .tools .plus i { width: 36px; height: 36px; border-radius: 50%; background: var(--act); color: var(--on-act); display: grid; place-items: center; }
  .tools .flag::after { content: ""; position: absolute; top: 9px; right: 8px; width: 9px; height: 9px; border-radius: 50%; background: var(--act); }
  .tod span { width: 24px; height: 24px; border: 2px solid currentColor; border-top-width: 6px; border-radius: 6px; font-size: 11px; font-weight: 700; line-height: 16px; text-align: center; font-variant-numeric: tabular-nums; }
  /* På brede skjermer står måneden, fanene og knappene på én linje. */
  .top { display: contents; } .wide .top { display: flex; align-items: center; padding: 6px 8px 0 16px; flex: none; }
  .nav { display: flex; flex: none; } .tools .nav button { width: 40px; border-radius: 50%; } .tools .nav button:disabled { opacity: .3; }
  .wide .tools { display: contents; } .wide .tools h2 { flex: none; min-width: 140px; } .wide .tools > button { order: 3; }
  .wide .tabs { order: 2; flex: 1; justify-content: center; padding: 0 8px; } .wide .tabs button { flex: none; padding: 0 16px; }
  .under { display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 4px 10px 0; flex: none; }
  .days { display: flex; border-radius: 14px; background: var(--soft); padding: 3px; margin-bottom: 8px; }
  .days button { flex: 1; height: 42px; text-align: center; border-radius: 11px; font-size: 16px; font-weight: 500; color: var(--mute); }
  .days button[aria-checked="true"] { background: var(--bg); color: var(--ink); box-shadow: 0 1px 3px rgba(0, 0, 0, .16); }
  .faces { display: flex; align-items: center; overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; } .faces::-webkit-scrollbar { display: none; }
  .faces button { display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 4px; flex: none; }
  .faces button[aria-checked="true"] { background: color-mix(in srgb, var(--ink) 9%, transparent); border-radius: 24px; padding: 0 14px 0 4px; margin: 0 4px 0 0; }
  .face { width: 40px; height: 40px; border-radius: 50%; flex: none; display: grid; place-items: center; overflow: hidden; font-size: 13px; font-weight: 700; background: color-mix(in srgb, var(--c) 30%, var(--bg)); color: color-mix(in srgb, var(--c) 30%, var(--ink)); box-shadow: inset 0 0 0 2px var(--c); --mdc-icon-size: 24px; }
  .face img { width: 100%; height: 100%; object-fit: cover; } .face.all { background: var(--soft); box-shadow: none; color: var(--ink); } .face .i { width: 24px; height: 24px; }
  .face.sm { width: 24px; height: 24px; font-size: 11px; --mdc-icon-size: 15px; } .face.sm .i { width: 15px; height: 15px; }
  .face.md { width: 32px; height: 32px; --mdc-icon-size: 20px; } .face.md .i { width: 20px; height: 20px; } .who { font-size: var(--m); font-weight: 500; max-width: 120px; }

  /* Bla sidelengs */
  dagsplan-pager { display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
  dagsplan-pager::-webkit-scrollbar { display: none; }
  .page { flex: 0 0 100%; min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; }

  /* Ukestripe */
  .strip { flex: none; border-bottom: 1px solid var(--line); }
  .strip .page { display: grid; grid-template-columns: repeat(7, 1fr); padding: 0 8px 6px; min-height: 74px; }
  .strip button { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 0; }
  .strip .w { font-size: var(--xs); color: var(--mute); }
  .strip .d { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: 17px; font-weight: 500; font-variant-numeric: tabular-nums; }
  .strip .today .w, .strip .today .d { color: var(--act); font-weight: 700; }
  .strip .sel .d { background: var(--act); color: var(--on-act); }
  .strip .also .d { background: color-mix(in srgb, var(--act) 18%, transparent); }
  .dots { display: flex; gap: 3px; height: 5px; }
  .dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--c); }

  .main { flex: 1 1 auto; min-height: 0; position: relative; display: flex; flex-direction: column; }
  .scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; position: relative; -webkit-overflow-scrolling: touch;
    padding-bottom: calc(16px + var(--pad, 0px)); }

  /* Agenda */
  .day { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 0 8px; padding: 12px 12px 12px 6px; }
  .day + .day { border-top: 1px solid var(--line); }
  .date { text-align: center; position: sticky; top: 10px; align-self: start; color: var(--ink); }
  .date .w { font-size: var(--s); color: var(--mute); display: block; }
  .date .d { font-size: 26px; font-weight: 600; line-height: 1.15; font-variant-numeric: tabular-nums; display: block; }
  .date.today .w, .date.today .d { color: var(--act); }
  .date.today .w { font-weight: 600; }
  .wx { display: flex; align-items: center; justify-content: center; gap: 2px; font-size: var(--xs); color: var(--mute); margin-top: 3px; --mdc-icon-size: 16px; font-variant-numeric: tabular-nums; }
  .items { display: flex; flex-direction: column; gap: 6px; min-width: 0; align-self: center; }
  .weeksep { display: flex; align-items: center; gap: 8px; padding: 14px 16px 6px; font-size: var(--s); font-weight: 600; color: var(--mute); border-top: 1px solid var(--line); background: var(--soft); }
  .weeksep + .day, .weeksep + .weeksep { border-top: 0; }
  .weeksep b { color: var(--ink); font-size: var(--l); }
  .none { color: var(--mute); padding: 10px 2px; }
  .more { padding: 20px 16px; text-align: center; color: var(--mute); font-size: var(--m); }

  /* En hendelse */
  .ev { display: flex; gap: 10px; width: 100%; min-height: 44px; padding: 8px 12px 8px 0; border-radius: 0 10px 10px 0; position: relative; align-items: stretch;
    background: color-mix(in srgb, var(--c) 15%, transparent); }
  .ev::before { content: ""; width: 4px; flex: none; margin: -8px 0; background: var(--bar, var(--c)); }
  .ev .t { font-weight: 500; line-height: 1.3; overflow-wrap: anywhere; text-wrap: pretty; }
  .ev .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 10px; font-size: var(--m); color: var(--mute); margin-top: 1px; }
  .ev .sub span { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
  .ev .side { font-size: var(--s); color: var(--mute); align-self: center; white-space: nowrap; }
  .ev.banner { background: color-mix(in srgb, var(--c) 9%, transparent); box-shadow: inset 0 0 0 1.5px var(--c); border-radius: 10px; padding: 8px 12px; min-height: 40px; align-items: center; }
  .ev.banner::before { display: none; }
  .ev.past { opacity: .5; }
  .ev.now { background: color-mix(in srgb, var(--c) 24%, transparent); }
  .bar { height: 4px; border-radius: 2px; margin-top: 7px; background: color-mix(in srgb, var(--c) 25%, transparent); overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--c); border-radius: 2px; }
  .linje .ev { background: none; padding-block: 4px; }
  .linje .ev::before { border-radius: 2px; margin: -1px 0; width: 3px; }
  .linje .ev.banner { box-shadow: none; padding: 4px 0; border-radius: 0; }
  .linje .ev.banner::before { display: block; align-self: stretch; }
  .tett .day { padding-block: 8px; } .tett .items { gap: 4px; } .tett .ev { min-height: 38px; padding-block: 5px; } .tett .ev::before { margin-block: -5px; }
  .tett .ev .t { font-size: 15px; } .tett .ev .sub { font-size: var(--s); } .tett .date .d { font-size: 22px; }

  /* Oppgaver */
  .whos { display: flex; flex: none; } .whos .face + .face { margin-left: -6px; }
  .check { width: 44px; height: 44px; margin: -10px -10px -10px -2px; display: grid; place-items: center; flex: none; align-self: center; }
  .check i { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--c); display: grid; place-items: center; color: transparent; transition: background .15s; }
  .check .i { width: 16px; height: 16px; }
  .done .check i { background: var(--c); color: var(--bg); }
  .done .t { text-decoration: line-through; color: var(--mute); }
  .ev.todo { background: none; box-shadow: inset 0 0 0 1px var(--line); border-radius: 10px; padding: 8px 12px; align-items: center; gap: 12px; }
  .ev.todo::before { display: none; }
  .late, .ev .sub.late, .due.late { color: var(--error-color); }
  .list { margin: 12px; border-radius: 16px; background: color-mix(in srgb, var(--c) 11%, var(--bg)); overflow: hidden; }
  .list header { display: flex; align-items: center; gap: 10px; padding: 14px 16px 6px; --mdc-icon-size: 22px; }
  .list header ha-icon { color: var(--c); }
  .list h3 { margin: 0; font-size: 18px; font-weight: 600; flex: 1; min-width: 0; }
  .list header span { font-size: var(--m); color: var(--mute); }
  .addrow { display: flex; align-items: center; gap: 8px; margin: 6px 12px; padding: 0 4px 0 14px; border-radius: 12px; background: var(--bg); }
  .addrow input { flex: 1; min-width: 0; height: 46px; border: 0; background: none; color: var(--ink); font: inherit; font-size: 16px; outline: none; }
  .addrow input::placeholder { color: var(--mute); }
  .addrow:focus-within { box-shadow: 0 0 0 2px var(--c); }
  .addrow button { width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center; color: var(--mute); }
  .addrow button.on { background: var(--c); color: var(--bg); }
  .sugg { display: flex; gap: 6px; overflow-x: auto; padding: 4px 12px 6px; scrollbar-width: none; }
  .sugg button { flex: none; display: flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px; border-radius: 19px; background: var(--bg); font-size: 15px; }
  .row { display: flex; align-items: center; min-height: 50px; padding: 0 16px 0 14px; gap: 12px; }
  .row + .row { border-top: 1px solid color-mix(in srgb, var(--c) 18%, transparent); }
  .row .check { margin: 0 -10px 0 -10px; }
  .row > button.grow { padding: 8px 0; min-height: 50px; display: flex; align-items: center; gap: 10px; }
  .beside .row > button.grow { flex-wrap: wrap; row-gap: 0; align-content: center; } .beside .row > button > .grow { flex: 1 1 auto; } /* fristen under når den ikke får plass ved siden av */
  /* Deloppgaver */
  .row, .ev.todo { flex-wrap: wrap; }
  .prog { display: flex; align-items: center; gap: 2px; height: 44px; margin: -8px -8px -8px 0; padding: 0 6px 0 8px; flex: none; font-size: var(--m); color: var(--mute); font-variant-numeric: tabular-nums; } .prog.all { color: var(--ink); font-weight: 500; }
  .prog .i { width: 20px; height: 20px; transition: transform .2s; } .prog[aria-expanded="true"] .i { transform: rotate(180deg); }
  .subs { flex: 0 0 100%; min-width: 0; padding-left: 36px; } .row .subs { padding: 0 0 8px 34px; }
  .pt { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 4px 0; text-align: left; } .pt span { flex: 1; min-width: 0; line-height: 1.3; overflow-wrap: anywhere; }
  .pt i { width: 20px; height: 20px; border-radius: 6px; border: 2px solid var(--c); display: grid; place-items: center; flex: none; color: transparent; } .pt .i { width: 14px; height: 14px; }
  .pt[aria-checked="true"] i { background: var(--c); color: var(--bg); } .pt[aria-checked="true"] span { color: var(--mute); text-decoration: line-through; }
  .subf { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; } .subf .in { flex: 1; min-width: 0; } .subf button { width: 44px; height: 44px; display: grid; place-items: center; flex: none; color: var(--mute); } .subf .pt { width: 36px; } .subf .pt i { --c: var(--primary-color); }
  .wait { animation: wait 0.3s 0.6s both; } @keyframes wait { to { opacity: 0.6; } } /* bare når lagringen tar tid */
  .row .t { line-height: 1.3; overflow-wrap: anywhere; text-wrap: pretty; }
  .row .n2 { font-size: var(--m); color: var(--mute); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .due { font-size: var(--s); color: var(--mute); white-space: nowrap; } .due .i { width: 14px; height: 14px; display: inline-block; vertical-align: -2px; margin-right: 4px; }
  .fold { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 48px; padding: 0 16px; font-size: var(--m); color: var(--mute); border-top: 1px solid color-mix(in srgb, var(--c) 18%, transparent); }
  .fold .i { transition: transform .2s; } .fold[aria-expanded="true"] .i { transform: rotate(180deg); }
  .clear { padding: 12px 16px; font-size: var(--m); color: var(--error-color); min-height: 44px; }
  .hint { padding: 10px 16px 18px; color: var(--mute); font-size: var(--m); }

  /* Uke */
  .week .page { overflow-y: auto; padding-bottom: var(--pad, 0px); display: flex; flex-direction: column; }
  .fill { flex: 1 1 auto; min-height: 0; height: 100%; }
  .wd { flex: 1 0 auto; display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 6px; padding: 6px 10px 6px 4px; border-top: 1px solid var(--line); min-height: 62px; }
  .wd.today { background: color-mix(in srgb, var(--act) 9%, transparent); }
  .wd .date { position: static; align-self: center; } .wd .date .d { font-size: 20px; }
  .wd .chips { display: flex; flex-wrap: wrap; gap: 4px; align-content: center; min-width: 0; }
  .chip { flex: 1 1 auto; min-width: 92px; max-width: 100%; min-height: 32px; display: flex; align-items: center; gap: 6px; padding: 4px 8px 4px 0; font-size: var(--m); border-radius: 0 6px 6px 0; overflow: hidden;
    background: color-mix(in srgb, var(--c) 17%, transparent); }
  .chip::before { content: ""; align-self: stretch; margin: -4px 0; width: 3px; flex: none; background: var(--bar, var(--c)); }
  .chip .h { color: var(--mute); font-size: var(--xs); font-variant-numeric: tabular-nums; flex: none; }
  .chip.banner, .chip.todo { flex-basis: 100%; background: color-mix(in srgb, var(--c) 9%, transparent); box-shadow: inset 0 0 0 1.5px var(--c); border-radius: 6px; padding-left: 8px; }
  .chip.todo { background: none; box-shadow: inset 0 0 0 1px var(--line); flex-basis: auto; }
  .chip.todo i { width: 13px; height: 13px; border-radius: 50%; border: 2px solid var(--c); flex: none; }
  .chip.banner::before, .chip.todo::before { display: none; }
  .chip.past { opacity: .5; }

  /* Lanes side om side */
  .lanes { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
  .lh, .lr { display: grid; grid-template-columns: 44px repeat(var(--n), minmax(0, 1fr)); }
  .lh { flex: none; border-bottom: 1px solid var(--line); padding-right: 4px; } .lh.dg { grid-template-columns: 52px repeat(var(--n), minmax(0, 1fr)); padding-right: 12px; }
  .lt { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 4px; font-size: var(--m); font-weight: 500; } .lt:disabled { cursor: default; }
  .lr { flex: 1 0 auto; min-height: 64px; border-top: 1px solid var(--line); padding-right: 4px; } .lr:first-child { border-top: 0; }
  .lr.today { background: color-mix(in srgb, var(--act) 9%, transparent); }
  .lr .date { position: static; padding-top: 6px; } .lr .date .d { font-size: 20px; } .lr .date .w { font-size: var(--xs); }
  .lcell { border-left: 1px solid color-mix(in srgb, var(--line) 60%, transparent); padding: 4px 3px; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .lc { position: relative; width: 100%; min-height: 30px; padding: 3px 4px 3px 8px; border-radius: 0 6px 6px 0; background: color-mix(in srgb, var(--c) 17%, transparent); font-size: var(--s); line-height: 1.25; }
  .lc::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--c); }
  .lc .h { display: block; font-size: 11px; color: var(--mute); font-variant-numeric: tabular-nums; }
  .lc .tx { display: block; overflow: hidden; }
  .lh.stack .lt { flex-direction: column; gap: 2px; padding: 4px 2px 6px; font-size: var(--xs); } .lh .cut { max-width: 100%; } .dn.stack .lt { padding-block: 3px 5px; gap: 0; }
  .lc.banner { background: color-mix(in srgb, var(--c) 9%, transparent); box-shadow: inset 0 0 0 1.5px var(--c); border-radius: 6px; padding-left: 7px; } .lc.banner::before, .lc.todo::before { display: none; }
  .lc.todo { background: none; box-shadow: inset 0 0 0 1px var(--c); border-radius: 6px; padding-left: 7px; } .lc.past { opacity: .5; }
  .lsep { position: absolute; top: 0; bottom: 0; width: 1px; margin-left: -2px; background: var(--line); }

  /* Måned */
  .month { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
  .month .page { display: flex; flex-direction: column; padding-bottom: var(--pad, 0px); }
  .month .page .mw:last-child { border-bottom: 1px solid var(--line); }
  .mh { display: grid; grid-template-columns: var(--wn, 0px) repeat(7, minmax(0, 1fr)); font-size: var(--s); text-align: center; color: var(--mute); padding: 2px 0 5px; flex: none; }
  .mh .on { color: var(--act); font-weight: 600; }
  .mw { flex: 1 1 0; min-height: 60px; display: grid; grid-template-columns: var(--wn, 0px) minmax(0, 1fr); border-top: 1px solid var(--line); }
  .mw .no { font-size: 11px; color: var(--mute); display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.2; }
  .mw .no b { font-size: var(--s); font-weight: 600; }
  .mg { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .mc { border-left: 1px solid color-mix(in srgb, var(--line) 60%, transparent); display: flex; justify-content: flex-end; align-items: flex-start; font-size: var(--s); font-weight: 600; padding: 3px 5px 0; gap: 3px; font-variant-numeric: tabular-nums; }
  .mc.out { color: var(--mute); opacity: .55; } .mc.we { background: color-mix(in srgb, var(--ink) 3%, transparent); }
  .mc.today { background: color-mix(in srgb, var(--act) 14%, transparent); }
  .mc.today b { background: var(--act); color: var(--on-act); border-radius: 9px; padding: 0 6px; margin-right: -3px; }
  .mc b { font-weight: inherit; line-height: 18px; }
  .mc small { flex: 1; text-align: left; font-size: 11px; font-weight: 500; color: var(--mute); line-height: 18px; }
  .mb { position: absolute; left: calc(var(--f) / 7 * 100% + 1px); width: calc(var(--n) / 7 * 100% - 2px); top: calc(24px + var(--k) * 19px); height: 17px; padding: 0 2px 0 5px; font-size: 11px; line-height: 17px;
    white-space: nowrap; overflow: hidden; pointer-events: none; border-radius: 2px; border-left: 3px solid var(--c); background: color-mix(in srgb, var(--c) 20%, var(--bg)); color: color-mix(in srgb, var(--c) 35%, var(--ink)); }
  .mb.banner { border: 1.5px solid var(--c); line-height: 14px; background: color-mix(in srgb, var(--c) 10%, var(--bg)); border-radius: 3px; }
  .mb.todo { border: 1px dashed var(--c); line-height: 15px; background: var(--bg); }
  .mb.before { border-left-width: 0; border-radius: 0 3px 3px 0; } .mb.after { border-right-width: 0; border-radius: 3px 0 0 3px; }
  .mb.past { opacity: .5; }

  /* Dag */
  .allday { flex: none; display: flex; flex-direction: column; gap: 4px; padding: 8px 12px 8px 52px; border-bottom: 1px solid var(--line); max-height: 40%; overflow-y: auto; } .allday > * { flex: none; }
  .dn .lt { cursor: default; font-weight: 400; color: var(--mute); flex-wrap: wrap; gap: 0 8px; min-height: 40px; } .dn b { font-size: 18px; font-weight: 600; color: var(--ink); } .dn .today, .dn .today b { color: var(--act); } .dn .wx { margin: 0; }
  .allday.flere { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 3px; padding: 5px 12px 5px 52px; }
  .ab { display: flex; align-items: center; gap: 6px; min-width: 0; min-height: 30px; padding: 5px 7px; font-size: var(--s); line-height: 1.25; border-radius: 6px; background: color-mix(in srgb, var(--c) 9%, transparent); box-shadow: inset 0 0 0 1.5px var(--c); }
  .ab.before { border-top-left-radius: 0; border-bottom-left-radius: 0; } .ab.after { border-top-right-radius: 0; border-bottom-right-radius: 0; }
  .ab.todo { background: none; box-shadow: inset 0 0 0 1px var(--line); } .ab.todo i { width: 13px; height: 13px; border-radius: 50%; border: 2px solid var(--c); flex: none; }
  .hours { position: relative; height: calc(24 * var(--hh)); --hh: 54px; margin: 10px 12px 0 52px; }
  .hours .hr { position: absolute; left: -44px; right: -12px; top: calc(var(--t) * var(--hh)); border-top: 1px solid var(--line); margin-left: 44px; pointer-events: none; }
  .hours .hr span { position: absolute; right: 100%; margin-right: 8px; top: -9px; font-size: var(--xs); color: var(--mute); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .block { position: absolute; top: calc(var(--a) / 60 * var(--hh)); height: calc((var(--b) - var(--a)) / 60 * var(--hh) - 2px); left: calc(var(--x) * 100%); width: calc(var(--w) * 100% - 3px);
    padding: 4px 8px 4px 10px; border-radius: 0 8px 8px 0; font-size: var(--m); line-height: 1.25; overflow: hidden; background: color-mix(in srgb, var(--c) 20%, var(--bg)); border-left: 4px solid var(--c); display: block; }
  .block .t { font-weight: 500; display: block; min-width: 0; font-size: var(--fs); line-height: var(--lh); } .block .s { font-size: var(--xs); color: var(--mute); display: block; }
  .block.past { opacity: .55; } .smal .block { padding: 3px 3px 3px 6px; border-left-width: 3px; font-size: var(--s); border-radius: 0 6px 6px 0; } .smal .block .s { font-size: 11px; }
  .smal .block.todo { padding: 0 4px; gap: 5px; border-left-width: 1.5px; } .smal .block.todo i { width: 12px; height: 12px; }
  .block.todo { background: var(--bg); border: 1.5px solid var(--c); border-radius: 8px; display: flex; gap: 8px; align-items: center; padding-block: 0; }
  .block.todo i { width: 15px; height: 15px; border-radius: 50%; border: 2px solid var(--c); flex: none; }
  .nowline { position: absolute; left: -6px; right: -12px; top: calc(var(--a) / 60 * var(--hh)); border-top: 2px solid var(--error-color); pointer-events: none; z-index: 1; }
  .nowline::before { content: ""; position: absolute; left: -4px; top: -6px; width: 10px; height: 10px; border-radius: 50%; background: var(--error-color); }
  .inn-h { animation: innh .22s ease-out; } .inn-v { animation: innv .22s ease-out; }
  @keyframes innh { from { transform: translateX(32px); opacity: .3; } } @keyframes innv { from { transform: translateX(-32px); opacity: .3; } }

  .empty { flex: 1; display: grid; place-content: center; justify-items: center; text-align: center; padding: 32px; gap: 8px; }
  .empty .i { width: 40px; height: 40px; color: var(--mute); }
  .warn { display: flex; gap: 8px; align-items: center; margin: 8px 12px 0; padding: 8px 12px; border-radius: 10px; font-size: var(--m); background: color-mix(in srgb, var(--warning-color) 16%, transparent); }
  .skel { height: 56px; border-radius: 10px; background: var(--soft); animation: puls 1.2s infinite alternate; } @keyframes puls { to { opacity: .4; } }

  /* Ark */
  .sh { display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 12px 4px 16px; }
  .sh h3 { flex: 1; min-width: 0; margin: 0; font-size: 18px; font-weight: 600; }
  .txt { min-height: 44px; padding: 0 10px; font-weight: 500; color: var(--act); font-size: var(--l); } .txt:disabled { opacity: .4; }
  .x { width: 44px; height: 44px; display: grid; place-items: center; color: var(--mute); }
  .btn { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 16px; border-radius: 14px; font-weight: 500; background: var(--soft); flex: 1; text-align: center; }
  .btn.fill2 { background: var(--act); color: var(--on-act); } .btn.bad { color: var(--error-color); }
  .why { font-size: var(--m); line-height: 1.4; margin: 10px 0 0; }
  .btns { display: flex; gap: 8px; margin-top: 16px; } .btns.col { flex-direction: column; }
  .big { font-size: 22px; font-weight: 600; line-height: 1.25; margin: 2px 0 14px; padding-left: 12px; border-left: 4px solid var(--c); overflow-wrap: anywhere; }
  .fact { display: flex; gap: 12px; padding: 10px 0; align-items: flex-start; } .fact .i { color: var(--mute); margin-top: 1px; }
  .fact p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; } .fact a { color: var(--ha-color-text-link, var(--act)); }
  .tag { display: inline-flex; align-items: center; gap: 6px; margin-right: 12px; } .tag::before, .sw::before { content: ""; width: 12px; height: 12px; border-radius: 4px; background: var(--c); flex: none; }
  .seg { display: flex; background: var(--soft); border-radius: 12px; padding: 3px; margin-bottom: 12px; }
  .seg button { flex: 1; text-align: center; height: 40px; border-radius: 10px; font-size: 15px; font-weight: 500; color: var(--mute); }
  .seg button[aria-pressed="true"] { background: var(--bg); color: var(--ink); box-shadow: 0 1px 3px rgba(0, 0, 0, .16); }
  .f { display: block; margin-bottom: 10px; } .f > span { display: block; font-size: var(--s); color: var(--mute); margin: 0 0 4px 2px; }
  .in { width: 100%; min-height: 50px; padding: 0 14px; border: 0; border-radius: 12px; font: inherit; font-size: 16px; color: var(--ink); background: var(--ha-color-form-background, var(--input-fill-color, var(--soft))); -webkit-appearance: none; appearance: none; box-shadow: inset 0 0 0 1px var(--line); }
  .in:focus-visible { outline-offset: -2px; }
  textarea.in { padding: 13px 14px; min-height: 84px; resize: none; display: block; }
  input.in[type="date"], input.in[type="time"] { min-width: 0; text-align: left; display: flex; align-items: center; } .in::-webkit-date-and-time-value { text-align: left; }
  select.in { background-image: linear-gradient(45deg, transparent 50%, var(--mute) 50%), linear-gradient(-45deg, transparent 50%, var(--mute) 50%); background-size: 6px 6px; background-repeat: no-repeat; background-position: right 20px center, right 14px center; }
  .two { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 8px; } .two.one { grid-template-columns: 1fr; }
  .sw { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; border-bottom: 1px solid var(--line); } .sw:last-child { border: 0; } .sw.plain::before { display: none; } .sw.off .grow { color: var(--mute); }
  .tg { width: 48px; height: 28px; border-radius: 14px; background: color-mix(in srgb, var(--ink) 22%, transparent); position: relative; flex: none; transition: background .2s; }
  .tg::after { content: ""; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; transition: transform .2s; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); }
  [aria-checked="true"] .tg { background: var(--act); } [aria-checked="true"] .tg::after { transform: translateX(20px); }
  .pick { display: flex; flex-wrap: wrap; gap: 8px; } .pick button { display: flex; align-items: center; gap: 8px; min-height: 42px; padding: 0 14px; border-radius: 21px; background: var(--soft); font-size: 15px; max-width: 100%; }
  .pick button.p { padding-left: 9px; } .pick button.p::before { display: none; } .f > small { display: block; margin-top: 8px; font-size: 14px; }
  .pick button::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: var(--c); flex: none; } .pick button[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); }
  .sec { font-size: var(--s); font-weight: 600; color: var(--mute); margin: 16px 0 4px; } .sec:first-child { margin-top: 0; }
  .err { color: var(--error-color); font-size: var(--m); margin: 0 0 10px; }
  .hits { display: flex; flex-direction: column; gap: 6px; }
  @media (prefers-reduced-motion: reduce) { .inn-h, .inn-v, .skel { animation: none; } }
`;
