// Kharcha — UI
import * as S from './store.js';
import {
  CATS, CM, PAYS, icon, esc, money, moneyShort, ymd, today, parseD, monthKey, firstOf,
  addMonths, daysIn, monthLabel, monthName, dayLabel, newId, clean,
} from './data.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const sum = a => a.reduce((s, i) => s + i.amt, 0);
const ROUTES = ['home', 'history', 'insights', 'settings'];

const st = {
  user: null, settings: {}, items: [], loaded: false,
  view: firstOf(new Date()), route: 'home', q: '', fcat: '', day: '',
  sel: { cat: 'food', sub: 'Groceries', pay: 'UPI' }, editId: null, editObj: null,
  unsubX: null, unsubS: null, rangeKey: '', install: null,
};
try { const l = JSON.parse(localStorage.getItem('kh.last')); if (l && CM[l.cat]) st.sel = { ...st.sel, ...l }; } catch (e) {}

const paintIcons = (root = document) =>
  root.querySelectorAll('.ic-wrap[data-i]').forEach(el => { if (!el.firstElementChild) el.innerHTML = icon(el.dataset.i); });

/* ============ BOOT ============ */
(async () => {
  paintIcons();
  $('#pwToggle').innerHTML = icon('eye');
  try { await S.init(); }
  catch (e) {
    $('#boot').innerHTML = '<div class="logo-mark big">₹</div><p>Couldn’t load. Check your internet connection and reload.</p>';
    return;
  }
  if (S.DEMO) { $('#demoNote').hidden = false; $('#demoBanner').hidden = false; }
  S.onUser(u => {
    st.user = u;
    $('#boot').hidden = true;
    u ? startApp() : showAuth();
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();

/* ============ AUTH ============ */
let authMode = 'in';
function showAuth() {
  stopSubs();
  $('#app').hidden = true; $('#auth').hidden = false;
  closeSheet(true);
}
function setAuthMode(m) {
  authMode = m;
  $$('#authForm [role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  $('#nameField').hidden = m !== 'up';
  $('#authTitle').textContent = m === 'up' ? 'Create your account' : 'Welcome back';
  $('#authSub').textContent = m === 'up' ? 'It takes less than a minute.' : 'Sign in to see your expenses.';
  $('#authSubmit').textContent = m === 'up' ? 'Create account' : 'Sign in';
  $('#aPw').autocomplete = m === 'up' ? 'new-password' : 'current-password';
  $('#forgot').hidden = m === 'up';
  authErr('');
}
const authErr = (t, ok) => { const e = $('#authErr'); e.textContent = t; e.classList.toggle('ok', !!ok); };
async function busy(btn, fn) {
  btn.disabled = true; btn.classList.add('busy');
  try { await fn(); } finally { btn.disabled = false; btn.classList.remove('busy'); }
}
$$('#authForm [role=tab]').forEach(b => b.addEventListener('click', () => setAuthMode(b.dataset.mode)));
$('#pwToggle').addEventListener('click', () => {
  const i = $('#aPw'); i.type = i.type === 'password' ? 'text' : 'password';
  $('#pwToggle').setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password');
});
$('#gBtn').addEventListener('click', e => busy(e.currentTarget, async () => {
  authErr('');
  try { await S.signInGoogle(); } catch (err) { authErr(S.authMessage(err)); }
}));
$('#authForm').addEventListener('submit', e => {
  e.preventDefault();
  const email = $('#aEmail').value.trim(), pw = $('#aPw').value, name = $('#aName').value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return authErr('Enter a valid email address.');
  if (pw.length < 6) return authErr('Password needs at least 6 characters.');
  busy($('#authSubmit'), async () => {
    try { authMode === 'up' ? await S.signUpEmail(name, email, pw) : await S.signInEmail(email, pw); }
    catch (err) { authErr(S.authMessage(err)); }
  });
});
$('#forgot').addEventListener('click', async () => {
  const email = $('#aEmail').value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return authErr('Type your email above first, then tap “Forgot password?”.');
  try { await S.resetPassword(email); authErr('Password reset link sent to ' + email + '. Check your inbox (and spam).', true); }
  catch (err) { authErr(S.authMessage(err)); }
});

/* ============ APP START ============ */
function startApp() {
  $('#auth').hidden = true; $('#app').hidden = false;
  paintAvatar();
  if (st.unsubS) st.unsubS();
  st.unsubS = S.watchSettings(st.user.uid, s => {
    st.settings = s || {};
    renderRoute(st.route !== 'settings' || !document.activeElement?.closest('#v-settings'));
  });
  st.rangeKey = '';
  subscribe();
  setRoute(location.hash.slice(1));
}
function stopSubs() {
  st.unsubX && st.unsubX(); st.unsubS && st.unsubS();
  st.unsubX = st.unsubS = null; st.items = []; st.loaded = false; st.rangeKey = '';
}
function paintAvatar() {
  const u = st.user, b = $('#avatarBtn');
  const ini = (u.name || u.email || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  b.innerHTML = /^https:\/\//.test(u.photo) ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : esc(ini);
}

let slowTimer;
function subscribe() {
  const from = ymd(addMonths(st.view, -5));
  const to = ymd(new Date(st.view.getFullYear(), st.view.getMonth() + 1, 0));
  const key = from + to;
  if (key === st.rangeKey) return;
  st.rangeKey = key;
  st.unsubX && st.unsubX();
  clearTimeout(slowTimer);
  slowTimer = setTimeout(() => { if (!st.loaded) setSync('slow'); }, 9000);
  st.unsubX = S.watchExpenses(st.user.uid, from, to, (list, meta) => {
    st.items = clean(list);
    st.loaded = true; clearTimeout(slowTimer);
    setSync(meta.pending ? 'saving' : (meta.fromCache && !navigator.onLine ? 'offline' : 'ok'));
    renderRoute(false);
  }, err => {
    console.error(err);
    setSync('error');
    toast(err.code === 'permission-denied' ? 'Access denied — check Firestore rules (see README).' : 'Couldn’t load expenses. Pull down or reopen the app.');
  });
}

function setSync(state) {
  const el = $('#sync');
  if (S.DEMO) state = 'demo';
  if (!navigator.onLine && state === 'ok') state = 'offline';
  const t = { ok: 'Synced', saving: 'Saving…', offline: 'Offline — will sync', slow: 'Connecting…', error: 'Sync error', demo: 'Demo mode' }[state];
  el.dataset.s = state; el.title = t; el.querySelector('span').textContent = t;
}
addEventListener('online', () => setSync('ok'));
addEventListener('offline', () => setSync('offline'));

/* ============ ROUTING / MONTH ============ */
function setRoute(r) {
  st.route = ROUTES.includes(r) ? r : 'home';
  $$('.view').forEach(v => { v.hidden = v.dataset.view !== st.route; });
  $$('.rail a[data-route]').forEach(a => {
    if (a.dataset.route === st.route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.dataset.route = st.route;
  renderRoute(true);
  scrollTo({ top: 0 });
}
addEventListener('hashchange', () => { if (st.user) setRoute(location.hash.slice(1)); });

const isCurMonth = d => monthKey(d) === monthKey(new Date());
function changeMonth(n) {
  const next = addMonths(st.view, n);
  if (next > firstOf(new Date())) return;
  st.view = next; st.day = '';
  subscribe(); renderRoute(true);
}
$('#prevM').addEventListener('click', () => changeMonth(-1));
$('#nextM').addEventListener('click', () => changeMonth(1));
$('#monthLabel').addEventListener('click', () => { st.view = firstOf(new Date()); st.day = ''; subscribe(); renderRoute(true); });
$('#avatarBtn').addEventListener('click', () => { location.hash = 'settings'; });

// Swipe left/right to change month (phones & tablets)
let sx = 0, sy = 0, sOk = false;
$('.main').addEventListener('touchstart', e => {
  const t = e.touches[0]; sx = t.clientX; sy = t.clientY;
  sOk = st.route !== 'settings' && !e.target.closest('.hscroll,input,.cal');
}, { passive: true });
$('.main').addEventListener('touchend', e => {
  if (!sOk) return;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) changeMonth(dx < 0 ? 1 : -1);
}, { passive: true });

function renderHeader() {
  $('#monthLabel').textContent = monthLabel(st.view);
  $('#monthLabel').classList.toggle('now', isCurMonth(st.view));
  $('#nextM').disabled = isCurMonth(st.view);
}
function renderRoute(full) {
  if (!st.user) return;
  renderHeader();
  ({ home: renderHome, history: renderHistory, insights: renderInsights, settings: renderSettings })[st.route](full);
  paintIcons($('main'));
}

/* ============ SHARED BITS ============ */
const monthItems = d => { const k = monthKey(d); return st.items.filter(i => i.date.startsWith(k)); };
const byCat = list => {
  const m = {}; list.forEach(i => { m[i.cat] = (m[i.cat] || 0) + i.amt; });
  return CATS.map(c => ({ ...c, v: m[c.k] || 0 })).filter(c => c.v > 0).sort((a, b) => b.v - a.v);
};
const sortItems = list => [...list].sort((a, b) => (b.date.localeCompare(a.date)) || ((b.ts || 0) - (a.ts || 0)));
const catTile = (k, size = '') => `<span class="tile ${size}" style="--c:${CM[k].c}">${icon(k)}</span>`;
const itemRow = i => `
  <button class="item" data-id="${esc(i.id)}">
    ${catTile(i.cat)}
    <span class="item-t"><b>${esc(i.sub || CM[i.cat].n)}</b>
      <small>${esc(CM[i.cat].n)}${i.pay ? ' · ' + esc(i.pay) : ''}${i.note ? ' · ' + esc(i.note) : ''}</small></span>
    <span class="amt">${money(i.amt)}</span>
  </button>`;
const skeleton = n => `<div class="card">${'<div class="sk"></div>'.repeat(n)}</div>`;
const emptyCard = (title, text, btn = true) => `
  <div class="card empty">
    <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="18" y="10" width="84" height="70" rx="8" class="e1"/><rect x="18" y="10" width="16" height="70" rx="6" class="e2"/><path d="M44 30h46M44 44h46M44 58h30" class="e3"/></svg>
    <h3>${title}</h3><p class="muted">${text}</p>
    ${btn ? '<button class="btn primary" data-act="add"><span class="ic-wrap" data-i="plus"></span>Add expense</button>' : ''}
  </div>`;

function donut(cats, total) {
  const r = 48, C = 2 * Math.PI * r; let acc = 0;
  const segs = cats.map(c => {
    const len = c.v / total * C, gap = cats.length > 1 ? 1.6 : 0;
    const s = `<circle r="${r}" cx="60" cy="60" fill="none" stroke="${c.c}" stroke-width="15" stroke-dasharray="${Math.max(len - gap, .3)} ${C}" stroke-dashoffset="${-acc}" transform="rotate(-90 60 60)"><title>${esc(c.n)} ${money(c.v)}</title></circle>`;
    acc += len; return s;
  }).join('');
  return `<svg viewBox="0 0 120 120" role="img" aria-label="Spending by category"><circle r="${r}" cx="60" cy="60" fill="none" class="track" stroke-width="15"/>${segs}</svg>`;
}

/* ============ HOME ============ */
function renderHome() {
  const el = $('#v-home');
  if (!st.loaded) { el.innerHTML = `<div class="hero sk-hero"></div>${skeleton(4)}`; return; }
  const v = st.view, cur = monthItems(v), total = sum(cur), isCur = isCurMonth(v);
  const prevItems = monthItems(addMonths(v, -1));
  const dayNow = new Date().getDate();
  const prevT = isCur ? sum(prevItems.filter(i => +i.date.slice(8) <= dayNow)) : sum(prevItems);
  const pm = monthName(addMonths(v, -1));
  let cmp = '';
  if (prevT > 0 && total > 0) {
    const d = total - prevT, pct = Math.round(Math.abs(d) / prevT * 100), when = isCur ? 'this time in ' + pm : pm;
    cmp = pct < 1 ? `about the same as ${when}`
      : `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${pct}%</span> ${d > 0 ? 'more' : 'less'} than ${when}`;
  }
  const budget = +st.settings.budget || 0;
  let ring = '';
  if (budget > 0) {
    const pct = total / budget, left = budget - total, r = 50, C = 2 * Math.PI * r;
    const daysLeft = daysIn(v) - dayNow + 1;
    const tone = pct >= 1 ? 'over' : pct >= .85 ? 'warn' : 'good';
    ring = `<div class="ring ${tone}">
      <div class="ring-fig"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" class="rt"/><circle cx="60" cy="60" r="${r}" class="rv" stroke-dasharray="${Math.min(pct, 1) * C} ${C}" transform="rotate(-90 60 60)"/></svg>
      <div class="ring-c"><b>${Math.round(pct * 100)}%</b><small>of budget</small></div></div>
      <div class="ring-t"><b>${left >= 0 ? money(left) + ' left' : money(-left) + ' over'}</b>
      <small>of ${money(budget)}${isCur && left > 0 ? ` · about ${money(Math.floor(left / daysLeft))}/day for ${daysLeft} day${daysLeft > 1 ? 's' : ''}` : ''}</small></div></div>`;
  } else {
    ring = `<a class="ring-set" href="#settings"><b>Set a monthly budget</b><small>See how much is left each day</small></a>`;
  }
  const cats = byCat(cur);
  const ribbon = total > 0 ? cats.map(c => `<i style="flex:${c.v};background:${c.c}" title="${esc(c.n)}"></i>`).join('') : '<i class="none"></i>';

  let body;
  if (!cur.length) {
    body = emptyCard(isCur ? 'Nothing logged this month yet' : 'No expenses in ' + monthName(v),
      isCur ? 'Tap “Add expense” after every payment — it takes two taps.' : 'Pick another month, or add one you missed.');
  } else {
    const cb = st.settings.catBudgets || {};
    const legend = cats.map(c => {
      const subs = {}; cur.filter(i => i.cat === c.k).forEach(i => { const s = i.sub || 'Other'; subs[s] = (subs[s] || 0) + i.amt; });
      const subTxt = Object.entries(subs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, x]) => `${esc(s)} ${moneyShort(x)}`).join(' · ');
      const lim = +cb[c.k] || 0, over = lim && c.v > lim;
      const w = lim ? Math.min(c.v / lim, 1) * 100 : c.v / cats[0].v * 100;
      return `<li><button class="lgi" data-cat="${c.k}">
        ${catTile(c.k)}
        <span class="lg-t"><b>${c.n}</b><small>${subTxt}</small>
          <span class="bar ${over ? 'over' : ''}"><i style="width:${w}%;background:${over ? 'var(--bad)' : c.c}"></i></span></span>
        <span class="lg-a"><b>${money(c.v)}</b><small>${lim ? (over ? 'over ' : 'of ') + moneyShort(lim) : Math.round(c.v / total * 100) + '%'}</small></span>
      </button></li>`;
    }).join('');
    const recent = sortItems(cur).slice(0, 6).map(itemRow).join('');
    body = `<div class="home-grid">
      <div class="card"><div class="card-h"><h3>Where it went</h3><a href="#insights">Insights</a></div>
        <div class="split"><div class="donut">${donut(cats, total)}<div class="donut-c"><small>${cats.length} categor${cats.length > 1 ? 'ies' : 'y'}</small><b>${moneyShort(total)}</b></div></div>
        <ul class="legend">${legend}</ul></div></div>
      <div class="card"><div class="card-h"><h3>Recent</h3><a href="#history">See all ${cur.length}</a></div><div class="list">${recent}</div></div>
    </div>`;
  }
  el.innerHTML = `
    <div class="hero">
      <div class="hero-main">
        <div class="eyebrow">Spent in ${monthName(v)}${isCur ? ' so far' : ''}</div>
        <div class="total">${money(total)}</div>
        <div class="hero-meta">${cur.length} expense${cur.length === 1 ? '' : 's'}${cmp ? ' · ' + cmp : ''}</div>
      </div>
      ${ring}
      <div class="ribbon">${ribbon}</div>
    </div>${body}`;
}

/* ============ HISTORY ============ */
function renderHistory(full) {
  const el = $('#v-history');
  if (full || !el.querySelector('#hList')) {
    el.innerHTML = `
      <div class="toolbar">
        <label class="search"><span class="ic-wrap" data-i="search"></span><input id="hq" type="search" placeholder="Search notes, types, amounts" value="${esc(st.q)}" aria-label="Search"></label>
        <div class="chips hscroll" id="hcats">
          <button class="chip" data-f="" aria-pressed="${!st.fcat}">All</button>
          ${CATS.map(c => `<button class="chip" data-f="${c.k}" aria-pressed="${st.fcat === c.k}"><i class="dot" style="background:${c.c}"></i>${c.n}</button>`).join('')}
        </div>
      </div>
      <div id="hList"></div>`;
    $('#hq').addEventListener('input', e => { st.q = e.target.value; renderHistList(); });
  }
  renderHistList();
}
function renderHistList() {
  const box = $('#hList'); if (!box) return;
  if (!st.loaded) { box.innerHTML = skeleton(6); return; }
  const q = st.q.trim().toLowerCase();
  const list = sortItems(monthItems(st.view).filter(i => (!st.fcat || i.cat === st.fcat) &&
    (!q || [i.note, i.sub, CM[i.cat].n, i.pay, String(i.amt)].join(' ').toLowerCase().includes(q))));
  if (!list.length) {
    box.innerHTML = q || st.fcat ? emptyCard('No matches', 'Try a different search or category.', false)
      : emptyCard('No expenses in ' + monthName(st.view), 'Everything you add shows up here, newest first.');
    paintIcons(box); return;
  }
  const groups = {}; list.forEach(i => (groups[i.date] = groups[i.date] || []).push(i));
  box.innerHTML = `<p class="summary"><b>${list.length}</b> expense${list.length > 1 ? 's' : ''} · <b>${money(sum(list))}</b>${st.fcat ? ' in ' + CM[st.fcat].n : ''}</p>` +
    Object.entries(groups).map(([d, arr]) => `
      <div class="day"><div class="day-h"><span>${dayLabel(d)}</span><span>${money(sum(arr))}</span></div>
      <div class="card list">${arr.map(itemRow).join('')}</div></div>`).join('');
}

/* ============ INSIGHTS ============ */
function renderInsights() {
  const el = $('#v-insights');
  if (!st.loaded) { el.innerHTML = skeleton(3) + skeleton(3); return; }
  const v = st.view, cur = monthItems(v), total = sum(cur), isCur = isCurMonth(v);
  const days = isCur ? new Date().getDate() : daysIn(v);
  const big = [...cur].sort((a, b) => b.amt - a.amt)[0];
  const top = byCat(cur)[0];
  const budget = +st.settings.budget || 0;

  // 6-month trend
  const months = [-5, -4, -3, -2, -1, 0].map(n => { const d = addMonths(v, n); return { d, t: sum(monthItems(d)) }; });
  const mx = Math.max(...months.map(m => m.t), budget, 1);
  const withData = months.filter(m => m.t > 0);
  const avg = withData.length ? sum(withData.map(m => ({ amt: m.t }))) / withData.length : 0;
  const h = x => (x / mx * 82).toFixed(2) + '%';
  const trend = `<div class="trend"><div class="plot">
    ${budget ? `<div class="tline budget" style="bottom:${h(budget)}"></div>` : ''}
    ${avg ? `<div class="tline avg" style="bottom:${h(avg)}"></div>` : ''}
    ${months.map((m, i) => `<div class="tcol ${i === 5 ? 'on' : ''}"><small>${m.t ? moneyShort(m.t) : ''}</small><div class="tbar" style="height:${h(m.t)}"></div></div>`).join('')}
    </div><div class="tlabels">${months.map((m, i) => `<span class="${i === 5 ? 'on' : ''}">${monthName(m.d, true)}</span>`).join('')}</div>
    <div class="tkey">${avg ? `<span><i class="k-avg"></i>Average ${money(Math.round(avg))}</span>` : ''}${budget ? `<span><i class="k-bud"></i>Budget ${money(budget)}</span>` : ''}</div></div>`;

  // Calendar heat map
  const perDay = {}; cur.forEach(i => { perDay[i.date] = (perDay[i.date] || 0) + i.amt; });
  const dmax = Math.max(...Object.values(perDay), 1);
  const lead = (new Date(v.getFullYear(), v.getMonth(), 1).getDay() + 6) % 7;
  let cells = '<span class="wd">M</span><span class="wd">T</span><span class="wd">W</span><span class="wd">T</span><span class="wd">F</span><span class="wd">S</span><span class="wd">S</span>' + '<span></span>'.repeat(lead);
  const tdy = today();
  for (let d = 1; d <= daysIn(v); d++) {
    const key = ymd(new Date(v.getFullYear(), v.getMonth(), d)), amt = perDay[key] || 0;
    const lvl = amt ? Math.min(4, Math.ceil(amt / dmax * 4)) : 0;
    cells += `<button class="cd l${lvl} ${key === tdy ? 'td' : ''} ${key === st.day ? 'sel' : ''}" data-day="${key}" ${key > tdy ? 'disabled' : ''} aria-label="${dayLabel(key)} ${amt ? money(amt) : 'no spend'}"><span>${d}</span>${amt ? `<small>${moneyShort(amt)}</small>` : ''}</button>`;
  }
  const dayList = st.day && st.day.startsWith(monthKey(v)) ? sortItems(cur.filter(i => i.date === st.day)) : [];
  const dayBox = st.day ? `<div class="day-detail"><div class="day-h"><span>${dayLabel(st.day)}</span><span>${money(sum(dayList))}</span></div>${dayList.length ? `<div class="list">${dayList.map(itemRow).join('')}</div>` : '<p class="muted">No spend on this day.</p>'}</div>` : '<p class="muted small">Tap a day to see what was spent.</p>';

  // Top sub-categories
  const subs = {}; cur.forEach(i => { const k = i.cat + '|' + (i.sub || 'Other'); subs[k] = (subs[k] || 0) + i.amt; });
  const subArr = Object.entries(subs).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const subMax = subArr[0] ? subArr[0][1] : 1;
  const subHtml = subArr.map(([k, x]) => { const [c, s] = k.split('|'); return `
    <div class="hb"><span class="hb-l">${catTile(c, 'sm')}<span>${esc(s)}</span></span><span class="bar"><i style="width:${x / subMax * 100}%;background:${CM[c].c}"></i></span><b>${money(x)}</b></div>`; }).join('');

  // Paid via
  const pays = {}; cur.forEach(i => { const p = i.pay || 'Other'; pays[p] = (pays[p] || 0) + i.amt; });
  const payCol = { UPI: 'var(--brand)', Cash: 'var(--acc)', Card: '#2f6fed', Other: '#8a8a8a' };
  const payHtml = `<div class="stackbar">${Object.entries(pays).map(([p, x]) => `<i style="flex:${x};background:${payCol[p] || '#888'}"></i>`).join('')}</div>
    <div class="paylg">${Object.entries(pays).sort((a, b) => b[1] - a[1]).map(([p, x]) => `<span><i style="background:${payCol[p] || '#888'}"></i>${esc(p)} <b>${money(x)}</b> <small>${Math.round(x / total * 100)}%</small></span>`).join('')}</div>`;

  el.innerHTML = `
    <div class="stats">
      <div class="stat"><small>Daily average</small><b>${money(Math.round(total / Math.max(days, 1)))}</b><span>over ${days} day${days > 1 ? 's' : ''}</span></div>
      <div class="stat"><small>Biggest expense</small><b>${big ? money(big.amt) : '—'}</b><span>${big ? esc(big.sub || CM[big.cat].n) + ' · ' + dayLabel(big.date) : 'No expenses yet'}</span></div>
      <div class="stat"><small>Top category</small><b>${top ? top.n : '—'}</b><span>${top ? Math.round(top.v / total * 100) + '% of spend' : '—'}</span></div>
      <div class="stat"><small>Expenses logged</small><b>${cur.length}</b><span>in ${monthName(v)}</span></div>
    </div>
    <div class="ins-grid">
      <div class="card"><div class="card-h"><h3>Last 6 months</h3></div>${trend}</div>
      <div class="card cal-card"><div class="card-h"><h3>Daily spend</h3><span class="muted small">${monthName(v)}</span></div><div class="cal">${cells}</div>${dayBox}</div>
      <div class="card"><div class="card-h"><h3>Top spends by type</h3></div>${subHtml || '<p class="muted">No expenses this month.</p>'}</div>
      <div class="card"><div class="card-h"><h3>How you paid</h3></div>${total ? payHtml : '<p class="muted">No expenses this month.</p>'}</div>
    </div>`;
}

/* ============ SETTINGS ============ */
function renderSettings(full) {
  if (!full) return;
  const el = $('#v-settings'), u = st.user, s = st.settings, cb = s.catBudgets || {};
  const theme = document.documentElement.dataset.theme || 'system';
  el.innerHTML = `
    <div class="set-grid">
      <div class="card profile">
        <span class="avatar lg">${$('#avatarBtn').innerHTML}</span>
        <div><b>${esc(u.name || 'You')}</b><small class="muted">${esc(u.email)}</small></div>
        <button class="btn ghost" id="signOut"><span class="ic-wrap" data-i="logout"></span>Sign out</button>
      </div>
      <form class="card" id="budgetForm">
        <div class="card-h"><h3>Budgets</h3></div>
        <label class="field"><span>Monthly budget (₹)</span><input id="bTotal" inputmode="numeric" value="${+s.budget || ''}" placeholder="e.g. 30000"></label>
        <p class="muted small">Optional limits per category — leave blank for no limit.</p>
        <div class="cb-grid">${CATS.map(c => `<label class="cb"><span>${catTile(c.k, 'sm')}${c.k === 'misc' ? 'Misc.' : c.n}</span><input inputmode="numeric" data-cb="${c.k}" value="${+cb[c.k] || ''}" placeholder="—" aria-label="${c.n} budget"></label>`).join('')}</div>
        <button class="btn primary">Save budgets</button>
      </form>
      <div class="card">
        <div class="card-h"><h3>Appearance</h3></div>
        <div class="seg" id="themeSeg">${['system', 'light', 'dark'].map(t => `<button type="button" role="radio" aria-checked="${theme === t}" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Your data</h3></div>
        <div class="btn-col">
          <button class="btn ghost" id="expMonth"><span class="ic-wrap" data-i="download"></span>Export ${monthName(st.view)} (CSV)</button>
          <button class="btn ghost" id="expAll"><span class="ic-wrap" data-i="download"></span>Export everything (CSV)</button>
          ${S.DEMO ? '<button class="btn ghost" id="resetDemo">Reset sample data</button>' : ''}
        </div>
        <p class="muted small">CSV files open in Excel or Google Sheets.</p>
      </div>
      <div class="card">
        <div class="card-h"><h3>Install on your phone</h3></div>
        ${st.install ? '<button class="btn primary" id="installBtn"><span class="ic-wrap" data-i="phone"></span>Install Kharcha</button>'
          : '<p class="muted">Android (Chrome): menu ⋮ → <b>Add to Home screen</b>.<br>iPhone/iPad (Safari): Share → <b>Add to Home Screen</b>.</p>'}
      </div>
    </div>
    <p class="muted small center">Kharcha v1.0 · ${S.DEMO ? 'Demo mode' : 'Synced with your account'}</p>`;

  $('#signOut').onclick = async () => { if (await confirmBox('Sign out?', 'Your expenses stay saved in your account.', 'Sign out')) S.signOut(); };
  $('#budgetForm').onsubmit = e => {
    e.preventDefault();
    const num = v => { const n = Math.round(parseFloat(String(v).replace(/[^\d.]/g, ''))); return n > 0 ? n : 0; };
    const catBudgets = {}; $$('[data-cb]').forEach(i => { const n = num(i.value); if (n) catBudgets[i.dataset.cb] = n; });
    S.saveSettings(st.user.uid, { budget: num($('#bTotal').value), catBudgets }).catch(err => toast('Couldn’t save: ' + err.message));
    toast('Budgets saved');
  };
  $$('#themeSeg button').forEach(b => b.onclick = () => {
    setTheme(b.dataset.t);
    $$('#themeSeg button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
  });
  $('#expMonth').onclick = () => exportCsv(monthItems(st.view), 'kharcha-' + monthKey(st.view) + '.csv');
  $('#expAll').onclick = async () => { try { exportCsv(await S.allExpenses(st.user.uid), 'kharcha-all-' + today() + '.csv'); } catch (e) { toast('Export failed: ' + e.message); } };
  if ($('#resetDemo')) $('#resetDemo').onclick = () => { S.resetDemo(); toast('Sample data reset'); };
  if ($('#installBtn')) $('#installBtn').onclick = async () => { st.install.prompt(); await st.install.userChoice; st.install = null; renderSettings(true); paintIcons($('#v-settings')); };
}

function setTheme(t) {
  const r = document.documentElement;
  if (t === 'system') delete r.dataset.theme; else r.dataset.theme = t;
  try { localStorage.setItem('kh.theme', t); } catch (e) {}
}
function exportCsv(list, name) {
  list = clean(list);
  if (!list.length) return toast('Nothing to export');
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [['Date', 'Category', 'Type', 'Amount (INR)', 'Paid via', 'Note']]
    .concat(sortItems(list).map(i => [i.date, CM[i.cat].n, i.sub || '', i.amt, i.pay || '', i.note || '']));
  const csv = '﻿' + rows.map(r => r.map((v, j) => j === 3 ? v : q(v)).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`Exported ${list.length} expense${list.length > 1 ? 's' : ''}`);
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); st.install = e; if (st.route === 'settings') renderRoute(true); });

/* ============ ADD / EDIT SHEET ============ */
const sheet = $('#sheet'), scrim = $('#scrim');
let lastFocus = null;

function parseAmt(s) {
  s = String(s).replace(/,/g, '').trim();
  if (!s) return NaN;
  if (!/^[\d.+\s]+$/.test(s)) return NaN;
  const parts = s.split('+').map(p => p.trim()).filter(Boolean);
  if (!parts.length || parts.some(p => !/^\d*\.?\d+$|^\d+\.$/.test(p))) return NaN;
  return Math.round(parts.reduce((a, p) => a + parseFloat(p), 0) * 100) / 100;
}

function openSheet(item) {
  lastFocus = document.activeElement;
  st.editId = item ? item.id : null; st.editObj = item || null;
  const sel = item ? { cat: item.cat, sub: item.sub || '', pay: item.pay || 'UPI' } : { ...st.sel };
  st.sel = sel;
  $('#sheetTitle').textContent = item ? 'Edit expense' : 'Add expense';
  $('#fSave').textContent = item ? 'Save changes' : 'Save expense';
  $('#fDel').hidden = !item;
  $('#fAmt').value = item ? String(item.amt) : '';
  $('#fNote').value = item ? item.note || '' : '';
  const defDate = item ? item.date : (isCurMonth(st.view) ? today() : ymd(new Date(st.view.getFullYear(), st.view.getMonth() + 1, 0)));
  $('#fDate').value = defDate; $('#fDate').max = today();
  $('#fErr').textContent = ''; $('#fCalc').textContent = '';
  drawPickers();
  scrim.hidden = false; sheet.hidden = false;
  requestAnimationFrame(() => { scrim.classList.add('open'); sheet.classList.add('open'); });
  document.body.classList.add('locked');
  setTimeout(() => $('#fAmt').focus({ preventScroll: true }), 220);
}
function closeSheet(instant) {
  if (sheet.hidden) return;
  sheet.classList.remove('open'); scrim.classList.remove('open');
  document.body.classList.remove('locked');
  const done = () => { sheet.hidden = true; scrim.hidden = true; };
  instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? done() : setTimeout(done, 260);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
function drawPickers() {
  const s = st.sel;
  $('#fCats').innerHTML = CATS.map(c => `<button type="button" role="radio" class="cat" data-k="${c.k}" aria-checked="${s.cat === c.k}" style="--c:${c.c}">${icon(c.k)}<span>${c.n === 'Miscellaneous' ? 'Misc' : c.n}</span></button>`).join('');
  const subs = CM[s.cat].s;
  $('#subLbl').hidden = !subs.length;
  $('#fSubs').innerHTML = subs.map(x => `<button type="button" role="radio" class="chip" data-s="${esc(x)}" aria-checked="${s.sub === x}">${esc(x)}</button>`).join('');
  $('#fPay').innerHTML = PAYS.map(p => `<button type="button" role="radio" data-p="${p}" aria-checked="${s.pay === p}">${p}</button>`).join('');
  syncDateChips();
}
function syncDateChips() {
  const v = $('#fDate').value, y = ymd(new Date(Date.now() - 864e5));
  $$('#fDates [data-d]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.d === '0' && v === today()) || (b.dataset.d === '1' && v === y))));
}
$('#fCats').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  st.sel.cat = b.dataset.k; st.sel.sub = CM[b.dataset.k].s[0] || '';
  drawPickers();
});
$('#fSubs').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; st.sel.sub = b.dataset.s; drawPickers(); });
$('#fPay').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; st.sel.pay = b.dataset.p; drawPickers(); });
$('#fDates').addEventListener('click', e => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  $('#fDate').value = ymd(new Date(Date.now() - (+b.dataset.d) * 864e5)); syncDateChips();
});
$('#fDate').addEventListener('change', syncDateChips);
$('#fAmt').addEventListener('input', e => {
  const i = e.target, clean = i.value.replace(/[^\d.+,]/g, '');
  if (clean !== i.value) i.value = clean;
  const v = parseAmt(i.value);
  $('#fCalc').textContent = i.value.includes('+') && v > 0 ? '= ' + money(v) : '';
  $('#fErr').textContent = '';
});
$('#sheetClose').addEventListener('click', () => closeSheet());
scrim.addEventListener('click', () => closeSheet());

sheet.addEventListener('submit', e => {
  e.preventDefault();
  const amt = parseAmt($('#fAmt').value);
  if (!(amt > 0)) { $('#fErr').textContent = 'Enter the amount you spent.'; $('#fAmt').focus(); return; }
  if (amt > 1e8) { $('#fErr').textContent = 'That amount looks too large.'; return; }
  const date = $('#fDate').value;
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) { $('#fErr').textContent = 'Pick a date.'; return; }
  const obj = {
    amt, cat: st.sel.cat, sub: st.sel.sub || '', date, pay: st.sel.pay,
    note: $('#fNote').value.trim().slice(0, 120), ts: st.editObj?.ts || Date.now(),
  };
  const id = st.editId || newId(), wasEdit = !!st.editId;
  S.saveExpense(st.user.uid, id, obj).catch(err => toast('Couldn’t save: ' + (err.code === 'permission-denied' ? 'check Firestore rules' : err.message)));
  try { localStorage.setItem('kh.last', JSON.stringify({ cat: obj.cat, sub: obj.sub, pay: obj.pay })); } catch (er) {}
  navigator.vibrate && navigator.vibrate(12);
  closeSheet();
  const where = monthKey(parseD(date)) !== monthKey(st.view) ? ' to ' + monthLabel(parseD(date)) : '';
  toast(`${wasEdit ? 'Updated' : 'Saved'} ${money(amt)} · ${obj.sub || CM[obj.cat].n}${where}`);
});
$('#fDel').addEventListener('click', () => {
  const id = st.editId, obj = st.editObj; if (!id) return;
  const { id: _x, updatedAt, ...rest } = obj;
  S.deleteExpense(st.user.uid, id).catch(err => toast('Couldn’t delete: ' + err.message));
  closeSheet();
  toast(`Deleted ${money(obj.amt)}`, 'Undo', () => S.saveExpense(st.user.uid, id, rest));
});

/* ============ GLOBAL CLICKS & KEYS ============ */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="add"]'); if (a) { openSheet(); return; }
  const it = e.target.closest('.item[data-id]');
  if (it) { const x = st.items.find(i => i.id === it.dataset.id); if (x) openSheet(x); return; }
  const lg = e.target.closest(".lgi[data-cat]");
  if (lg) { st.fcat = lg.dataset.cat; st.q = ''; location.hash = 'history'; return; }
  const f = e.target.closest('#hcats [data-f]');
  if (f) { st.fcat = f.dataset.f; $$('#hcats [data-f]').forEach(b => b.setAttribute('aria-pressed', String(b === f))); renderHistList(); paintIcons($('#hList')); return; }
  const cd = e.target.closest('.cd[data-day]');
  if (cd) { st.day = st.day === cd.dataset.day ? '' : cd.dataset.day; renderRoute(false); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#confirm').hidden) return; closeSheet(); return; }
  if (e.key === 'Tab' && !sheet.hidden) {
    const f = [...sheet.querySelectorAll('button:not([hidden]),input')].filter(x => !x.disabled && x.offsetParent);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if (!typing && st.user && sheet.hidden && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openSheet(); }
    if (e.key === 'ArrowLeft') changeMonth(-1);
    if (e.key === 'ArrowRight') changeMonth(1);
  }
});

/* ============ TOAST & CONFIRM ============ */
let toastT;
function toast(text, actLabel, fn) {
  const t = $('#toast'), b = $('#toastAct');
  $('#toastText').textContent = text;
  b.hidden = !actLabel; b.textContent = actLabel || '';
  b.onclick = () => { fn && fn(); t.hidden = true; };
  t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, actLabel ? 6000 : 3200);
}
function confirmBox(title, text, ok) {
  return new Promise(res => {
    $('#cTitle').textContent = title; $('#cText').textContent = text; $('#cYes').textContent = ok || 'OK';
    $('#confirm').hidden = false; $('#cScrim').hidden = false; $('#cYes').focus();
    const done = v => { $('#confirm').hidden = true; $('#cScrim').hidden = true; res(v); };
    $('#cYes').onclick = () => done(true); $('#cNo').onclick = () => done(false); $('#cScrim').onclick = () => done(false);
  });
}
