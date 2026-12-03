// Kharcha — categories, icons and helpers
export const CATS = [
  { k: 'housing',   n: 'Housing',       c: '#c0392b', s: ['Rent', 'Maintenance'] },
  { k: 'food',      n: 'Food',          c: '#e8590c', s: ['Groceries', 'Bulking', 'Eating out'] },
  { k: 'transport', n: 'Transport',     c: '#2f6fed', s: ['Fuel', 'Public transport', 'Auto & other'] },
  { k: 'utilities', n: 'Utilities',     c: '#0f8b8d', s: ['Electricity', 'Mobile', 'Internet'] },
  { k: 'personal',  n: 'Personal',      c: '#d6336c', s: ['Clothing', 'Grooming', 'Medicines'] },
  { k: 'lifestyle', n: 'Lifestyle',     c: '#7048e8', s: ['Movies', 'Subscriptions', 'Outings'] },
  { k: 'family',    n: 'Family',        c: '#c08a10', s: ['Contributions', 'Gifts'] },
  { k: 'travel',    n: 'Travel',        c: '#1c96c5', s: ['Trips', 'Accommodation'] },
  { k: 'misc',      n: 'Miscellaneous', c: '#6b7280', s: [] },
];
export const CM = Object.fromEntries(CATS.map(c => [c.k, c]));
export const PAYS = ['UPI', 'Cash', 'Card'];

const P = {
  housing: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  food: '<path d="M3 12h18a9 9 0 0 1-18 0Z"/><path d="M8 8c0-1.5 1.5-1.5 1.5-3M12 8c0-1.5 1.5-1.5 1.5-3M16 8c0-1.5 1.5-1.5 1.5-3"/>',
  transport: '<path d="M5 17v-5l2-5h10l2 5v5"/><path d="M3 12h18v5H3z"/><path d="M6 17v2M18 17v2"/><circle cx="7.5" cy="14.5" r=".6"/><circle cx="16.5" cy="14.5" r=".6"/>',
  utilities: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  personal: '<path d="M8 3 3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0Z"/>',
  lifestyle: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
  family: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/>',
  travel: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5h6v2.5M3.5 13h17"/>',
  misc: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r=".8"/><circle cx="4" cy="12" r=".8"/><circle cx="4" cy="18" r=".8"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
};
export const icon = (k, cls = '') =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || P.misc}</svg>`;

export const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const f0 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const f2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = v => (Math.abs(v % 1) < 0.005 ? f0 : f2).format(v || 0);
export const moneyShort = v => {
  const a = Math.abs(v);
  if (a >= 1e7) return '₹' + (v / 1e7).toFixed(1).replace(/\.0$/, '') + 'Cr';
  if (a >= 1e5) return '₹' + (v / 1e5).toFixed(1).replace(/\.0$/, '') + 'L';
  if (a >= 1e3) return '₹' + (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return '₹' + Math.round(v);
};

const pad = n => String(n).padStart(2, '0');
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const today = () => ymd(new Date());
export const parseD = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const monthKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
export const firstOf = d => new Date(d.getFullYear(), d.getMonth(), 1);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const daysIn = d => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
export const monthLabel = (d, short) => d.toLocaleDateString('en-IN', { month: short ? 'short' : 'long', year: 'numeric' });
export const monthName = (d, short) => d.toLocaleDateString('en-IN', { month: short ? 'short' : 'long' });
export const dayLabel = s => {
  const t = today(), y = ymd(new Date(Date.now() - 864e5));
  if (s === t) return 'Today';
  if (s === y) return 'Yesterday';
  return parseD(s).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Keep only well-formed expense records
export const clean = list => list.filter(i =>
  i && typeof i.amt === 'number' && isFinite(i.amt) && i.amt > 0 && CM[i.cat] && /^\d{4}-\d\d-\d\d$/.test(i.date));
