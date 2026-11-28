// CSS injected into Torn's page. Class names are BEM, prefixed to avoid clashing with Torn's.

export const STYLES = `
  .lazy-pickpocket { display: flex; gap: 0.4em; align-items: center; margin-inline-start: 0.5em; }
  .lazy-pickpocket__lazy {
    min-width: 24px; min-height: 24px; padding: 0.3em 1.2em; border: 0; border-radius: 1.5em;
    background: #f783ac; color: #222; font-weight: bold; text-transform: uppercase;
    cursor: pointer; touch-action: manipulation;
  }
  .lazy-pickpocket__lazy--off { background: #d3d3d3; }
  .lazy-pickpocket__lazy--big {
    position: fixed; inset-inline-end: 14px; inset-block-end: 80px; z-index: 99999;
    padding: 1em 1.6em; font-size: 1.3em; box-shadow: 0 3px 10px rgb(0 0 0 / 40%);
  }
  .lazy-pickpocket--shake { animation: lazy-pickpocket-shake 0.4s ease-in-out; }
  .lazy-pickpocket__gear {
    min-width: 24px; min-height: 24px; padding: 0.1em 0.3em; border: 0;
    background: none; color: inherit; font-size: 1.2em; cursor: pointer;
  }
  .lazy-pickpocket__lazy:focus-visible, .lazy-pickpocket__gear:focus-visible,
  .lazy-pickpocket-target__lock:focus-visible {
    outline: 2px solid #f783ac; outline-offset: 2px;
  }
  .lazy-pickpocket__panel {
    margin-block: 0.3em; padding: 0.3em 0.8em; border-radius: 6px;
    background: rgb(127 127 127 / 12%); font-size: 0.9em;
  }
  .lazy-pickpocket__panel-title, .lazy-pickpocket__stats-section-title {
    min-height: 24px; padding-block: 0.2em; font-weight: bold; cursor: pointer;
  }
  .lazy-pickpocket__panel-title:focus-visible, .lazy-pickpocket__stats-section-title:focus-visible {
    outline: 2px solid #f783ac; outline-offset: 2px;
  }
  .lazy-pickpocket__panel-body { display: flex; flex-wrap: wrap; gap: 0.6em; padding-block: 0.3em; }
  .lazy-pickpocket__stats-section {
    flex-basis: 100%; padding: 0.3em 0.6em; border: 1px solid rgb(127 127 127 / 35%);
    border-radius: 6px;
  }
  .lazy-pickpocket__group {
    display: flex; flex-wrap: wrap; gap: 0.3em 1em; align-items: center; margin: 0;
    padding: 0.4em 0.6em; border: 1px solid rgb(127 127 127 / 35%); border-radius: 6px;
  }
  .lazy-pickpocket__legend-title { padding-inline: 0.3em; font-weight: bold; }
  .lazy-pickpocket__field { display: flex; align-items: center; gap: 0.3em; min-height: 24px; }
  .lazy-pickpocket__chips { display: flex; flex-wrap: wrap; gap: 0.3em; }
  .lazy-pickpocket__chip { padding: 0.1em 0.5em; border-radius: 4px; color: #111; }
  .lazy-pickpocket__chip--good { background: #cfe8ff; }
  .lazy-pickpocket__chip--unique { background: #e3c6ff; }
  .lazy-pickpocket__stats { flex-basis: 100%; }
  .lazy-pickpocket__table { margin-block: 0.4em; border-collapse: collapse; font-size: 0.95em; }
  .lazy-pickpocket__table th, .lazy-pickpocket__table td {
    padding: 0.15em 0.6em; border-bottom: 1px solid rgb(127 127 127 / 25%); text-align: start;
  }
  .lazy-pickpocket__caption { text-align: start; font-weight: bold; }
  .lazy-pickpocket__note { margin: 0.3em 0; }
  .lazy-pickpocket__small-button {
    min-height: 24px; padding: 0.2em 0.8em; border: 1px solid currentColor; border-radius: 4px;
    background: none; color: inherit; cursor: pointer;
  }
  .lazy-pickpocket-target__level { opacity: 0.85; font-size: 0.9em; }
  .lazy-pickpocket-target__lock {
    min-width: 24px; min-height: 24px; margin-inline-start: 0.3em; padding: 0; border: 0;
    background: none; cursor: pointer;
  }
  .crime-option.lazy-pickpocket-target--filtered { opacity: 0.35; }
  .crime-option.lazy-pickpocket-target--locked [class*="commitButtonSection"] { opacity: 0.5; }
  .crime-option.lazy-pickpocket-target--unique { box-shadow: inset 0 0 0 3px #b06ee0; }
  .crime-option.lazy-pickpocket-target--cyclist { box-shadow: inset 0 0 0 3px #40ab24; }
  .crime-option.lazy-pickpocket-target--next { outline: 2px solid #f783ac; outline-offset: -2px; }
  @keyframes lazy-pickpocket-shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    75% { transform: translateX(4px); }
  }
  @media (prefers-reduced-motion: reduce) {
    .lazy-pickpocket--shake { animation: none; }
  }
`;
