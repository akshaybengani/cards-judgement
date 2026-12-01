// Walks every screen and pop-up of the app at phone sizes and fails on:
//  - any horizontal page scroll,
//  - any visible element poking outside the screen,
//  - text clipped inside a button, pill or name field,
//  - a modal wider than the screen or scrolling sideways.
// Each screen is also screenshotted into the HTML report for a visual pass.
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const LONG = ['Bhagyashree Raj', 'Venkataraghavan', 'Chandrashekhar', 'Mohammed Faisal', 'Anantapadmanab', 'Siddharthkumar', 'Priyadarshinii'];
const SCENARIOS = [
  { name: '4 short names', names: ['Asha', 'Ravi', 'Meera', 'Kabir'] },
  { name: '7 long names', names: LONG },
  { name: '2 players', names: ['Dadi', 'Nana'] },
];

// Runs in the page. Returns a list of problems found right now.
function audit() {
  const vw = document.documentElement.clientWidth;
  const problems = [];
  const path = el => {
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 4; e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) s += '#' + e.id;
      const cls = [...e.classList].slice(0, 2).join('.');
      if (cls) s += '.' + cls;
      parts.unshift(s);
    }
    return parts.join(' > ');
  };
  const visible = el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  // Content inside these is allowed to scroll sideways on purpose.
  const inScroller = el => el.closest('.table-wrap, .share-wrap, .confetti, #toast');

  if (document.documentElement.scrollWidth > vw + 1) {
    problems.push(`page scrolls sideways: content ${document.documentElement.scrollWidth}px in a ${vw}px screen`);
  }
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || inScroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) {
      problems.push(`off screen: ${path(el)} spans ${Math.round(r.left)}..${Math.round(r.right)} (screen ${vw})`);
    }
  }
  for (const el of document.querySelectorAll('.btn, .pill, .tag, .ph, .dealer-chip, .stat, .rname, .nm')) {
    if (!visible(el) || inScroller(el)) continue;
    // ellipsis on names is intentional; flag everything else that clips
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis') continue;
    if (el.scrollWidth > el.clientWidth + 2) {
      problems.push(`clipped: ${path(el)} needs ${el.scrollWidth}px, has ${el.clientWidth}px ("${el.textContent.trim().slice(0, 30)}")`);
    }
  }
  const modal = document.querySelector('.modal');
  if (modal && modal.scrollWidth > modal.clientWidth + 1) {
    problems.push(`modal scrolls sideways: ${modal.scrollWidth}px in ${modal.clientWidth}px`);
  }
  // collapse duplicates from nested children of one overflowing parent
  return [...new Set(problems)];
}

async function check(page, testInfo, label, found) {
  await page.waitForTimeout(120); // let springs and the card deal animation settle
  const problems = await page.evaluate(audit);
  const shot = await page.screenshot({ fullPage: true });
  await testInfo.attach(label, { body: shot, contentType: 'image/png' });
  // SHOTS=1 npm test  → also write every screen to test-results/screens/ for a visual pass
  if (process.env.SHOTS) {
    const dir = `test-results/screens/${testInfo.project.name}/${testInfo.title.split('· ')[1]}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${label.replace(/[^a-z0-9]+/gi, '-')}.png`, shot);
  }
  for (const p of problems) found.push(`[${label}] ${p}`);
}

const tap = (page, sel) => page.locator(sel).first().click();

for (const sc of SCENARIOS) {
  test(`no horizontal overflow · ${sc.name}`, async ({ page }, testInfo) => {
    const found = [];
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // ---- setup screen -----------------------------------------------------
    while (await page.locator('.prow').count() < sc.names.length) await tap(page, '[data-action="add-player"]');
    while (await page.locator('.prow').count() > sc.names.length) await tap(page, '[data-action="remove-player"]');
    const inputs = page.locator('.name-in');
    for (let i = 0; i < sc.names.length; i++) await inputs.nth(i).fill(sc.names[i]);
    await inputs.last().press('Enter');
    for (let i = 0; i < sc.names.length; i++) await expect(inputs.nth(i)).toHaveValue(sc.names[i]);
    await check(page, testInfo, 'setup', found);

    await tap(page, '.swatch');
    await check(page, testInfo, 'setup · colour palette open', found);
    await tap(page, '.swatch');

    // ---- bidding ------------------------------------------------------------
    await tap(page, '[data-action="start"]');
    // two-digit calls are the widest numbers the steppers ever show
    const plus = page.locator('[data-action="bid"][data-p="0"][data-d="1"]');
    while (await plus.isEnabled()) await plus.click();
    await check(page, testInfo, 'bidding', found);

    // ---- result -------------------------------------------------------------
    await tap(page, '[data-action="lock-bids"]');
    await check(page, testInfo, 'result · nothing marked', found);
    const n = sc.names.length;
    for (let p = 0; p < n; p++) await tap(page, `[data-action="mark"][data-p="${p}"][data-v="${p % 2 ? 0 : 1}"]`);
    await check(page, testInfo, 'result · all marked', found);
    await tap(page, '[data-action="save-round"]');

    // a few more rounds so the leaderboard, streaks and scorecard fill up
    for (let r = 0; r < 4; r++) {
      await tap(page, `[data-action="bid"][data-p="${r % n}"][data-d="1"]`);
      await tap(page, '[data-action="lock-bids"]');
      for (let p = 0; p < n; p++) await tap(page, `[data-action="mark"][data-p="${p}"][data-v="${p === r % n || p === 0 ? 1 : 0}"]`);
      await tap(page, '[data-action="save-round"]');
    }
    await check(page, testInfo, 'game after 5 rounds (leaderboard + scorecard)', found);

    // ---- every pop-up -------------------------------------------------------
    for (const [label, open] of [
      ['settings', '[data-action="open"][data-m="settings"]'],
      ['change rang', '[data-action="open"][data-m="suit"]'],
      ['history', '[data-action="open"][data-m="history"]'],
      ['share scoreboard', '[data-action="share-image"]'],
      ['confirm · undo', '[data-action="undo"]'],
    ]) {
      await tap(page, open);
      await expect(page.locator('.modal')).toBeVisible();
      await check(page, testInfo, `modal · ${label}`, found);
      await page.keyboard.press('Escape');
    }

    // ---- finish -------------------------------------------------------------
    await tap(page, '[data-action="finish"]');
    await tap(page, '[data-action="confirm-ok"]');
    await check(page, testInfo, 'modal · game over podium', found);
    await page.keyboard.press('Escape');
    await check(page, testInfo, 'finished game', found);

    expect(found, `Layout problems at ${page.viewportSize().width}px:\n` + found.join('\n')).toEqual([]);
  });
}
