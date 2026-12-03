// Kharcha — auth + data layer.
// Uses Firebase (free Spark plan) when config.js is filled in,
// otherwise runs a local "demo mode" that keeps data in this browser only.
import { firebaseConfig } from './config.js';
import { CATS, ymd, newId } from './data.js';

const V = '10.12.2';
const G = `https://www.gstatic.com/firebasejs/${V}/`;
export const DEMO = !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('YOUR_');

let A, F, auth, db;

export async function init() {
  if (DEMO) return;
  const [appM, authM, fsM] = await Promise.all([
    import(G + 'firebase-app.js'), import(G + 'firebase-auth.js'), import(G + 'firebase-firestore.js'),
  ]);
  A = authM; F = fsM;
  const app = appM.initializeApp(firebaseConfig);
  auth = A.getAuth(app);
  auth.useDeviceLanguage();
  try {
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) { db = F.getFirestore(app); }
  try { await A.getRedirectResult(auth); } catch (e) { console.warn(e); }
}

/* ---------------- AUTH ---------------- */
const demoListeners = new Set();
const demoUser = () => { try { return JSON.parse(localStorage.getItem('kh.demoUser')); } catch (e) { return null; } };
const setDemoUser = u => {
  try { u ? localStorage.setItem('kh.demoUser', JSON.stringify(u)) : localStorage.removeItem('kh.demoUser'); } catch (e) {}
  demoListeners.forEach(cb => cb(u));
};
const mapUser = u => u && { uid: u.uid, name: u.displayName || (u.email || '').split('@')[0], email: u.email || '', photo: u.photoURL || '' };

export function onUser(cb) {
  if (DEMO) { demoListeners.add(cb); cb(demoUser()); return () => demoListeners.delete(cb); }
  return A.onAuthStateChanged(auth, u => cb(mapUser(u)));
}

export async function signInGoogle() {
  if (DEMO) return setDemoUser({ uid: 'demo', name: 'Demo user', email: 'demo@example.com', photo: '' });
  const provider = new A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  // Redirect sign-in is only reliable on Firebase Hosting domains (*.web.app / *.firebaseapp.com).
  // On GitHub Pages or other hosts, always use the popup.
  const fbHost = /\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
  const standalone = matchMedia('(display-mode: standalone)').matches;
  if (standalone && fbHost) return A.signInWithRedirect(auth, provider);
  try { await A.signInWithPopup(auth, provider); }
  catch (e) {
    if (fbHost && ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code))
      return A.signInWithRedirect(auth, provider);
    throw e;
  }
}
export async function signInEmail(email, pw) {
  if (DEMO) return setDemoUser({ uid: 'demo', name: email.split('@')[0], email, photo: '' });
  await A.signInWithEmailAndPassword(auth, email, pw);
}
export async function signUpEmail(name, email, pw) {
  if (DEMO) return setDemoUser({ uid: 'demo', name: name || email.split('@')[0], email, photo: '' });
  const cred = await A.createUserWithEmailAndPassword(auth, email, pw);
  if (name) { await A.updateProfile(cred.user, { displayName: name }); }
}
export async function resetPassword(email) {
  if (DEMO) return;
  await A.sendPasswordResetEmail(auth, email);
}
export async function signOut() {
  if (DEMO) return setDemoUser(null);
  await A.signOut(auth);
}

export function authMessage(e) {
  const m = {
    'auth/invalid-email': 'That email address doesn’t look right.',
    'auth/missing-password': 'Enter your password.',
    'auth/weak-password': 'Use at least 6 characters for the password.',
    'auth/email-already-in-use': 'An account already exists with this email. Sign in instead.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
    'auth/popup-closed-by-user': 'Sign-in window was closed before finishing.',
    'auth/network-request-failed': 'No internet connection. Check your network and try again.',
    'auth/unauthorized-domain': 'This website isn’t added under Firebase → Authentication → Settings → Authorized domains.',
  };
  return m[e && e.code] || (e && e.message) || 'Something went wrong. Please try again.';
}

/* ---------------- DATA ---------------- */
// Demo store (browser only)
const DKEY = 'kh.demoData';
const dListeners = new Set();
const dLoad = () => { try { return JSON.parse(localStorage.getItem(DKEY)) || null; } catch (e) { return null; } };
const dSave = d => { try { localStorage.setItem(DKEY, JSON.stringify(d)); } catch (e) {} dListeners.forEach(fn => fn()); };
function dData() {
  let d = dLoad();
  if (!d) { d = { expenses: seed(), settings: { budget: 30000, catBudgets: { food: 9000, lifestyle: 3000 } } }; dSave(d); }
  return d;
}
function seed() {
  // Believable sample entries for the last 3 months (demo mode only)
  const out = {}, now = new Date();
  const plan = [
    ['housing', 'Rent', 12000, 1, 'UPI', 'Flat rent'], ['housing', 'Maintenance', 1200, 5, 'UPI', 'Society'],
    ['food', 'Groceries', 2400, 3, 'UPI', 'D-Mart'], ['food', 'Groceries', 1650, 17, 'Card', ''],
    ['food', 'Bulking', 2200, 8, 'UPI', 'Whey + oats'], ['food', 'Eating out', 640, 12, 'UPI', 'Dinner with friends'],
    ['food', 'Eating out', 320, 21, 'Cash', 'Chai & snacks'], ['transport', 'Fuel', 1500, 6, 'Card', 'Petrol'],
    ['transport', 'Fuel', 1200, 20, 'Card', ''], ['transport', 'Auto & other', 180, 14, 'Cash', ''],
    ['utilities', 'Electricity', 1340, 10, 'UPI', 'MSEDCL bill'], ['utilities', 'Mobile', 349, 2, 'UPI', 'Recharge'],
    ['utilities', 'Internet', 589, 4, 'UPI', 'Broadband'], ['personal', 'Grooming', 250, 9, 'Cash', 'Haircut'],
    ['personal', 'Medicines', 410, 15, 'UPI', ''], ['lifestyle', 'Subscriptions', 199, 7, 'Card', 'Music'],
    ['lifestyle', 'Movies', 450, 13, 'UPI', ''], ['lifestyle', 'Outings', 900, 22, 'UPI', 'Weekend'],
    ['family', 'Contributions', 3000, 2, 'UPI', 'Home'], ['misc', '', 260, 11, 'Cash', 'Stationery'],
  ];
  for (let m = 2; m >= 0; m--) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1);
    plan.forEach(([cat, sub, amt, day, pay, note], i) => {
      const d = new Date(base.getFullYear(), base.getMonth(), day);
      if (d > now) return;
      const jitter = m === 0 ? 1 : 0.85 + ((i * 7 + m * 3) % 10) / 30;
      const id = newId() + i;
      out[id] = { amt: Math.round(amt * jitter), cat, sub, date: ymd(d), note, pay, ts: d.getTime() };
    });
    if (m === 1) {
      const d = new Date(base.getFullYear(), base.getMonth(), 18);
      out[newId() + 't'] = { amt: 4800, cat: 'travel', sub: 'Trips', date: ymd(d), note: 'Train tickets', pay: 'UPI', ts: d.getTime() };
      out[newId() + 'g'] = { amt: 1500, cat: 'family', sub: 'Gifts', date: ymd(d), note: 'Birthday gift', pay: 'Card', ts: d.getTime() };
    }
  }
  return out;
}

const col = uid => F.collection(db, 'users', uid, 'expenses');
const setDoc = uid => F.doc(db, 'users', uid, 'meta', 'settings');

// Live list of expenses with date between from..to (inclusive, YYYY-MM-DD)
export function watchExpenses(uid, from, to, cb, onErr) {
  if (DEMO) {
    const emit = () => {
      const e = dData().expenses;
      cb(Object.entries(e).map(([id, v]) => ({ id, ...v })).filter(x => x.date >= from && x.date <= to), { fromCache: false });
    };
    dListeners.add(emit); emit();
    return () => dListeners.delete(emit);
  }
  const q = F.query(col(uid), F.where('date', '>=', from), F.where('date', '<=', to), F.orderBy('date', 'desc'));
  return F.onSnapshot(q, { includeMetadataChanges: true },
    snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() })), { fromCache: snap.metadata.fromCache, pending: snap.metadata.hasPendingWrites }),
    onErr);
}

export function saveExpense(uid, id, obj) {
  if (DEMO) { const d = dData(); d.expenses[id] = obj; dSave(d); return Promise.resolve(); }
  return F.setDoc(F.doc(col(uid), id), { ...obj, updatedAt: F.serverTimestamp() });
}
export function deleteExpense(uid, id) {
  if (DEMO) { const d = dData(); delete d.expenses[id]; dSave(d); return Promise.resolve(); }
  return F.deleteDoc(F.doc(col(uid), id));
}
export async function allExpenses(uid) {
  if (DEMO) return Object.entries(dData().expenses).map(([id, v]) => ({ id, ...v }));
  const snap = await F.getDocs(F.query(col(uid), F.orderBy('date', 'desc')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export function watchSettings(uid, cb) {
  if (DEMO) {
    const emit = () => cb(dData().settings || {});
    dListeners.add(emit); emit();
    return () => dListeners.delete(emit);
  }
  return F.onSnapshot(setDoc(uid), s => cb(s.exists() ? s.data() : {}), e => console.warn(e));
}
export function saveSettings(uid, obj) {
  if (DEMO) { const d = dData(); d.settings = { ...(d.settings || {}), ...obj }; dSave(d); return Promise.resolve(); }
  return F.setDoc(setDoc(uid), obj, { merge: true });
}
export function resetDemo() { try { localStorage.removeItem(DKEY); } catch (e) {} dData(); dListeners.forEach(fn => fn()); }
export const CATEGORY_KEYS = CATS.map(c => c.k);
