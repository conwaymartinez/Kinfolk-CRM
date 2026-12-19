// Home: the learnings to date (1 Dec 2026), grouped by the funnel phase they belong to.
// A reminder, not a to-do list: the header links to the day's work.
import { html, icon } from '../ui.js';
import { state } from '../store.js';
import * as S from '../store.js';

const card = (title, body, { dark = false, extra = '' } = {}) => html`
  <div class="home-card ${dark ? 'dark' : ''}"><strong>${title}</strong>${extra}<span>${body}</span></div>`;

const phase = (n, title, stages, cards) => html`
  <section class="home-phase" aria-label="${title}">
    <div class="home-phase-head s-${stages[0]}">
      <span class="home-phase-n">${n}</span><h2>${title}</h2>
      <span class="home-phase-stages">${stages.map((s) => html`<span class="dot s-${s}"></span>`)}${stages.map((s) => S.stageLabel(s)).join(' → ')}</span>
    </div>
    ${cards}
  </section>`;

const ROWS = [
  ['Starts with', 'The person and their need', 'The unit, then people who fit it on size, price, location and turnover date'],
  ['Leads and calls', 'Wide net; calls follow the follow-up rhythm', "Fewer, sharper leads; calls happen when there's a unit worth calling about"],
  ['Readiness', 'Wait until the client is ready', 'A unit, a price and a deadline create readiness'],
  ['Proposal', 'Leaks on fit, mastery and timing', 'Fit settled up front, so fewer leaks'],
  ['Leverage', 'A slice of discount held back', 'Scarcity and a deadline on every unit'],
];

export function renderHome() {
  const late = S.lateCount();
  const calls = S.callWorkList(state.now).length;
  const arrow = html`<span class="home-arrow" aria-hidden="true">→</span>`;
  const chip = (id, label, leak) => html`<span class="home-chip s-${id} ${leak ? 'leak' : ''}">${label}</span>`;
  return html`
    <header class="page-head">
      <h1>Home</h1>
      <div class="row wrap">
        ${late ? html`<a class="home-pill late" href="#/follow-up">${late} late</a>` : ''}
        ${calls ? html`<a class="home-pill" href="#/calls">${calls} call${calls === 1 ? '' : 's'} left</a>` : ''}
        <a class="btn primary" href="#/follow-up">Follow up ${icon('clock', 15)}</a>
      </div>
    </header>
    <div class="home">
      <div class="home-hero">
        <p class="home-title">Earn trust over time. <span>Convert it with leverage.</span></p>
        <p class="muted">Nobody hands the biggest purchase of their life to a stranger. Learnings to date, 1 Dec 2026.</p>
      </div>
      <div class="home-phases">
        ${phase('1', 'Find the right people', ['marketing'], html`
          ${card('Filter the room', 'Open events bring leads, not buyers. Only pre-filtered ones, like luxury-brand tie-ups or golf. Untested bet.')}
          ${card('HNIs hide', "Many dress and talk down. Don't judge by looks; discretion is part of their safety.")}`)}
        ${arrow}
        ${phase('2', 'Earn their trust', ['discovery'], html`
          ${card('Trust before property', 'Six ways: frequency, endorsement, mutual benefit, care, mastery, skin in the game. Endorsement wins: 3 of the last 4 sales.', { dark: true })}
          ${card('Seven skills, one deal', 'Leads, marketing, follow-up, calls, presentation, gifts, negotiation. Each builds trust; a deal needs all seven.')}
          ${card('Investment + home', "Either half alone can't justify the price. Buyers who see only one half stall in Discovery.")}`)}
        ${arrow}
        ${phase('3', 'Convert with leverage', ['proposal', 'negotiation'], html`
          ${card('Funnel leaks twice', 'Systematize Marketing. Proposal loses deals to fit, mastery and timing.', {
            extra: html`<span class="home-chips">${chip('marketing', 'Mkt', true)}${chip('discovery', 'Disc')}${chip('proposal', 'Prop', true)}${chip('negotiation', 'Neg')}</span>` })}
          <div class="home-card"><strong>Leverage closes</strong>
            <span>Late in the deal, belief beats facts. Scarcity, deadlines and options make buyers convince themselves.</span>
            <span class="home-rule">Hold back 2% for booking within 30 days</span></div>`)}
      </div>
      <div class="home-next"><span class="home-next-k">Next</span><strong>Inventory-led</strong>
        <span>Unit first, then the people who fit. A unit, a price and a deadline create readiness. Model: developer-endorsed broker.</span></div>
      <div class="sheet-wrap home-shift">
        <table class="sheet compact">
          <thead><tr><th><span class="sr">Aspect</span></th><th>From: client-led</th><th class="accent">To: inventory-led</th></tr></thead>
          <tbody>${ROWS.map(([k, a, b]) => html`<tr><td class="strong">${k}</td><td class="muted">${a}</td><td>${b}</td></tr>`)}</tbody>
        </table>
      </div>
    </div>`;
}
