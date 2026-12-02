/* FinGest — v1.0
 * Application de gestion de patrimoine (PWA, 100 % locale).
 * Les données restent sur l'appareil (localStorage). Seul l'assistant IA
 * envoie un résumé de tes finances à l'API Claude, avec ta propre clé.
 */
'use strict';

const SDK_URL = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.9.0/+esm';
const KEY = 'fingest.v1';
const VERSION = '2.1';

/* ================= Utilitaires ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const eur = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' });
const eur0 = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const money = (v, dec = true) => (dec ? eur : eur0).format(Math.abs(v) < 0.005 ? 0 : v);
const signed = (v, dec = true) => (v > 0.004 ? '+ ' : v < -0.004 ? '− ' : '') + money(Math.abs(v), dec);
const pct = (v, d = 0) => (v * 100).toFixed(d).replace('.', ',') + ' %';
const round2 = v => Math.round(v * 100) / 100;
const sum = a => a.reduce((s, v) => s + v, 0);
const avg = a => (a.length ? sum(a) / a.length : 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const compact = v => {
  const a = Math.abs(v);
  if (a >= 1000) return (v / 1000).toFixed(a >= 10000 ? 0 : 1).replace('.', ',').replace(',0', '') + ' k';
  return String(Math.round(v));
};
const parseAmount = s => {
  s = String(s || '').replace(/\s|€|EUR/gi, '');
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else s = s.replace(',', '.');
  s = s.replace(/^−/, '-');
  const v = parseFloat(s);
  return isNaN(v) ? NaN : v;
};

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const todayISO = () => iso(new Date());
const ymOf = s => s.slice(0, 7);
const addMonths = (ym, n) => { let [y, m] = ym.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${pad(m)}`; };
const dim = (y, m) => new Date(y, m, 0).getDate();
const endOfMonth = ym => { const [y, m] = ym.split('-').map(Number); return `${ym}-${pad(dim(y, m))}`; };
const monthName = (ym, o = { month: 'long' }) => new Intl.DateTimeFormat('fr-BE', o).format(parseISO(ym + '-01'));
const monthShort = ym => monthName(ym, { month: 'short' }).replace('.', '');
const dayDiff = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const prettyDate = s => {
  const d = dayDiff(s, todayISO());
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return 'Hier';
  return new Intl.DateTimeFormat('fr-BE', { weekday: 'short', day: 'numeric', month: 'short' }).format(parseISO(s));
};
const shortDate = s => new Intl.DateTimeFormat('fr-BE', { day: 'numeric', month: 'short' }).format(parseISO(s));

/* ================= Icônes ================= */
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  cart: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2M9 20.5h.01M17 20.5h.01',
  fork: 'M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-1.7 1.3-2.5 3.6-2.5 6.5V13H17v8',
  car: 'M4 17v-4l2-5h12l2 5v4zM4 13h16M6 17v2M18 17v2M7.5 15h.01M16.5 15h.01',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  play: 'M4 5h16v12H4zM10 9l4 2-4 2zM8 20h8',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  plane: 'M2 12 22 4l-6 18-4-7zM12 15l4-5',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C11 4 7 4 7 6s5 1 5 1zM12 7c1-3 5-3 5-1s-5 1-5 1',
  refund: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
  transfer: 'M4 8h14l-3-3M20 16H6l3 3',
  chart: 'M4 19h16M6 15l4-5 3 3 6-7',
  pie: 'M12 3v9h9A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 9H15z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
  bank: 'M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M12 3l9 5H3z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4L10.7 6a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4L4.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4z',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6',
  up: 'M7 17 17 7M8 7h9v9', down: 'M7 7l10 10M17 8v9H8',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  piggy: 'M5 11a7 6 0 0 1 12-3l3-1-1 4a6 6 0 0 1 0 3l-2 1v3h-3v-2h-4v2H7v-3a6 6 0 0 1-2-4zM15 10h.01',
  send: 'M5 12h13M13 6l6 6-6 6',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  repeat: 'M4 12V9a3 3 0 0 1 3-3h11l-3-3M20 12v3a3 3 0 0 1-3 3H6l3 3',
  wallet: 'M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1zM4 7l11-3v3M16 13h.01',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
};
const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24"><path d="${ICONS[n] || ICONS.dots}"/></svg>`;

/* ================= Référentiels ================= */
const CATS = {
  logement: { label: 'Logement', icon: 'home', color: '#0F3460' },
  courses: { label: 'Courses', icon: 'cart', color: '#2B7BD0' },
  resto: { label: 'Restos & cafés', icon: 'fork', color: '#6FB1EE' },
  transport: { label: 'Transport', icon: 'car', color: '#8BA6C9' },
  shopping: { label: 'Shopping', icon: 'bag', color: '#A7A6E8' },
  abos: { label: 'Abonnements', icon: 'play', color: '#4FB7C9' },
  factures: { label: 'Factures', icon: 'bolt', color: '#E3B76B' },
  sante: { label: 'Santé & sport', icon: 'heart', color: '#7CC8AE' },
  loisirs: { label: 'Loisirs', icon: 'star', color: '#EFA59B' },
  voyage: { label: 'Voyages', icon: 'plane', color: '#B9D4F2' },
  autre: { label: 'Autre', icon: 'dots', color: '#C4CFDD' },
  salaire: { label: 'Salaire', icon: 'briefcase', color: '#1E9C7A', income: true },
  cadeau: { label: 'Cadeau', icon: 'gift', color: '#57B896', income: true },
  rembours: { label: 'Remboursement', icon: 'refund', color: '#8BD0B8', income: true },
  vente: { label: 'Vente', icon: 'tag', color: '#A8DCC9', income: true },
  autre_in: { label: 'Autre rentrée', icon: 'plus', color: '#C9E9DD', income: true },
  epargne: { label: 'Épargne', icon: 'piggy', color: '#2B7BD0', transfer: true },
  invest: { label: 'Investissement', icon: 'trend', color: '#0F3460', transfer: true },
  virement: { label: 'Virement interne', icon: 'transfer', color: '#8299B4', transfer: true },
  marche: { label: 'Marché', icon: 'chart', color: '#3C8FE0', transfer: true },
  ajust: { label: 'Ajustement de solde', icon: 'edit', color: '#8299B4', transfer: true },
};
const EXP_CATS = Object.keys(CATS).filter(k => !CATS[k].income && !CATS[k].transfer);
const INC_CATS = Object.keys(CATS).filter(k => CATS[k].income);
const REC_TYPES = {
  fixed: { label: 'Charge fixe', plural: 'Charges fixes', kind: 'expense' },
  sub: { label: 'Abonnement', plural: 'Abonnements', kind: 'expense' },
  income: { label: 'Rentrée régulière', plural: 'Rentrées régulières', kind: 'income' },
  saving: { label: 'Virement programmé', plural: 'Épargne & virements programmés', kind: 'transfer' },
};
const BANK_STYLE = {
  'Belfius': { mono: 'B', note: 'Connexion directe possible via l\'open banking (PSD2).' },
  'Revolut': { mono: 'R', note: 'Connexion directe possible via l\'open banking (PSD2) ou export CSV.' },
  'Trade Republic': { mono: 'T', note: 'Pas d\'API publique : mise à jour via capture d\'écran (IA) ou saisie.' },
};

/* ================= État ================= */
let S = null;
function load() { try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function save() { MEMO = new Map(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Stockage indisponible'); } }

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function baseAccounts() {
  return [
    { id: 'bel-cur', name: 'Compte courant', bank: 'Belfius', type: 'courant', opening: 0, color: '#0F3460', source: 'manuel' },
    { id: 'bel-sav', name: 'Compte épargne', bank: 'Belfius', type: 'epargne', opening: 0, color: '#2B7BD0', source: 'manuel' },
    { id: 'rev', name: 'Revolut', bank: 'Revolut', type: 'courant', opening: 0, color: '#6FB1EE', source: 'manuel' },
    { id: 'tr', name: 'Portefeuille', bank: 'Trade Republic', type: 'invest', opening: 0, color: '#A9CFF5', source: 'manuel' },
  ];
}

function blankState() {
  return { v: 1, demo: false, startDate: ymOf(todayISO()) + '-01', settings: { name: '', apiKey: '', model: 'claude-opus-5-5' }, accounts: baseAccounts(), recurring: [], transactions: [], skipped: [], chat: [] };
}

function seedDemo() {
  const today = todayISO(), cur = ymOf(today), start = addMonths(cur, -12);
  const st = blankState();
  st.demo = true;
  st.startDate = start + '-01';
  const opening = { 'bel-cur': 1900, 'bel-sav': 6200, 'rev': 240, 'tr': 2300 };
  st.accounts.forEach(a => { a.opening = opening[a.id]; a.source = 'demo'; });
  const s0 = st.startDate;
  st.recurring = [
    { id: 'r-loyer', label: 'Loyer', amount: 750, day: 1, type: 'fixed', cat: 'logement', acc: 'bel-cur', start: s0 },
    { id: 'r-energie', label: 'Énergie (gaz & électricité)', amount: 92, day: 5, type: 'fixed', cat: 'factures', acc: 'bel-cur', start: s0 },
    { id: 'r-assu', label: 'Assurance habitation', amount: 18.5, day: 10, type: 'fixed', cat: 'factures', acc: 'bel-cur', start: s0 },
    { id: 'r-tel', label: 'Téléphone & internet', amount: 39, day: 20, type: 'fixed', cat: 'factures', acc: 'bel-cur', start: s0 },
    { id: 'r-netflix', label: 'Netflix', amount: 13.49, day: 12, type: 'sub', cat: 'abos', acc: 'rev', start: s0 },
    { id: 'r-spotify', label: 'Spotify', amount: 11.99, day: 8, type: 'sub', cat: 'abos', acc: 'rev', start: s0 },
    { id: 'r-icloud', label: 'iCloud+', amount: 2.99, day: 15, type: 'sub', cat: 'abos', acc: 'rev', start: s0 },
    { id: 'r-disney', label: 'Disney+', amount: 9.99, day: 18, type: 'sub', cat: 'abos', acc: 'rev', start: s0 },
    { id: 'r-gym', label: 'Salle de sport', amount: 29.99, day: 3, type: 'sub', cat: 'sante', acc: 'bel-cur', start: s0 },
    { id: 'r-salaire', label: 'Salaire', amount: 2280, day: 25, type: 'income', cat: 'salaire', acc: 'bel-cur', start: s0 },
    { id: 'r-epargne', label: 'Épargne mensuelle', amount: 300, day: 26, type: 'saving', cat: 'epargne', acc: 'bel-cur', to: 'bel-sav', start: s0 },
    { id: 'r-etf', label: "Plan d'épargne ETF", amount: 100, day: 2, type: 'saving', cat: 'invest', acc: 'bel-cur', to: 'tr', start: s0 },
    { id: 'r-revolut', label: 'Alimentation Revolut', amount: 470, day: 1, type: 'saving', cat: 'virement', acc: 'bel-cur', to: 'rev', start: s0 },
  ];
  const R = rng(20261201);
  const pick = a => a[Math.floor(R() * a.length)];
  const between = (a, b) => round2(a + R() * (b - a));
  const tx = (date, amount, label, cat, acc, kind, note) => st.transactions.push({ id: uid(), date, amount: round2(amount), label, cat, acc, kind, demo: true, ...(note ? { note } : {}) });
  for (let i = 0; i <= 12; i++) {
    const ym = addMonths(start, i), [y, m] = ym.split('-').map(Number);
    const full = dim(y, m), maxDay = ym === cur ? +today.slice(8) : full;
    const scale = maxDay / full;
    const add = (n, fn) => { const k = Math.round(n * scale); for (let j = 0; j < k; j++) fn(`${ym}-${pad(1 + Math.floor(R() * maxDay))}`); };
    add(7, d => tx(d, -between(16, 88), pick(['Delhaize', 'Colruyt', 'Carrefour Market', 'Aldi', 'Lidl']), 'courses', R() < .45 ? 'bel-cur' : 'rev', 'expense'));
    add(4, d => tx(d, -between(8, 34), pick(['Exki', 'Le Pain Quotidien', 'Pizzeria Da Mario', 'Sushi Shop', 'Café du coin']), 'resto', 'rev', 'expense'));
    add(2, d => tx(d, -between(46, 68), 'Station essence', 'transport', 'bel-cur', 'expense'));
    add(2, d => tx(d, -between(2.6, 22), pick(['STIB', 'SNCB']), 'transport', 'rev', 'expense'));
    add(1 + Math.floor(R() * 2), d => tx(d, -between(15, 75), pick(['Zara', 'Fnac', 'Amazon', 'IKEA', 'Vinted']), 'shopping', 'rev', 'expense'));
    if (R() < .5) add(1, d => tx(d, -between(8, 48), 'Pharmacie', 'sante', 'bel-cur', 'expense'));
    add(1, d => tx(d, -between(11, 42), pick(['Cinéma', 'Concert', 'Bowling', 'Musée']), 'loisirs', 'rev', 'expense'));
    if (ym !== cur) {
      const base = 2300 + 100 * i;
      tx(endOfMonth(ym), base * between(-0.022, 0.034), 'Évolution du portefeuille', 'marche', 'tr', 'market');
    }
  }
  tx(`${addMonths(cur, -1)}-24`, 100, 'Cadeau de Mamie', 'cadeau', 'bel-cur', 'income', 'Pour les fêtes');
  tx(`${addMonths(cur, -8)}-14`, 50, 'Cadeau de Mamie', 'cadeau', 'bel-cur', 'income', 'Anniversaire');
  tx(`${addMonths(cur, -3)}-09`, 23.4, 'Remboursement mutuelle', 'rembours', 'bel-cur', 'income');
  tx(`${addMonths(cur, -2)}-17`, 35, 'Vente Vinted', 'vente', 'rev', 'income');
  tx(`${addMonths(cur, -5)}-12`, -386, 'Week-end à Lisbonne', 'voyage', 'rev', 'expense');
  tx(`${addMonths(cur, -1)}-29`, -64.9, 'Cadeaux de Noël', 'shopping', 'rev', 'expense');
  applyRecurring(st, today, true);
  return st;
}

// Un compte relié à sa banque reçoit ses vrais mouvements : on n'y crée pas d'écriture prévisionnelle.
const isLinked = (st, id) => !!st.accounts.find(a => a.id === id)?.link;
function postRecurring(st, r, date, demo) {
  const base = { date, label: r.label, cat: r.cat, rid: r.id, ...(demo ? { demo: true } : {}) };
  if (r.type === 'saving') {
    const tid = uid();
    if (!isLinked(st, r.acc)) st.transactions.push({ ...base, id: uid(), tid, amount: -r.amount, acc: r.acc, kind: 'transfer' });
    if (!isLinked(st, r.to)) st.transactions.push({ ...base, id: uid(), tid, amount: r.amount, acc: r.to, kind: 'transfer' });
  } else if (isLinked(st, r.acc)) {
    st.skipped = [...(st.skipped || []), r.id + '|' + date.slice(0, 7)];
  } else {
    const kind = REC_TYPES[r.type].kind;
    st.transactions.push({ ...base, id: uid(), amount: kind === 'income' ? r.amount : -r.amount, acc: r.acc, kind });
  }
}

function applyRecurring(st, until = todayISO(), demo = false) {
  let added = 0;
  const done = new Set(st.transactions.filter(t => t.rid).map(t => t.rid + '|' + t.date.slice(0, 7)));
  const skipped = new Set(st.skipped || []);
  for (const r of st.recurring) {
    if (r.paused) continue;
    const start = r.start || st.startDate;
    let ym = ymOf(start);
    const endYM = ymOf(until);
    while (ym <= endYM) {
      const [y, m] = ym.split('-').map(Number);
      const d = `${ym}-${pad(Math.min(r.day, dim(y, m)))}`;
      const k = r.id + '|' + ym;
      if (d >= start && d <= until && !done.has(k) && !skipped.has(k)) { postRecurring(st, r, d, demo); done.add(k); added++; }
      ym = addMonths(ym, 1);
    }
  }
  return added;
}

/* ================= Calculs ================= */
// Cache des calculs : vidé à chaque enregistrement, il rend chaque écran instantané même avec des milliers de mouvements.
let MEMO = new Map();
const memo = (k, f) => { if (!MEMO.has(k)) MEMO.set(k, f()); return MEMO.get(k); };
const acc = id => S.accounts.find(a => a.id === id);
// Registre trié par date + sommes cumulées : un solde à n'importe quelle date se lit en O(log n).
const ledger = id => memo('L|' + id, () => {
  const list = S.transactions.filter(t => t.acc === id).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const dates = [], cum = []; let c = 0;
  for (const t of list) { c += t.amount; dates.push(t.date); cum.push(c); }
  return { dates, cum };
});
function balance(id, upto) {
  const a = acc(id); if (!a) return 0;
  const { dates, cum } = ledger(id);
  if (!upto) return round2(a.opening + (cum.length ? cum[cum.length - 1] : 0));
  let lo = 0, hi = dates.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (dates[mid] <= upto) lo = mid + 1; else hi = mid; }
  return round2(a.opening + (lo ? cum[lo - 1] : 0));
}
const totalAt = upto => round2(sum(S.accounts.map(a => balance(a.id, upto))));
const byMonth = () => memo('BM', () => { const m = {}; for (const t of S.transactions) (m[t.date.slice(0, 7)] = m[t.date.slice(0, 7)] || []).push(t); return m; });

const monthStats = ym => memo('MS|' + ym, () => monthStatsRaw(ym));
function monthStatsRaw(ym) {
  const s = { income: 0, expense: 0, cats: {}, merchants: {}, inCats: {} };
  for (const t of byMonth()[ym] || []) {
    if (t.kind === 'income') { s.income += t.amount; s.inCats[t.cat] = (s.inCats[t.cat] || 0) + t.amount; }
    else if (t.kind === 'expense') {
      const v = -t.amount; s.expense += v;
      s.cats[t.cat] = (s.cats[t.cat] || 0) + v;
      s.merchants[t.label] = (s.merchants[t.label] || 0) + v;
    }
  }
  s.income = round2(s.income); s.expense = round2(s.expense);
  return s;
}

function nextDate(r, from = todayISO()) {
  let ym = ymOf(from);
  for (let i = 0; i < 3; i++) {
    const [y, m] = ym.split('-').map(Number);
    const d = `${ym}-${pad(Math.min(r.day, dim(y, m)))}`;
    if (d >= from) return d;
    ym = addMonths(ym, 1);
  }
  return from;
}
const recMonthly = type => round2(sum(S.recurring.filter(r => r.type === type && !r.paused).map(r => r.amount)));

const analysis = () => memo('A', analysisRaw);
function analysisRaw() {
  const today = todayISO(), cur = ymOf(today);
  const firstYM = ymOf(S.transactions.reduce((m, t) => (t.date < m ? t.date : m), today));
  let months = [1, 2, 3].map(i => addMonths(cur, -i)).filter(ym => ym >= firstYM);
  if (!months.length) months = [cur];
  const ms = months.map(monthStats);
  const inc = avg(ms.map(m => m.income)) || recMonthly('income');
  const exp = avg(ms.map(m => m.expense)) || (recMonthly('fixed') + recMonthly('sub'));
  const bal = Object.fromEntries(S.accounts.map(a => [a.id, balance(a.id)]));
  const byType = t => sum(S.accounts.filter(a => a.type === t).map(a => Math.max(0, bal[a.id])));
  const total = sum(Object.values(bal));
  const savings = byType('epargne'), invest = byType('invest'), cash = byType('courant');
  const efMonths = exp ? savings / exp : 0;
  const rate = inc ? (inc - exp) / inc : 0;
  const subTotal = recMonthly('sub'), fixedTotal = recMonthly('fixed');
  const plannedSave = sum(S.recurring.filter(r => r.type === 'saving' && !r.paused && acc(r.to) && acc(r.to).type !== 'courant').map(r => r.amount));
  const plannedInvest = sum(S.recurring.filter(r => r.type === 'saving' && !r.paused && acc(r.to) && acc(r.to).type === 'invest').map(r => r.amount));
  const free = inc - exp - plannedSave;
  const catAvg = {};
  ms.forEach(m => Object.entries(m.cats).forEach(([k, v]) => (catAvg[k] = (catAvg[k] || 0) + v / ms.length)));
  const housing = catAvg.logement || 0;

  // Score de santé financière (0-100)
  const score = Math.round(
    clamp(rate / 0.25, 0, 1) * 35 + clamp(efMonths / 6, 0, 1) * 30 +
    clamp((total ? invest / total : 0) / 0.3, 0, 1) * 20 + (inc ? clamp(1 - (subTotal / inc - 0.03) / 0.07, 0, 1) : 1) * 15);

  const recs = [];
  const target = Math.ceil(exp * 3 / 100) * 100;
  if (efMonths < 3) {
    const per = Math.max(50, Math.ceil(Math.max(0, target - savings) / 12 / 10) * 10);
    recs.push({ lvl: 'high', icon: 'shield', tag: 'Priorité', title: 'Renforce ton coussin de sécurité', text: `Ton épargne couvre <b>${efMonths.toFixed(1).replace('.', ',')} mois</b> de dépenses. Vise au moins 3 mois, soit <b>${money(target, false)}</b>. En versant <b>${money(per, false)}/mois</b> sur ton compte épargne Belfius, tu y arrives en un an environ.` });
  } else {
    recs.push({ lvl: 'good', icon: 'shield', tag: 'Solide', title: `Coussin de sécurité : ${efMonths.toFixed(1).replace('.', ',')} mois couverts`, text: `Ton épargne de précaution (${money(savings, false)}) couvre largement les imprévus. Au-delà de 6 mois de dépenses, l'argent supplémentaire travaillera mieux s'il est investi sur le long terme.` });
  }
  if (free > 30) {
    const amount = clamp(Math.floor(free * (efMonths >= 3 ? 0.45 : 0.2) / 10) * 10, 25, 600);
    recs.push({ lvl: 'mid', icon: 'trend', tag: 'Investir', dca: amount, title: `Investis ${money(amount, false)} de plus par mois sur le S&P 500`, text: `Il te reste en moyenne <b>${money(free, false)}/mois</b> après dépenses et virements programmés. Ajoute <b>${money(amount, false)}/mois</b> à ton plan d'épargne Trade Republic sur un ETF S&P 500 capitalisant (ex. iShares Core S&P 500, ISIN IE00B5BMR087) — ou un ETF MSCI World (IE00B4L5Y983) pour être plus diversifié. Horizon conseillé : 8 ans et plus.` });
  }
  const cashTarget = exp * 1.3;
  if (cash > cashTarget + 300) {
    const excess = Math.floor((cash - cashTarget) / 100) * 100;
    recs.push({ lvl: 'mid', icon: 'wallet', tag: 'Optimiser', title: `${money(excess, false)} dorment sur tes comptes courants`, text: `Garde environ <b>${money(cashTarget, false)}</b> (1,3 mois de dépenses) sur tes comptes courants. ${efMonths < 6 ? 'Le surplus peut rejoindre ton compte épargne Belfius, qui rapporte des intérêts.' : 'Le surplus peut être investi progressivement (par exemple en 4 versements mensuels).'}` });
  }
  if (inc && subTotal / inc > 0.025) {
    const biggest = S.recurring.filter(r => r.type === 'sub' && !r.paused).sort((a, b) => b.amount - a.amount).slice(0, 2).map(r => esc(r.label)).join(' et ');
    recs.push({ lvl: subTotal / inc > 0.06 ? 'mid' : 'low', icon: 'play', tag: 'Abonnements', title: `Tes abonnements te coûtent ${money(subTotal * 12, false)} par an`, text: `Soit ${pct(subTotal / inc, 1)} de tes revenus. Les plus chers : ${biggest}. Un abonnement inutilisé depuis un mois mérite d'être mis en pause.` });
  }
  // Dérapages par catégorie
  if (ms.length >= 2) {
    const last = ms[0], prev = ms.slice(1);
    let worst = null;
    for (const [k, v] of Object.entries(last.cats)) {
      if (k === 'logement' || k === 'voyage') continue;
      const ref = avg(prev.map(m => m.cats[k] || 0));
      if (ref > 0 && v - ref > 30 && v / ref > 1.25 && (!worst || v - ref > worst.d)) worst = { k, v, ref, d: v - ref };
    }
    if (worst) recs.push({ lvl: 'mid', icon: CATS[worst.k].icon, tag: 'Dépenses', title: `${CATS[worst.k].label} : +${Math.round((worst.v / worst.ref - 1) * 100)} % en ${monthName(months[0])}`, text: `Tu as dépensé <b>${money(worst.v, false)}</b> contre ${money(worst.ref, false)} en moyenne les mois précédents. Fixe-toi un plafond de ${money(Math.ceil(worst.ref / 10) * 10, false)} ce mois-ci.` });
  }
  if (rate >= 0.2) recs.push({ lvl: 'good', icon: 'piggy', tag: 'Bravo', title: `Taux d'épargne de ${pct(rate)}`, text: 'Tu mets de côté plus de 20 % de tes revenus : c\'est la marque d\'un budget bien tenu. Continue à automatiser tes virements le jour du salaire.' });
  else if (inc && rate < 0.1) recs.push({ lvl: 'high', icon: 'piggy', tag: 'Budget', title: `Taux d'épargne de ${pct(Math.max(rate, 0))}`, text: 'Essaie la règle 50/30/20 : 50 % besoins, 30 % envies, 20 % épargne. Programme un virement automatique le lendemain du salaire.' });
  if (inc && housing / inc > 0.33) recs.push({ lvl: 'low', icon: 'home', tag: 'Logement', title: `Le logement représente ${pct(housing / inc)} de tes revenus`, text: 'Au-delà d\'un tiers, le budget devient vite serré. C\'est un point à garder en tête lors d\'un prochain bail.' });
  recs.push({ lvl: 'low', icon: 'bank', tag: 'Fiscalité belge', title: 'Pense à la fiscalité', text: 'Sur un compte-titres étranger, la TOB (taxe sur les opérations de bourse) et la déclaration du compte à la Banque nationale peuvent te concerner : vérifie ce que Trade Republic prend en charge pour toi. Les intérêts d\'un compte d\'épargne réglementé sont en partie exonérés.' });
  const order = { high: 0, mid: 1, low: 2, good: 3 };
  recs.sort((a, b) => order[a.lvl] - order[b.lvl]);
  return { months, inc, exp, rate, total, savings, invest, cash, efMonths, subTotal, fixedTotal, plannedSave, plannedInvest, free, score, recs, catAvg, bal };
}

/* ================= Graphiques ================= */
function annular(cx, cy, R, r, a0, a1) {
  const p = (rad, a) => `${(cx + rad * Math.sin(a)).toFixed(2)},${(cy - rad * Math.cos(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z`;
}
const DONUTS = {};
function donut(id, segs, centerLabel) {
  segs = segs.filter(s => s.value > 0.004);
  const tot = sum(segs.map(s => s.value));
  DONUTS[id] = { segs, tot, centerLabel };
  const size = 240, cx = 120, R = 112, r = 70, gap = segs.length > 1 ? 0.045 : 0;
  let a = 0;
  const paths = segs.map((s, i) => {
    const f = s.value / tot, a0 = a + gap / 2, a1 = a + f * Math.PI * 2 - gap / 2;
    a += f * Math.PI * 2;
    const mid = (a0 + a1) / 2;
    const end = segs.length === 1 ? a0 + Math.PI * 2 - 0.0001 : Math.max(a1, a0 + 0.002);
    return `<path class="slice" data-donut="${id}" data-i="${i}" d="${annular(cx, cx, R, r, a0, end)}" fill="${s.color}" style="--dx:${(Math.sin(mid) * 7).toFixed(1)}px;--dy:${(-Math.cos(mid) * 7).toFixed(1)}px"/>`;
  }).join('');
  const empty = !segs.length ? `<circle cx="${cx}" cy="${cx}" r="${(R + r) / 2}" fill="none" stroke="var(--sky-50)" stroke-width="${R - r}"/>` : '';
  return `<div class="donut" id="donut-${id}"><svg viewBox="0 0 ${size} ${size}">${empty}${paths}</svg>
    <div class="donut-center"><div class="v num">${money(tot, false)}</div><div class="l">${esc(centerLabel)}</div></div></div>`;
}
function selectSlice(id, i) {
  const d = DONUTS[id], el = $('#donut-' + id); if (!d || !el) return;
  const cur = el.dataset.on;
  const on = cur === String(i) ? null : i;
  el.dataset.on = on ?? '';
  el.classList.toggle('has-on', on !== null);
  $$('.slice', el).forEach(p => p.classList.toggle('on', p.dataset.i === String(on)));
  $$(`[data-legend="${id}"]`).forEach(r => r.classList.toggle('on', r.dataset.i === String(on)));
  const c = $('.donut-center', el);
  if (on === null) c.innerHTML = `<div class="v num">${money(d.tot, false)}</div><div class="l">${esc(d.centerLabel)}</div>`;
  else { const s = d.segs[on]; c.innerHTML = `<div class="v num">${money(s.value, false)}</div><div class="l">${esc(s.label)} · ${pct(s.value / d.tot)}</div>`; }
}

function smoothPath(pts) {
  const n = pts.length; if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}
const niceStep = r => { const p = 10 ** Math.floor(Math.log10(r)); const f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
let gid = 0;

function lineChart(el, { labels, tipLabels, series, height = 220, zero = false, axis = true, mini = false }) {
  if (!el) return;
  const W = Math.max(260, el.clientWidth || 340), H = height;
  const pl = axis ? 40 : 4, pr = mini ? 4 : 12, pt = mini ? 8 : 14, pb = axis ? 26 : 6;
  const vis = series.filter(s => !s.hidden);
  const all = vis.flatMap(s => s.values);
  if (!all.length) { el.innerHTML = '<div class="empty">Aucune donnée</div>'; return; }
  let min = Math.min(...all), max = Math.max(...all);
  if (zero) min = Math.min(0, min);
  else { const sp = (max - min) || Math.abs(max) || 1; min -= sp * 0.15; max += sp * 0.1; }
  if (max === min) max = min + 1;
  const step = niceStep((max - min) / 4);
  const y0 = Math.floor(min / step) * step, y1 = Math.ceil(max / step) * step;
  const n = labels.length;
  const X = i => pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1));
  const Y = v => pt + (H - pt - pb) * (1 - (v - y0) / (y1 - y0));
  let g = '';
  if (axis) {
    g += '<g class="grid">';
    for (let v = y0; v <= y1 + step / 2; v += step) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${pl - 8}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${compact(v)}</text>`;
    g += '</g>';
    const every = Math.ceil(n / 6);
    labels.forEach((l, i) => { if ((n - 1 - i) % every === 0) g += `<text x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`; });
  }
  let defs = '', body = '';
  vis.forEach(s => {
    const pts = s.values.map((v, i) => [X(i), Y(v)]);
    const d = smoothPath(pts);
    if (s.area) {
      const id = 'g' + (++gid);
      defs += `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity="${s.areaOpacity ?? .22}"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient>`;
      body += `<path d="${d} L${pts[n - 1][0].toFixed(1)},${H - pb} L${pts[0][0].toFixed(1)},${H - pb} Z" fill="url(#${id})"/>`;
    }
    body += `<path class="line draw" d="${d}" stroke="${s.color}" style="--len:4000;stroke-width:${s.width || 2.4}px;${s.dash ? 'stroke-dasharray:5 5;animation:none' : ''}"/>`;
  });
  const cursor = `<g class="cursor"><line class="cl" y1="${pt}" y2="${H - pb}" stroke="var(--ink-2)" stroke-opacity=".25" stroke-dasharray="3 3"/>${vis.map(s => `<circle r="4.5" fill="#fff" stroke="${s.color}" stroke-width="2.5"/>`).join('')}</g>`;
  el.innerHTML = `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${g}${body}${mini ? '' : cursor}<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg>${mini ? '' : '<div class="tip"></div>'}`;
  if (mini) return;
  const svg = $('svg', el), tip = $('.tip', el), cl = $('.cl', el), dots = $$('.cursor circle', el);
  let hideT;
  const show = e => {
    clearTimeout(hideT);
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const i = clamp(Math.round((px - pl) / (W - pl - pr) * (n - 1)), 0, n - 1);
    const x = X(i);
    cl.setAttribute('x1', x); cl.setAttribute('x2', x);
    vis.forEach((s, k) => { dots[k].setAttribute('cx', x); dots[k].setAttribute('cy', Y(s.values[i])); });
    tip.innerHTML = `<b>${esc((tipLabels || labels)[i])}</b><br>` + vis.map(s => `<span class="d" style="background:${s.color}"></span>${esc(s.name)} · <b>${money(s.values[i], false)}</b>`).join('<br>');
    el.classList.add('scrub');
    const tw = tip.offsetWidth, sx = x * (r.width / W);
    tip.style.left = clamp(sx - tw / 2, 0, r.width - tw) + 'px';
    tip.style.top = '-8px';
    tip.style.transform = 'translateY(-100%)';
  };
  const hide = () => { hideT = setTimeout(() => el.classList.remove('scrub'), 1400); };
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerup', hide);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
}

function barChart(el, { labels, groups, height = 190 }) {
  if (!el) return;
  const W = Math.max(260, el.clientWidth || 340), H = height, pl = 40, pr = 8, pt = 12, pb = 26;
  const max = Math.max(1, ...groups.flatMap(g => g.values));
  const step = niceStep(max / 4), y1 = Math.ceil(max / step) * step;
  const Y = v => pt + (H - pt - pb) * (1 - v / y1);
  const n = labels.length, slot = (W - pl - pr) / n, bw = Math.min(14, slot / (groups.length + 1.4));
  let s = '<g class="grid">';
  for (let v = 0; v <= y1 + step / 2; v += step) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${pl - 8}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end">${compact(v)}</text>`;
  s += '</g>';
  labels.forEach((l, i) => {
    const cx = pl + slot * i + slot / 2;
    groups.forEach((g, k) => {
      const v = g.values[i] || 0, x = cx - (groups.length * bw + (groups.length - 1) * 3) / 2 + k * (bw + 3);
      const h = Math.max(0, H - pb - Y(v));
      s += `<rect class="bar-r" x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, bw / 2)}" fill="${g.color}" style="animation-delay:${i * 40}ms"><title>${esc(g.name)} ${esc(l)} : ${money(v, false)}</title></rect>`;
    });
    s += `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`;
  });
  el.innerHTML = `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
}

function ring(score) {
  const r = 56, c = 2 * Math.PI * r, col = score >= 70 ? 'var(--pos)' : score >= 45 ? 'var(--sky-600)' : 'var(--warn)';
  return `<div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="${r}" fill="none" stroke="var(--sky-50)" stroke-width="12"/>
  <circle class="ring-p" cx="66" cy="66" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" data-off="${(c * (1 - score / 100)).toFixed(1)}" transform="rotate(-90 66 66)"/></svg>
  <div class="c"><b>${score}</b><span class="muted" style="font-size:11px;font-weight:700">/ 100</span></div></div>`;
}

/* ================= Rendu : composants ================= */
const bankBadge = a => `<div class="badge bank" style="background:${a.color}">${BANK_STYLE[a.bank]?.mono || esc(a.bank[0])}</div>`;
const catBadge = (k, cls = '') => { const c = CATS[k] || CATS.autre; return `<div class="badge ${cls}" style="background:${c.color}22;color:${c.color === '#C4CFDD' ? 'var(--ink-2)' : c.color}">${ico(c.icon)}</div>`; };
const shortAcc = a => (a ? (a.bank === 'Belfius' ? 'Belfius ' + a.name.replace('Compte ', '') : a.bank) : '');
// Vue « tous comptes » : un virement interne n'apparaît qu'une fois (côté sortie).
const outTids = () => memo('OT', () => new Set(S.transactions.filter(t => t.tid && t.amount < 0).map(t => t.tid)));
const mergeTransfers = list => { const o = outTids(); return list.filter(t => !(t.tid && t.amount > 0 && o.has(t.tid))); };
function txRow(t, merged = true) {
  const a = acc(t.acc), c = CATS[t.cat] || CATS.autre;
  const pair = merged && t.tid ? S.transactions.find(x => x.tid === t.tid && x.id !== t.id) : null;
  if (pair) {
    return `<button class="item" data-act="editTx" data-id="${t.id}">${catBadge(t.cat)}<div class="grow"><div class="t ellip">${esc(t.label)}</div><div class="s ellip">${esc(shortAcc(a))} → ${esc(shortAcc(acc(pair.acc)))}</div></div><div class="a ink2">${money(Math.abs(t.amount))}</div></button>`;
  }
  const cls = t.amount > 0 ? 'pos' : '';
  const sub = [c.label, a ? `${a.bank}${a.bank === a.name ? '' : ' · ' + a.name}` : ''].filter(Boolean).join(' · ');
  return `<button class="item" data-act="editTx" data-id="${t.id}">${catBadge(t.cat)}<div class="grow"><div class="t ellip">${esc(t.label)}</div><div class="s ellip">${esc(sub)}${t.rid ? ' · ' + ico('repeat', 'sm').replace('class="ico sm"', 'class="ico sm" style="display:inline;width:12px;height:12px;vertical-align:-2px"') : ''}</div></div><div class="a ${cls}">${signed(t.amount)}</div></button>`;
}
const accLabel = a => `${a.bank} — ${a.name}`;

/* ================= Pages ================= */
const ROUTES = {
  home: { title: 'Patrimoine', icon: 'pie' },
  budget: { title: 'Budget du mois', icon: 'wallet' },
  evolution: { title: 'Évolution', icon: 'chart' },
  mouvements: { title: 'Mouvements', icon: 'transfer' },
  depenses: { title: 'Où va mon argent', icon: 'cart' },
  abonnements: { title: 'Abonnements & charges', icon: 'calendar' },
  conseils: { title: 'Conseils', icon: 'bulb' },
  ia: { title: 'FinGest IA', icon: 'sparkle' },
  comptes: { title: 'Comptes & connexions', icon: 'bank' },
  reglages: { title: 'Réglages', icon: 'gear' },
};
const UI = { evoRange: 12, evoHidden: {}, depMonth: null, mvFilter: 'all', mvAcc: 'all', mvQuery: '', calSel: null, sim: { amount: 100, years: 15, rate: 7 } };

function pageHome() {
  const today = todayISO(), cur = ymOf(today);
  const total = totalAt();
  const ago = iso(new Date(Date.now() - 30 * 86400000));
  const prev = totalAt(ago);
  const d = total - prev, dp = prev ? d / prev : 0;
  const hello = S.settings.name ? `Bonjour ${esc(S.settings.name)}` : 'Bonjour';
  const segs = S.accounts.map(a => ({ label: `${a.bank} · ${a.name}`, value: Math.max(0, balance(a.id)), color: a.color }));
  const st = monthStats(cur), pst = monthStats(addMonths(cur, -1));
  const upcoming = S.recurring.filter(r => !r.paused).map(r => ({ r, d: nextDate(r, today) })).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 4);
  const A = analysis();
  const tip = A.recs[0];
  const last = mergeTransfers(S.transactions.filter(t => t.kind !== 'market')).sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 5);
  const inOut = st.income + st.expense;
  return `
  <div class="hero">
    <div class="row between"><span class="eyebrow">${hello} · Patrimoine total</span>${linkedAccounts().length ? `<button class="chip sync-chip" data-act="syncNow">${ico('repeat', 'sm')}<span>${bankCfg().lastSync ? since(bankCfg().lastSync) : 'Synchroniser'}</span></button>` : S.demo ? '<span class="chip warn">Démo</span>' : ''}</div>
    <div class="big num" data-count="${total}">${money(total)}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip ${d >= 0 ? 'pos' : 'neg'}">${ico(d >= 0 ? 'up' : 'down', 'sm')} ${signed(d, false)} · ${pct(Math.abs(dp), 1)}</span><span class="muted" style="font-size:12.5px">sur 30 jours</span></div>
    <div class="chart spark" data-chart="spark"></div>
  </div>
  ${linkedAccounts().filter(a => a.link.expired || (a.link.valid_until && dayDiff(todayISO(), a.link.valid_until.slice(0, 10)) <= 7)).slice(0, 1).map(a => `<button class="rec high" style="display:block;width:100%;text-align:left;margin-top:12px" data-act="bankPicker"><div class="tag">Accès bancaire</div><h4>${a.link.expired ? `Reconnecte ${esc(a.link.bank)}` : `L'accès à ${esc(a.link.bank)} expire bientôt`}</h4><p>Touche ici pour renouveler ton accord (quelques secondes avec ${/belfius/i.test(a.link.bank) ? 'Belfius Mobile ou itsme' : 'ton app bancaire'}).</p></button>`).join('')}
  ${linkedAccounts().filter(a => !a.link.expired && a.link.error).slice(0, 1).map(a => `<a class="rec mid" style="display:block;margin-top:12px" href="#comptes"><div class="tag">Synchronisation</div><h4>${esc(a.link.bank)} : synchro incomplète</h4><p>${esc(a.link.error)}</p></a>`).join('')}
  ${todayCard()}
  ${(() => { const D = daily(); const hot = Object.entries(S.budgets || {}).filter(([c, b]) => (D.catSpent[c] || 0) / b >= 0.9).slice(0, 2); return hot.map(([c, b]) => `<a class="rec ${(D.catSpent[c] || 0) > b ? 'high' : 'mid'}" style="display:block;margin-top:10px" href="#budget"><div class="tag">Budget ${esc(CATS[c].label)}</div><h4>${(D.catSpent[c] || 0) > b ? `Dépassé de ${money((D.catSpent[c] || 0) - b, false)}` : `${pct((D.catSpent[c] || 0) / b)} utilisé`}</h4><p>${money(D.catSpent[c] || 0, false)} sur ${money(b, false)} ce mois-ci.</p></a>`).join(''); })()}

  <div class="section-title"><h2>Répartition</h2><a class="link" href="#comptes">Gérer</a></div>
  <div class="card">
    ${donut('home', segs, 'sur 4 comptes')}
    <div class="legend">${S.accounts.map((a, i) => { const b = balance(a.id); return `<button class="legend-row" data-act="slice" data-donut="home" data-legend="home" data-i="${segs.filter(s => s.value > 0.004).indexOf(segs[i])}">
      <span class="dot" style="background:${a.color}"></span><div class="grow" style="text-align:left"><div style="font-weight:700;font-size:14px">${esc(a.name)}</div><div class="muted" style="font-size:12px">${esc(a.bank)}</div></div>
      <div style="text-align:right"><div class="num" style="font-weight:800">${money(b)}</div><div class="muted num" style="font-size:12px">${total > 0 ? pct(Math.max(0, b) / total) : '—'}</div></div></button>`; }).join('')}</div>
  </div>

  <div class="section-title"><h2 style="text-transform:capitalize">${monthName(cur)}</h2><a class="link" href="#depenses">Détails</a></div>
  <div class="card">
    <div class="grid2">
      <div><div class="eyebrow">Rentrées</div><div class="serif num pos" style="font-size:24px">${signed(st.income, false)}</div><div class="muted" style="font-size:12px">${monthShort(addMonths(cur, -1))} : ${money(pst.income, false)}</div></div>
      <div><div class="eyebrow">Dépenses</div><div class="serif num" style="font-size:24px">${money(st.expense, false)}</div><div class="muted" style="font-size:12px">${monthShort(addMonths(cur, -1))} : ${money(pst.expense, false)}</div></div>
    </div>
    <div class="flow"><i style="width:${inOut ? st.income / inOut * 100 : 50}%;background:var(--pos)"></i><i style="width:${inOut ? st.expense / inOut * 100 : 50}%;background:var(--sky-300)"></i></div>
    <div class="row between" style="font-size:13px"><span class="muted">Reste du mois</span><b class="num ${st.income - st.expense >= 0 ? 'pos' : 'neg'}">${signed(st.income - st.expense)}</b></div>
  </div>

  <div class="section-title"><h2>Prochains débits</h2><a class="link" href="#abonnements">Tout voir</a></div>
  <div class="card" style="padding:6px 16px">${upcoming.length ? '<div class="list">' + upcoming.map(({ r, d }) => {
    const n = dayDiff(today, d), inc = r.type === 'income';
    return `<button class="item" data-act="editRec" data-id="${r.id}">${catBadge(r.cat, inc ? 'in' : '')}<div class="grow"><div class="t ellip">${esc(r.label)}</div><div class="s">${n === 0 ? "Aujourd'hui" : n === 1 ? 'Demain' : `Dans ${n} jours`} · ${shortDate(d)}</div></div><div class="a ${inc ? 'pos' : ''}">${inc ? '+ ' : ''}${money(r.amount)}</div></button>`;
  }).join('') + '</div>' : `<div class="empty">Ajoute ton loyer, tes abonnements…<br><button class="btn sm" style="margin-top:10px" data-act="addRec">${ico('plus', 'sm')} Ajouter</button></div>`}</div>

  ${tip ? `<div class="section-title"><h2>Conseil du moment</h2><a class="link" href="#conseils">Tous</a></div>
  <div class="rec ${tip.lvl}"><div class="tag">${esc(tip.tag)}</div><h4>${tip.title}</h4><p>${tip.text}</p></div>` : ''}

  <div class="ai-card" style="margin-top:12px">
    <div class="row" style="gap:10px">${ico('sparkle', 'lg')}<b class="serif" style="font-size:19px;font-weight:500">FinGest IA</b></div>
    <p>Pose une question sur ton argent : « Combien puis-je investir ce mois-ci ? »</p>
    <button class="btn sm" data-act="askPreset" data-q="Fais-moi une analyse complète de mon mois et dis-moi concrètement quoi faire de mon argent.">Analyser mon mois</button>
  </div>

  <div class="section-title"><h2>Derniers mouvements</h2><a class="link" href="#mouvements">Tout voir</a></div>
  <div class="card" style="padding:6px 16px">${last.length ? '<div class="list">' + last.map(t => txRow(t)).join('') + '</div>' : '<div class="empty">Aucun mouvement. Appuie sur + pour en ajouter un.</div>'}</div>`;
}
function mountHome() {
  const cur = ymOf(todayISO());
  const months = Array.from({ length: 13 }, (_, i) => addMonths(cur, i - 12));
  const vals = months.map((ym, i) => totalAt(i === 12 ? todayISO() : endOfMonth(ym)));
  lineChart($('[data-chart="spark"]'), { labels: months.map(monthShort), series: [{ name: 'Total', color: '#2B7BD0', values: vals, area: true, areaOpacity: .28 }], height: 70, axis: false, mini: true });
  countUp($('[data-count]'));
}

function evoData(n) {
  const today = todayISO(), cur = ymOf(today);
  const months = Array.from({ length: n + 1 }, (_, i) => addMonths(cur, i - n));
  const dates = months.map((ym, i) => (i === n ? today : endOfMonth(ym)));
  return { months, dates };
}
function pageEvolution() {
  const { dates } = evoData(UI.evoRange);
  const t0 = totalAt(dates[0]), t1 = totalAt();
  return `
  <div class="page-intro"><h1>Évolution</h1><p>L'argent sur chacun de tes comptes, mois après mois.</p></div>
  <div class="seg" style="margin-bottom:12px">${[3, 6, 12].map(n => `<button class="${UI.evoRange === n ? 'on' : ''}" data-act="evoRange" data-n="${n}">${n === 12 ? '1 an' : n + ' mois'}</button>`).join('')}</div>
  <div class="card">
    <div class="row between"><div><div class="eyebrow">Patrimoine total</div><div class="serif num" style="font-size:30px;letter-spacing:-.02em">${money(t1, false)}</div></div>
    <span class="chip ${t1 >= t0 ? 'pos' : 'neg'}">${signed(t1 - t0, false)}</span></div>
    <div class="chart" data-chart="total" style="margin-top:12px"></div>
  </div>
  <div class="card">
    <div class="eyebrow">Par compte</div>
    <div class="chart" data-chart="accounts" style="margin-top:12px"></div>
    <div class="toggles">${S.accounts.map(a => `<button class="toggle ${UI.evoHidden[a.id] ? 'off' : ''}" data-act="evoToggle" data-id="${a.id}"><span class="dot" style="background:${a.color}"></span>${esc(a.bank === 'Belfius' ? a.name.replace('Compte ', '') : a.bank)}</button>`).join('')}</div>
  </div>
  <div class="section-title"><h2>Variation sur la période</h2></div>
  <div class="card" style="padding:6px 16px"><div class="list">${S.accounts.map(a => {
    const b0 = balance(a.id, dates[0]), b1 = balance(a.id), dv = b1 - b0;
    return `<div class="item">${bankBadge(a)}<div class="grow"><div class="t">${esc(a.name)}</div><div class="s">${esc(a.bank)} · ${money(b0, false)} → ${money(b1, false)}</div></div><div class="a ${dv >= 0 ? 'pos' : 'neg'}">${signed(dv, false)}</div></div>`;
  }).join('')}</div></div>`;
}
function mountEvolution() {
  const { months, dates } = evoData(UI.evoRange);
  const labels = months.map(monthShort), tips = dates.map((d, i) => (i === dates.length - 1 ? "Aujourd'hui" : monthName(months[i], { month: 'long', year: 'numeric' })));
  lineChart($('[data-chart="total"]'), { labels, tipLabels: tips, series: [{ name: 'Total', color: '#1A5FA8', values: dates.map(d => totalAt(d)), area: true, width: 2.8 }], height: 200 });
  lineChart($('[data-chart="accounts"]'), { labels, tipLabels: tips, zero: true, height: 230, series: S.accounts.map(a => ({ name: a.bank === 'Belfius' ? a.name : a.bank, color: a.color === '#A9CFF5' ? '#7DB7EE' : a.color, values: dates.map(d => balance(a.id, d)), hidden: UI.evoHidden[a.id], width: a.type === 'invest' ? 2.4 : 2.4, dash: false })) });
}

function pageMouvements() {
  let list = S.transactions.filter(t => t.kind !== 'market' || UI.mvFilter === 'transfer');
  if (UI.mvFilter === 'income') list = list.filter(t => t.kind === 'income');
  if (UI.mvFilter === 'expense') list = list.filter(t => t.kind === 'expense');
  if (UI.mvFilter === 'transfer') list = list.filter(t => ['transfer', 'market', 'adjust'].includes(t.kind));
  if (UI.mvAcc !== 'all') list = list.filter(t => t.acc === UI.mvAcc);
  else list = mergeTransfers(list);
  const q = UI.mvQuery.trim().toLowerCase();
  if (q) list = list.filter(t => (t.label + ' ' + (CATS[t.cat]?.label || '') + ' ' + (t.note || '')).toLowerCase().includes(q));
  list.sort((a, b) => b.date.localeCompare(a.date));
  const shown = list.slice(0, 250);
  const groups = [];
  shown.forEach(t => { const g = groups[groups.length - 1]; if (g && g.d === t.date) g.items.push(t); else groups.push({ d: t.date, items: [t] }); });
  const tin = sum(list.filter(t => t.kind === 'income').map(t => t.amount)), tout = sum(list.filter(t => t.kind === 'expense').map(t => -t.amount));
  return `
  <div class="page-intro"><h1>Mouvements</h1><p>Toutes tes entrées et sorties, sur tous tes comptes.</p></div>
  <label class="search">${ico('search')}<input id="mv-q" placeholder="Rechercher (ex. Mamie, Delhaize…)" value="${esc(UI.mvQuery)}"></label>
  <div class="seg" style="margin-top:12px">${[['all', 'Tout'], ['income', 'Entrées'], ['expense', 'Sorties'], ['transfer', 'Virements']].map(([v, l]) => `<button class="${UI.mvFilter === v ? 'on' : ''}" data-act="mvFilter" data-v="${v}">${l}</button>`).join('')}</div>
  <div class="chips" style="margin-top:10px"><button class="pill ${UI.mvAcc === 'all' ? 'on' : ''}" data-act="mvAcc" data-v="all">Tous les comptes</button>${S.accounts.map(a => `<button class="pill ${UI.mvAcc === a.id ? 'on' : ''}" data-act="mvAcc" data-v="${a.id}"><span class="dot" style="background:${a.color}"></span>${esc(a.bank === 'Belfius' ? 'Belfius ' + a.name.replace('Compte ', '') : a.bank)}</button>`).join('')}</div>
  <div class="grid2" style="margin-top:12px"><div class="stat"><div class="k">Entrées</div><div class="v pos num">${signed(tin, false)}</div></div><div class="stat"><div class="k">Sorties</div><div class="v num">${money(tout, false)}</div></div></div>
  ${groups.length ? groups.map(g => `<div class="day-head">${prettyDate(g.d)}</div><div class="card" style="padding:2px 16px"><div class="list">${g.items.map(t => txRow(t, UI.mvAcc === 'all')).join('')}</div></div>`).join('') : `<div class="card" style="margin-top:14px"><div class="empty"><div class="badge">${ico('search')}</div>Aucun mouvement trouvé.</div></div>`}
  ${list.length > shown.length ? `<p class="disclaimer" style="text-align:center">${list.length - shown.length} mouvements plus anciens — affine ta recherche.</p>` : ''}`;
}

function pageDepenses() {
  const cur = ymOf(todayISO());
  if (!UI.depMonth) UI.depMonth = dayDiff(cur + '-01', todayISO()) < 7 ? addMonths(cur, -1) : cur;
  const ym = UI.depMonth, st = monthStats(ym);
  const cats = Object.entries(st.cats).sort((a, b) => b[1] - a[1]);
  const prev3 = [1, 2, 3].map(i => monthStats(addMonths(ym, -i)));
  const merchants = Object.entries(st.merchants).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const segs = cats.map(([k, v]) => ({ label: CATS[k]?.label || k, value: v, color: CATS[k]?.color || '#C4CFDD' }));
  const daysIn = ym === cur ? +todayISO().slice(8) : dim(...ym.split('-').map(Number));
  return `
  <div class="page-intro"><h1>Où va mon argent</h1><p>Tes dépenses par catégorie, hors virements entre tes comptes.</p></div>
  <div class="month-nav"><button data-act="depMonth" data-n="-1">${ico('left')}</button><b>${monthName(ym, { month: 'long', year: 'numeric' })}</b><button data-act="depMonth" data-n="1" ${ym >= cur ? 'disabled' : ''}>${ico('right')}</button></div>
  <div class="card" style="margin-top:12px">
    ${donut('dep', segs, 'dépensés')}
    <div class="grid3" style="margin-top:12px;text-align:center">
      <div><div class="eyebrow">Par jour</div><div class="serif num" style="font-size:18px">${money(st.expense / Math.max(1, daysIn), false)}</div></div>
      <div><div class="eyebrow">Rentrées</div><div class="serif num pos" style="font-size:18px">${money(st.income, false)}</div></div>
      <div><div class="eyebrow">Épargné</div><div class="serif num" style="font-size:18px">${st.income ? pct(Math.max(0, (st.income - st.expense) / st.income)) : '—'}</div></div>
    </div>
  </div>
  <div class="section-title"><h2>Par catégorie</h2></div>
  <div class="card" style="padding:8px 16px">${cats.length ? cats.map(([k, v], i) => {
    const ref = avg(prev3.map(m => m.cats[k] || 0)), delta = ref ? v / ref - 1 : 0;
    return `<button class="item" data-act="slice" data-donut="dep" data-legend="dep" data-i="${i}" style="display:block">
      <div class="row">${catBadge(k)}<div class="grow"><div class="row between"><span class="t">${esc(CATS[k]?.label || k)}</span><span class="a">${money(v)}</span></div>
      <div class="row between s"><span>${pct(v / st.expense)} du total</span>${ref ? `<span class="${delta > 0.15 ? 'neg' : delta < -0.1 ? 'pos' : ''}">${delta >= 0 ? '+' : ''}${Math.round(delta * 100)} % vs moy.</span>` : ''}</div>
      <div class="bar" style="margin-top:6px"><i style="width:${v / cats[0][1] * 100}%;background:${CATS[k]?.color}"></i></div></div></div></button>`;
  }).join('') : '<div class="empty">Aucune dépense ce mois-ci.</div>'}</div>
  <div class="section-title"><h2>Rentrées vs dépenses</h2></div>
  <div class="card"><div class="chart" data-chart="bars"></div>
    <div class="toggles"><span class="toggle"><span class="dot" style="background:var(--pos)"></span>Rentrées</span><span class="toggle"><span class="dot" style="background:#93C3F1"></span>Dépenses</span></div></div>
  ${merchants.length ? `<div class="section-title"><h2>Top enseignes</h2></div>
  <div class="card" style="padding:6px 16px"><div class="list">${merchants.map(([m, v], i) => `<div class="item"><div class="badge serif" style="font-size:16px;font-weight:600">${i + 1}</div><div class="grow"><div class="t ellip">${esc(m)}</div></div><div class="a">${money(v)}</div></div>`).join('')}</div></div>` : ''}`;
}
function mountDepenses() {
  const ym = UI.depMonth;
  const months = Array.from({ length: 6 }, (_, i) => addMonths(ym, i - 5));
  const st = months.map(monthStats);
  barChart($('[data-chart="bars"]'), { labels: months.map(monthShort), groups: [{ name: 'Rentrées', color: '#1E9C7A', values: st.map(s => s.income) }, { name: 'Dépenses', color: '#93C3F1', values: st.map(s => s.expense) }] });
}

function pageAbonnements() {
  const today = todayISO(), cur = ymOf(today), [y, m] = cur.split('-').map(Number);
  const subs = recMonthly('sub'), fixed = recMonthly('fixed'), inc = recMonthly('income');
  const days = {};
  S.recurring.filter(r => !r.paused).forEach(r => { const d = Math.min(r.day, dim(y, m)); (days[d] = days[d] || []).push(r); });
  const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  let cal = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<div class="h">${d}</div>`).join('') + '<div></div>'.repeat(firstDow);
  for (let d = 1; d <= dim(y, m); d++) {
    const items = days[d] || [];
    const cls = [items.length ? 'has' : '', items.some(r => r.type === 'income') ? 'inc' : '', d === +today.slice(8) ? 'today' : '', UI.calSel === d ? 'sel' : ''].join(' ');
    cal += `<button class="d ${cls}" data-act="calSel" data-d="${d}">${d}</button>`;
  }
  const selItems = UI.calSel ? days[UI.calSel] || [] : null;
  const section = type => {
    const items = S.recurring.filter(r => r.type === type).sort((a, b) => nextDate(a).localeCompare(nextDate(b)));
    if (!items.length) return '';
    return `<div class="section-title"><h2>${REC_TYPES[type].plural}</h2><span class="muted num" style="font-size:13px;font-weight:700">${money(sum(items.filter(r => !r.paused).map(r => r.amount)))}/mois</span></div>
    <div class="card" style="padding:4px 16px"><div class="list">${items.map(r => {
      const nd = nextDate(r), n = dayDiff(today, nd), a = acc(r.acc), to = r.to ? acc(r.to) : null;
      return `<button class="item" data-act="editRec" data-id="${r.id}" style="${r.paused ? 'opacity:.5' : ''}">${catBadge(r.cat, type === 'income' ? 'in' : '')}<div class="grow"><div class="t ellip">${esc(r.label)}</div>
      <div class="s ellip">${r.paused ? 'En pause' : `Le ${r.day} de chaque mois · ${n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : 'dans ' + n + ' j'}`} · ${esc(a ? a.bank : '')}${to ? ' → ' + esc(to.bank === 'Belfius' ? to.name : to.bank) : ''}</div></div>
      <div style="text-align:right"><div class="a ${type === 'income' ? 'pos' : ''}">${type === 'income' ? '+ ' : ''}${money(r.amount)}</div>${type === 'sub' ? `<div class="s num">${money(r.amount * 12, false)}/an</div>` : ''}</div></button>`;
    }).join('')}</div></div>`;
  };
  return `
  <div class="page-intro"><h1>Abonnements & charges</h1><p>Ce qui part (et arrive) automatiquement chaque mois.</p></div>
  <div class="grid2">
    <div class="stat"><div class="k">Abonnements</div><div class="v num">${money(subs)}</div><div class="muted" style="font-size:12px">${money(subs * 12, false)} par an</div></div>
    <div class="stat"><div class="k">Charges fixes</div><div class="v num">${money(fixed)}</div><div class="muted" style="font-size:12px">${inc ? pct((fixed + subs) / inc) + ' des revenus' : 'par mois'}</div></div>
  </div>
  <div class="section-title"><h2 style="text-transform:capitalize">${monthName(cur, { month: 'long', year: 'numeric' })}</h2></div>
  <div class="card"><div class="cal">${cal}</div>
  ${selItems ? `<div style="margin-top:12px;border-top:1px solid var(--line);padding-top:8px">${selItems.length ? selItems.map(r => `<div class="row between" style="padding:6px 2px;font-size:14px"><span><b>${esc(r.label)}</b> <span class="muted">· ${REC_TYPES[r.type].label}</span></span><b class="num ${r.type === 'income' ? 'pos' : ''}">${r.type === 'income' ? '+ ' : ''}${money(r.amount)}</b></div>`).join('') : `<div class="muted" style="font-size:13px;padding:6px 2px">Rien de prévu le ${UI.calSel}.</div>`}</div>` : '<div class="muted" style="font-size:12.5px;margin-top:10px">Touche un jour pour voir ce qui est débité.</div>'}
  </div>
  <button class="btn primary block" style="margin-top:14px" data-act="addRec">${ico('plus')} Ajouter un abonnement ou une charge</button>
  ${section('fixed')}${section('sub')}${section('income')}${section('saving')}
  ${!S.recurring.length ? `<div class="card" style="margin-top:14px"><div class="empty"><div class="badge">${ico('calendar')}</div>Commence par ton loyer : montant et jour du mois.</div></div>` : ''}`;
}

function pageConseils() {
  const A = analysis();
  const sim = UI.sim;
  return `
  <div class="page-intro"><h1>Conseils</h1><p>Basés sur tes ${A.months.length} derniers mois et tes soldes actuels.</p></div>
  <div class="card"><div class="row" style="gap:16px;align-items:center">${ring(A.score)}
    <div class="kpi-row"><div class="eyebrow">Santé financière</div>
      <div class="r"><span class="ink2">Taux d'épargne</span><b>${pct(Math.max(0, A.rate))}</b></div>
      <div class="r"><span class="ink2">Coussin de sécurité</span><b>${A.efMonths.toFixed(1).replace('.', ',')} mois</b></div>
      <div class="r"><span class="ink2">Part investie</span><b>${A.total > 0 ? pct(A.invest / A.total) : '—'}</b></div>
      <div class="r"><span class="ink2">Reste à allouer</span><b>${money(A.free, false)}/m</b></div></div></div></div>
  <div class="section-title"><h2>Mes recommandations</h2></div>
  ${A.recs.map(r => `<div class="rec ${r.lvl}"><div class="row between"><span class="tag">${esc(r.tag)}</span><span class="muted">${ico(r.icon, 'sm')}</span></div><h4 style="margin-top:4px">${r.title}</h4><p>${r.text}</p>${r.dca ? `<button class="btn sm" style="margin-top:10px" data-act="simSet" data-v="${r.dca}">${ico('trend', 'sm')} Simuler ${money(r.dca, false)}/mois</button>` : ''}</div>`).join('')}
  <div class="section-title" id="sim"><h2>Simulateur d'investissement</h2></div>
  <div class="card">
    <div class="row between"><span class="ink2" style="font-weight:700">Versement mensuel</span><b class="serif num" style="font-size:20px" id="sim-a">${money(sim.amount, false)}</b></div>
    <input type="range" min="10" max="600" step="10" value="${sim.amount}" data-sim="amount">
    <div class="row between" style="margin-top:8px"><span class="ink2" style="font-weight:700">Durée</span><b class="num" id="sim-y">${sim.years} ans</b></div>
    <input type="range" min="1" max="40" step="1" value="${sim.years}" data-sim="years">
    <div class="row between" style="margin-top:8px"><span class="ink2" style="font-weight:700">Rendement annuel moyen</span><b class="num" id="sim-r">${sim.rate} %</b></div>
    <input type="range" min="2" max="10" step="0.5" value="${sim.rate}" data-sim="rate">
    <div class="grid3" style="margin-top:14px;text-align:center" id="sim-out"></div>
    <div class="chart" data-chart="sim" style="margin-top:12px"></div>
  </div>
  <div class="ai-card" style="margin-top:14px"><div class="row" style="gap:10px">${ico('sparkle', 'lg')}<b class="serif" style="font-size:19px;font-weight:500">Aller plus loin avec l'IA</b></div>
    <p>Un plan d'investissement personnalisé à partir de tes vrais chiffres.</p>
    <button class="btn sm" data-act="askPreset" data-q="Propose-moi un plan d'investissement concret pour les 12 prochains mois (montants, supports, ordre de priorité) à partir de mes données.">Me proposer un plan</button></div>
  <p class="disclaimer">Les conseils de FinGest sont pédagogiques et générés automatiquement à partir de tes données ; ils ne constituent pas un conseil en investissement réglementé. Les marchés comportent un risque de perte en capital et les performances passées ne préjugent pas des performances futures.</p>`;
}
function mountConseils() {
  setTimeout(() => $$('.ring-p').forEach(c => c.setAttribute('stroke-dashoffset', c.dataset.off)), 60);
  renderSim();
}
function renderSim() {
  const { amount, years, rate } = UI.sim;
  const labels = [], inv = [], val = [];
  let v = 0;
  for (let y = 0; y <= years; y++) {
    if (y > 0) for (let mth = 0; mth < 12; mth++) v = v * (1 + rate / 100 / 12) + amount;
    labels.push(y === 0 ? 'Auj.' : y + ' a'); inv.push(amount * 12 * y); val.push(round2(v));
  }
  const out = $('#sim-out');
  if (out) out.innerHTML = `<div><div class="eyebrow">Versé</div><div class="serif num" style="font-size:18px">${money(inv[years], false)}</div></div><div><div class="eyebrow">Gains</div><div class="serif num pos" style="font-size:18px">${signed(val[years] - inv[years], false)}</div></div><div><div class="eyebrow">Capital</div><div class="serif num" style="font-size:18px;color:var(--sky-700)">${money(val[years], false)}</div></div>`;
  lineChart($('[data-chart="sim"]'), { labels, tipLabels: labels.map((l, i) => (i === 0 ? "Aujourd'hui" : `Dans ${i} an${i > 1 ? 's' : ''}`)), zero: true, height: 190, series: [{ name: 'Capital estimé', color: '#2B7BD0', values: val, area: true }, { name: 'Total versé', color: '#8299B4', values: inv, width: 1.8 }] });
}

function pageIA() {
  const has = !!S.settings.apiKey;
  const suggestions = ['Analyse mes dépenses du mois dernier', 'Combien puis-je investir chaque mois ?', 'Quels abonnements puis-je réduire ?', 'Comment atteindre 10 000 € d\'épargne ?', 'Ma grand-mère m\'a donné 100 €, j\'en fais quoi ?'];
  return `
  <div class="page-intro"><h1>FinGest IA</h1><p>Ton assistant financier. Il connaît tes comptes, tes dépenses et tes abonnements.</p></div>
  ${!has ? `<div class="card"><div class="row" style="gap:12px;align-items:flex-start"><div class="badge">${ico('sparkle')}</div><div class="grow"><b>Active l'assistant</b><p class="ink2" style="margin:4px 0 12px;font-size:14px">Colle ta clé API Anthropic dans les réglages. Elle reste sur ton iPhone.</p><a class="btn sm primary" href="#reglages">Ouvrir les réglages</a></div></div></div>` : ''}
  <div class="chat" id="chat" style="margin-top:14px">${S.chat.length ? S.chat.map(m => `<div class="msg ${m.role}">${m.role === 'assistant' ? md(m.content) : esc(m.content)}</div>`).join('') : `<div class="msg assistant"><p>Bonjour ! Je suis <b>FinGest IA</b>. Je peux analyser tes dépenses, te dire combien investir, comment atteindre un objectif d'épargne… Que veux-tu savoir ?</p></div>`}</div>
  <div class="chips" style="margin:6px 0 10px">${suggestions.map(q => `<button class="pill" data-act="askPreset" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  ${S.chat.length ? `<button class="btn ghost sm" data-act="clearChat" style="margin:0 auto;display:flex">${ico('trash', 'sm')} Effacer la conversation</button>` : ''}
  <div style="height:70px"></div>
  <div class="composer"><div class="in"><textarea id="ai-in" rows="1" placeholder="Pose ta question…"></textarea><button data-act="sendAI" id="ai-send" aria-label="Envoyer">${ico('send')}</button></div></div>`;
}
function mountIA() {
  const ta = $('#ai-in');
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); ACT.sendAI(); } });
  if (UI.pendingQ) { const q = UI.pendingQ; UI.pendingQ = null; ta.value = q; ACT.sendAI(); }
  else if (S.chat.length) scrollBottom();
}

function pageComptes() {
  return `
  <div class="page-intro"><h1>Comptes & connexions</h1><p>Tes 4 comptes, leurs soldes et leur synchronisation.</p></div>
  ${syncCard()}
  ${S.accounts.map(a => {
    const L = a.link;
    const st = L ? (L.expired ? '<span class="status" style="background:var(--neg-bg);color:var(--neg)">Accès expiré</span>' : `<span class="status ok">Relié à ${esc(L.bank)}${L.lastSync ? ' · ' + since(L.lastSync) : ''}</span>`)
      : a.source === 'demo' ? '<span class="status demo">Données démo</span>' : a.source === 'csv' ? '<span class="status ok">Import CSV</span>' : a.source === 'ia' ? '<span class="status ok">Capture IA</span>' : '<span class="status">Saisie manuelle</span>';
    return `<div class="card"><div class="row">${bankBadge(a)}<div class="grow"><div style="font-weight:800">${esc(a.name)}</div><div class="muted" style="font-size:13px">${esc(a.bank)}${L?.iban ? ' · ' + esc(L.iban.slice(-4).padStart(8, '•')) : a.syncedAt ? ' · mis à jour le ' + shortDate(a.syncedAt) : ''}</div></div><div class="serif num" style="font-size:20px">${money(balance(a.id))}</div></div>
    <div class="row between" style="margin-top:12px">${st}</div>
    ${L?.error ? `<p class="neg" style="font-size:12.5px;margin:8px 2px 0">${esc(L.error)}</p>` : ''}
    <div class="chips" style="margin-top:12px;flex-wrap:wrap">${L
      ? `${L.expired ? `<button class="pill on" data-act="bankPicker">${ico('link', 'sm')} Reconnecter</button>` : ''}<button class="pill" data-act="diagnose" data-id="${a.id}">${ico('search', 'sm')} Diagnostic</button><button class="pill" data-act="unlink" data-id="${a.id}">${ico('close', 'sm')} Déconnecter</button>`
      : `<button class="pill" data-act="editAcc" data-id="${a.id}">${ico('edit', 'sm')} Solde</button>${a.bank !== 'Trade Republic' ? `<button class="pill" data-act="importCSV" data-id="${a.id}">${ico('upload', 'sm')} Importer un CSV</button>` : ''}<button class="pill" data-act="scan" data-id="${a.id}">${ico('camera', 'sm')} Capture (IA)</button>`}</div>
    ${L ? '' : `<p class="muted" style="font-size:12.5px;margin:10px 2px 0">${BANK_STYLE[a.bank]?.note || ''}</p>`}</div>`;
  }).join('')}`;
}
function syncCard() {
  const c = bankCfg(), ready = c.url && c.token, n = linkedAccounts().length;
  return `<div class="ai-card" style="margin-bottom:12px">
    <div class="row" style="gap:10px">${ico('link', 'lg')}<b class="serif" style="font-size:19px;font-weight:500">Synchronisation bancaire</b></div>
    <p>${!ready ? "Relie Belfius et Revolut pour que tes soldes et mouvements arrivent tout seuls, via l'open banking (lecture seule, sans jamais partager tes identifiants)."
      : n ? `${n} compte${n > 1 ? 's' : ''} relié${n > 1 ? 's' : ''} · dernière synchro ${c.lastSync ? since(c.lastSync) : 'jamais'}. Synchro automatique à l'ouverture, jusqu'à 4 fois par jour.`
      : 'Serveur prêt. Connecte maintenant ta première banque.'}</p>
    <div class="row" style="gap:8px;flex-wrap:wrap">${!ready ? `<button class="btn sm" data-act="syncSetup">Configurer</button>`
      : `<button class="btn sm" data-act="bankPicker">${ico('plus', 'sm')} Connecter une banque</button>${n ? `<button class="btn sm" data-act="syncNow">${ico('repeat', 'sm')} Synchroniser</button>` : ''}<button class="btn sm" data-act="syncSetup">${ico('gear', 'sm')}</button>`}</div>
  </div>`;
}

function pageReglages() {
  const s = S.settings;
  return `
  <div class="page-intro"><h1>Réglages</h1><p>Personnalise FinGest et gère tes données.</p></div>
  <div class="card">
    <div class="eyebrow">Profil</div>
    <label class="field"><span>Prénom</span><input id="set-name" value="${esc(s.name)}" placeholder="Ton prénom" autocomplete="given-name"></label>
  </div>
  <div class="card">
    <div class="row" style="gap:10px">${ico('sparkle')}<div class="eyebrow">Intelligence artificielle</div></div>
    <label class="field"><span>Clé API Anthropic</span><input id="set-key" type="password" value="${esc(s.apiKey)}" placeholder="sk-ant-…" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <label class="field"><span>Modèle</span><select id="set-model">
      ${[['claude-opus-5-5', 'Claude Opus 5.5 — le plus fin (recommandé)'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5 — plus rapide'], ['claude-haiku-5-5', 'Claude Haiku 5.5 — le plus économique']].map(([v, l]) => `<option value="${v}" ${s.model === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <p class="note" style="margin-top:12px">Crée ta clé sur <b>console.anthropic.com</b> → API Keys, et fixe une limite de dépense mensuelle. La clé est stockée uniquement sur cet appareil. Quand tu utilises l'IA, un résumé de tes finances est envoyé à Claude pour te répondre.</p>
    <button class="btn primary block" style="margin-top:14px" data-act="saveSettings">Enregistrer</button>
  </div>
  <div class="card">
    <div class="eyebrow">Données</div>
    <p class="ink2" style="font-size:14px;margin:8px 0 12px">${S.demo ? 'Tu utilises actuellement des <b>données de démonstration</b>. Quand tu es prêt, repars de zéro avec tes vrais chiffres.' : 'Tes données sont enregistrées sur cet iPhone. Pense à faire une sauvegarde de temps en temps.'}</p>
    <div style="display:grid;gap:10px">
      ${S.demo ? `<button class="btn primary block" data-act="startReal">${ico('wallet')} Commencer avec mes vraies données</button>` : ''}
      <button class="btn block" data-act="exportData">${ico('download')} Exporter une sauvegarde</button>
      <button class="btn block" data-act="importData">${ico('upload')} Restaurer une sauvegarde</button>
      <button class="btn block" data-act="loadDemo">${ico('repeat')} Recharger la démo</button>
      <button class="btn danger block" data-act="wipe">${ico('trash')} Tout effacer</button>
    </div>
  </div>
  <p class="disclaimer" style="text-align:center">FinGest ${VERSION} · Données stockées localement · Aucun compte requis</p>`;
}

const PAGES = { home: [pageHome, mountHome], budget: [pageBudget], evolution: [pageEvolution, mountEvolution], mouvements: [pageMouvements], depenses: [pageDepenses, mountDepenses], abonnements: [pageAbonnements], conseils: [pageConseils, mountConseils], ia: [pageIA, mountIA], comptes: [pageComptes], reglages: [pageReglages] };

/* ================= Routeur ================= */
const route = () => { const r = location.hash.slice(1); return PAGES[r] ? r : 'home'; };
function render(keepScroll) {
  const r = route(), y = scrollY;
  $('#brand').innerHTML = r === 'home'
    ? `<div class="brand-mark">${logoSVG(22)}</div><div class="brand-title">Fin<em>Gest</em></div>`
    : `<div class="brand-mark">${ico(ROUTES[r].icon)}</div><div class="brand-title">${ROUTES[r].title}</div>`;
  document.body.classList.toggle('no-fab', r === 'ia' || r === 'reglages');
  const v = $('#view');
  v.innerHTML = `<div class="view">${PAGES[r][0]()}</div>`;
  if (keepScroll) { scrollTo(0, y); $('.view', v).style.animation = 'none'; } else scrollTo(0, 0);
  // La barre de saisie du chat doit rester fixée en bas : on la sort de la vue animée.
  $$('body > .composer').forEach(c => c.remove());
  const comp = $('.composer', v); if (comp) document.body.appendChild(comp);
  requestAnimationFrame(() => PAGES[r][1]?.());
  renderDrawer();
}
function logoSVG(s) {
  return `<svg width="${s}" height="${s}" viewBox="0 0 48 48"><path d="${annular(24, 24, 20, 10, 0.08, 2.4)}" fill="#2B7BD0"/><path d="${annular(24, 24, 20, 10, 2.52, 4.4)}" fill="#0F3460"/><path d="${annular(24, 24, 20, 10, 4.52, 6.2)}" fill="#93C3F1"/></svg>`;
}
function renderDrawer() {
  const r = route();
  $('#drawer').innerHTML = `<div class="drawer-head"><div class="brand"><div class="brand-mark">${logoSVG(22)}</div><div class="brand-title">Fin<em>Gest</em></div></div><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
  <nav>${Object.entries(ROUTES).map(([k, v], i) => `<a class="nav-item ${k === r ? 'on' : ''}" href="#${k}" style="animation-delay:${60 + i * 35}ms">${ico(v.icon)}${v.title}</a>`).join('')}</nav>
  <div class="drawer-foot"><div class="row between"><span>Patrimoine</span><b class="num" style="color:var(--ink)">${money(totalAt(), false)}</b></div><div style="margin-top:6px">FinGest ${VERSION}${S.demo ? ' · mode démo' : ''}</div></div>`;
}
addEventListener('hashchange', () => { closeAll(); render(); });
let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { const r = route(); PAGES[r][1] && r !== 'ia' && PAGES[r][1](); }, 200); });

/* ================= UI : tiroir, feuille, toast ================= */
function openDrawer() { renderDrawer(); $('#scrim').classList.add('on'); $('#drawer').classList.add('on'); }
function closeAll() { $('#scrim').classList.remove('on'); $('#drawer').classList.remove('on'); $('#sheet').classList.remove('on'); document.body.style.overflow = ''; }
function openSheet(html, mount) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="grab"></div>${html}`;
  sh.scrollTop = 0;
  $('#drawer').classList.remove('on');
  $('#scrim').classList.add('on'); sh.classList.add('on');
  document.body.style.overflow = 'hidden';
  mount && mount(sh);
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
function countUp(el) {
  if (!el) return;
  const target = +el.dataset.count, t0 = performance.now(), dur = 900;
  const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = money(target * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// Glisser la feuille vers le bas pour fermer
(() => {
  let y0 = null, dy = 0;
  const sh = () => $('#sheet');
  document.addEventListener('touchstart', e => { const s = sh(); if (s.classList.contains('on') && e.target.closest('.grab, .sheet-head')) { y0 = e.touches[0].clientY; s.style.transition = 'none'; } }, { passive: true });
  document.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh().style.transform = `translateY(${dy}px)`; }, { passive: true });
  document.addEventListener('touchend', () => { if (y0 === null) return; const s = sh(); s.style.transition = ''; s.style.transform = ''; if (dy > 90) closeAll(); y0 = null; dy = 0; });
})();

/* ================= Formulaires ================= */
const accOptions = (sel, filter) => S.accounts.filter(filter || (() => true)).map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(accLabel(a))}</option>`).join('');
const PRESETS = {
  income: [['Cadeau de Mamie', 'cadeau', 'gift'], ['Remboursement', 'rembours', 'refund'], ['Vente Vinted', 'vente', 'tag'], ['Salaire', 'salaire', 'briefcase']],
  expense: [['Courses', 'courses', 'cart'], ['Café', 'resto', 'fork'], ['Restaurant', 'resto', 'fork'], ['Essence', 'transport', 'car'], ['Shopping', 'shopping', 'bag']],
};
let F = null; // formulaire en cours

function txForm(t) {
  F = t ? { id: t.id, kind: t.kind === 'transfer' ? 'transfer' : t.amount > 0 ? 'income' : 'expense', amount: String(Math.abs(t.amount)).replace('.', ','), label: t.label, cat: t.cat, acc: t.acc, to: null, date: t.date, note: t.note || '', tid: t.tid, rid: t.rid }
    : { kind: 'expense', amount: '', label: '', cat: 'courses', acc: 'bel-cur', to: 'bel-sav', date: todayISO(), note: '' };
  if (t && t.tid) { const pair = S.transactions.filter(x => x.tid === t.tid); F.acc = pair.find(x => x.amount < 0)?.acc || t.acc; F.to = pair.find(x => x.amount > 0)?.acc || 'bel-sav'; }
  drawTxForm();
}
function readTxForm() {
  const g = id => $('#' + id);
  if (!g('f-amount')) return;
  F.amount = g('f-amount').value; F.label = g('f-label').value; F.date = g('f-date').value || todayISO(); F.note = g('f-note').value;
  F.acc = g('f-acc').value; if (g('f-to')) F.to = g('f-to').value;
}
function drawTxForm() {
  const k = F.kind;
  const cats = k === 'income' ? INC_CATS : k === 'expense' ? EXP_CATS : ['epargne', 'invest', 'virement'];
  if (!cats.includes(F.cat)) F.cat = cats[0];
  const isMarket = F.id && S.transactions.find(t => t.id === F.id)?.kind === 'market';
  openSheet(`
    <div class="sheet-head"><h3>${F.id ? 'Modifier' : 'Nouveau mouvement'}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    ${isMarket ? '' : `<div class="seg type">${[['expense', 'Dépense'], ['income', 'Rentrée'], ['transfer', 'Virement']].map(([v, l]) => `<button class="${k === v ? 'on' : ''}" data-act="txKind" data-v="${v}">${l}</button>`).join('')}</div>`}
    <div class="amount-wrap ${k}"><input id="f-amount" inputmode="decimal" placeholder="0" value="${esc(F.amount)}" autocomplete="off"><span>€</span></div>
    ${!F.id && PRESETS[k] ? `<div class="chips">${PRESETS[k].map(([l, c, i]) => `<button class="pill" data-act="txPreset" data-l="${esc(l)}" data-c="${c}">${ico(i, 'sm')}${esc(l)}</button>`).join('')}</div>` : ''}
    <label class="field"><span>Libellé</span><input id="f-label" value="${esc(F.label)}" placeholder="${k === 'income' ? 'ex. Cadeau de Mamie' : k === 'expense' ? 'ex. Delhaize' : 'ex. Épargne du mois'}"></label>
    <div class="field"><span>Catégorie</span><div class="cat-grid">${cats.map(c => `<button class="cat ${F.cat === c ? 'on' : ''}" data-act="txCat" data-v="${c}">${catBadge(c)}<span class="ellip" style="max-width:100%">${CATS[c].label.split(' ')[0]}</span></button>`).join('')}</div></div>
    ${k === 'transfer'
      ? `<div class="row2"><label class="field"><span>Depuis</span><select id="f-acc">${accOptions(F.acc)}</select></label><label class="field"><span>Vers</span><select id="f-to">${accOptions(F.to)}</select></label></div>`
      : `<label class="field"><span>Compte</span><select id="f-acc">${accOptions(F.acc)}</select></label>`}
    <div class="row2"><label class="field"><span>Date</span><input type="date" id="f-date" value="${F.date}" max="${todayISO()}"></label><label class="field"><span>Note</span><input id="f-note" value="${esc(F.note)}" placeholder="Optionnel"></label></div>
    <button class="btn primary block" style="margin-top:18px" data-act="saveTx">${F.id ? 'Enregistrer' : k === 'income' ? 'Ajouter la rentrée' : k === 'expense' ? 'Ajouter la dépense' : 'Ajouter le virement'}</button>
    ${F.id ? `<button class="btn danger block" style="margin-top:10px" data-act="delTx">${ico('trash')} Supprimer</button>` : ''}
  `, sh => { if (!F.id) setTimeout(() => $('#f-amount', sh)?.focus(), 380); });
}
function saveTx() {
  readTxForm();
  const v = parseAmount(F.amount);
  if (!(v > 0)) return toast('Indique un montant');
  if (F.kind === 'transfer' && F.acc === F.to) return toast('Choisis deux comptes différents');
  const label = F.label.trim() || (CATS[F.cat]?.label ?? 'Mouvement');
  const old = F.id ? S.transactions.find(t => t.id === F.id) : null;
  if (old && old.kind === 'market') { old.amount = round2(old.amount < 0 ? -v : v); old.label = label; old.date = F.date; old.note = F.note; }
  else {
    if (old) S.transactions = S.transactions.filter(t => t.id !== old.id && (!old.tid || t.tid !== old.tid));
    const keep = old ? Object.fromEntries(['rid', 'ext', 'src'].filter(k => old[k]).map(k => [k, old[k]])) : {};
    const base = { date: F.date, label, cat: F.cat, ...(F.note ? { note: F.note } : {}), ...keep };
    if (F.kind === 'transfer') {
      const tid = uid();
      S.transactions.push({ ...base, id: uid(), tid, amount: -round2(v), acc: F.acc, kind: 'transfer' }, { ...base, ext: undefined, id: uid(), tid, amount: round2(v), acc: F.to, kind: 'transfer' });
    } else S.transactions.push({ ...base, id: old?.id || uid(), amount: F.kind === 'income' ? round2(v) : -round2(v), acc: F.acc, kind: F.kind });
  }
  // FinGest apprend : si tu changes la catégorie d'un mouvement, les mouvements du même commerçant suivent.
  let learned = 0;
  if (old && old.cat !== F.cat && F.kind !== 'transfer' && normLabel(label)) {
    S.rules = { ...(S.rules || {}), [normLabel(label)]: F.cat };
    S.transactions.forEach(t => { if (t.id !== old.id && t.kind === F.kind && t.cat !== F.cat && normLabel(t.label) === normLabel(label)) { t.cat = F.cat; learned++; } });
  }
  save(); closeAll(); render(true);
  toast(learned ? `Catégorie appliquée à ${learned + 1} mouvements « ${label} »` : F.id ? 'Mouvement modifié' : F.kind === 'income' ? `${signed(v)} ajoutés` : F.kind === 'expense' ? `Dépense de ${money(v)} ajoutée` : 'Virement ajouté');
}

function recForm(r) {
  F = r ? { ...r, amount: String(r.amount).replace('.', ',') } : { id: null, label: '', amount: '', day: new Date().getDate(), type: 'fixed', cat: 'logement', acc: 'bel-cur', to: 'bel-sav' };
  drawRecForm();
}
function readRecForm() {
  if (!$('#r-amount')) return;
  F.label = $('#r-label').value; F.amount = $('#r-amount').value; F.day = clamp(parseInt($('#r-day').value) || 1, 1, 31); F.acc = $('#r-acc').value;
  if ($('#r-to')) F.to = $('#r-to').value;
}
function drawRecForm() {
  const t = F.type;
  const cats = t === 'income' ? INC_CATS : t === 'saving' ? ['epargne', 'invest', 'virement'] : EXP_CATS;
  if (!cats.includes(F.cat)) F.cat = t === 'sub' ? 'abos' : cats[0];
  const ex = { fixed: 'ex. Loyer', sub: 'ex. Netflix', income: 'ex. Salaire', saving: "ex. Plan d'épargne ETF" }[t];
  openSheet(`
    <div class="sheet-head"><h3>${F.id ? 'Modifier' : 'Nouvel élément récurrent'}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <div class="seg" style="flex-wrap:wrap">${Object.entries(REC_TYPES).map(([k, v]) => `<button class="${t === k ? 'on' : ''}" data-act="recType" data-v="${k}" style="flex:1 1 45%">${v.label}</button>`).join('')}</div>
    <div class="amount-wrap ${t === 'income' ? 'income' : ''}"><input id="r-amount" inputmode="decimal" placeholder="0" value="${esc(F.amount)}"><span>€</span></div>
    <p class="muted" style="text-align:center;margin:-2px 0 0;font-size:13px">par mois</p>
    <div class="row2"><label class="field"><span>Libellé</span><input id="r-label" value="${esc(F.label)}" placeholder="${ex}"></label><label class="field"><span>Jour du mois</span><input id="r-day" type="number" inputmode="numeric" min="1" max="31" value="${F.day}"></label></div>
    <div class="field"><span>Catégorie</span><div class="cat-grid">${cats.map(c => `<button class="cat ${F.cat === c ? 'on' : ''}" data-act="recCat" data-v="${c}">${catBadge(c)}<span class="ellip" style="max-width:100%">${CATS[c].label.split(' ')[0]}</span></button>`).join('')}</div></div>
    ${t === 'saving' ? `<div class="row2"><label class="field"><span>Depuis</span><select id="r-acc">${accOptions(F.acc)}</select></label><label class="field"><span>Vers</span><select id="r-to">${accOptions(F.to)}</select></label></div>`
      : `<label class="field"><span>${t === 'income' ? 'Versé sur' : 'Débité de'}</span><select id="r-acc">${accOptions(F.acc)}</select></label>`}
    <p class="note" style="margin-top:14px">FinGest ajoutera ce mouvement automatiquement chaque mois, le jour indiqué.</p>
    <button class="btn primary block" style="margin-top:16px" data-act="saveRec">Enregistrer</button>
    ${F.id ? `<div class="row2" style="margin-top:10px"><button class="btn block" data-act="pauseRec">${F.paused ? 'Réactiver' : 'Mettre en pause'}</button><button class="btn danger block" data-act="delRec">${ico('trash')} Supprimer</button></div>` : ''}
  `, sh => { if (!F.id) setTimeout(() => $('#r-amount', sh)?.focus(), 380); });
}
function saveRec() {
  readRecForm();
  const v = parseAmount(F.amount);
  if (!(v > 0)) return toast('Indique un montant');
  if (F.type === 'saving' && F.acc === F.to) return toast('Choisis deux comptes différents');
  const r = { id: F.id || 'r-' + uid(), label: F.label.trim() || CATS[F.cat].label, amount: round2(v), day: F.day, type: F.type, cat: F.cat, acc: F.acc, ...(F.type === 'saving' ? { to: F.to } : {}), start: F.start || todayISO(), ...(F.paused ? { paused: true } : {}) };
  const i = S.recurring.findIndex(x => x.id === r.id);
  if (i >= 0) {
    S.recurring[i] = r;
    S.transactions.forEach(t => { if (t.rid === r.id) { t.label = r.label; t.cat = r.cat; } });
  } else S.recurring.push(r);
  const n = applyRecurring(S);
  save(); closeAll(); render(true);
  toast(i >= 0 ? 'Modifié' : `${r.label} ajouté${n ? ' et débité aujourd\'hui' : ''}`);
}

function accForm(a) {
  openSheet(`
    <div class="sheet-head"><h3>${esc(a.bank)}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <label class="field"><span>Nom du compte</span><input id="a-name" value="${esc(a.name)}"></label>
    <label class="field"><span>Solde actuel</span><input id="a-bal" inputmode="decimal" value="${String(balance(a.id)).replace('.', ',')}"></label>
    <p class="note" style="margin-top:12px">Si le solde change, FinGest crée un « ajustement de solde » daté d'aujourd'hui : ton historique reste intact.</p>
    <button class="btn primary block" style="margin-top:16px" data-act="saveAcc" data-id="${a.id}">Enregistrer</button>`);
}
function setBalance(a, target, source) {
  const diff = round2(target - balance(a.id));
  if (Math.abs(diff) >= 0.01) S.transactions.push({ id: uid(), date: todayISO(), amount: diff, label: 'Mise à jour du solde', cat: a.type === 'invest' ? 'marche' : 'ajust', acc: a.id, kind: a.type === 'invest' ? 'market' : 'adjust' });
  a.syncedAt = todayISO();
  if (source) a.source = source;
  return diff;
}

/* ================= Import CSV ================= */
const KEYWORDS = [
  [/delhaize|colruyt|carrefour|aldi|lidl|okay|spar|intermarch|albert heijn|match/i, 'courses'],
  [/netflix|spotify|disney|apple\.com|icloud|youtube|prime video|deezer|canal|streamz/i, 'abos'],
  [/sncb|nmbs|stib|mivb|de lijn|tec |uber|bolt|total|shell|esso|q8|lukoil|texaco|parking|bluebike|villo/i, 'transport'],
  [/resto|restaurant|caf[eé]|exki|pain quotidien|quick|mcdo|mcdonald|burger|sushi|pizza|deliveroo|uber eats|takeaway/i, 'resto'],
  [/loyer|huur|rent/i, 'logement'],
  [/engie|luminus|totalenergies|eneco|vivaqua|proximus|orange|telenet|voo|base |scarlet|mobile vikings|ethias|ag insurance|axa|baloise/i, 'factures'],
  [/pharma|apotheek|m[ée]decin|dokter|dentist|basic-fit|basic fit|jims|mutualit|mutualiteit/i, 'sante'],
  [/zara|h&m|fnac|amazon|ikea|mediamarkt|bol\.com|zalando|primark|action|kruidvat|vinted|decathlon/i, 'shopping'],
  [/ryanair|brussels airlines|booking|airbnb|hotel|thalys|eurostar/i, 'voyage'],
  [/cin[ée]ma|kinepolis|ugc|concert|ticketmaster|museum|mus[ée]e|bowling/i, 'loisirs'],
];
const guessCat = (label, amount) => {
  if (amount > 0) return /salaire|loon|salary|wedde/i.test(label) ? 'salaire' : /rembours|terugbetal|refund|mutual/i.test(label) ? 'rembours' : /vinted|vente/i.test(label) ? 'vente' : 'autre_in';
  for (const [re, c] of KEYWORDS) if (re.test(label)) return c;
  return 'autre';
};
function parseDateAny(s) {
  s = String(s || '');
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/); if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return null;
}
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const sample = lines.slice(0, 30).join('\n');
  const delim = sample.split(';').length > sample.split(',').length ? ';' : sample.split('\t').length > sample.split(',').length ? '\t' : ',';
  const split = l => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (c === delim && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out.map(s => s.trim()); };
  let hi = -1, cols = [];
  for (let i = 0; i < Math.min(lines.length, 40); i++) { const c = split(lines[i]).map(s => s.toLowerCase()); if (c.some(s => /montant|amount|bedrag/.test(s)) && c.some(s => /date|datum/.test(s))) { hi = i; cols = c; break; } }
  if (hi < 0) throw new Error("Je n'ai pas trouvé les colonnes « date » et « montant » dans ce fichier.");
  const find = (...res) => { for (const re of res) { const j = cols.findIndex(s => re.test(s)); if (j >= 0) return j; } return -1; };
  const di = find(/comptabilisation|boekingsdatum/, /completed date/, /started date/, /^date$/, /date|datum/);
  const ai = find(/^montant$|^amount$|^bedrag$/, /montant|amount|bedrag/);
  const li = find(/nom contrepartie|naam tegenpartij/, /^description$/, /description|libell|omschrijving/, /transaction/);
  const ci = find(/communication|mededeling/);
  const fi = find(/^fee$|^frais$/), si = find(/^state$|^statut$|^état$/), ti = find(/^type$/);
  const out = [];
  for (const l of lines.slice(hi + 1)) {
    const c = split(l); if (c.length < 2) continue;
    if (si >= 0 && c[si] && !/complet|termin|effectu/i.test(c[si])) continue;
    const date = parseDateAny(c[di]); let amount = parseAmount(c[ai]);
    if (!date || isNaN(amount) || amount === 0) continue;
    if (fi >= 0) { const f = parseAmount(c[fi]); if (f > 0) amount -= f; }
    let label = (li >= 0 && c[li]) || (ci >= 0 && c[ci]) || 'Mouvement';
    label = label.replace(/\s+/g, ' ').slice(0, 60);
    const type = ti >= 0 ? (c[ti] || '').toUpperCase() : '';
    const kind = /TOPUP|EXCHANGE/.test(type) ? 'transfer' : amount > 0 ? 'income' : 'expense';
    out.push({ date, amount: round2(amount), label, cat: kind === 'transfer' ? 'virement' : guessCat(label + ' ' + (ci >= 0 ? c[ci] || '' : ''), amount), kind });
  }
  if (!out.length) throw new Error('Aucune ligne exploitable dans ce fichier.');
  return out;
}
function importRows(a, rows, removeDemo, newBalance, source) {
  if (removeDemo) S.transactions = S.transactions.filter(t => !(t.acc === a.id && t.demo));
  const keys = new Set(S.transactions.filter(t => t.acc === a.id).map(t => `${t.date}|${t.amount}|${t.label.toLowerCase()}`));
  let n = 0;
  for (const r of rows) {
    const k = `${r.date}|${r.amount}|${r.label.toLowerCase()}`;
    if (keys.has(k)) continue;
    keys.add(k); n++;
    S.transactions.push({ id: uid(), ...r, acc: a.id, src: source });
  }
  if (!isNaN(newBalance)) { const others = sum(S.transactions.filter(t => t.acc === a.id).map(t => t.amount)); a.opening = round2(newBalance - others); }
  a.source = source; a.syncedAt = todayISO();
  if (S.demo && !S.accounts.some(x => x.source === 'demo')) S.demo = false;
  return n;
}
function csvForm(a) {
  let rows = null;
  openSheet(`
    <div class="sheet-head"><h3>Importer · ${esc(a.bank)}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <p class="note">${a.bank === 'Belfius' ? 'Dans Belfius Mobile ou Belfius Direct Net : <b>Comptes → ton compte → Mouvements → Exporter (CSV)</b>.' : 'Dans Revolut : <b>Compte → … → Relevé → Excel/CSV</b>, choisis la période puis partage le fichier vers Fichiers.'} Ensuite, choisis le fichier ci-dessous.</p>
    <label class="btn block" style="margin-top:14px">${ico('upload')} Choisir le fichier CSV<input type="file" id="csv-file" accept=".csv,text/csv,text/plain" hidden></label>
    <div id="csv-prev"></div>`, sh => {
    $('#csv-file', sh).addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      const prev = $('#csv-prev', sh);
      try {
        let text = await f.text();
        if (text.includes('�')) { const buf = await f.arrayBuffer(); text = new TextDecoder('windows-1252').decode(buf); }
        rows = parseCSV(text);
        const tin = sum(rows.filter(r => r.amount > 0).map(r => r.amount)), tout = sum(rows.filter(r => r.amount < 0).map(r => -r.amount));
        prev.innerHTML = `<div class="card flat" style="margin-top:14px"><b>${rows.length} mouvements trouvés</b><div class="muted" style="font-size:13px">Du ${shortDate(rows.reduce((m, r) => r.date < m ? r.date : m, rows[0].date))} au ${shortDate(rows.reduce((m, r) => r.date > m ? r.date : m, rows[0].date))} · entrées ${money(tin, false)} · sorties ${money(tout, false)}</div>
        <div class="list" style="margin-top:6px">${rows.slice(0, 4).map(r => `<div class="item">${catBadge(r.cat)}<div class="grow"><div class="t ellip">${esc(r.label)}</div><div class="s">${shortDate(r.date)} · ${CATS[r.cat].label}</div></div><div class="a ${r.amount > 0 ? 'pos' : ''}">${signed(r.amount)}</div></div>`).join('')}</div></div>
        <label class="field"><span>Solde actuel du compte (recommandé)</span><input id="csv-bal" inputmode="decimal" placeholder="ex. 1 254,30"></label>
        ${a.source === 'demo' ? '<label class="check"><input type="checkbox" id="csv-demo" checked> Remplacer les données démo de ce compte</label>' : ''}
        <button class="btn primary block" style="margin-top:16px" id="csv-go">Importer</button>`;
        $('#csv-go', sh).onclick = () => {
          const n = importRows(a, rows, $('#csv-demo', sh)?.checked, parseAmount($('#csv-bal', sh).value), 'csv');
          save(); closeAll(); render(true); toast(`${n} mouvements importés`);
        };
      } catch (err) { prev.innerHTML = `<p class="msg err" style="margin-top:14px;max-width:100%">${esc(err.message)}</p>`; }
    });
  });
}

/* ================= Synchronisation bancaire (v2) ================= */
// FinGest parle à TON serveur (Cloudflare Worker), qui parle à Enable Banking (open banking PSD2).
const BAL_PRIORITY = ['CLBD', 'ITBD', 'XPCD', 'ITAV', 'CLAV', 'OPBD', 'PRCD', 'INFO'];
const AUTO_SYNC_MS = 6 * 3600e3; // les banques limitent l'accès automatique à ~4 fois par jour
const bankCfg = () => (S.bank = S.bank || { url: '', token: '', lastSync: null, pending: null });
const linkedAccounts = () => S.accounts.filter(a => a.link);
const normLabel = s => String(s || '').toLowerCase().replace(/\d+/g, '').replace(/[^a-zà-ÿ ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const ruleCat = label => (S.rules || {})[normLabel(label)];
const since = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const cleanLabel = s => {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length > 3 && s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s\-'/])\p{L}/gu, c => c.toUpperCase());
  return s.slice(0, 60) || 'Mouvement';
};
async function syncApi(path, opts = {}) {
  const c = bankCfg();
  if (!c.url || !c.token) throw new Error("Configure d'abord ton serveur de synchronisation.");
  let r;
  try { r = await fetch(c.url.replace(/\/+$/, '') + path, { ...opts, headers: { 'Content-Type': 'application/json', 'X-FinGest-Token': c.token } }); }
  catch (e) { throw new Error(navigator.onLine ? 'Serveur de synchronisation injoignable. Vérifie son adresse.' : 'Pas de connexion Internet.'); }
  const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (e) { /* réponse non JSON */ }
  if (!r.ok) {
    const own = data?.error === 'unauthorized' || data?.error === 'not_configured';
    const msg = data?.error === 'unauthorized' ? 'Code secret du serveur incorrect.'
      : data?.error === 'not_configured' ? "Le serveur n'est pas encore configuré (clé Enable Banking ou stockage KV)."
      : r.status === 429 ? 'La banque limite le nombre de synchronisations. Réessaie dans quelques heures.'
      : [typeof data?.message === 'string' && data.message, typeof data?.error === 'string' && data.error !== data?.message && data.error, typeof data?.detail === 'string' && data.detail].filter(Boolean).join(' · ') || `Erreur ${r.status}`;
    const e = new Error(`${msg} (${r.status})`); e.status = r.status; e.own = own; e.data = data; throw e;
  }
  return data;
}
function pickBalance(list) {
  for (const t of BAL_PRIORITY) { const b = (list || []).find(x => x.balance_type === t); if (b) return Number(b.balance_amount?.amount); }
  const b = (list || [])[0]; return b ? Number(b.balance_amount?.amount) : NaN;
}
function mergeBankTx(a, rows) {
  const mine = S.transactions.filter(t => t.acc === a.id);
  const seen = new Set(mine.filter(t => t.ext).map(t => t.ext));
  const manual = mine.filter(t => !t.ext && !t.demo && (t.kind === 'income' || t.kind === 'expense' || t.kind === 'transfer'));
  const ownIbans = new Map(linkedAccounts().filter(x => x.id !== a.id && x.link.iban).map(x => [x.link.iban.replace(/\s/g, ''), x]));
  const tr = S.accounts.find(x => x.bank === 'Trade Republic' && !x.link);
  let added = 0, lastDate = a.link.lastTx || '';
  for (const r of rows) {
    if (r.status && r.status !== 'BOOK') continue;
    const raw = Number(r.transaction_amount?.amount);
    if (!isFinite(raw) || !raw) continue;
    const amount = round2(r.credit_debit_indicator === 'DBIT' ? -Math.abs(raw) : Math.abs(raw));
    const date = parseDateAny(r.booking_date || r.value_date || r.transaction_date || '');
    if (!date) continue;
    if (date > lastDate) lastDate = date;
    const party = amount < 0 ? r.creditor?.name : r.debtor?.name;
    const rem = (r.remittance_information || []).join(' ').replace(/\s+/g, ' ').trim();
    const label = cleanLabel(party || rem || r.bank_transaction_code?.description);
    const ext = r.entry_reference ? 'e:' + r.entry_reference : `h:${date}|${amount}|${label}|${rem}`.slice(0, 160);
    if (seen.has(ext)) continue;
    seen.add(ext);
    // Rapprochement : une dépense saisie à la main avec le bouton + est remplacée par la vraie, sans doublon.
    const mi = manual.findIndex(t => Math.abs(t.amount - amount) < 0.01 && Math.abs(dayDiff(t.date, date)) <= 5);
    if (mi >= 0) { const t = manual[mi]; t.ext = ext; t.date = date; t.src = 'bank'; manual.splice(mi, 1); continue; }
    const counter = String((amount < 0 ? r.creditor_account?.iban : r.debtor_account?.iban) || '').replace(/\s/g, '');
    const other = ownIbans.get(counter);
    const toTR = tr && amount < 0 && /trade republic/i.test(party + ' ' + rem);
    const kind = other || toTR || /top-?up|recharge revolut/i.test(label) ? 'transfer' : amount > 0 ? 'income' : 'expense';
    const cat = kind === 'transfer' ? (toTR ? 'invest' : 'virement') : ruleCat(label) || guessCat(label + ' ' + rem, amount);
    const niceLabel = other ? `Virement ${amount < 0 ? 'vers' : 'depuis'} ${shortAcc(other)}` : label;
    const t = { id: uid(), date, amount, label: niceLabel, cat, acc: a.id, kind, ext, src: 'bank', ...(rem && rem !== niceLabel ? { note: rem.slice(0, 140) } : {}) };
    if (kind === 'transfer') {
      const mate = S.transactions.find(x => x.acc !== a.id && x.kind === 'transfer' && !x.tid && Math.abs(x.amount + amount) < 0.01 && Math.abs(dayDiff(x.date, date)) <= 3);
      t.tid = mate?.tid || uid();
      if (mate) mate.tid = t.tid;
      else if (toTR) S.transactions.push({ id: uid(), date, amount: -amount, label: 'Versement Trade Republic', cat: 'invest', acc: tr.id, kind: 'transfer', tid: t.tid, src: 'bank' });
    }
    S.transactions.push(t);
    added++;
  }
  a.link.lastTx = lastDate;
  return added;
}
// Une session est vraiment expirée seulement si la banque/Enable Banking le dit ; les autres erreurs se réessaient.
const isExpiredError = e => !e.own && [401, 403].includes(e.status) && /session|consent|expir|revok|closed|authoriz/i.test(e.message + ' ' + JSON.stringify(e.data || {}));
const daysAgoISO = n => iso(new Date(Date.now() - n * 86400e3));
async function fetchTransactions(uid, from) {
  const rows = [];
  let ck = null, pages = 0;
  do {
    const q = new URLSearchParams(from ? { date_from: from } : {}); if (ck) q.set('continuation_key', ck);
    const r = await syncApi(`/accounts/${encodeURIComponent(uid)}/transactions${q.toString() ? '?' + q : ''}`);
    rows.push(...(r.transactions || []));
    ck = r.continuation_key;
  } while (ck && ++pages < 25);
  return rows;
}
async function syncAccount(a) {
  const L = a.link, uid = L.uid;
  // 1) Mouvements : si la banque refuse la période demandée, on réessaie plus court.
  const tries = L.lastTx ? [iso(new Date(parseISO(L.lastTx).getTime() - 7 * 86400e3)), daysAgoISO(30), null] : [daysAgoISO(90), daysAgoISO(60), daysAgoISO(30), null];
  let rows = null, txErr = null;
  for (const from of tries) {
    try { rows = await fetchTransactions(uid, from); txErr = null; break; }
    catch (e) { txErr = e; if (isExpiredError(e) || e.own || e.status === 429 || !e.status) break; }
  }
  // 2) Solde : indépendant des mouvements.
  let b = NaN, balErr = null;
  try { b = pickBalance((await syncApi(`/accounts/${encodeURIComponent(uid)}/balances`)).balances); }
  catch (e) { balErr = e; }
  if (!rows && !isFinite(b)) throw txErr || balErr;
  const n = rows ? mergeBankTx(a, rows) : 0;
  if (isFinite(b)) a.opening = round2(b - sum(S.transactions.filter(t => t.acc === a.id).map(t => t.amount)));
  L.lastSync = Date.now(); L.expired = false;
  L.error = txErr ? `Mouvements : ${txErr.message}` : balErr ? `Solde : ${balErr.message}` : null;
  a.syncedAt = todayISO(); a.source = 'bank';
  return n;
}
// Diagnostic lisible : état de la session, du solde et des mouvements (sans afficher de montants).
async function diagnose(a) {
  const L = a.link, lines = [];
  const step = async (label, fn) => { try { lines.push(['ok', label, await fn()]); } catch (e) { lines.push(['ko', label, e.message]); } };
  openSheet(`<div class="sheet-head"><h3>Diagnostic · ${esc(L.bank)}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div><div id="dg-out"><div class="row" style="justify-content:center;gap:10px;padding:20px"><span class="typing"><i></i><i></i><i></i></span><span class="muted">Vérification…</span></div></div>`);
  await step('Serveur', async () => { const r = await fetch(bankCfg().url.replace(/\/+$/, '') + '/health'); const d = await r.json(); return d.configured ? 'configuré' : 'NON configuré'; });
  await step('Session', async () => { const s = await syncApi('/sessions/' + L.sid); return `${s.status || '?'}${s.access?.valid_until ? ' · valable jusqu\'au ' + shortDate(s.access.valid_until.slice(0, 10)) : ''} · ${(s.accounts || []).length} compte(s)${(s.accounts || []).includes(L.uid) ? '' : ' · ⚠ compte non trouvé dans la session'}`; });
  await step('Solde', async () => { const r = await syncApi(`/accounts/${encodeURIComponent(L.uid)}/balances`); return `${(r.balances || []).length} solde(s) reçu(s) · types ${(r.balances || []).map(x => x.balance_type).join(', ') || '—'}`; });
  for (const d of [90, 30]) await step(`Mouvements ${d} j`, async () => `${(await fetchTransactions(L.uid, daysAgoISO(d))).length} mouvement(s)`);
  await step('Mouvements (sans date)', async () => `${(await fetchTransactions(L.uid, null)).length} mouvement(s)`);
  const out = $('#dg-out'); if (!out) return;
  out.innerHTML = `<div class="list">${lines.map(([s, l, m]) => `<div class="item"><div class="badge ${s === 'ok' ? 'in' : ''}" style="${s === 'ok' ? '' : 'background:var(--neg-bg);color:var(--neg)'}">${ico(s === 'ok' ? 'shield' : 'close')}</div><div class="grow"><div class="t">${esc(l)}</div><div class="s" style="white-space:normal">${esc(m)}</div></div></div>`).join('')}</div>
    <p class="note" style="margin-top:12px">Fais une capture de cet écran pour l'envoyer : il ne contient ni montant ni identifiant.</p>
    <button class="btn primary block" style="margin-top:12px" data-act="syncNow">${ico('repeat')} Réessayer la synchronisation</button>`;
}
let syncing = false;
async function syncAll({ silent = false } = {}) {
  const list = linkedAccounts();
  if (syncing || !list.length) return;
  syncing = true; document.body.classList.add('is-syncing');
  let added = 0; const errors = [];
  for (const a of list) {
    try { added += await syncAccount(a); }
    catch (e) {
      a.link.error = e.message;
      a.link.expired = isExpiredError(e);
      errors.push(`${a.bank} : ${e.message}`);
    }
  }
  bankCfg().lastSync = Date.now();
  if (applyRecurring(S)) { /* prévisions sur les comptes non reliés */ }
  save();
  syncing = false; document.body.classList.remove('is-syncing');
  if (!$('#sheet').classList.contains('on') && route() !== 'ia') render(true);
  if (errors.length) toast(errors[0]);
  else if (!silent || added) toast(added ? `Synchronisé · ${added} nouveau${added > 1 ? 'x' : ''} mouvement${added > 1 ? 's' : ''}` : 'Comptes à jour');
}
function maybeAutoSync() {
  const c = bankCfg();
  if (linkedAccounts().some(a => !a.link.expired) && navigator.onLine && Date.now() - (c.lastSync || 0) > AUTO_SYNC_MS) syncAll({ silent: true });
}
function randomState() { const b = new Uint8Array(24); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function startLink(aspsp) {
  const state = randomState();
  bankCfg().pending = { state, aspsp, at: Date.now() };
  save();
  const r = await syncApi('/auth', { method: 'POST', body: JSON.stringify({ aspsp, state }) });
  location.href = r.url;
}
// Au retour de la banque (dans l'app ou dans Safari), on récupère la session préparée par le serveur.
let pendingTimer = null;
async function checkPending(tries = 0) {
  const p = bankCfg().pending;
  if (!p) return;
  if (Date.now() - p.at > 3600e3) { bankCfg().pending = null; save(); return; }
  try {
    const r = await syncApi('/result/' + p.state);
    if (r.status === 'done') { bankCfg().pending = null; save(); mapAccountsForm(r.session); return; }
    if (r.status === 'error') { bankCfg().pending = null; save(); toast('Connexion refusée par la banque'); return; }
  } catch (e) {
    if (e.status === 404) { bankCfg().pending = null; save(); return; }
  }
  clearTimeout(pendingTimer);
  if (tries < 20 && !document.hidden) pendingTimer = setTimeout(() => checkPending(tries + 1), 3000);
}
function guessTarget(bankName, ba) {
  const txt = `${ba.name} ${ba.product} ${ba.type}`.toLowerCase();
  if (/revolut/i.test(bankName)) return 'rev';
  if (/trade republic/i.test(bankName)) return 'tr';
  if (/belfius/i.test(bankName)) return /svgs|[ée]pargne|spaar|saving/.test(txt) ? 'bel-sav' : 'bel-cur';
  return '';
}
function mapAccountsForm(session) {
  const bankName = session.aspsp?.name || 'Banque';
  const used = new Set();
  const rows = session.accounts.map((ba, i) => {
    let g = guessTarget(bankName, ba); if (used.has(g)) g = ''; if (g) used.add(g);
    return `<div class="card flat" style="margin-top:10px;padding:14px"><div style="font-weight:800">${esc(ba.name || ba.product || 'Compte')}</div><div class="muted" style="font-size:12.5px">${esc(ba.iban ? ba.iban.replace(/(.{4})/g, '$1 ').trim() : ba.uid.slice(0, 8))} · ${esc(ba.currency)}</div>
    <label class="field" style="margin-top:10px"><span>Correspond à</span><select data-map="${i}"><option value="">Ne pas importer</option>${S.accounts.map(a => `<option value="${a.id}" ${a.id === g ? 'selected' : ''}>${esc(accLabel(a))}</option>`).join('')}</select></label></div>`;
  }).join('');
  openSheet(`
    <div class="sheet-head"><h3>${esc(bankName)} connecté</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <p class="note">Indique à quel compte FinGest correspond chaque compte trouvé. Les données démo de ces comptes seront remplacées par tes vrais mouvements (90 derniers jours).</p>
    ${rows || '<div class="empty">Aucun compte autorisé.</div>'}
    <button class="btn primary block" style="margin-top:16px" id="map-go">Relier et synchroniser</button>`, sh => {
    $('#map-go', sh).onclick = () => {
      let n = 0;
      $$('[data-map]', sh).forEach(sel => {
        const a = acc(sel.value); if (!a) return;
        const ba = session.accounts[+sel.dataset.map];
        if (a.source === 'demo') { S.transactions = S.transactions.filter(t => !(t.acc === a.id && t.demo)); a.opening = 0; }
        a.link = { sid: session.session_id, uid: ba.uid, iban: ba.iban, bank: bankName, valid_until: session.valid_until, lastTx: '' };
        a.source = 'bank'; n++;
      });
      if (!S.accounts.some(x => x.source === 'demo')) S.demo = false;
      save(); closeAll();
      if (n) { toast('Synchronisation en cours…'); syncAll(); } else render(true);
    };
  });
}
function syncSetupForm() {
  const c = bankCfg();
  openSheet(`
    <div class="sheet-head"><h3>Serveur de synchronisation</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <p class="note">Ce sont les deux informations de ton serveur Cloudflare (voir le guide « fingest-sync »).</p>
    <label class="field"><span>Adresse du serveur</span><input id="sy-url" value="${esc(c.url)}" placeholder="https://fingest-sync.ton-pseudo.workers.dev" autocapitalize="off" spellcheck="false" inputmode="url"></label>
    <label class="field"><span>Code secret (APP_TOKEN)</span><input id="sy-token" type="password" value="${esc(c.token)}" autocapitalize="off" spellcheck="false" autocomplete="off"></label>
    <div id="sy-out"></div>
    <button class="btn primary block" style="margin-top:16px" id="sy-go">Tester et enregistrer</button>`, sh => {
    $('#sy-go', sh).onclick = async () => {
      const out = $('#sy-out', sh);
      c.url = $('#sy-url', sh).value.trim(); c.token = $('#sy-token', sh).value.trim();
      out.innerHTML = '<div class="row" style="justify-content:center;margin-top:14px;gap:10px"><span class="typing"><i></i><i></i><i></i></span><span class="muted">Test de la connexion…</span></div>';
      try {
        const r = await syncApi('/aspsps?country=BE');
        save();
        out.innerHTML = `<p class="note" style="margin-top:14px;background:var(--pos-bg);color:var(--pos)">Connexion réussie · ${r.aspsps.length} banques belges disponibles.</p>`;
        setTimeout(() => { closeAll(); render(true); }, 900);
      } catch (e) { out.innerHTML = `<p class="msg err" style="margin-top:14px;max-width:100%">${esc(e.message)}</p>`; }
    };
  });
}
async function bankPicker() {
  openSheet(`
    <div class="sheet-head"><h3>Connecter une banque</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <label class="search" style="box-shadow:none">${ico('search')}<input id="bk-q" placeholder="Belfius, Revolut…" autocomplete="off"></label>
    <div id="bk-list" style="margin-top:12px"><div class="row" style="justify-content:center;gap:10px;padding:20px"><span class="typing"><i></i><i></i><i></i></span><span class="muted">Chargement des banques…</span></div></div>
    <p class="disclaimer">Tu seras redirigé vers ta banque (Belfius Mobile, itsme…) pour donner ton accord, en lecture seule. Tu pourras le retirer à tout moment.</p>`, async sh => {
    let all = [];
    try {
      const res = await Promise.allSettled(['BE', 'LT', 'DE'].map(c => syncApi('/aspsps?country=' + c)));
      res.forEach(r => { if (r.status === 'fulfilled') all.push(...r.value.aspsps); });
      if (!all.length) throw res.find(r => r.status === 'rejected')?.reason || new Error('Aucune banque trouvée.');
    } catch (e) { $('#bk-list', sh).innerHTML = `<p class="msg err" style="max-width:100%">${esc(e.message)}</p>`; return; }
    const score = a => (/belfius/i.test(a.name) ? 0 : /revolut/i.test(a.name) ? 1 : /trade republic/i.test(a.name) ? 2 : a.country === 'BE' ? 3 : 4);
    all.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
    const draw = q => {
      const list = all.filter(a => !q || a.name.toLowerCase().includes(q.toLowerCase())).slice(0, 40);
      $('#bk-list', sh).innerHTML = list.length ? `<div class="list">${list.map((a, i) => `<button class="item" data-bk="${all.indexOf(a)}">${a.logo ? `<img src="${esc(a.logo)}" alt="" style="width:40px;height:40px;border-radius:12px;object-fit:contain;background:#fff;border:1px solid var(--line)">` : `<div class="badge">${ico('bank')}</div>`}<div class="grow"><div class="t ellip">${esc(a.name)}</div><div class="s">${esc(a.country)}${a.beta ? ' · bêta' : ''}</div></div>${ico('right', 'sm')}</button>`).join('')}</div>` : '<div class="empty">Aucune banque ne correspond.</div>';
    };
    draw('');
    $('#bk-q', sh).addEventListener('input', e => draw(e.target.value.trim()));
    $('#bk-list', sh).addEventListener('click', async e => {
      const b = e.target.closest('[data-bk]'); if (!b) return;
      const a = all[+b.dataset.bk];
      b.querySelector('.grow').insertAdjacentHTML('beforeend', '<div class="s">Ouverture de ta banque…</div>');
      try { await startLink({ name: a.name, country: a.country }); } catch (err) { toast(err.message); }
    });
  });
}
async function unlink(a) {
  if (!confirm(`Déconnecter ${a.name} de ${a.link.bank} ? Les mouvements déjà importés sont conservés.`)) return;
  const sid = a.link.sid;
  delete a.link; a.source = 'manuel';
  if (!S.accounts.some(x => x.link?.sid === sid)) syncApi('/sessions/' + sid, { method: 'DELETE' }).catch(() => {});
  save(); render(true); toast('Compte déconnecté');
}

/* ================= Budget du quotidien ================= */
const FIXED_CATS = ['logement', 'factures', 'abos'];
const isVariable = t => t.kind === 'expense' && !t.rid && !FIXED_CATS.includes(t.cat);
const VAR_CATS = EXP_CATS.filter(c => !FIXED_CATS.includes(c));
function avgVarByCat() {
  return memo('AVC', () => {
    const cur = ymOf(todayISO()), out = {};
    const months = [1, 2, 3].map(i => addMonths(cur, -i));
    for (const ym of months) for (const t of byMonth()[ym] || []) if (isVariable(t)) out[t.cat] = (out[t.cat] || 0) - t.amount / months.length;
    return out;
  });
}
function daily() {
  return memo('DAY', () => {
    const today = todayISO(), cur = ymOf(today), [y, m] = cur.split('-').map(Number);
    const custom = S.budgets && Object.keys(S.budgets).length;
    const budget = custom ? sum(Object.values(S.budgets)) : Math.floor(sum(Object.values(avgVarByCat())) / 10) * 10;
    const list = (byMonth()[cur] || []).filter(isVariable);
    const spent = -sum(list.map(t => t.amount)), todaySpent = -sum(list.filter(t => t.date === today).map(t => t.amount));
    const days = dim(y, m), day = +today.slice(8), left = days - day + 1;
    const perDay = Math.max(0, (budget - (spent - todaySpent)) / left);
    const leftToday = perDay - todaySpent;
    const expected = budget * (day - 0.5) / days;
    const catSpent = {}; list.forEach(t => (catSpent[t.cat] = (catSpent[t.cat] || 0) - t.amount));
    return { budget, custom, spent, todaySpent, perDay, leftToday, expected, ahead: expected - spent, left, catSpent };
  });
}
function budgetForm(cat) {
  const cur = (S.budgets || {})[cat], sug = Math.ceil((avgVarByCat()[cat] || 0) / 10) * 10;
  openSheet(`
    <div class="sheet-head"><h3>${esc(CATS[cat].label)}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <div class="amount-wrap"><input id="bu-amount" inputmode="decimal" placeholder="0" value="${cur ? String(cur).replace('.', ',') : ''}"><span>€</span></div>
    <p class="muted" style="text-align:center;margin:-2px 0 0;font-size:13px">par mois${sug ? ` · ta moyenne : ${money(sug, false)}` : ''}</p>
    ${sug ? `<div class="chips" style="margin-top:14px">${[0.8, 0.9, 1].map(k => `<button class="pill" data-bu="${Math.round(sug * k / 5) * 5}">${k === 1 ? 'Comme d\'habitude' : `−${Math.round((1 - k) * 100)} %`} · ${money(Math.round(sug * k / 5) * 5, false)}</button>`).join('')}</div>` : ''}
    <button class="btn primary block" style="margin-top:18px" id="bu-go">Enregistrer</button>
    ${cur ? '<button class="btn block" style="margin-top:10px" id="bu-del">Retirer ce budget</button>' : ''}`, sh => {
    sh.addEventListener('click', e => { const p = e.target.closest('[data-bu]'); if (p) $('#bu-amount', sh).value = p.dataset.bu; });
    const done = msg => { save(); closeAll(); render(true); toast(msg); };
    $('#bu-go', sh).onclick = () => { const v = parseAmount($('#bu-amount', sh).value); if (!(v > 0)) return toast('Indique un montant'); S.budgets = { ...(S.budgets || {}), [cat]: round2(v) }; done('Budget enregistré'); };
    const del = $('#bu-del', sh); if (del) del.onclick = () => { delete S.budgets[cat]; done('Budget retiré'); };
    setTimeout(() => $('#bu-amount', sh)?.focus(), 380);
  });
}
function todayCard() {
  const D = daily();
  if (!D.budget) return '';
  const over = D.leftToday < 0, pctM = clamp(D.spent / D.budget, 0, 1), mark = clamp(D.expected / D.budget, 0, 1);
  return `<div class="card today" style="margin-top:12px">
    <div class="row between"><span class="eyebrow">Aujourd'hui</span><a class="link" href="#budget" style="font-size:13px;font-weight:700">Budget</a></div>
    <div class="row" style="align-items:baseline;gap:8px;margin-top:6px"><span class="serif num ${over ? 'neg' : ''}" style="font-size:34px;letter-spacing:-.02em">${money(Math.abs(D.leftToday), false)}</span><span class="ink2" style="font-weight:600">${over ? 'de dépassement aujourd\'hui' : 'à dépenser aujourd\'hui'}</span></div>
    <div class="muted" style="font-size:12.5px">${D.todaySpent > 0 ? `Déjà ${money(D.todaySpent)} dépensés aujourd'hui · ` : ''}${money(D.perDay, false)}/jour pendant ${D.left} jour${D.left > 1 ? 's' : ''}</div>
    <div class="mbar"><i style="width:${pctM * 100}%;background:${D.spent > D.budget ? 'var(--neg)' : D.ahead >= 0 ? 'var(--sky-600)' : 'var(--warn)'}"></i><b style="left:${mark * 100}%"></b></div>
    <div class="row between" style="font-size:12.5px"><span class="muted">${money(D.spent, false)} sur ${money(D.budget, false)} ce mois-ci${D.custom ? '' : ' (selon tes habitudes)'}</span>${Math.abs(D.ahead) < 1 ? '<b class="ink2">Pile dans le rythme</b>' : `<b class="${D.ahead > 0 ? 'pos' : 'neg'}">${D.ahead > 0 ? `${money(D.ahead, false)} d'avance` : `${money(-D.ahead, false)} au-dessus du rythme`}</b>`}</div>
  </div>`;
}
function pageBudget() {
  const D = daily(), avgs = avgVarByCat(), cur = ymOf(todayISO());
  const cats = VAR_CATS.filter(c => (S.budgets || {})[c] || avgs[c] > 1 || D.catSpent[c]);
  cats.sort((a, b) => ((S.budgets || {})[b] || avgs[b] || 0) - ((S.budgets || {})[a] || avgs[a] || 0));
  return `
  <div class="page-intro"><h1>Budget du mois</h1><p>Tes dépenses du quotidien (hors loyer, factures et abonnements), au jour le jour.</p></div>
  ${todayCard()}
  ${!D.custom ? `<div class="note" style="margin-top:12px">Ces chiffres suivent tes habitudes des 3 derniers mois. Fixe un budget par catégorie, ou laisse FinGest te les proposer.</div>
  <button class="btn primary block" style="margin-top:12px" data-act="autoBudget">${ico('sparkle')} Proposer mes budgets</button>` : ''}
  <div class="section-title"><h2>Par catégorie</h2><span class="muted" style="font-size:13px;font-weight:700;text-transform:capitalize">${monthName(cur)}</span></div>
  <div class="card" style="padding:6px 16px">${cats.length ? `<div class="list">${cats.map(c => {
    const b = (S.budgets || {})[c], s = D.catSpent[c] || 0, ref = b || avgs[c] || 0, r = ref ? s / ref : 0;
    const col = r > 1 ? 'var(--neg)' : r > 0.8 ? 'var(--warn)' : CATS[c].color;
    return `<button class="item" data-act="editBudget" data-c="${c}" style="display:block"><div class="row">${catBadge(c)}<div class="grow">
      <div class="row between"><span class="t">${esc(CATS[c].label)}</span><span class="a">${money(s, false)} <span class="muted" style="font-weight:600">/ ${b ? money(b, false) : '—'}</span></span></div>
      <div class="bar" style="margin-top:7px"><i style="width:${clamp(r, 0, 1) * 100}%;background:${col}"></i></div>
      <div class="s" style="margin-top:4px">${b ? (s > b ? `<span class="neg">Dépassé de ${money(s - b, false)}</span>` : `Reste ${money(b - s, false)}`) : `Moyenne ${money(avgs[c] || 0, false)}/mois · touche pour fixer un budget`}</div>
    </div></div></button>`;
  }).join('')}</div>` : '<div class="empty">Pas encore de dépenses du quotidien.</div>'}</div>
  <p class="disclaimer">Astuce : chaque dépense ajoutée avec le bouton + met ce montant à jour immédiatement. Avec la synchronisation bancaire, elle est ensuite remplacée par le vrai mouvement, sans doublon.</p>`;
}

/* ================= IA (Claude) ================= */
let clientP = null;
async function claude() {
  if (!S.settings.apiKey) throw new Error("Ajoute d'abord ta clé API Anthropic dans Réglages.");
  if (!clientP) clientP = import(SDK_URL).then(m => m.default || m.Anthropic);
  const Anthropic = await clientP;
  return new Anthropic({ apiKey: S.settings.apiKey, dangerouslyAllowBrowser: true });
}
// Appel en streaming, avec repli automatique côté serveur en cas de refus.
async function callClaude({ system, messages, max_tokens = 8000, onText }) {
  const client = await claude();
  const model = S.settings.model || 'claude-opus-5-5';
  const run = async withFallback => {
    const params = { model, max_tokens, system, messages, ...(withFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}) };
    const stream = withFallback ? client.beta.messages.stream(params) : client.messages.stream(params);
    let text = '';
    for await (const ev of stream) {
      if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { text += ev.delta.text; onText && onText(text); }
    }
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new Error("L'IA a refusé de répondre à cette demande. Reformule ta question.");
    return text || msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  };
  try { return await run(true); }
  catch (e) {
    if (e?.status === 400 && /fallback|beta/i.test(e.message || '')) return run(false);
    throw e;
  }
}
function aiError(e) {
  const s = e?.status;
  if (s === 401) return 'Clé API invalide. Vérifie-la dans Réglages.';
  if (s === 429) return 'Trop de requêtes pour le moment, réessaie dans une minute.';
  if (s === 402 || /credit|billing/i.test(e?.message || '')) return 'Crédit API insuffisant sur ton compte Anthropic.';
  if (!navigator.onLine) return 'Pas de connexion Internet.';
  return e?.message || 'Erreur inattendue.';
}
function financeContext() {
  const A = analysis(), cur = ymOf(todayISO());
  const months = Array.from({ length: 6 }, (_, i) => addMonths(cur, i - 6)).concat([cur]);
  return {
    date: todayISO(),
    patrimoine_total: round2(A.total),
    comptes: S.accounts.map(a => ({ banque: a.bank, nom: a.name, type: a.type, solde: balance(a.id), il_y_a_6_mois: balance(a.id, endOfMonth(addMonths(cur, -6))) })),
    mois: months.map(ym => { const s = monthStats(ym); return { mois: ym, rentrees: s.income, depenses: s.expense, par_categorie: Object.fromEntries(Object.entries(s.cats).map(([k, v]) => [CATS[k]?.label || k, round2(v)])) }; }),
    recurrents: S.recurring.filter(r => !r.paused).map(r => ({ libelle: r.label, montant: r.amount, jour: r.day, type: REC_TYPES[r.type].label, compte: acc(r.acc)?.bank + ' ' + acc(r.acc)?.name, vers: r.to ? acc(r.to)?.bank + ' ' + acc(r.to)?.name : undefined })),
    budget_du_mois: (() => { const D = daily(); return { budget_quotidien_total: D.budget, depense_ce_mois: round2(D.spent), reste_aujourd_hui: round2(D.leftToday), budgets_par_categorie: Object.fromEntries(Object.entries(S.budgets || {}).map(([k, v]) => [CATS[k]?.label || k, { budget: v, depense: round2(D.catSpent[k] || 0) }])) }; })(),
    comptes_relies_a_la_banque: linkedAccounts().map(a => a.bank + ' ' + a.name),
    indicateurs: { revenus_moyens: round2(A.inc), depenses_moyennes: round2(A.exp), taux_epargne: round2(A.rate), coussin_mois: round2(A.efMonths), reste_a_allouer_mensuel: round2(A.free), score_sante: A.score },
    derniers_mouvements: [...S.transactions].filter(t => t.kind !== 'market').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40).map(t => ({ date: t.date, libelle: t.label, montant: t.amount, categorie: CATS[t.cat]?.label, compte: acc(t.acc)?.bank })),
    donnees_demo: S.demo,
  };
}
function systemPrompt() {
  return `Tu es FinGest IA, l'assistant financier personnel intégré à l'application FinGest. L'utilisateur vit en Belgique et a quatre comptes : un compte courant et un compte épargne chez Belfius, un compte Revolut et un portefeuille d'investissement chez Trade Republic.

Réponds en français, en le tutoyant, avec un ton chaleureux, élégant et direct. Appuie chaque réponse sur ses chiffres réels ci-dessous et propose des actions concrètes avec des montants (par exemple « mets 50 € par mois sur un ETF S&P 500 via ton plan d'épargne Trade Republic »). Sois concis : quelques paragraphes courts ou une liste, le **gras** pour les montants clés, pas de tableaux.

Pour l'investissement, privilégie les approches éprouvées pour un particulier : coussin de sécurité de 3 à 6 mois de dépenses sur le compte épargne, puis investissement régulier et diversifié sur le long terme (ETF S&P 500, MSCI World ou All-World capitalisants). Explique brièvement le risque quand tu suggères un placement et rappelle en une phrase, à la fin d'une réponse qui contient une recommandation d'investissement, qu'il s'agit d'une piste pédagogique et non d'un conseil réglementé. Tiens compte de la fiscalité belge quand c'est utile (TOB, précompte mobilier, déclaration des comptes étrangers, exonération partielle des intérêts du compte d'épargne réglementé) sans inventer de taux ou de seuils dont tu n'es pas sûr. Si les données sont des données de démonstration, tu peux le mentionner une fois.

Données financières de l'utilisateur (JSON) :
${JSON.stringify(financeContext())}`;
}
function md(s) {
  const lines = esc(s).split('\n');
  let html = '', list = null;
  const inline = t => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/`(.+?)`/g, '<code>$1</code>');
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    let m;
    if (!l) { close(); continue; }
    if ((m = l.match(/^#{1,4}\s+(.*)/))) { close(); html += `<h4>${inline(m[1])}</h4>`; }
    else if ((m = l.match(/^[-•*]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; }
    else if ((m = l.match(/^\d+[.)]\s+(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; }
    else { close(); html += `<p>${inline(l)}</p>`; }
  }
  close();
  return html;
}
const scrollBottom = () => requestAnimationFrame(() => scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
let aiBusy = false;
async function sendAI() {
  const ta = $('#ai-in'); if (!ta || aiBusy) return;
  const q = ta.value.trim(); if (!q) return;
  ta.value = ''; ta.style.height = 'auto';
  const chat = $('#chat');
  if (!S.chat.length) chat.innerHTML = '';
  S.chat.push({ role: 'user', content: q }); save();
  chat.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(q)}</div><div class="msg assistant" id="ai-live"><span class="typing"><i></i><i></i><i></i></span></div>`);
  scrollBottom();
  const live = $('#ai-live');
  aiBusy = true; $('#ai-send').disabled = true;
  try {
    const history = S.chat.slice(-12).map(m => ({ role: m.role, content: m.content }));
    while (history.length && history[0].role !== 'user') history.shift();
    let last = 0;
    const text = await callClaude({ system: systemPrompt(), messages: history, onText: t => { live.innerHTML = md(t); if (Date.now() - last > 400) { last = Date.now(); scrollBottom(); } } });
    live.innerHTML = md(text);
    S.chat.push({ role: 'assistant', content: text });
    S.chat = S.chat.slice(-30);
    save();
  } catch (e) {
    S.chat.pop(); save();
    live.className = 'msg err'; live.textContent = aiError(e);
    ta.value = q;
  } finally { live.removeAttribute('id'); aiBusy = false; const b = $('#ai-send'); if (b) b.disabled = false; scrollBottom(); }
}

// Capture d'écran → solde (+ mouvements) lus par l'IA
function fileToJpeg(file, max = 1400) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.85)); };
    img.onerror = () => rej(new Error('Image illisible'));
    img.src = url;
  });
}
function scanForm(a) {
  openSheet(`
    <div class="sheet-head"><h3>Capture · ${esc(a.bank)}</h3><button class="icon-btn" data-act="closeAll" aria-label="Fermer">${ico('close')}</button></div>
    <p class="note">Fais une capture d'écran de ton app ${esc(a.bank)} (solde et/ou liste des mouvements). FinGest IA la lit et met ton compte à jour. ${!S.settings.apiKey ? '<br><b>Nécessite ta clé API dans Réglages.</b>' : ''}</p>
    <label class="btn block" style="margin-top:14px">${ico('camera')} Choisir une capture<input type="file" id="scan-file" accept="image/*" hidden></label>
    <div id="scan-out"></div>`, sh => {
    $('#scan-file', sh).addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      const out = $('#scan-out', sh);
      try {
        const dataUrl = await fileToJpeg(f);
        out.innerHTML = `<img class="preview-img" src="${dataUrl}" alt=""><div class="row" style="justify-content:center;margin-top:14px;gap:10px"><span class="typing"><i></i><i></i><i></i></span><span class="muted">Lecture par l'IA…</span></div>`;
        const text = await callClaude({
          max_tokens: 4000,
          system: 'Tu extrais des données financières de captures d\'écran d\'applications bancaires. Tu réponds uniquement par un objet JSON valide, sans texte autour.',
          messages: [{ role: 'user', content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: dataUrl.split(',')[1] } },
            { type: 'text', text: `Capture de l'application ${a.bank} (compte « ${a.name} »). Nous sommes le ${todayISO()}. Retourne exactement ce JSON : {"solde": nombre ou null (valeur totale du compte ou du portefeuille en euros), "mouvements": [{"date": "AAAA-MM-JJ", "libelle": "texte", "montant": nombre négatif pour une sortie, positif pour une entrée}]}. Mets une liste vide s'il n'y a pas de mouvements visibles. Si l'année n'est pas affichée, déduis-la de la date du jour.` },
          ] }],
        });
        const m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error("L'IA n'a pas pu lire cette capture.");
        const data = JSON.parse(m[0]);
        const rows = (data.mouvements || []).map(r => ({ date: parseDateAny(r.date) || todayISO(), amount: round2(Number(r.montant)), label: String(r.libelle || 'Mouvement').slice(0, 60) })).filter(r => r.amount && !isNaN(r.amount)).map(r => ({ ...r, kind: r.amount > 0 ? 'income' : 'expense', cat: guessCat(r.label, r.amount) }));
        const solde = typeof data.solde === 'number' ? data.solde : NaN;
        out.innerHTML = `<img class="preview-img" src="${dataUrl}" alt="">
          <label class="field"><span>Solde détecté</span><input id="scan-bal" inputmode="decimal" value="${isNaN(solde) ? '' : String(solde).replace('.', ',')}" placeholder="Non détecté"></label>
          ${rows.length ? `<label class="check"><input type="checkbox" id="scan-rows" checked> Ajouter ${rows.length} mouvement${rows.length > 1 ? 's' : ''} détecté${rows.length > 1 ? 's' : ''}</label><div class="list" style="margin-top:6px">${rows.slice(0, 5).map(r => `<div class="item">${catBadge(r.cat)}<div class="grow"><div class="t ellip">${esc(r.label)}</div><div class="s">${shortDate(r.date)}</div></div><div class="a ${r.amount > 0 ? 'pos' : ''}">${signed(r.amount)}</div></div>`).join('')}</div>` : ''}
          <button class="btn primary block" style="margin-top:16px" id="scan-go">Mettre à jour ${esc(a.bank)}</button>`;
        $('#scan-go', sh).onclick = () => {
          const bal = parseAmount($('#scan-bal', sh).value);
          if ($('#scan-rows', sh)?.checked) importRows(a, rows, false, NaN, 'ia');
          if (!isNaN(bal)) setBalance(a, bal, 'ia'); else { a.source = 'ia'; a.syncedAt = todayISO(); }
          save(); closeAll(); render(true); toast(`${a.bank} mis à jour`);
        };
      } catch (err) { out.innerHTML = `<p class="msg err" style="margin-top:14px;max-width:100%">${esc(aiError(err))}</p>`; }
    });
  });
}

/* ================= Actions ================= */
const ACT = {
  menu: openDrawer,
  closeAll,
  addTx: () => txForm(),
  editTx: el => { const t = S.transactions.find(x => x.id === el.dataset.id); if (t) txForm(t); },
  txKind: el => { readTxForm(); F.kind = el.dataset.v; drawTxForm(); },
  txCat: el => { readTxForm(); F.cat = el.dataset.v; $$('#sheet .cat').forEach(c => c.classList.toggle('on', c === el)); },
  txPreset: el => { readTxForm(); F.label = el.dataset.l; F.cat = el.dataset.c; drawTxForm(); $('#f-amount')?.focus(); },
  saveTx,
  syncNow: () => { if (syncing) return toast('Synchronisation en cours…'); syncAll(); },
  syncSetup: syncSetupForm,
  bankPicker: () => { if (!bankCfg().url || !bankCfg().token) return syncSetupForm(); bankPicker(); },
  unlink: el => unlink(acc(el.dataset.id)),
  diagnose: el => diagnose(acc(el.dataset.id)),
  editBudget: el => budgetForm(el.dataset.c),
  autoBudget: () => {
    const avgs = avgVarByCat(), b = {};
    for (const [c, v] of Object.entries(avgs)) if (v >= 10) b[c] = Math.ceil(v * 0.95 / 5) * 5;
    if (!Object.keys(b).length) return toast("Pas encore assez d'historique");
    S.budgets = b; save(); render(true); toast('Budgets proposés · 5 % sous ta moyenne');
  },
  delTx: () => {
    if (!confirm('Supprimer ce mouvement ?')) return;
    const t = S.transactions.find(x => x.id === F.id);
    if (t?.rid) S.skipped = [...(S.skipped || []), t.rid + '|' + t.date.slice(0, 7)];
    S.transactions = S.transactions.filter(x => x.id !== F.id && (!t?.tid || x.tid !== t.tid));
    save(); closeAll(); render(true); toast('Mouvement supprimé');
  },
  addRec: () => recForm(),
  editRec: el => { const r = S.recurring.find(x => x.id === el.dataset.id); if (r) recForm(r); },
  recType: el => { readRecForm(); F.type = el.dataset.v; drawRecForm(); },
  recCat: el => { readRecForm(); F.cat = el.dataset.v; $$('#sheet .cat').forEach(c => c.classList.toggle('on', c === el)); },
  saveRec,
  pauseRec: () => { readRecForm(); F.paused = !F.paused; saveRec(); },
  delRec: () => {
    if (!confirm('Supprimer cet élément récurrent ? Les mouvements déjà passés sont conservés.')) return;
    S.recurring = S.recurring.filter(r => r.id !== F.id);
    save(); closeAll(); render(true); toast('Supprimé');
  },
  slice: el => selectSlice(el.dataset.donut, +el.dataset.i),
  evoRange: el => { UI.evoRange = +el.dataset.n; render(true); },
  evoToggle: el => { const id = el.dataset.id; UI.evoHidden[id] = !UI.evoHidden[id]; if (S.accounts.every(a => UI.evoHidden[a.id])) UI.evoHidden[id] = false; render(true); },
  mvFilter: el => { UI.mvFilter = el.dataset.v; render(true); },
  mvAcc: el => { UI.mvAcc = el.dataset.v; render(true); },
  depMonth: el => { UI.depMonth = addMonths(UI.depMonth, +el.dataset.n); render(true); },
  calSel: el => { const d = +el.dataset.d; UI.calSel = UI.calSel === d ? null : d; render(true); },
  simSet: el => { UI.sim.amount = +el.dataset.v; render(true); setTimeout(() => $('#sim')?.scrollIntoView({ behavior: 'smooth' }), 50); },
  askPreset: el => {
    if (route() === 'ia') { $('#ai-in').value = el.dataset.q; sendAI(); }
    else { UI.pendingQ = S.settings.apiKey ? el.dataset.q : null; if (!S.settings.apiKey) toast('Ajoute ta clé API pour activer l\'IA'); location.hash = 'ia'; }
  },
  sendAI,
  clearChat: () => { S.chat = []; save(); render(); },
  editAcc: el => accForm(acc(el.dataset.id)),
  saveAcc: el => {
    const a = acc(el.dataset.id); a.name = $('#a-name').value.trim() || a.name;
    const v = parseAmount($('#a-bal').value);
    if (!isNaN(v)) setBalance(a, v, a.source === 'demo' ? 'demo' : 'manuel');
    save(); closeAll(); render(true); toast('Compte mis à jour');
  },
  importCSV: el => csvForm(acc(el.dataset.id)),
  scan: el => scanForm(acc(el.dataset.id)),
  saveSettings: () => {
    S.settings.name = $('#set-name').value.trim();
    S.settings.apiKey = $('#set-key').value.trim();
    S.settings.model = $('#set-model').value;
    clientP = null; save(); toast('Réglages enregistrés'); render(true);
  },
  startReal: () => {
    if (!confirm('Effacer les données de démo et repartir de zéro ? Tes réglages (prénom, clé API) sont conservés.')) return;
    const keep = S.settings; S = blankState(); S.settings = keep; save();
    location.hash = 'comptes'; render(); toast('Indique maintenant le solde de chaque compte');
  },
  loadDemo: () => { if (!confirm('Remplacer toutes tes données par la démo ?')) return; const keep = S.settings; S = seedDemo(); S.settings = keep; save(); location.hash = ''; render(); toast('Démo rechargée'); },
  wipe: () => { if (!confirm('Tout effacer définitivement, y compris la clé API ? Cette action est irréversible.')) return; S = blankState(); save(); location.hash = ''; render(); toast('Données effacées'); },
  exportData: () => {
    const data = { ...S, settings: { ...S.settings, apiKey: '' } };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fingest-sauvegarde-${todayISO()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  },
  importData: () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
    i.onchange = async () => {
      try {
        const d = JSON.parse(await i.files[0].text());
        if (!d.accounts || !d.transactions) throw 0;
        const key = S.settings.apiKey; S = d; S.settings.apiKey = S.settings.apiKey || key; save(); render(); toast('Sauvegarde restaurée');
      } catch (e) { toast('Fichier de sauvegarde invalide'); }
    };
    i.click();
  },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('click', e => { const p = e.target.closest('.slice'); if (p) selectSlice(p.dataset.donut, +p.dataset.i); });
document.addEventListener('input', e => {
  if (e.target.id === 'mv-q') {
    UI.mvQuery = e.target.value;
    clearTimeout(ACT._q); ACT._q = setTimeout(() => { const pos = e.target.selectionStart; render(true); const q = $('#mv-q'); q.focus(); q.setSelectionRange(pos, pos); }, 250);
  }
  const k = e.target.dataset?.sim;
  if (k) {
    UI.sim[k] = +e.target.value;
    $('#sim-a').textContent = money(UI.sim.amount, false); $('#sim-y').textContent = UI.sim.years + ' ans'; $('#sim-r').textContent = String(UI.sim.rate).replace('.', ',') + ' %';
    renderSim();
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

/* ================= Démarrage ================= */
S = load();
if (!S || !S.accounts) { S = seedDemo(); save(); }
S.skipped = S.skipped || []; S.chat = S.chat || [];
if (applyRecurring(S)) save();
render();
// v2.1 : les anciens « accès expiré » venaient d'une mauvaise interprétation des erreurs → on réessaie une fois.
if (S.bank && !S.bank.v21) {
  S.bank.v21 = true;
  S.accounts.forEach(a => { if (a.link) a.link.expired = false; });
  S.bank.lastSync = 0;
  save();
}
// Retour de la banque, puis synchro automatique (au plus toutes les 6 h).
checkPending().then(maybeAutoSync);
try { navigator.storage?.persist?.(); } catch (e) { /* facultatif */ }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (applyRecurring(S)) { save(); render(true); }
  checkPending().then(maybeAutoSync);
});
// Tirer vers le bas sur l'accueil pour synchroniser.
(() => {
  let y0 = null, pulled = 0;
  const ind = document.createElement('div'); ind.className = 'ptr'; ind.innerHTML = ico('repeat'); document.body.appendChild(ind);
  addEventListener('touchstart', e => { y0 = route() === 'home' && scrollY <= 0 && linkedAccounts().length && !$('#sheet').classList.contains('on') ? e.touches[0].clientY : null; pulled = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 === null) return; pulled = Math.max(0, e.touches[0].clientY - y0); ind.style.transform = `translate(-50%, ${Math.min(pulled, 110) * 0.6}px) rotate(${pulled * 2}deg)`; ind.style.opacity = Math.min(1, pulled / 80); }, { passive: true });
  addEventListener('touchend', () => { if (y0 !== null && pulled > 80) syncAll(); y0 = null; ind.style.transform = ''; ind.style.opacity = ''; });
})();
