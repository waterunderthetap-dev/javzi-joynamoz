/* ================= JAVZI JOYNAMOZ · Mini App ================= */
const AUTH_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjAuth';
const API_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjApi';
const ORDER_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjOrder';
const PROFILE_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjProfile';
const SETTINGS_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjSettings';
const CHAT_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjChat';
const MEDIA_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjMedia';
const RECEIPT_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjReceipt';
const LIVE_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjLive';
const PREVIEW_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjPreview';
const GEO_URL = 'https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjGeo';
const BOT_USER = 'joynamoz_app';
const tg = (window.Telegram && window.Telegram.WebApp) || null;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(Number(n) || 0)).replace(/\u00A0/g, ' ');
const money = (n) => nf(n) + " so'm";
const shortMoney = (n) => { const v = Number(n) || 0; if (v >= 1e6) return (v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1) + ' mln'; if (v >= 1000) return Math.round(v / 1000) + 'k'; return String(v); };
const dt = (iso) => { try { const d = new Date(iso); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; } catch { return ''; } };
const uid = () => 'ct' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const haptic = (t = 'light') => { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(t); } catch { } };
const INIT_SRC = { v: '' };
function sessInit() {
  try {
    const s = localStorage.getItem('jj_sess');
    if (!s) return '';
    const m = /(?:^|&)auth_date=(\d+)/.exec(s);
    if (m && (Date.now() / 1000 - Number(m[1])) < 6 * 86400) return s;
    localStorage.removeItem('jj_sess');
  } catch (e) { }
  return '';
}
function getInit() {
  const ss = sessInit();
  if (ss) { INIT_SRC.v = 'sess'; return ss; }
  try { if (tg && tg.initData) { INIT_SRC.v = 'tg'; return tg.initData; } } catch (e) { }
  try {
    const q = new URLSearchParams(location.search).get('initData');
    if (q) { INIT_SRC.v = 'q'; return q; }
  } catch (e) { }
  try {
    const h = location.hash && location.hash.length > 1 ? location.hash.slice(1) : '';
    const hp = new URLSearchParams(h);
    let raw = hp.get('tgWebAppData');
    if (!raw) raw = new URLSearchParams(location.search).get('tgWebAppData');
    if (raw) { INIT_SRC.v = 'url'; return raw; }
  } catch (e) { }
  INIT_SRC.v = 'none';
  return '';
}

/* ---------- geo helpers: reverse geocode + address autofill ---------- */
async function geoApi(action, params) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const to = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) { } }, 9000);
  try {
    const r = await fetch(GEO_URL, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign({ action, initData: getInit() }, params || {})),
      signal: ctl ? ctl.signal : undefined,
    });
    return await r.json();
  } catch (e) { return null; } finally { clearTimeout(to); }
}
function addrTarget(which) {
  if (which === 'reg') { S.reg.address = S.reg.address || {}; return S.reg.address; }
  S.checkout.addr = S.checkout.addr || {};
  return S.checkout.addr;
}
function fillAddr(which, g) {
  if (!g) return;
  const a = addrTarget(which);
  const set = (k, v) => { if (v && String(v).trim()) a[k] = String(v).trim(); };
  set('region', g.region || g.city);
  set('city', g.city || g.region);
  set('district', g.district || g.mahalla);
  if (g.street) a.street = g.street;
  else if (!a.street && g.mahalla) a.street = g.mahalla;
  if (!a.landmark && g.landmark) a.landmark = g.landmark;
  if (isFinite(Number(g.lat)) && isFinite(Number(g.lng))) { a.lat = Number(g.lat); a.lng = Number(g.lng); }
}
function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length > 9 && d.startsWith('998')) d = d.slice(3);
  if (d.length > 9) d = d.slice(-9);
  if (d.length !== 9) return '';
  return '+998 ' + d.slice(0, 2) + ' ' + d.slice(2, 5) + ' ' + d.slice(5, 7) + ' ' + d.slice(7, 9);
}
function applyRegPhone(raw) {
  const p = normalizePhone(raw);
  if (!p) return false;
  S.reg.phone = p;
  const el = document.getElementById('phone');
  if (el) el.value = p;
  return true;
}
function prefillPhoneFromServer(done) {
  if (S.reg.phone && normalizePhone(S.reg.phone)) { if (done) done(true); return; }
  api('me').then((r) => {
    const p = normalizePhone((r && r.user && r.user.phone) || '');
    if (p && !(S.reg.phone && normalizePhone(S.reg.phone))) {
      S.reg.phone = p;
      const el = document.getElementById('phone');
      if (el) el.value = p;
      if (done) done(true);
    } else if (done) done(false);
  }).catch(() => { if (done) done(false); });
}
function onTgContact(ev) {
  try {
    const c = (ev && (ev.contact || (ev.responseUnsafe && ev.responseUnsafe.contact) || (ev.data && ev.data.contact))) || null;
    const phone = c && (c.phone_number || c.phone);
    if (phone && applyRegPhone(phone)) {
      if (S.route === 'register') render();
      toast('✓');
    }
  } catch (e) { }
}
function applyGeoLocation(lat, lng, which) {
  const a = addrTarget(which);
  a.lat = lat; a.lng = lng;
  return geoApi('reverse', { lat, lng }).then((g) => {
    if (g && g.ok) fillAddr(which, g);
    return g;
  }).catch(() => null);
}

const ICO = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  cart: '<path d="M4 5h2l2.2 10.5h10.4L21 8H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17.5" cy="19" r="1.4"/>',
  heart: '<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>',
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  pen: '<path d="M4 20l4.2-1L19 8.2l-3.2-3.2L5 15.8 4 20z"/><path d="M14.6 6.4l3 3"/>',
  bag: '<path d="M6.5 8h11l1 12h-13l1-12z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/>',
  user: '<circle cx="12" cy="8.2" r="3.4"/><path d="M5 20c1.4-3.8 3.9-5.4 7-5.4s5.6 1.6 7 5.4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>',
  star: '<path d="M12 4l2.4 5.1 5.6.8-4.1 3.9 1 5.6-4.9-2.7-4.9 2.7 1-5.6L4 9.9l5.6-.8z"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M5 7h14M9.5 7V5h5v2M7 7l1 13h8l1-13"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5H6.5A1.5 1.5 0 0 0 5 7v8.5"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M5 13l4 4 10-10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2m0 12.6v2.2M3.5 12h2.2m12.6 0h2.2M6 6l1.6 1.6m8.8 8.8L18 18m0-12l-1.6 1.6M7.6 16.4L6 18"/>',
  chart: '<path d="M4 20V10m5.3 10V4m5.4 16v-7m5.3 7V8"/>',
  send: '<path d="M4 12l16-8-6 16-3-6-7-2z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16M9 9a2.5 2.5 0 1 1 3-2.4A2.5 2.5 0 1 1 15 9"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  truck: '<path d="M3 7h11v9H3z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
  card: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18"/>',
  cash: '<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="12" cy="12" r="2.4"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-8.2v.4"/>',
  tag: '<path d="M20 12.5l-7.5 7.5a2 2 0 0 1-2.8 0L4 14.3V4h10.3l5.7 5.7a2 2 0 0 1 0 2.8z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
  photo: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.5-4.5 4 4 3-3L20 18"/>',
  chat: '<path d="M4 6.5A3 3 0 0 1 7 3.5h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-5l-4 3v-3H7a3 3 0 0 1-3-3z"/>',
  phone: '<path d="M6.5 3.5l2.4 3.4-1.8 2a12 12 0 0 0 5.9 5.9l2-1.8 3.4 2.4v2.4a1.8 1.8 0 0 1-2 1.8C10 19 5 14 4 7.5a1.8 1.8 0 0 1 1.8-2z"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  beads: '<circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="4.6" r="1.5"/><circle cx="12" cy="19.4" r="1.5"/><circle cx="4.6" cy="12" r="1.5"/><circle cx="19.4" cy="12" r="1.5"/><path d="M12 6.1v3.5M12 14.4v3.5M6.1 12h3.5M14.4 12h3.5"/>',
  moon: '<path d="M20 14.5A8.2 8.2 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  mosque: '<path d="M12 3c3 2.6 4 5.2 4 7.4 0 2.3-1.7 3.8-4 3.8s-4-1.5-4-3.8C8 8.2 9 5.6 12 3z"/><path d="M6 12v9m12-9v9M4 21h16M10 21v-3a2 2 0 0 1 4 0v3"/>',
  logout: '<path d="M15 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h8"/><path d="M18 12H10m8 0l-3-3m3 3l-3 3"/>',
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}">${ICO[n] || ''}</svg>`;

/* ---------- i18n ---------- */
const T = {
  uz: {
    home: 'Bosh sahifa', catalog: 'Katalog', builder: 'Konstruktor', orders: 'Buyurtmalar', profile: 'Profil',
    search: 'Qidirish', cart: 'Savat', favorites: 'Sevimlilar', language: 'Til', back: 'Orqaga',
    heroTitle: 'Ismingiz <b>qo\'lda bitilgan</b> joynamoz', heroSub: 'Har bir joynamoz ustaxonada qo\'lda, ismingiz oltin rangda bitiladi. Mukammal sovg\'a.',
    heroCta: 'O\'z joynamozimni yasash', heroCta2: 'Katalogni ko\'rish',
    hits: 'Xitlar', new: 'Yangi', sale: 'Chegirma', all: 'Hammasi',
    makeCustom: 'Ismingiz bilan yasang', makeCustomSub: 'Ism, shrift va naqshni o\'zingiz tanlang',
    addCart: 'Savatga', buyNow: 'Hoziroq buyurtma', inCart: 'Savatda', outStock: 'Tugagan',
    size: 'O\'lcham', color: 'Rang', qty: 'Soni', desc: 'Tavsif', reviews: 'Sharhlar', noReviews: 'Hali sharh yo\'q',
    solderNote: 'Ism qo\'lda, payavon (payalnik) bilan bitiladi. Yozuv rangi oltin rangda (bu rang, haqiqiy oltin emas).',
    days: 'Tayyorlash muddati', daysUnit: 'kun', material: 'Material', stockLeft: 'Omborda', pcs: 'dona',
    related: 'O\'xshash mahsulotlar', share: 'Ulashish',
    emptyCart: 'Savat bo\'sh', emptyCartSub: 'Katalogdan yoqqan mahsulotni tanlang yoki ismingiz bilan yasang',
    emptyOrders: 'Buyurtma yo\'q', emptyOrdersSub: 'Birinchi buyurtmangizni bering, biz uni qo\'lda tayyorlaymiz',
    emptyFav: 'Sevimlilar bo\'sh', emptyFavSub: 'Yoqqan mahsulotlarga yurakcha bosing',
    subtotal: 'Mahsulotlar', delivery: 'Yetkazib berish', discount: 'Chegirma', total: 'Jami',
    promo: 'Promo kod', apply: 'Qo\'llash', promoOk: 'Promo kod qo\'llandi', promoBad: 'Promo kod xato',
    toCheckout: 'Buyurtmani rasmiylashtirish', clear: 'Tozalash',
    checkout: 'Rasmiylashtirish', step: 'Qadam', stepAddress: 'Manzil', stepDelivery: 'Yetkazish',
    stepPayment: 'To\'lov', stepConfirm: 'Tasdiqlash', next: 'Davom etish', placeOrder: 'Buyurtma berish',
    newAddress: 'Yangi manzil', savedAddresses: 'Saqlangan manzillar', noAddresses: 'Manzil qo\'shilmagan',
    region: 'Viloyat', city: 'Shahar / tuman', district: 'Mahalla', street: 'Ko\'cha, uy', landmark: 'Mo\'ljal',
    myLocation: 'Mening joylashuvim', searchAddress: 'Manzilni qidirish', mapHint: 'Xaritada belgini suring',
    comment: 'Izoh', phone: 'Telefon raqam', copyCard: 'Karta raqamini nusxalash', copied: 'Nusxalandi',
    receipt: 'To\'lov chekini yuklash', receiptDone: 'Chek yuklandi', payRequisites: 'Rekvizitlar',
    receiptNote: 'Chekni yuklang, to\'lov 15 daqiqagacha tekshiriladi', customerWish: 'Mijoz xohishi', uploadHint: 'Yuklash uchun bosing', receiptRequired: 'Avval to\'lov chekini yuklang',
    checkHint: 'Chek 15 daqiqa ichida tekshiriladi', verification: 'Tekshirilmoqda', supportAsk: 'Savol bo\'lsa, yordamga yozing',
    switchAcc: "Boshqa akkaunt bilan kirish", codeTitle: 'Telegram ID bilan kirish', codeGet: 'Kod olish', codeEnter: 'Kodni kiriting', codeLogin: 'Kod bilan kirish', codeSent: 'Kod botga yuborildi — chatdan oling', codeBad: "Kod noto'g'ri", switchAcc: 'Войти другим аккаунтом', codeTitle: 'Вход по Telegram ID', codeGet: 'Получить код', codeEnter: 'Введите код', codeLogin: 'Войти по коду', codeSent: 'Код отправлен в бот — заберите из чата', codeBad: 'Неверный код', regFast: 'Telegram bilan to\'ldirish', phoneSent: 'Telegram so\'rovi yuborildi — ruxsat bering', phoneManual: 'Raqamni qo\'lda kiriting: +998 XX XXX XX XX', errAuth: 'Ilovani bot orqali qayta oching', errNetwork: 'Server bilan aloqa yo\'q. Internetni tekshiring', geoSaving: 'Manzil aniqlanmoqda...', geoLocating: 'Joylashuv aniqlanmoqda...', geoHint: '📍 Joylashuvni ulashing — manzil o\'zi to\'ladi', geoSearching: 'Qidirilmoqda...', geoDenied: 'Joylashuvga ruxsat yo\'q. Kartadan yoki qidiruvdan tanlang', geoNeedPermission: 'Telegramda joylashuvga ruxsat bering', commentPh: 'Qo\'shimcha izoh, masalan: telefon qilishsin', addrRequired: 'Manzilni kiriting', phoneRequired: 'Telefon raqamini to\'g\'ri kiriting', registerFirst: 'Avval ro\'yxatdan o\'ting',
    orderSuccess: 'Buyurtma qabul qilindi', orderSuccessSub: 'Tez orada operator siz bilan bog\'lanadi',
    myOrders: 'Buyurtmalarim', orderHistory: 'Buyurtmalar tarixi', favoritesSub: 'Saqlangan mahsulotlar', orderNo: 'Buyurtma raqami', status: 'Holat', repeat: 'Qayta buyurtma', cancel: 'Bekor qilish',
    cancelConfirm: 'Buyurtmani bekor qilasizmi?', leaveReview: 'Sharh qoldirish', writeReview: 'Sharhingiz',
    send: 'Yuborish', contactShop: 'Do\'kon bilan bog\'lanish', timeline: 'Buyurtma tarixi',
    st_new: 'Yangi', st_confirmed: 'Tasdiqlangan', st_making: 'Tayyorlanmoqda', st_ready: 'Tayyor',
    st_delivering: 'Yetkazilmoqda', st_delivered: 'Yetkazilgan', st_cancelled: 'Bekor qilingan',
    pay_paid: 'To\'langan', pay_unpaid: 'To\'lanmagan', pay_pending: 'Tekshirilmoqda',
    profileTitle: 'Profil', myData: 'Ma\'lumotlarim', addresses: 'Manzillarim', support: 'Yordam', appearance: 'Ko\'rinish', auto: 'Avto', day: 'Kun', night: 'Tun', photo: 'Foto', nameStitch: 'Ism bitish', footerNote: 'O\'zbekiston bo\'ylab yetkazib berish · Naqd yoki karta · Buyurtma 24/7 qabul qilinadi', videoHint: 'MP4 havola. Video mahsulot kartochkasida pleer bo\'lib chiqadi.', faqTitle: 'Ko\'p so\'raladigan savollar', chatInbox: 'Chat', writeUs: 'Xabar yozish', supportHint: 'Javob bir necha daqiqada Telegramda keladi', online: 'Onlayn 24/7', newOrder: 'Yangi buyurtma', video: 'Video', chatTelegram: 'Telegramda yozish', callNow: 'Qo\'ng\'iroq qilish',
    about: 'Do\'kon haqida', admin: 'Admin panel', registered: 'Ro\'yxatdan o\'tgan', notRegistered: 'Ro\'yxatdan o\'tmagan',
    register: 'Ro\'yxatdan o\'tish', registerNow: 'Ro\'yxatdan o\'tish kerak', registerHint: 'Buyurtma berish uchun 3 qadamda ro\'yxatdan o\'ting',
    step1: 'Ma\'lumotlar', step2: 'Telefon', step3: 'Manzil', firstName: 'Ism', lastName: 'Familiya',
    sharePhone: 'Raqamni ulashish', phoneHint: 'Raqamni +998 XX XXX XX XX ko\'rinishida kiriting',
    finish: 'Tugatish', toShop: 'Do\'konga o\'tish', welcome: 'Xush kelibsiz',
    builderTitle: 'Ismingizni bitamiz', nameOnRug: 'Kovrikdagi ism', font: 'Shrift', template: 'Joylashuv',
    arabicPhrase: 'Arabcha ibora', arabicOn: 'Qo\'shilgan', arabicOff: 'Yo\'q', rugColor: 'Kovrik rangi',
    checkName: 'Ismning yozilishini tekshiring. Tayyorlangandan keyin o\'zgartirish mumkin emas.',
    basePrice: 'Asosiy narx', perChar: 'Har bir harf', arabicExtra: 'Arabcha ibora uchun', nameEmpty: 'Ismni kiriting',
    loginNeeded: 'Avval ro\'yxatdan o\'ting', goReg: 'Ro\'yxatdan o\'tish',
    aboutText: 'Javzi Joynamoz, ismingiz bitilgan muborak joynamozlar ustaxonasi. Har bir buyurtma qo\'lda, mehr bilan tayyorlanadi. Yozuv oltin rangda bitiladi.',
    workingHours: 'Ish vaqti', callUs: 'Qo\'ng\'iroq qilish', writeUs: 'Yozish',
    allCategories: 'Barcha kategoriyalar', sort: 'Tartib', sortPopular: 'Ommabop', sortCheap: 'Arzon narx',
    sortExp: 'Qimmat narx', sortNew: 'Yangi', sortRating: 'Reyting', filters: 'Filtrlar', priceFrom: 'Narx dan',
    priceTo: 'gacha', onlyCustom: 'Faqat ismli', inStock: 'Omborda bor', reset: 'Tozalash', found: 'topildi',
    nothingFound: 'Hech narsa topilmadi', nothingFoundSub: 'Boshqa so\'z yoki filtr bilan urinib ko\'ring',
    added: 'Savatga qo\'shildi', saved: 'Saqlandi', error: 'Xatolik', tryAgain: 'Qayta urinish', loading: 'Yuklanmoqda',
    confirm: 'Tasdiqlash', yes: 'Ha', no: 'Yo\'q', choose: 'Tanlang', optional: 'majburiy emas',
    orderItems: 'Buyurtma tarkibi', nameOnRugShort: 'Ism', deliveryDays: 'Muddat', orderDate: 'Sana',
    minOrder: 'Minimal buyurtma', free: 'Bepul', copiedCard: 'Karta raqami nusxalandi',
    adminPanel: 'Boshqaruv', dashboard: 'Statistika', products: 'Mahsulotlar', categories: 'Kategoriyalar',
    customers: 'Mijozlar', banners: 'Bannerlar', promos: 'Promo kodlar', settings: 'Sozlamalar', broadcast: 'Xabar yuborish',
    revenueToday: 'Bugungi tushum', revenueWeek: 'Haftalik tushum', revenueMonth: 'Oylik tushum', ordersToday: 'Bugungi buyurtmalar',
    newOrders: 'Yangi buyurtmalar', clients: 'Mijozlar', topProducts: 'Top mahsulotlar', lastOrders: 'Oxirgi buyurtmalar',
    addProduct: 'Mahsulot qo\'shish', editProduct: 'Mahsulotni tahrirlash', titleUz: 'Nomi (uz)', titleRu: 'Nomi (ru)',
    descUz: 'Tavsif (uz)', descRu: 'Tavsif (ru)', price: 'Narx', oldPrice: 'Eski narx', category: 'Kategoriya',
    images: 'Rasmlar', addPhoto: 'Rasm qo\'shish', sizes: 'O\'lchamlar', colors: 'Ranglar', active: 'Faol',
    featured: 'Xit', isNew: 'Yangi', isCustom: 'Ism qo\'shish mumkin', delete: 'O\'chirish', save: 'Saqlash',
    shopName: 'Do\'kon nomi', supportUsername: 'Yordam username', bankCard: 'Karta raqami', cardHolder: 'Karta egasi',
    deliveryMethods: 'Yetkazish usullari', paymentMethods: 'To\'lov usullari', admins: 'Adminlar',
    broadcastText: 'Xabar matni', segment: 'Kimga', segAll: 'Barcha mijozlar', segWith: 'Buyurtma berganlar',
    segNo: 'Buyurtmasizlar', sendTest: 'O\'zimga sinov', sent: 'Yuborildi', failed: 'Xato',
    moderate: 'Moderatsiya', approve: 'Tasdiqlash', reject: 'Rad etish', block: 'Bloklash', unblock: 'Blokdan chiqarish',
    blocked: 'Bloklangan', spent: 'Xarid summasi', ordersCount: 'Buyurtmalar', noAccess: 'Ruxsat yo\'q',
    basePriceField: 'Asosiy narx (konstruktor)', perCharField: 'Har bir harf narxi', arabicField: 'Arabcha ibora narxi',
    maxLen: 'Maksimal uzunlik', fonts: 'Shriftlar', templates: 'Shablonlar', hidden: 'Yashirilgan',
  },
  ru: {
    home: 'Главная', catalog: 'Каталог', builder: 'Конструктор', orders: 'Заказы', profile: 'Профиль',
    search: 'Поиск', cart: 'Корзина', favorites: 'Избранное', language: 'Язык', back: 'Назад',
    heroTitle: 'Коврик с вашим <b>именем вручную</b>', heroSub: 'Каждый коврик выжигается вручную, имя золотого цвета. Идеальный подарок.',
    heroCta: 'Создать свой коврик', heroCta2: 'Смотреть каталог',
    hits: 'Хиты', new: 'Новинки', sale: 'Скидки', all: 'Все',
    makeCustom: 'Создайте со своим именем', makeCustomSub: 'Выберите имя, шрифт и узор сами',
    addCart: 'В корзину', buyNow: 'Заказать сразу', inCart: 'В корзине', outStock: 'Нет в наличии',
    size: 'Размер', color: 'Цвет', qty: 'Кол-во', desc: 'Описание', reviews: 'Отзывы', noReviews: 'Отзывов пока нет',
    solderNote: 'Имя наносится вручную паяльником. Цвет надписи золотой (это цвет, не настоящее золото).',
    days: 'Срок изготовления', daysUnit: 'дн.', material: 'Материал', stockLeft: 'В наличии', pcs: 'шт',
    related: 'Похожие товары', share: 'Поделиться',
    emptyCart: 'Корзина пуста', emptyCartSub: 'Выберите товар из каталога или создайте коврик со своим именем',
    emptyOrders: 'Заказов нет', emptyOrdersSub: 'Сделайте первый заказ, мы изготовим его вручную',
    emptyFav: 'В избранном пусто', emptyFavSub: 'Нажимайте на сердечко у понравившихся товаров',
    subtotal: 'Товары', delivery: 'Доставка', discount: 'Скидка', total: 'Итого',
    promo: 'Промокод', apply: 'Применить', promoOk: 'Промокод применён', promoBad: 'Промокод неверный',
    toCheckout: 'Оформить заказ', clear: 'Очистить',
    checkout: 'Оформление', step: 'Шаг', stepAddress: 'Адрес', stepDelivery: 'Доставка',
    stepPayment: 'Оплата', stepConfirm: 'Подтверждение', next: 'Продолжить', placeOrder: 'Оформить заказ',
    newAddress: 'Новый адрес', savedAddresses: 'Сохранённые адреса', noAddresses: 'Адресов нет',
    region: 'Область', city: 'Город / район', district: 'Махалля', street: 'Улица, дом', landmark: 'Ориентир',
    myLocation: 'Моя геолокация', searchAddress: 'Поиск адреса', mapHint: 'Перетащите метку на карте',
    comment: 'Комментарий', phone: 'Телефон', copyCard: 'Скопировать номер карты', copied: 'Скопировано',
    receipt: 'Загрузить чек об оплате', receiptDone: 'Чек загружен', payRequisites: 'Реквизиты',
    receiptNote: 'Загрузите чек, оплата проверяется до 15 минут', customerWish: 'Пожелание клиента', uploadHint: 'Нажмите, чтобы загрузить', receiptRequired: 'Сначала загрузите чек об оплате',
    checkHint: 'Чек проверят в течение 15 минут', verification: 'Проверяется', supportAsk: 'Если есть вопрос, напишите в поддержку',
    regFast: 'Заполнить из Telegram', phoneSent: 'Запрос отправлен в Telegram — разрешите', phoneManual: 'Введите номер вручную: +998 XX XXX XX XX', errAuth: 'Откройте приложение заново через бота', errNetwork: 'Нет связи с сервером. Проверьте интернет', geoSaving: 'Определяем адрес...', geoLocating: 'Определяем местоположение...', geoHint: '📍 Поделитесь локацией — адрес заполнится сам', geoSearching: 'Поиск...', geoDenied: 'Нет доступа к геолокации. Выберите на карте или через поиск', geoNeedPermission: 'Разрешите геолокацию в Telegram', commentPh: 'Комментарий, например: позвоните мне', addrRequired: 'Укажите адрес', phoneRequired: 'Введите корректный телефон', registerFirst: 'Сначала зарегистрируйтесь',
    orderSuccess: 'Заказ принят', orderSuccessSub: 'Оператор скоро свяжется с вами',
    myOrders: 'Мои заказы', orderHistory: 'История заказов', favoritesSub: 'Сохранённые товары', orderNo: 'Номер заказа', status: 'Статус', repeat: 'Повторить заказ', cancel: 'Отменить',
    cancelConfirm: 'Отменить заказ?', leaveReview: 'Оставить отзыв', writeReview: 'Ваш отзыв',
    send: 'Отправить', contactShop: 'Связаться с магазином', timeline: 'История заказа',
    st_new: 'Новый', st_confirmed: 'Подтверждён', st_making: 'В изготовлении', st_ready: 'Готов',
    st_delivering: 'В доставке', st_delivered: 'Доставлен', st_cancelled: 'Отменён',
    pay_paid: 'Оплачен', pay_unpaid: 'Не оплачен', pay_pending: 'Проверяется',
    profileTitle: 'Профиль', myData: 'Мои данные', addresses: 'Мои адреса', support: 'Поддержка', appearance: 'Тема', auto: 'Авто', day: 'День', night: 'Ночь', photo: 'Фото', nameStitch: 'Вышивка имени', footerNote: 'Доставка по Узбекистану · Наличные или карта · Заказы принимаем 24/7', videoHint: 'Ссылка на MP4. Видео появится плеером в карточке товара.', faqTitle: 'Частые вопросы', chatInbox: 'Чат', writeUs: 'Написать нам', supportHint: 'Ответим в Telegram в течение нескольких минут', online: 'Онлайн 24/7', newOrder: 'Новый заказ', video: 'Видео', chatTelegram: 'Написать в Telegram', callNow: 'Позвонить',
    about: 'О магазине', admin: 'Админ панель', registered: 'Зарегистрирован', notRegistered: 'Не зарегистрирован',
    register: 'Регистрация', registerNow: 'Нужна регистрация', registerHint: 'Пройдите 3 шага, чтобы оформлять заказы',
    step1: 'Данные', step2: 'Телефон', step3: 'Адрес', firstName: 'Имя', lastName: 'Фамилия',
    sharePhone: 'Поделиться номером', phoneHint: 'Введите номер в формате +998 XX XXX XX XX',
    finish: 'Завершить', toShop: 'Перейти в магазин', welcome: 'Добро пожаловать',
    builderTitle: 'Вышиваем ваше имя', nameOnRug: 'Имя на коврике', font: 'Шрифт', template: 'Расположение',
    arabicPhrase: 'Арабская фраза', arabicOn: 'Добавлена', arabicOff: 'Нет', rugColor: 'Цвет коврика',
    checkName: 'Проверьте написание имени. После изготовления изменить его нельзя.',
    basePrice: 'Базовая цена', perChar: 'За символ', arabicExtra: 'За арабскую вязь', nameEmpty: 'Введите имя',
    loginNeeded: 'Сначала зарегистрируйтесь', goReg: 'Регистрация',
    aboutText: 'Javzi Joynamoz, мастерская именных молитвенных ковриков. Каждый заказ изготавливается вручную, с любовью. Надпись выполняется золотым цветом.',
    workingHours: 'Часы работы', callUs: 'Позвонить', writeUs: 'Написать',
    allCategories: 'Все категории', sort: 'Сортировка', sortPopular: 'Популярные', sortCheap: 'Дешевле',
    sortExp: 'Дороже', sortNew: 'Новые', sortRating: 'По рейтингу', filters: 'Фильтры', priceFrom: 'Цена от',
    priceTo: 'до', onlyCustom: 'Только именные', inStock: 'В наличии', reset: 'Сбросить', found: 'найдено',
    nothingFound: 'Ничего не найдено', nothingFoundSub: 'Попробуйте другое слово или фильтр',
    added: 'Добавлено в корзину', saved: 'Сохранено', error: 'Ошибка', tryAgain: 'Повторить', loading: 'Загрузка',
    confirm: 'Подтвердить', yes: 'Да', no: 'Нет', choose: 'Выберите', optional: 'необязательно',
    orderItems: 'Состав заказа', nameOnRugShort: 'Имя', deliveryDays: 'Срок', orderDate: 'Дата',
    minOrder: 'Минимальный заказ', free: 'Бесплатно', copiedCard: 'Номер карты скопирован',
    adminPanel: 'Управление', dashboard: 'Статистика', products: 'Товары', categories: 'Категории',
    customers: 'Клиенты', banners: 'Баннеры', promos: 'Промокоды', settings: 'Настройки', broadcast: 'Рассылка',
    revenueToday: 'Выручка сегодня', revenueWeek: 'Выручка за неделю', revenueMonth: 'Выручка за месяц', ordersToday: 'Заказов сегодня',
    newOrders: 'Новые заказы', clients: 'Клиенты', topProducts: 'Топ товаров', lastOrders: 'Последние заказы',
    addProduct: 'Добавить товар', editProduct: 'Редактировать товар', titleUz: 'Название (uz)', titleRu: 'Название (ru)',
    descUz: 'Описание (uz)', descRu: 'Описание (ru)', price: 'Цена', oldPrice: 'Старая цена', category: 'Категория',
    images: 'Фото', addPhoto: 'Добавить фото', sizes: 'Размеры', colors: 'Цвета', active: 'Активен',
    featured: 'Хит', isNew: 'Новинка', isCustom: 'Можно добавить имя', delete: 'Удалить', save: 'Сохранить',
    shopName: 'Название магазина', supportUsername: 'Username поддержки', bankCard: 'Номер карты', cardHolder: 'Владелец карты',
    deliveryMethods: 'Способы доставки', paymentMethods: 'Способы оплаты', admins: 'Админы',
    broadcastText: 'Текст сообщения', segment: 'Кому', segAll: 'Все клиенты', segWith: 'С заказами',
    segNo: 'Без заказов', sendTest: 'Тест себе', sent: 'Отправлено', failed: 'Ошибок',
    moderate: 'Модерация', approve: 'Одобрить', reject: 'Отклонить', block: 'Заблокировать', unblock: 'Разблокировать',
    blocked: 'Заблокирован', spent: 'Сумма покупок', ordersCount: 'Заказы', noAccess: 'Нет доступа',
    basePriceField: 'Базовая цена (конструктор)', perCharField: 'Цена за символ', arabicField: 'Надбавка за арабику',
    maxLen: 'Максимальная длина', fonts: 'Шрифты', templates: 'Шаблоны', hidden: 'Скрыт',
  },
};
const t = (k) => (T[S.lang] && T[S.lang][k]) || T.uz[k] || k;
const statusName = (s) => t('st_' + s) || s;
const payName = (s) => t('pay_' + (s || 'unpaid')) || s;

/* ---------- rug art ---------- */
Object.assign(T.uz, {
  giftTitle: "Sovg'a", giftWrap: "Sovg'a qog'ozi va lenta", giftText: "Tabrik matni", giftTextPh: "Masalan: To'yga sovg'a, baxt tilaymiz!",
  points: 'Bonus ballar', usePoints: 'Ballarni ishlatish', pointsAvail: 'Mavjud', myPoints: 'Bonuslarim',
  bundle: '2+ dona chegirma', refTitle: "Do'stni taklif qilish", refHint: "Taklif qiling — ikkalangizga 10 000 ball",
  refCopy: 'Havolani nusxalash', birthday: "Tug'ilgan kun", birthdayHint: "Shu kuni sovg'a va chegirma yuboramiz",
  firstOrder: 'Birinchi buyurtmaga −10%', promoEnds: 'Tugashiga', pointsEarned: 'Ball qo\'shiladi', giftLabel: "Sovg'a uchun",
  birthdaySaved: 'Saqlandi', ball: 'ball', copyDone: 'Nusxalandi', bdLocked: "O'zgartirib bo'lmaydi", bdBad: "Sana noto'g'ri. TT.OO.YYYY",
});
Object.assign(T.ru, {
  giftTitle: 'Подарок', giftWrap: 'Подарочная упаковка и лента', giftText: 'Текст открытки', giftTextPh: 'Например: Подарок на свадьбу, желаем счастья!',
  points: 'Бонусные баллы', usePoints: 'Списать баллы', pointsAvail: 'Доступно', myPoints: 'Мои бонусы',
  bundle: 'Скидка от 2 шт', refTitle: 'Пригласить друга', refHint: 'Пригласите — обоим по 10 000 баллов',
  refCopy: 'Скопировать ссылку', birthday: 'День рождения', birthdayHint: 'В этот день пришлём подарок и скидку',
  firstOrder: 'Первый заказ −10%', promoEnds: 'До конца', pointsEarned: 'Начислим баллов', giftLabel: 'Для подарка',
  birthdaySaved: 'Сохранено', ball: 'баллов', copyDone: 'Скопировано', bdLocked: 'Изменить нельзя', bdBad: 'Неверная дата. ДД.ММ.ГГГГ',
});
const PAL = {
  emerald: { a: '#17453A', b: '#0A241C', trim: '#D9B75F', label: { uz: 'Zumrad', ru: 'Изумрудный' } },
  maroon: { a: '#4A1726', b: '#280B14', trim: '#E0BE72', label: { uz: 'Bordo', ru: 'Бордовый' } },
  navy: { a: '#152B4C', b: '#0A1730', trim: '#D9B75F', label: { uz: "To'q ko'k", ru: 'Синий' } },
  cream: { a: '#EFE6D2', b: '#D8C8A6', trim: '#8C6F2E', label: { uz: 'Krem', ru: 'Кремовый' } },
  black: { a: '#1E1E1E', b: '#0A0A0A', trim: '#D9B75F', label: { uz: 'Qora', ru: 'Чёрный' } },
  rose: { a: '#4A2430', b: '#2A1119', trim: '#E7A96B', label: { uz: 'Pushti', ru: 'Розовый' } },
  sand: { a: '#3B3222', b: '#221C12', trim: '#E0BE72', label: { uz: "Qumrang", ru: 'Песочный' } },
};
const palOf = (k) => PAL[String(k || '').toLowerCase()] || PAL.emerald;
const colorLabel = (k) => { const p = PAL[String(k || '').toLowerCase()]; return p ? (p.label[S.lang] || p.label.uz) : String(k || ''); };

function rugArt(o) {
  o = o || {};
  const p = palOf(o.pal);
  const id = 'r' + Math.random().toString(36).slice(2, 9);
  const name = o.name || '';
  const font = o.font || "'Amiri', serif";
  const tpl = o.template || 'center';
  const arabic = o.arabic || '';
  const fs = name.length > 11 ? 20 : name.length > 7 ? 24 : 28;
  const ty = tpl === 'top' ? 128 : tpl === 'bottom' ? 286 : 210;
  let nameEl = '';
  if (name) {
    if (tpl === 'arc') {
      nameEl = `<path id="${id}p" d="M74 224 Q150 158 226 224" fill="none"/>
      <text font-family="${font}" font-size="${fs}" font-weight="700" fill="#F6E2A6" text-anchor="middle" filter="url(#${id}g)"><textPath href="#${id}p" startOffset="50%">${esc(name)}</textPath></text>`;
    } else {
      nameEl = `<text x="150" y="${ty}" font-family="${font}" font-size="${fs}" font-weight="700" fill="#F6E2A6" text-anchor="middle" filter="url(#${id}g)" letter-spacing="1">${esc(name)}</text>`;
    }
  }
  return `<svg viewBox="0 0 300 340" xmlns="http://www.w3.org/2000/svg" class="rug" preserveAspectRatio="xMidYMid meet" role="img">
  <defs>
    <linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></linearGradient>
    <pattern id="${id}pt" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M18 3 L33 18 L18 33 L3 18 Z" fill="none" stroke="${p.trim}" stroke-opacity=".26"/>
      <circle cx="18" cy="18" r="2.4" fill="${p.trim}" fill-opacity=".2"/>
    </pattern>
    <filter id="${id}g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="300" height="340" rx="18" fill="url(#${id}bg)"/>
  <rect width="300" height="340" rx="18" fill="url(#${id}pt)"/>
  <rect x="9" y="9" width="282" height="322" rx="13" fill="none" stroke="${p.trim}" stroke-width="2" stroke-opacity=".9"/>
  <rect x="15" y="15" width="270" height="310" rx="10" fill="none" stroke="${p.trim}" stroke-width=".7" stroke-opacity=".5"/>
  <path d="M46 320 V142 Q46 74 150 54 Q254 74 254 142 V320" fill="none" stroke="${p.trim}" stroke-width="2" stroke-opacity=".65"/>
  <path d="M55 320 V145 Q55 83 150 63 Q245 83 245 145 V320" fill="url(#${id}pt)" opacity=".5"/>
  <g fill="none" stroke="${p.trim}" stroke-width="1.1" stroke-opacity=".8">
    <path d="M24 24 l12 12 -12 12 -12 -12 z"/><path d="M276 24 l-12 12 12 12 12 -12 z"/>
    <path d="M24 316 l12 -12 12 12 -12 12 z"/><path d="M276 316 l-12 -12 -12 12 12 12 z"/>
    <path d="M150 30 l7 8 -7 8 -7 -8 z" fill="${p.trim}" fill-opacity=".5" stroke="none"/>
  </g>
  ${nameEl}
  ${arabic ? `<text x="150" y="${tpl === 'bottom' ? 320 : 308}" font-family="'Amiri', serif" font-size="15" fill="${p.trim}" text-anchor="middle" opacity=".95" direction="rtl">${esc(arabic)}</text>` : ''}
  <g stroke="${p.trim}" stroke-width="1.6" stroke-opacity=".55">
    ${Array.from({ length: 13 }).map((_, i) => `<path d="M${30 + i * 20} 326 v8"/>`).join('')}
  </g>
</svg>`;
}

/* ---------- state ---------- */
const S = {
  ready: false, route: 'home', params: {}, stack: [], lang: 'uz',
  settings: {}, categories: [], products: [], banners: [], user: null, isAdmin: false, chatUnread: 0,
  favorites: [], cartCount: 0, cart: [], subtotal: 0, addresses: [], orders: [], ordersCount: null, bonusPoints: null,
  product: null, reviews: [], related: [], imgIndex: 0,
  catalog: { q: '', cat: '', sort: 'popular', min: '', max: '', onlyCustom: false, inStock: false, showFilters: false },
  builder: { name: '', font: 'amiri', template: 'center', arabic: false, pal: 'emerald' },
  support: { text: '', sent: false, sending: false, faq: [], thread: [] },
  theme: (typeof localStorage !== 'undefined' && localStorage.getItem('jj_theme')) || 'auto',
  checkout: { step: 1, address: null, delivery: '', payment: '', promo: '', discount: 0, comment: '', phone: '', receipt: '', token: '', placing: false, showNew: false, gift: false, giftText: '', pointsUsed: 0 },
  reg: { step: 1, first_name: '', last_name: '', phone: '', address: { region: '', city: '', district: '', street: '', landmark: '', lat: 0, lng: 0 } },
  admin: { tab: 'dash', stats: null, orders: [], products: [], categories: [], promos: [], reviews: [], customers: [], settings: null, order: null, editing: null, loading: false },
};
const t_ = t;
const CAT_ICONS = { '🕌': 'mosque', '🎁': 'gift', '📿': 'beads', '🧶': 'bag', '✒️': 'pen', '📦': 'box', '💎': 'star' };
function catIco(c) {
  const raw = String((c && c.icon) || '').trim();
  const key = CAT_ICONS[raw];
  if (key) return ic(key);
  if (raw && !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(raw)) return `<span>${esc(raw)}</span>`;
  return ic('grid');
}

/* ---------- api ---------- */
function reEncodeInit(init) {
  if (!init || typeof init !== 'string') return init;
  return init.split('&').map((pair) => {
    const i = pair.indexOf('=');
    if (i < 0) return pair;
    return pair.slice(0, i) + '=' + encodeURIComponent(pair.slice(i + 1));
  }).join('&');
}
function stripSig(init) {
  if (!init || typeof init !== 'string' || init.indexOf('signature=') === -1) return init;
  return init.split('&').filter((p) => p.indexOf('signature=') !== 0).join('&');
}
let AUTH_MODE = null; // 'stripped' | 'full' — whichever the server accepts for this session
async function post(url, body) {
  if (!body || typeof body.initData !== 'string' || !body.initData) return postRaw(url, body);
  const full = body.initData;
  if (AUTH_MODE === 'full') return postRaw(url, Object.assign({}, body, { initData: full }));
  if (AUTH_MODE === 're') return postRaw(url, Object.assign({}, body, { initData: reEncodeInit(full) }));
  if (AUTH_MODE === 'stripped') return postRaw(url, Object.assign({}, body, { initData: stripSig(full) }));
  const tries = [stripSig(full), full, reEncodeInit(full)];
  let res = null;
  for (let i = 0; i < tries.length; i++) {
    res = await postRaw(url, Object.assign({}, body, { initData: tries[i] }));
    if (!(res && res.ok === false && res.error === 'auth')) {
      AUTH_MODE = i === 0 ? 'stripped' : (i === 1 ? 'full' : 're');
      return res;
    }
  }
  AUTH_MODE = 'stripped';
  return res;
}
async function postRaw(url, body) {
  let last = { ok: false, error: 'network' };
  for (let i = 0; i < 3; i++) {
    try {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 16000);
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
      clearTimeout(to);
      if (res.status >= 500 && i < 2) { await new Promise((r) => setTimeout(r, 500 + i * 700)); continue; }
      try {
        const data = await res.json();
        if (data && typeof data === 'object') return data;
        return { ok: res.ok, data };
      } catch (e) {
        last = { ok: false, error: 'server', message: 'Server xatosi (' + res.status + ')' };
        if (i < 2) await new Promise((r) => setTimeout(r, 500 + i * 700));
      }
    } catch (e) {
      last = { ok: false, error: 'network', message: "Server bilan aloqa yo'q. Internetni tekshiring" };
      if (i < 2) await new Promise((r) => setTimeout(r, 500 + i * 700));
    }
  }
  return last;
}
async function api(action, payload) {
  return post(API_URL, Object.assign({ action, initData: getInit() }, payload || {}));
}
async function liveApi(action, payload) {
  return post(LIVE_URL, Object.assign({ action, initData: getInit() }, payload || {}));
}
async function apiOrder(payload) {
  return post(ORDER_URL, Object.assign({ initData: getInit() }, payload || {}));
}
async function apiProfile(action, payload) {
  return post(PROFILE_URL, Object.assign({ action, initData: getInit() }, payload || {}));
}
async function apiSettings(action, payload) {
  return post(SETTINGS_URL, Object.assign({ action, initData: getInit() }, payload || {}));
}
function msrc(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (s.startsWith('tg:')) return MEDIA_URL + '?f=' + encodeURIComponent(s.slice(3));
  return s;
}
async function uploadMedia(file, kind) {
  try {
    const fd = new FormData();
    fd.append('initData', getInit());
    fd.append('kind', kind || 'photo');
    fd.append('file', file, file.name || (kind === 'video' ? 'video.mp4' : 'photo.jpg'));
    const r = await fetch(MEDIA_URL, { method: 'POST', body: fd });
    const j = await r.json();
    return j && j.ok ? String(j.ref || '') : '';
  } catch (e) { return ''; }
}
async function apiChat(action, payload) {
  return post(CHAT_URL, Object.assign({ action, initData: getInit() }, payload || {}));
}
async function apiPreview(payload) {
  try { return await post(PREVIEW_URL, Object.assign({ initData: getInit() }, payload || {})); } catch (e) { return { ok: false }; }
}

/* Renders the custom rug exactly as it will be made and returns a JPEG data URL */
async function rugPreviewJpeg(item) {
  try {
    const svg = rugArt({
      pal: item.color || 'emerald',
      name: item.custom_name || '',
      font: item.custom_font || undefined,
      template: item.custom_template || 'center',
    });
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    const img = new Image();
    img.decoding = 'sync';
    img.src = src;
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const W = 640, H = 760;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#121815'); bg.addColorStop(1, '#0B0F0E');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const sc = Math.min((W - 72) / 300, (H - 190) / 340);
    const dw = 300 * sc, dh = 340 * sc;
    ctx.drawImage(img, (W - dw) / 2, 46, dw, dh);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F3E3B4';
    ctx.font = '700 34px -apple-system, "Inter", "Segoe UI", sans-serif';
    const nm = String(item.custom_name || '').slice(0, 24);
    ctx.fillText(nm, W / 2, H - 74);
    ctx.fillStyle = 'rgba(255,255,255,.62)';
    ctx.font = '500 20px -apple-system, "Inter", "Segoe UI", sans-serif';
    ctx.fillText([item.title || '', colorLabel(item.color), item.custom_font, item.custom_template].filter(Boolean).join(' · ').slice(0, 60), W / 2, H - 38);
    return cv.toDataURL('image/jpeg', 0.82);
  } catch (e) { return ''; }
}
function toast(msg, isErr) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'on' + (isErr ? ' err' : '');
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = ''; }, 2600);
}

/* ---------- theme (auto / light / dark) ---------- */
function applyTheme(mode) {
  const pref = mode || localStorage.getItem('jj_theme') || 'auto';
  const dark = pref === 'dark' || (pref === 'auto' && (((tg && tg.colorScheme) === 'dark') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)));
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try {
    if (tg && tg.setHeaderColor) tg.setHeaderColor(dark ? '#0D1110' : '#F9F9F9');
    if (tg && tg.setBackgroundColor) tg.setBackgroundColor(dark ? '#0B0F0E' : '#F2F2F7');
  } catch (e) { }
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', dark ? '#0B0F0E' : '#F2F2F7');
  return dark;
}

/* ---------- intro splash (video) ---------- */
(function () {
  const t0 = Date.now(); let ready = false, gone = false;
  const MIN = 2600, MAX = 10500;
  function kill() {
    if (gone) return; gone = true;
    const sp = document.getElementById('splash'); if (!sp) return;
    sp.style.opacity = '0'; sp.style.pointerEvents = 'none';
    setTimeout(() => { try { const v = document.getElementById('introv'); if (v) v.pause(); sp.remove(); } catch (e) { } }, 520);
  }
  window.__applyIntro = function (s) {
    try {
      const v = document.getElementById('introv'); if (!v) return;
      const on = String(s.intro_on == null ? '1' : s.intro_on) !== '0';
      if (!on) { kill(); return; }
      const ref = s.intro_video ? msrc(s.intro_video) : '';
      if (ref && v.getAttribute('data-src') !== ref) {
        v.setAttribute('data-src', ref);
        v.src = ref;
        try { v.play(); } catch (e) { }
      }
    } catch (e) { }
  };
  window.__hideIntro = function (force) {
    if (force) return kill();
    ready = true;
    const wait = Math.max(0, MIN - (Date.now() - t0));
    setTimeout(() => { const v = document.getElementById('introv'); if (!v || v.ended || v.paused || v.error) kill(); }, wait);
  };
  document.addEventListener('DOMContentLoaded', () => {
    const v = document.getElementById('introv'), sk = document.getElementById('introskip'), sp = document.getElementById('splash');
    if (sk) sk.onclick = (e) => { e.stopPropagation(); kill(); };
    if (sp) sp.addEventListener('click', () => { if (ready) kill(); });
    if (v) {
      v.addEventListener('ended', () => { if (ready) kill(); else { const iv = setInterval(() => { if (ready) { clearInterval(iv); kill(); } }, 100); } });
      v.addEventListener('error', () => { if (ready) kill(); });
      const p = v.play && v.play(); if (p && p.catch) p.catch(() => { setTimeout(() => ready && kill(), 600); });
    }
  });
  setTimeout(kill, MAX);
})();

/* ---------- boot ---------- */
async function boot() {
  try { $('#app').innerHTML = skHome(); } catch (e) { }
  const initialHash = (location.hash || '').replace(/^#\/?/, '');
  try {
    applyTheme();
    if (tg) {
      tg.ready(); tg.expand();
      if (tg.onEvent) {
        try { tg.onEvent('themeChanged', () => applyTheme()); } catch (e) { }
        try { tg.onEvent('contactRequested', onTgContact); } catch (e) { }
        try { tg.onEvent('contactRequested', onTgContact); } catch (e) { }
      }
    }
    const r = await api('bootstrap');
    try { if (r && r.ok && r.settings && window.__applyIntro) window.__applyIntro(r.settings); } catch (e) { }
    if (!r.ok) throw new Error(r.message || 'load');
    S.settings = r.settings || {};
    S.categories = r.categories || [];
    S.products = r.products || [];
    S.banners = r.banners || [];
    S.user = r.user || null;
    S.isAdmin = !!r.isAdmin;
    S.favorites = r.favorites || [];
    S.cartCount = r.cartCount || 0;
    S.lang = (S.user && S.user.language) || localStorage.getItem('jj_lang') || 'uz';
    S.ready = true;
    render();
    captureRef();
    apiProfile('info').then((pr) => {
      if (pr && pr.ok) {
        S.ordersCount = Number(pr.orders || 0);
        S.bonusPoints = Number(pr.bonus_points || 0);
        render();
      }
    }).catch(() => { });
    try {
      const qp = new URLSearchParams(location.search);
      const panel = qp.get('admin') || '';
      if (S.isAdmin && panel) {
        S.admin.tab = panel === 'chat' ? 'chat' : (S.admin.tab || 'dash');
        S.admin.tab_loaded = false;
        if (qp.get('tid')) S.admin.chatTid = Number(qp.get('tid'));
        go('admin', {}, false);
      }
      const sp = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param;
      if (sp && String(sp).startsWith('p_')) loadProduct(String(sp).slice(2));
      else if (initialHash) {
        const [hr, hid] = initialHash.split('/');
        if (hr === 'product' && hid) loadProduct(hid);
        else if (views[hr]) go(hr, {}, false);
      }
    } catch (e) { }
    window.__hideIntro && window.__hideIntro(false);
    startLive();
  } catch (e) {
    $('#app').innerHTML = `<div class="screen"><div class="empty"><div class="ar">سبحان الله</div><h3>${esc(t('error'))}</h3><p>${esc(String(e.message || e))}</p><button class="btn" data-act="reboot">${esc(t('tryAgain'))}</button></div></div>`;
  }
}

/* ---------- navigation ---------- */
function go(route, params, push = true) {
  if (push && S.route !== route) S.stack.push({ route: S.route, params: S.params });
  S.route = route;
  S.params = params || {};
  window.scrollTo({ top: 0, behavior: 'instant' });
  render();
  if (route === 'support' && !(S.support && S.support.faq && S.support.faq.length)) {
    liveApi('faq').then((r) => { if (r && r.ok) { S.support.faq = r.faq || []; if (S.route === 'support') render(); } });
  }
}
function back() {
  const prev = S.stack.pop();
  if (prev) { S.route = prev.route; S.params = prev.params; render(); }
  else go('home', {}, false);
}

/* ---------- skeletons ---------- */
const skLine = (w = '100%', h = 11) => `<div class="sk sk-line" style="width:${w};height:${h}px"></div>`;
const skCard = () => `<div class="sk-card"><div class="sk sk-img"></div><div class="sk-body">
  <div class="sk sk-line" style="width:88%"></div><div class="sk sk-line" style="width:58%"></div>
  <div class="sk sk-line" style="width:46%;height:15px;margin-bottom:0"></div></div></div>`;
const skGrid = (n = 4) => `<div class="sk-grid">${Array.from({ length: n }, skCard).join('')}</div>`;
const skRail = (n = 3) => `<div class="sk-row">${Array.from({ length: n }, () => `<div class="sk-card"><div class="sk sk-img"></div><div class="sk-body">${skLine('86%')}${skLine('52%')}</div></div>`).join('')}</div>`;
const skList = (n = 3) => Array.from({ length: n }, () => `<div class="sk-list"><div class="sk im"></div><div style="flex:1"><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line" style="width:44%"></div><div class="sk sk-line" style="width:34%;height:14px;margin-bottom:0"></div></div></div>`).join('');
const skHome = () => `${header()}
  <div class="screen">
    <div class="sk sk-line" style="height:42px;border-radius:14px;margin:10px 0 14px"></div>
    <div class="sk sk-hero"></div>
    <div class="sk-cat">${Array.from({ length: 5 }, () => `<div class="it"><div class="sk sq"></div><div class="sk tx"></div></div>`).join('')}</div>
    <div class="sk sk-line" style="width:36%;height:18px;margin:0 0 10px"></div>
    ${skRail(3)}
    ${skGrid(4)}
  </div>${nav()}`;
const skPage = (rows = 3) => `<div class="screen" style="padding-top:14px">${skList(rows)}</div>`;

/* ---------- shared components ---------- */
const cartBadge = () => S.cartCount ? `<i class="badge">${S.cartCount}</i>` : '';

function header(opts) {
  opts = opts || {};
  if (opts.back) {
    return `<div class="hdr">
      <button class="nav-back" data-act="back" aria-label="${esc(t('back'))}">${ic('back')}<span>${esc(opts.backLabel || t('back'))}</span></button>
      <div class="nav-title">${esc(opts.title || '')}</div>
      <div class="hdr-actions">${opts.right != null ? opts.right : ''}</div>
    </div>`;
  }
  const right = opts.right != null ? opts.right : `
    <button class="icon-btn" data-act="go" data-val="favorites" aria-label="${esc(t('favorites'))}">${ic('heart')}</button>
    <button class="icon-btn" data-act="go" data-val="cart" aria-label="${esc(t('cart'))}">${ic('cart')}${cartBadge()}</button>`;
  const secTitle = t(S.route) !== S.route ? t(S.route) : '';
  const brand = S.route === 'home'
    ? `<div class="logo"><div class="logo-mark"><svg viewBox="0 0 24 24" fill="none" stroke="#F1D98A" stroke-width="1.6" stroke-linecap="round"><path d="M17.5 6.6a6.4 6.4 0 1 0 0 10.8 7.6 7.6 0 1 1 0-10.8z"/><circle cx="19.6" cy="8.2" r=".95" fill="#F1D98A" stroke="none"/></svg></div>
      <div><div class="logo-name">Javzi Joynamoz</div><div class="logo-ar ar">جوازي جوينماز</div></div></div>`
    : `<div class="nav-sec">${esc(secTitle)}</div>`;
  return `<div class="hdr">
    ${brand}
    <div class="hdr-actions">${right}</div>
  </div>`;
}

function nav() {
  const items = [
    ['home', 'home', 'home'], ['catalog', 'grid', 'catalog'], ['builder', 'pen', 'builder'],
    ['orders', 'bag', 'orders'], ['profile', 'user', 'profile'],
  ];
  return `<div class="nav">${items.map(([r, i, k]) => `<button class="nav-i ${S.route === r ? 'on' : ''}" data-act="go" data-val="${r}" aria-label="${esc(t(k))}">${ic(i)}<span>${esc(t(k))}</span></button>`).join('')}</div>`;
}

function priceBlock(p) {
  const price = Number(p.price) || 0;
  const old = Number(p.old_price) || 0;
  return `<div class="price">${price ? money(price) : `<span class="muted small">${esc(t('price'))}</span>`}${old > price ? `<span class="old">${money(old)}</span>` : ''}</div>`;
}

function productCard(p) {
  const fav = S.favorites.includes(p.id);
  const first = (p.images && p.images[0]) || '';
  const img = first
    ? `<img src="${esc(msrc(first))}" alt="${esc(p.title_uz || '')}" data-fade loading="lazy" decoding="async" onload="this.classList.add('ld')">`
    : rugArt({ pal: (p.colors && p.colors[0]) || 'emerald', name: '', template: 'center' });
  const price = Number(p.price) || 0;
  const old = Number(p.old_price) || 0;
  const off = old > price && old > 0 ? Math.round(100 - (price / old) * 100) : 0;
  const tag = off > 0 ? `<span class="tag">-${off}%</span>`
    : p.is_new ? `<span class="tag new">${esc(t('new'))}</span>`
    : p.is_featured ? `<span class="tag gold">🔥 ${esc(t('hits'))}</span>` : '';
  const rc = Number(p.rating_count || 0);
  return `<div class="card" data-act="product" data-val="${esc(p.id)}">
    <div class="thumb">${img}${tag}<button class="fav ${fav ? 'on' : ''}" data-act="fav" data-val="${esc(p.id)}" aria-label="${esc(t('favorites'))}">${ic('heart')}</button></div>
    <div class="body">
      <div class="nm">${esc(p.title_uz || p.title_ru || '')}</div>
      <div class="rate">${ic('star', 'star-ico')}${Number(p.rating_avg || 0) ? Number(p.rating_avg).toFixed(1) : '5.0'}${rc ? ` <span style="opacity:.6">(${rc})</span>` : ''}</div>
      <div class="price" style="margin-top:auto;padding-right:34px">
        ${price ? money(price) : `<span class="muted small">${esc(t('price'))}</span>`}
        ${old > price ? `<span class="old">${money(old)}</span>` : ''}
      </div>
    </div>
    <button class="add" data-act="quickadd" data-val="${esc(p.id)}" aria-label="${esc(t('addCart'))}">${ic('plus')}</button>
  </div>`;
}

const railOf = (list) => `<div class="rail">${list.map(productCard).join('')}</div>`;
const gridOf = (list) => `<div class="grid">${list.map(productCard).join('')}</div>`;

function emptyState(icon, title, sub, cta, route) {
  return `<div class="empty"><div class="ar">${icon}</div><h3>${esc(title)}</h3><p>${esc(sub)}</p>
    ${cta ? `<button class="btn" data-act="go" data-val="${route || 'catalog'}">${esc(cta)}</button>` : ''}</div>`;
}

function stPill(status) { return `<span class="st ${esc(status)}">${esc(statusName(status))}</span>`; }

function sheet(html) {
  closeSheet();
  const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.dataset.act = 'closesheet';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.id = 'sheet';
  sh.innerHTML = `<div class="grab"></div>${html}`;
  document.body.appendChild(bg); document.body.appendChild(sh);
}
function closeSheet() { const b = $('.sheet-bg'); const s = $('#sheet'); if (b) b.remove(); if (s) s.remove(); }

/* ---------- views ---------- */
const views = {};

function bundleDiscountOf(items) {
  return (items || []).reduce((s, i) => ((Number(i.quantity) || 1) >= 2 ? s + Math.round(((Number(i.unit_price) || 0) * (Number(i.quantity) || 1) * 10) / 100) : s), 0);
}
function promoCountdown() {
  const end = Date.parse(String(S.settings.promo_end || ''));
  if (!S.settings.promo_title || !end || end < Date.now()) return '';
  const left = end - Date.now();
  const d = Math.floor(left / 86400000), h = Math.floor((left % 86400000) / 3600000), m = Math.floor((left % 3600000) / 60000);
  const pad = (x) => String(x).padStart(2, '0');
  return '<div class="promostrip"><span style="color:var(--gold-2)">✦</span><b>' + esc(S.settings.promo_title) + '</b><span class="cd">' + t('promoEnds') + ' ' + (d ? d + 'k ' : '') + pad(h) + ':' + pad(m) + '</span></div>';
}
views.home = () => {
  if (!S.ready) return skHome();
  const paid = (p) => Number(p.price) > 0;
  const hits = S.products.filter((p) => p.is_featured && paid(p)).slice(0, 8);
  const news = S.products.filter((p) => p.is_new && paid(p)).slice(0, 4);
  const sales = S.products.filter((p) => Number(p.old_price) > Number(p.price) && paid(p)).slice(0, 8);
  const all = S.products.filter(paid);
  const banners = S.banners || [];
  const name = (S.user && (S.user.first_name || S.user.username)) || '';
  return `${header()}
  <div class="screen" style="padding-top:4px">
    <button class="searchbar" data-act="go" data-val="catalog">${ic('search')}<span>${esc(name ? `${t('search')}...` : t('search'))}</span>
      <span style="margin-left:auto;display:flex;gap:3px">${ic('filter')}</span></button>

    ${promoCountdown()}
    ${(S.ordersCount === 0) ? `<button class="promostrip gold" data-act="applyfirst"><b>🎁 ${esc(t('firstOrder'))}</b><span class="cd">FIRST10</span></button>` : ''}
    ${(() => {
      const hb = (S.settings && S.settings.hero_bg) ? msrc(S.settings.hero_bg) : '';
      const inner = `<div class="ar">بسم الله الرحمن الرحيم</div>
      <h1>${t('heroTitle')}</h1>
      <p>${esc(t('heroSub'))}</p>
      <div class="hero-btns">
        <button class="btn gold" data-act="go" data-val="builder">${ic('pen')}${esc(t('heroCta'))}</button>
        <button class="btn glass" data-act="go" data-val="catalog">${esc(t('catalog'))}</button>
      </div>`;
      return hb
        ? `<div class="hero hasimg"><img class="heroimg" src="${esc(hb)}" alt="Javzi Joynamoz"><div class="heroinner">${inner}</div></div>`
        : `<div class="hero">${inner}</div>`;
    })()}

    <div class="cat-row">
      <button class="cat" data-act="go" data-val="catalog"><span class="ico">${ic('mosque')}</span><span class="nm">${esc(t('all'))}</span></button>
      ${S.categories.map((c) => `<button class="cat" data-act="catgo" data-val="${esc(c.id)}"><span class="ico">${catIco(c)}</span><span class="nm">${esc(c.name_uz || '')}</span></button>`).join('')}
      <button class="cat" data-act="go" data-val="builder"><span class="ico">${ic('pen')}</span><span class="nm">${esc(t('builder'))}</span></button>
    </div>

    <div class="socialblock">
      <a class="soc tg" href="${esc((S.settings && S.settings.telegram_channel) ? S.settings.telegram_channel : 'https://t.me/javzi_joynamoz')}" target="_blank" rel="noopener noreferrer">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3 19 20.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.4 12.6 2.9 11.2c-1-.3-1-1 .2-1.5L20.4 3c.8-.3 1.6.2 1.5 1.3z"/></svg>
        <span>Telegram</span>
      </a>
      <a class="soc ig" href="${esc((S.settings && S.settings.instagram) ? S.settings.instagram : 'https://www.instagram.com/javzi_joynamoz')}" target="_blank" rel="noopener noreferrer">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/></svg>
        <span>Instagram</span>
      </a>
    </div>

    <div class="qcards">
      <div class="qcard" data-act="go" data-val="about"><span class="qi">${ic('truck')}</span><b>1 kun</b><span>${esc(t('stepDelivery'))}</span></div>
      <div class="qcard" data-act="go" data-val="about"><span class="qi">${ic('card')}</span><b>Naqd · Karta</b><span>${esc(t('stepPayment'))}</span></div>
      <div class="qcard" data-act="support"><span class="qi">${ic('chat')}</span><b>24/7</b><span>${esc(t('support'))}</span></div>
      <div class="qcard" data-act="go" data-val="builder"><span class="qi">${ic('pen')}</span><b>${esc(t('free'))}</b><span>${esc(t('nameStitch'))}</span></div>
    </div>

    ${banners.length ? `<div class="banner-row">${banners.map((b) => `<div class="banner" data-act="${b.link_type === 'product' ? 'product' : 'go'}" data-val="${esc(b.link_type === 'product' ? b.link_value : (b.link_type === 'builder' ? 'builder' : 'catalog'))}">
      ${b.image && /\.(mp4|webm|mov)(\?|$)/i.test(b.image) ? `<video class="bg" src="${esc(msrc(b.image))}" autoplay muted loop playsinline preload="metadata"></video>` : b.image ? `<img class="bg" src="${esc(msrc(b.image))}" alt="" loading="lazy">` : (S.settings && S.settings.hero_bg) ? `<img class="bg" src="${esc(msrc(S.settings.hero_bg))}" alt="" loading="lazy">` : `<svg class="bg" viewBox="0 0 400 200" preserveAspectRatio="none"><defs><linearGradient id="bg${esc(b.id)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14563F"/><stop offset="1" stop-color="#082A21"/></linearGradient></defs><rect width="400" height="200" fill="url(#bg${esc(b.id)})"/><g stroke="#C9A24B" stroke-opacity=".3" fill="none"><path d="M300 20l40 40-40 40-40-40z"/><path d="M300 120l30 30-30 30-30-30z"/><circle cx="80" cy="150" r="50"/></g></svg>`}
      <div class="veil"></div><div><h3>${esc(b.title_uz || '')}</h3><p>${esc(b.subtitle_uz || '')}</p></div></div>`).join('')}</div>` : ''}

    ${!S.user ? `<div class="panel" style="display:flex;gap:11px;align-items:center;margin:0 0 16px">
      <div style="width:38px;height:38px;border-radius:12px;background:var(--green-soft);display:grid;place-items:center;font-size:18px">🔐</div>
      <div style="flex:1;min-width:0"><b style="font-size:13px">${esc(t('registerNow'))}</b><div class="small muted">${esc(t('registerHint'))}</div></div>
      <button class="btn sm" data-act="go" data-val="register">${esc(t('register'))}</button></div>` : ''}

    ${hits.length ? `<div class="sec"><div class="sec-head"><h2>${esc(t('hits'))}</h2><button class="more" data-act="go" data-val="catalog">${esc(t('all'))}</button></div>${railOf(hits)}</div>` : skRail(3)}

    <div class="sec">
      <div class="panel" style="position:relative;overflow:hidden;background:linear-gradient(150deg,#12483A,#082A21);border:0;color:#F6EFDC;padding:18px;border-radius:var(--r-xl)">
        <div style="position:relative;z-index:1">
          <div class="ar" style="font-size:12px;color:#E9CE8C;margin-bottom:6px">اطلب الآن</div>
          <h3 style="font-size:16px;margin:0 0 5px;font-weight:800">${esc(t('makeCustom'))}</h3>
          <p class="small" style="color:rgba(246,239,220,.7);margin:0 0 13px;max-width:76%">${esc(t('makeCustomSub'))}</p>
          <button class="btn gold sm" data-act="go" data-val="builder">${ic('pen')}${esc(t('builder'))}</button>
        </div>
        <svg viewBox="0 0 120 120" style="position:absolute;right:-14px;bottom:-18px;width:126px;opacity:.26" fill="none" stroke="#C9A24B"><path d="M60 6l54 54-54 54L6 60z"/><path d="M60 26l34 34-34 34-34-34z"/><circle cx="60" cy="60" r="7"/></svg>
      </div>
    </div>

    ${news.length ? `<div class="sec"><div class="sec-head"><h2>${esc(t('new'))}</h2><button class="more" data-act="go" data-val="catalog">${esc(t('all'))}</button></div>${gridOf(news)}</div>` : ''}
    ${sales.length ? `<div class="sec"><div class="sec-head"><h2>${esc(t('sale'))}</h2><button class="more" data-act="go" data-val="catalog">${esc(t('all'))}</button></div>${railOf(sales)}</div>` : ''}
    <div class="sec"><div class="sec-head"><h2>${esc(t('catalog'))}</h2><button class="more" data-act="go" data-val="catalog">${esc(t('all'))}</button></div>${gridOf(all.slice(0, 6))}</div>

    <div class="gold-line"></div>
    <div class="center small muted" style="padding-bottom:6px">
      <div class="ar" style="font-size:15px;color:var(--gold);margin-bottom:5px">مرحباً بكم</div>
      ${esc(S.settings.shop_name || 'Javzi Joynamoz')} · ${esc(S.settings.working_hours || '')}
      <div style="margin-top:5px;font-size:10.5px;line-height:1.5;opacity:.75">${esc(t('footerNote'))}</div>
    </div>
  </div>${nav()}`;
};

views.search = () => views.catalog();

views.catalog = () => {
  if (!S.ready) return skHome();
  const c = S.catalog;
  let list = S.products.filter((p) => Number(p.price) > 0);
  if (c.cat) list = list.filter((p) => p.category_id === c.cat);
  if (c.q) { const q = c.q.toLowerCase(); list = list.filter((p) => `${p.title_uz} ${p.title_ru} ${p.desc_uz || ''}`.toLowerCase().includes(q)); }
  if (c.min) list = list.filter((p) => Number(p.price) >= Number(c.min));
  if (c.max) list = list.filter((p) => Number(p.price) <= Number(c.max));
  if (c.onlyCustom) list = list.filter((p) => p.is_custom);
  if (c.inStock) list = list.filter((p) => Number(p.stock || 0) > 0);
  const sorters = {
    popular: (a, b) => (Number(b.is_featured) - Number(a.is_featured)) || (Number(b.rating_count || 0) - Number(a.rating_count || 0)),
    cheap: (a, b) => Number(a.price) - Number(b.price),
    exp: (a, b) => Number(b.price) - Number(a.price),
    new: (a, b) => String(b.created_date || '').localeCompare(String(a.created_date || '')),
    rating: (a, b) => Number(b.rating_avg || 0) - Number(a.rating_avg || 0),
  };
  list = list.slice().sort(sorters[c.sort] || sorters.popular);
  const sorts = [['popular', 'sortPopular'], ['cheap', 'sortCheap'], ['exp', 'sortExp'], ['new', 'sortNew'], ['rating', 'sortRating']];
  return `${header({ right: `<button class="icon-btn" data-act="go" data-val="favorites">${ic('heart')}</button><button class="icon-btn" data-act="go" data-val="cart">${ic('cart')}${cartBadge()}</button>` })}
  <div class="screen">
    <div style="position:relative;margin-bottom:10px">
      <input class="input" id="q" data-model="catalog.q" value="${esc(c.q)}" placeholder="${esc(t('search'))}" style="padding-left:38px" autocomplete="off">
      <div style="position:absolute;left:12px;top:13px;width:17px;height:17px">${ic('search')}</div>
    </div>
    <div class="tabs" style="margin-bottom:2px">
      <button class="tab ${!c.cat ? 'on' : ''}" data-act="catgo" data-val="">${esc(t('all'))}</button>
      ${S.categories.map((x) => `<button class="tab ${c.cat === x.id ? 'on' : ''}" data-act="catgo" data-val="${esc(x.id)}">${esc(x.name_uz || '')}</button>`).join('')}
    </div>
    <div class="tabs">
      ${sorts.map(([k, lbl]) => `<button class="tab ${c.sort === k ? 'on' : ''}" data-act="sort" data-val="${k}">${esc(t(lbl))}</button>`).join('')}
      <button class="tab ${c.showFilters ? 'on' : ''}" data-act="togglefilters">${ic('filter')} ${esc(t('filters'))}</button>
    </div>
    ${c.showFilters ? `<div class="panel" style="margin-bottom:12px">
      <div class="row" style="margin-bottom:8px">
        <div><label class="small muted">${esc(t('priceFrom'))}</label><input class="input" type="number" inputmode="numeric" data-model="catalog.min" value="${esc(c.min)}" placeholder="0"></div>
        <div><label class="small muted">${esc(t('priceTo'))}</label><input class="input" type="number" inputmode="numeric" data-model="catalog.max" value="${esc(c.max)}" placeholder="999999"></div>
      </div>
      <div class="chips" style="margin-bottom:10px">
        <button class="chip ${c.onlyCustom ? 'on' : ''}" data-act="togflag" data-val="onlyCustom">✒️ ${esc(t('onlyCustom'))}</button>
        <button class="chip ${c.inStock ? 'on' : ''}" data-act="togflag" data-val="inStock">📦 ${esc(t('inStock'))}</button>
      </div>
      <button class="btn ghost sm wide" data-act="resetfilters">${esc(t('reset'))}</button>
    </div>` : ''}
    <div class="small muted" style="margin:0 0 9px;font-weight:600">${list.length} ${esc(t('found'))}</div>
    ${list.length ? gridOf(list)
      : emptyState('لا يوجد', t('nothingFound'), t('nothingFoundSub'), t('reset'), 'catalog')}
  </div>${nav()}`;
};

views.product = () => {
  const p = S.product;
  if (!p) return `${header({ back: true })}<div class="screen">
    <div class="sk sk-img" style="aspect-ratio:1/1;margin:0 -16px 16px;border-radius:0 0 var(--r-xl) var(--r-xl)"></div>
    ${skLine('72%', 18)}${skLine('40%', 22)}
    <div style="height:14px"></div>
    ${skLine('100%')}${skLine('88%')}${skLine('60%')}
  </div>${nav()}`;
  const imgs = (p.images && p.images.length) ? p.images.map(msrc) : null;
  const idx = Math.min(S.imgIndex, (imgs ? imgs.length : 1) - 1);
  const vid = p.video_url && String(p.video_url).trim() ? msrc(p.video_url) : '';
  const main = (S.videoOn && vid)
    ? `<video class="pvid" src="${esc(vid)}" ${imgs ? `poster="${esc(imgs[0])}"` : ''} controls autoplay playsinline preload="metadata"></video>`
    : (imgs ? `<img src="${esc(imgs[idx])}" alt="${esc(p.title_uz || '')}" data-fade onload="this.classList.add('ld')">` : rugArt({ pal: (p.colors && p.colors[0]) || 'emerald', name: '', template: 'center' }));
  const sel = S.params.sel || {};
  const sizes = p.sizes || [];
  const colors = p.colors || [];
  const size = sel.size || sizes[0] || '';
  const color = sel.color || colors[0] || '';
  const qty = sel.qty || 1;
  const fav = S.favorites.includes(p.id);
  const canBuy = Number(p.stock || 0) > 0 || p.stock == null;
  return `${header({ back: true, right: `<button class="icon-btn ${fav ? 'on' : ''}" data-act="fav" data-val="${esc(p.id)}">${ic('heart')}</button><button class="icon-btn" data-act="go" data-val="cart">${ic('cart')}${cartBadge()}</button>` })}
  <div class="screen" style="padding-bottom:170px">
    <div class="gallery">
      <div class="main${S.videoOn && vid ? ' isvid' : ''}">${main}</div>
      ${vid ? `<button class="vid-btn ${S.videoOn ? 'on' : ''}" data-act="video" data-val="${esc(p.id)}">${S.videoOn ? '🖼' : '▶'} ${esc(S.videoOn ? t('photo') : t('video'))}</button>` : ''}
      ${imgs && imgs.length > 1 ? `<div class="dots">${imgs.map((_, i) => `<i class="${i === idx ? 'on' : ''}" data-act="img" data-val="${i}"></i>`).join('')}</div>` : ''}
    </div>
    <div class="psheet">
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:9px">
      ${p.is_custom ? `<span class="pill gold">✒️ ${esc(t('nameOnRugShort'))}</span>` : ''}
      ${p.is_featured ? `<span class="pill">🔥 ${esc(t('featured'))}</span>` : ''}
      ${Number(p.old_price) > Number(p.price) ? `<span class="pill">${esc(t('sale'))}</span>` : ''}
    </div>
    <h1 style="font-size:18px;line-height:1.3;margin:0 0 7px">${esc(p.title_uz || '')}</h1>
    <div style="display:flex;align-items:center;gap:9px;margin-bottom:11px">
      <div class="price-big">${Number(p.price) ? money(p.price) : t('price')}</div>
      ${Number(p.old_price) > Number(p.price) ? `<div class="old" style="font-size:13px">${money(p.old_price)}</div>` : ''}
      <div class="pill" style="margin-left:auto">⭐ ${Number(p.rating_avg || 0) ? Number(p.rating_avg).toFixed(1) : '5.0'} · ${Number(p.rating_count || 0)}</div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
      ${p.production_days ? `<span class="pill">${ic('clock')} ${p.production_days} ${esc(t('daysUnit'))}</span>` : ''}
      ${Number(p.stock || 0) > 0 ? `<span class="pill">📦 ${p.stock} ${esc(t('pcs'))}</span>` : ''}
    </div>
    <div class="note"><span class="i">✒️</span><div>${esc(t('solderNote'))}</div></div>
    ${sizes.length ? `<div class="sec"><div class="sec-head"><h2 style="font-size:13px">${esc(t('size'))}</h2></div><div class="chips">${sizes.map((s) => `<button class="chip ${size === s ? 'on' : ''}" data-act="sel" data-val="size:${esc(s)}">${esc(s)}</button>`).join('')}</div></div>` : ''}
    ${colors.length ? `<div class="sec"><div class="sec-head"><h2 style="font-size:13px">${esc(t('color'))}</h2></div><div class="chips">${colors.map((s) => `<button class="chip ${color === s ? 'on' : ''}" data-act="sel" data-val="color:${esc(s)}"><span style="width:12px;height:12px;border-radius:50%;background:${palOf(s).a};border:1px solid ${palOf(s).trim}"></span>${esc(colorLabel(s))}</button>`).join('')}</div></div>` : ''}
    <div class="sec" style="display:flex;align-items:center;gap:12px">
      <h2 style="font-size:13px">${esc(t('qty'))}</h2>
      <div class="qty" style="margin-left:auto"><button data-act="qty" data-val="-1">−</button><span>${qty}</span><button data-act="qty" data-val="1">+</button></div>
    </div>
    ${p.desc_uz ? `<div class="sec"><div class="sec-head"><h2>${esc(t('desc'))}</h2></div><p class="muted" style="font-size:12.5px;line-height:1.6">${esc(p.desc_uz)}</p></div>` : ''}
    ${p.material ? `<div class="sec"><span class="pill">${esc(t('material'))}: ${esc(p.material)}</span></div>` : ''}
    ${p.is_custom ? `<div class="sec"><button class="btn dark wide" data-act="go" data-val="builder">${ic('pen')}${esc(t('makeCustom'))}</button></div>` : ''}
    <div class="sec"><div class="sec-head"><h2>${esc(t('reviews'))}</h2><span class="small muted">${Number(p.rating_count || 0)}</span></div>
      ${S.reviews.length ? S.reviews.map((r) => `<div class="rev"><div class="av">${esc((r.user_name || 'M').slice(0, 1).toUpperCase())}</div>
        <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:12px">${esc(r.user_name || 'Mijoz')}</b><span class="stars">${'★'.repeat(r.rating || 5)}${'☆'.repeat(5 - (r.rating || 5))}</span></div>
        <div class="small muted" style="margin-top:2px">${esc(r.text || '')}</div></div></div>`).join('')
        : `<div class="small muted">${esc(t('noReviews'))}</div>`}
      <button class="btn ghost sm wide" style="margin-top:12px" data-act="review" data-val="${esc(p.id)}">${ic('star')}${esc(t('leaveReview'))}</button>
    </div>
    ${S.related.length ? `<div class="sec"><div class="sec-head"><h2>${esc(t('related'))}</h2></div>${gridOf(S.related)}</div>` : ''}
    </div>
  </div>
  <div class="cta">
    <button class="btn ghost" data-act="share" data-val="${esc(p.id)}">${ic('send')}</button>
    <button class="btn ghost" data-act="addcart" data-val="${esc(p.id)}" ${canBuy ? '' : 'disabled'} aria-label="${esc(t('addCart'))}">${ic('cart')}</button><button class="btn" data-act="buynow" data-val="${esc(p.id)}" ${canBuy ? '' : 'disabled'}>${canBuy ? esc(t('buyNow')) : esc(t('outStock'))}</button>
  </div>${nav()}`;
};

views.builder = () => {
  const cfg = (() => { try { return JSON.parse(S.settings.custom || '{}'); } catch { return {}; } })();
  const fonts = cfg.fonts || [{ id: 'amiri', name: 'Amiri', family: "'Amiri', serif" }];
  const templates = cfg.templates || [{ id: 'center', name_uz: "O'rtada" }];
  const b = S.builder;
  const font = fonts.find((f) => f.id === b.font) || fonts[0];
  const len = [...b.name].length;
  const price = Number(cfg.base_price || 0) + len * Number(cfg.price_per_char || 0) + (b.arabic ? Number(cfg.arabic_extra || 0) : 0);
  return `${header({ right: `<button class="icon-btn" data-act="go" data-val="cart">${ic('cart')}${cartBadge()}</button>` })}
  <div class="screen" style="padding-bottom:190px">
    <div class="page-head"><div><h1>${esc(t('builder'))}</h1><p>${esc(t('makeCustomSub'))}</p></div><span class="ar">اطلب الآن</span></div>

    <div id="rug-preview" style="border-radius:18px;overflow:hidden;height:340px;box-shadow:0 0 0 .5px rgba(60,60,67,.12),0 18px 40px -26px rgba(0,0,0,.5);margin-bottom:22px;background:#0A241C">
      ${rugArt({ pal: b.pal, name: b.name || '', font: font.family, template: b.template, arabic: b.arabic ? 'بسم الله الرحمن الرحيم' : '' })}
    </div>

    <div class="ios-sec">
      <h2>${esc(t('nameOnRug'))}</h2>
      <div class="ios-group">
        <div style="padding:12px 14px">
          <input class="input" id="bname" data-model="builder.name" maxlength="${Number(cfg.max_len || 16)}" value="${esc(b.name)}" placeholder="${esc(t('nameEmpty'))}" autocomplete="off" style="text-align:center;font-size:19px;letter-spacing:.5px;height:46px;background:rgba(118,118,128,.08)">
          <div class="row" style="justify-content:space-between;margin-top:8px;padding:0 2px">
            <span class="small muted">${esc(t('nameOnRug'))}</span>
            <span class="small muted" style="font-variant-numeric:tabular-nums">${len}/${Number(cfg.max_len || 16)}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('font'))}</h2>
      <div class="ios-group">
        <div style="padding:12px 14px">
          <div class="chips">${fonts.map((f) => `<button class="chip ${b.font === f.id ? 'on' : ''}" data-act="bfont" data-val="${esc(f.id)}" style="font-family:${esc(f.family)};font-size:15px">${esc(b.name || f.name)}</button>`).join('')}</div>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('template'))}</h2>
      <div class="ios-group">
        <div style="padding:12px 14px">
          <div class="chips">${templates.map((x) => `<button class="chip ${b.template === x.id ? 'on' : ''}" data-act="btpl" data-val="${esc(x.id)}">${esc(x.name_uz || '')}</button>`).join('')}</div>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('rugColor'))}</h2>
      <div class="ios-group">
        <div style="padding:12px 14px">
          <div class="chips">${Object.keys(PAL).map((k) => `<button class="chip ${b.pal === k ? 'on' : ''}" data-act="bpal" data-val="${k}" style="display:inline-flex;align-items:center;gap:8px"><span style="width:14px;height:14px;border-radius:50%;background:${PAL[k].a};box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)"></span>${esc(colorLabel(k))}</button>`).join('')}</div>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('arabicPhrase'))}</h2>
      <div class="ios-group">
        <div class="ios-row">
          <div class="t"><b>${esc(t('arabicPhrase'))}</b><span class="ar" style="font-size:14px">بسم الله الرحمن الرحيم</span></div>
          <button class="tgl ${b.arabic ? 'on' : ''}" data-act="barabic" aria-label="${esc(t('arabicPhrase'))}"></button>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('total'))}</h2>
      <div class="ios-group">
        <div class="ios-row"><div class="t"><b>${esc(t('basePrice'))}</b></div><span class="val">${money(cfg.base_price || 0)}</span></div>
        <div class="ios-row"><div class="t"><b>${esc(t('perChar'))} × ${len}</b></div><span class="val">${money(len * Number(cfg.price_per_char || 0))}</span></div>
        ${b.arabic ? `<div class="ios-row"><div class="t"><b>${esc(t('arabicExtra'))}</b></div><span class="val">${money(cfg.arabic_extra || 0)}</span></div>` : ''}
        <div class="ios-row"><div class="t"><b style="font-weight:600">${esc(t('total'))}</b></div><b id="bprice" class="val" style="color:var(--ink);font-size:19px;font-weight:700">${money(price)}</b></div>
      </div>
    </div>

    <div class="note" style="margin-top:4px"><span class="i">⚠️</span><div>${esc(t('checkName'))}</div></div>
  </div>
  <div class="cta"><button class="btn" data-act="builderadd" ${b.name ? '' : 'disabled'}>${ic('cart')}${esc(t('addCart'))}</button></div>${nav()}`;
};

views.cart = () => {
  if (S.user && !S.cartLoaded) return `${header({ back: true, title: t('cart') })}${skPage(3)}${nav()}`;
  const items = S.cart;
  const c = S.checkout;
  const sub = S.subtotal;
  const disc = c.discount || 0;
  const bdisc = bundleDiscountOf(items);
  return `${header({ back: true, title: t('cart'), right: `<button class="icon-btn" data-act="clear">${ic('trash')}</button><button class="icon-btn" data-act="go" data-val="catalog">${ic('grid')}</button>` })}
  <div class="screen" style="padding-bottom:170px">
    ${!items.length ? emptyState('سلّة', t('emptyCart'), t('emptyCartSub'), t('catalog'), 'catalog') : `
    ${items.map((it) => {
      const p = it.product || {};
      const im = (p.images && p.images[0]) ? `<img src="${esc(msrc(p.images[0]))}" alt="">` : rugArt({ pal: (p.colors && p.colors[0]) || 'emerald', name: it.custom_name || '', font: "'Amiri', serif", template: it.custom_template || 'center' });
      return `<div class="ci"><div class="im">${im}</div><div style="flex:1;min-width:0">
        <div class="nm">${esc(p.title_uz || it.custom_name || 'Joynamoz')}</div>
        <div class="meta">${[it.size, it.color ? colorLabel(it.color) : '', it.custom_name ? `${t('nameOnRugShort')}: ${esc(it.custom_name)}` : ''].filter(Boolean).join(' · ') || '—'}</div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="qty"><button data-act="cqty" data-val="${esc(it.id)}:-1">−</button><span>${it.quantity}</span><button data-act="cqty" data-val="${esc(it.id)}:1">+</button></div>
          <b style="margin-left:auto;font-size:13px">${money((it.unit_price || 0) * (it.quantity || 1))}</b>
        </div>
        <button class="trash" data-act="cremove" data-val="${esc(it.id)}" style="margin-top:6px">${ic('trash')}${esc(t('delete'))}</button>
      </div></div>`;
    }).join('')}
    <div class="panel" style="margin-top:4px">
      <label class="small muted" style="font-weight:700">${esc(t('promo'))}</label>
      <div class="row" style="margin-top:5px">
        <input class="input" id="promo" data-model="checkout.promo" value="${esc(c.promo)}" placeholder="WELCOME10" style="text-transform:uppercase">
        <button class="btn sm" data-act="promo" style="flex:0 0 auto">${esc(t('apply'))}</button>
      </div>
      ${c.promoApplied ? `<div class="small" style="color:var(--ok);margin-top:7px">✓ ${esc(t('promoOk'))}: −${money(disc)}</div>` : ''}
    </div>
    <div class="panel">
      <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:7px"><span class="muted">${esc(t('subtotal'))}</span><span>${money(sub)}</span></div>
      ${disc ? `<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:7px;color:var(--ok)"><span>${esc(t('discount'))}</span><span>−${money(disc)}</span></div>` : ''}
      ${bdisc ? `<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:7px;color:var(--ok)"><span>${esc(t('bundle'))}</span><span>−${money(bdisc)}</span></div>` : ''}
      <div class="divider" style="margin:9px 0"></div>
      <div style="display:flex;justify-content:space-between;align-items:center"><b>${esc(t('total'))}</b><b class="price-big" style="font-size:19px">${money(Math.max(0, sub - disc - bdisc))}</b></div>
    </div>`}
  </div>
  ${items.length ? `<div class="cta"><button class="btn" data-act="checkout">${esc(t('toCheckout'))} · ${money(Math.max(0, sub - disc - bdisc))}</button></div>` : ''}${nav()}`;
};

views.checkout = () => {
  const c = S.checkout;
  const dms = (() => { try { return JSON.parse(S.settings.delivery_methods || '[]'); } catch { return []; } })().filter((d) => d.enabled !== false);
  const pms = (() => { try { return JSON.parse(S.settings.payment_methods || '[]'); } catch { return []; } })().filter((d) => d.enabled !== false);
  const dm = dms.find((d) => d.id === c.delivery) || dms[0] || {};
  const pm = pms.find((d) => d.id === c.payment) || pms[0] || {};
  const sub = S.subtotal;
  const disc = c.discount || 0;
  const bdisc = bundleDiscountOf(S.cart);
  const wrap = c.gift ? Number(S.settings.gift_wrap_price || 0) : 0;
  const maxPoints = Math.min(Number(S.bonusPoints != null ? S.bonusPoints : ((S.user && S.user.bonus_points) || 0)), Math.round(Math.max(0, sub - disc - bdisc) * 0.2));
  const ptsUsed = Math.min(Number(c.pointsUsed || 0), maxPoints);
  const total = Math.max(0, sub - disc - bdisc - ptsUsed) + Number(dm.price || 0) + wrap;
  const a = c.addr || {};
  const showForm = c.showNew || !S.addresses.length;
  return `${header({ back: true, title: t('checkout') })}
  <div class="screen" style="padding-bottom:190px">
    <div class="ios-sec">
      <h2>${esc(t('stepAddress'))}</h2>
      <div class="ios-group">
        ${S.addresses.length && !showForm
          ? S.addresses.map((x) => {
              const on = c.address && c.address.id === x.id;
              return `<div class="ios-row has-ico" data-act="pickaddr" data-val="${esc(x.id)}">
                <div class="ios-ico ${on ? 'green' : 'gray'}">${ic(on ? 'check' : 'pin')}</div>
                <div class="t"><b>${esc(x.title || 'Uy')}</b><span>${esc([x.region, x.city, x.street, x.district].filter(Boolean).join(', '))}</span></div>
                ${on ? '' : ic('chev', 'chev')}</div>`;
            }).join('')
          : `<div style="padding:12px 14px">
              <div id="map" style="height:160px;border-radius:12px;overflow:hidden;margin-bottom:10px;background:#EDEAE1"></div>
              <div class="row" style="margin-bottom:10px">
                <input class="input" id="addr-search" placeholder="${esc(t('searchAddress'))}" style="flex:1">
                <button class="btn ghost" data-act="geolocate" style="flex:0 0 auto;width:44px;height:44px;padding:0">${ic('pin')}</button>
              </div>
              <div class="row" style="margin-bottom:10px">
                <input class="input" data-model="checkout.addr.region" value="${esc(a.region || '')}" placeholder="${esc(t('region'))}" style="flex:1">
                <input class="input" data-model="checkout.addr.city" value="${esc(a.city || '')}" placeholder="${esc(t('city'))}" style="flex:1">
              </div>
              <input class="input" data-model="checkout.addr.street" value="${esc(a.street || '')}" placeholder="${esc(t('street'))}" style="margin-bottom:10px">
              <input class="input" data-model="checkout.addr.landmark" value="${esc(a.landmark || '')}" placeholder="${esc(t('landmark'))}" style="margin-bottom:10px">
              <button class="btn ghost wide" data-act="saveaddr">${ic('pin')}${esc(t('save'))}</button>
            </div>`}
      </div>
      ${S.addresses.length ? `<button class="btn ghost sm" style="margin-top:10px" data-act="tognew">${showForm ? esc(t('back')) : '+ ' + esc(t('newAddress'))}</button>` : ''}
    </div>

    <div class="ios-sec">
      <h2>${esc(t('stepDelivery'))}</h2>
      <div class="ios-group" style="padding:12px 14px">
        <div class="chips">${dms.map((d) => `<button class="chip ${d.id === dm.id ? 'on' : ''}" data-act="setdelivery" data-val="${esc(d.id)}">${esc(d.name_uz)}${Number(d.price) ? ` · ${money(d.price)}` : ` · ${t('free')}`}</button>`).join('')}</div>
        ${dm.days_uz ? `<div class="small muted" style="margin-top:9px">${esc(dm.days_uz)}</div>` : ''}
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('stepPayment'))}</h2>
      <div class="ios-group" style="padding:12px 14px">
        <div class="chips">${pms.map((d) => `<button class="chip ${d.id === pm.id ? 'on' : ''}" data-act="setpayment" data-val="${esc(d.id)}">${esc(d.name_uz)}</button>`).join('')}</div>
      </div>
      ${pm.id === 'card' ? `<div class="ios-group" style="margin-top:10px">
        <div class="ios-row"><div class="t"><b>${esc(t('payRequisites'))}</b><span>${esc(S.settings.card_holder || '')}</span></div>
          <button class="icon-btn" data-act="copycard" style="width:30px;height:30px">${ic('copy')}</button></div>
        <div class="ios-row"><div class="t"><b style="letter-spacing:.5px;font-variant-numeric:tabular-nums">${esc(S.settings.bank_card || '')}</b></div></div>
        <label class="ios-row" style="cursor:pointer">
          <div class="ios-ico ${c.receipt ? 'green' : 'gray'}">${ic(c.receipt ? 'check' : 'photo')}</div>
          <div class="t"><b>${esc(c.receipt ? t('receiptDone') : t('receipt'))}</b><span>${esc(t('uploadHint'))}</span></div>
          ${ic('chev', 'chev')}
          <input type="file" accept="image/*" id="receipt-input" style="display:none">
        </label>
        ${c.receipt ? `<div style="padding:0 14px 14px"><img src="${esc(c.receipt)}" style="border-radius:12px;max-height:180px;margin:0 auto"></div>` : ''}
        <div class="note" style="margin:0 12px 12px;display:flex;gap:9px;align-items:flex-start">
          <div style="width:17px;height:17px;flex:0 0 auto;margin-top:1px;color:var(--gold)">${ic('info')}</div>
          <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600;line-height:1.4">${esc(t('receiptNote'))}</div>
          <button class="btn sm ghost" style="margin-top:8px" data-act="go" data-val="support">${ic('chat')}${esc(t('support'))}</button></div>
        </div>
      </div>` : ''}
    </div>

    <div class="ios-sec">
      <h2>${esc(t('phone'))} · ${esc(t('comment'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div class="field"><label>${esc(t('phone'))}</label><input class="input" type="tel" data-model="checkout.phone" value="${esc(c.phone || (S.user && S.user.phone) || '')}" placeholder="+998 __ ___ __ __"></div>
        <div class="field" style="margin:0"><label>${esc(t('comment'))}</label><textarea class="input" data-model="checkout.comment" placeholder="${esc(t('commentPh'))}">${esc(c.comment || '')}</textarea></div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('giftTitle'))}</h2>
      <div class="ios-group">
        <div class="ios-row">
          <div class="ios-ico ${c.gift ? 'green' : 'gray'}">${ic('gift')}</div>
          <div class="t"><b>${esc(t('giftWrap'))}</b><span>${Number(S.settings.gift_wrap_price || 0) ? money(S.settings.gift_wrap_price) : esc(t('free'))}</span></div>
          <button class="tgl ${c.gift ? 'on' : ''}" data-act="gifttoggle" aria-label="${esc(t('giftTitle'))}"></button>
        </div>
        ${c.gift ? `<div style="padding:0 14px 14px"><div class="field" style="margin:0"><label>${esc(t('giftText'))}</label><textarea class="input" data-model="checkout.giftText" maxlength="200" placeholder="${esc(t('giftTextPh'))}">${esc(c.giftText || '')}</textarea></div></div>` : ''}
      </div>
    </div>
    ${maxPoints > 0 ? `<div class="ios-sec">
      <h2>${esc(t('points'))}</h2>
      <div class="ios-group">
        <div class="ios-row">
          <div class="ios-ico gold">${ic('star')}</div>
          <div class="t"><b>${esc(t('usePoints'))}</b><span>${esc(t('pointsAvail'))}: ${Number((S.user && S.user.bonus_points) || 0)} ${esc(t('ball'))} · −${money(maxPoints)}</span></div>
          <button class="tgl ${ptsUsed ? 'on' : ''}" data-act="pointstoggle" data-val="${maxPoints}" aria-label="${esc(t('usePoints'))}"></button>
        </div>
      </div>
    </div>` : ''}
    <div class="ios-sec">
      <h2>${esc(t('total'))}</h2>
      <div class="ios-group">
        <div class="ios-row"><div class="t"><b>${esc(t('orderItems'))}</b></div><span class="val">${S.cartCount} ${esc(t('pcs'))}</span></div>
        <div class="ios-row"><div class="t"><b>${esc(t('subtotal'))}</b></div><span class="val">${money(sub)}</span></div>
        ${disc ? `<div class="ios-row"><div class="t"><b style="color:var(--ok)">${esc(t('discount'))}</b></div><span class="val" style="color:var(--ok)">−${money(disc)}</span></div>` : ''}
        ${bdisc ? `<div class="ios-row"><div class="t"><b style="color:var(--ok)">${esc(t('bundle'))}</b></div><span class="val" style="color:var(--ok)">−${money(bdisc)}</span></div>` : ''}
        ${wrap ? `<div class="ios-row"><div class="t"><b>${esc(t('giftWrap'))}</b></div><span class="val">${money(wrap)}</span></div>` : ''}
        ${ptsUsed ? `<div class="ios-row"><div class="t"><b style="color:var(--gold)">${esc(t('points'))}</b></div><span class="val" style="color:var(--gold)">−${money(ptsUsed)}</span></div>` : ''}
        <div class="ios-row"><div class="t"><b>${esc(t('delivery'))}</b></div><span class="val">${Number(dm.price) ? money(dm.price) : t('free')}</span></div>
        <div class="ios-row"><div class="t"><b style="font-weight:600">${esc(t('total'))}</b></div><b class="val" style="color:var(--ink);font-size:19px;font-weight:700">${money(total)}</b></div>
      </div>
    </div>

    <div class="note" style="margin-top:4px"><span class="i">ℹ️</span><div>${esc(t('checkName'))}</div></div>
  </div>
  <div class="cta"><button class="btn" data-act="placeorder" ${c.placing ? 'disabled' : ''}>${esc(t('placeOrder'))} · ${money(total)}</button></div>${nav()}`;
};

views.success = () => {
  const o = S.params.order || {};
  return `<div class="screen"><div class="success">
    <div class="ring"><svg viewBox="0 0 24 24"><path d="M5 13l4 4 10-10"/></svg></div>
    <div class="ar">تم الطلب بنجاح</div>
    <h1 style="margin:0 0 6px;font-size:21px">${esc(t('orderSuccess'))}</h1>
    <p class="muted" style="margin:0 0 12px;font-size:13.5px">${esc(t('orderSuccessSub'))}</p>
    ${o.payment_method === 'card' ? `<div class="note" style="text-align:left;margin:0 0 16px"><div style="font-size:12.5px;font-weight:600">${esc(t('checkHint'))}</div><div class="small muted" style="margin-top:3px">${esc(t('supportAsk'))}</div></div>` : ''}
    <div class="panel" style="text-align:left;margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span class="muted">${esc(t('orderNo'))}</span><b>${esc(o.order_number || '')}</b></div>
      <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('total'))}</span><b style="color:var(--gold-2)">${money(o.total)}</b></div>
    </div>
    <button class="btn" data-act="go" data-val="orders">${esc(t('myOrders'))}</button>
    <button class="btn ghost" style="margin-top:10px" data-act="go" data-val="home">${esc(t('home'))}</button>
  </div></div>${nav()}`;
};

views.orders = () => {
  if (S.user && !S.ordersLoaded) return `${header({ title: t('orders') })}${skPage(3)}${nav()}`;
  if (!S.user) return `${header()}<div class="screen">${emptyState('طلب', t('loginNeeded'), t('registerHint'), t('goReg'), 'register')}</div>${nav()}`;
  return `${header({ title: t('myOrders') })}<div class="screen">
    <div class="sec-head"><h2>${esc(t('myOrders'))}</h2><span class="ar">طلباتي</span></div>
    ${!S.orders.length ? emptyState('طلب', t('emptyOrders'), t('emptyOrdersSub'), t('catalog'), 'catalog') : S.orders.map((o) => `
      <div class="panel" style="margin-bottom:9px;padding:12px" data-act="order" data-val="${esc(o.id)}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b style="font-size:13px">${esc(o.order_number)}</b>${stPill(o.status)}
        </div>
        <div class="small muted" style="margin-bottom:8px">${dt(o.created_date)} · ${o.items_count || 1} ${esc(t('pcs'))}</div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="display:flex;gap:4px">${(o.items || []).slice(0, 3).map((it) => `<div class="thumb-mini">${it.image ? `<img src="${esc(it.image)}">` : rugArt({ pal: 'emerald' })}</div>`).join('')}</div>
          <b style="font-size:13.5px">${money(o.total)}</b>
        </div>
      </div>`).join('')}
  </div>${nav()}`;
};

views.order = () => {
  const o = S.params.order;
  if (!o) return `${header({ back: true })}<div class="screen"></div>`;
  const hist = Array.isArray(o.status_history) ? o.status_history : [];
  const flow = ['new', 'confirmed', 'making', 'ready', 'delivering', 'delivered'];
  const idx = flow.indexOf(o.status);
  const addr = o.address_text || '';
  return `${header({ back: true })}<div class="screen" style="padding-bottom:40px">
    <div class="panel" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:16px">${esc(o.order_number)}</b>${stPill(o.status)}</div>
      <div class="small muted">${dt(o.created_date)}</div>
      <div class="divider"></div>
      ${(o.items || []).map((it) => `<div style="display:flex;gap:10px;margin-bottom:10px"><div class="thumb-mini">${it.image ? `<img src="${esc(it.image)}">` : rugArt({ pal: 'emerald', name: it.custom_name || '' })}</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:600">${esc(it.title)}</div>
        <div class="small muted">${[it.size, it.color ? colorLabel(it.color) : '', it.custom_name ? `${t('nameOnRugShort')}: ${esc(it.custom_name)}` : ''].filter(Boolean).join(' · ')}</div></div>
        <div style="text-align:right"><div style="font-size:13px">×${it.quantity}</div><b style="font-size:12.5px;color:var(--gold-2)">${money((it.unit_price || 0) * (it.quantity || 1))}</b></div></div>`).join('')}
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span class="muted">${esc(t('subtotal'))}</span><span>${money(o.subtotal)}</span></div>
      ${Number(o.discount) ? `<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;color:var(--ok)"><span>${esc(t('discount'))}</span><span>−${money(o.discount)}</span></div>` : ''}
      ${Number(o.bundle_discount) ? `<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;color:var(--ok)"><span>${esc(t('bundle'))}</span><span>−${money(o.bundle_discount)}</span></div>` : ''}
      ${Number(o.gift_wrap) ? `<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span class="muted">${esc(t('giftWrap'))}</span><span>${money(o.gift_wrap)}</span></div>` : ''}
      ${Number(o.points_used) ? `<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;color:var(--gold)"><span>${esc(t('points'))}</span><span>−${money(o.points_used)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span class="muted">${esc(t('delivery'))}</span><span>${Number(o.delivery_price) ? money(o.delivery_price) : t('free')}</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><b>${esc(t('total'))}</b><b class="price-big" style="font-size:19px">${money(o.total)}</b></div>
      ${o.is_gift ? `<div class="divider" style="margin:10px 0"></div><div class="small muted">🎁 ${esc(t('giftTitle'))}</div><div style="font-size:13px">${esc(o.gift_text || t('giftWrap'))}</div>` : ''}
      ${Number(o.points_earned) ? `<div class="small" style="color:var(--gold);margin-top:8px">★ ${esc(t('pointsEarned'))}: ${Number(o.points_earned)} ${esc(t('ball'))}</div>` : ''}
    </div>
    ${(() => {
      const c = (o.items || []).find((x) => x.custom_name);
      return c ? `<div class="panel" style="margin-bottom:12px;text-align:center">
      <div class="small muted" style="margin-bottom:8px">🎨 ${esc(t('customerWish'))}</div>
      <div style="max-width:190px;margin:0 auto">${rugArt({ pal: c.color || 'emerald', name: c.custom_name, font: c.custom_font, template: c.custom_template })}</div>
      <div class="small" style="margin-top:8px">${esc(c.custom_name)} · ${esc(c.custom_font || '')} · ${esc(c.custom_template || '')}</div>
    </div>` : '';
    })()}
    <div class="panel" style="margin-bottom:12px">
      <div class="small muted">${esc(t('stepAddress'))}</div>
      <div style="font-size:13.5px;margin:4px 0 10px">${esc(addr)}</div>
      ${o.lat && o.lng ? `<a href="https://www.google.com/maps?q=${o.lat},${o.lng}" target="_blank" class="pill gold">${ic('pin')} ${esc(t('myLocation'))}</a>` : ''}
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span class="muted">${esc(t('phone'))}</span><span>${esc(o.phone || '')}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('stepPayment'))}</span><span>${esc(o.payment_method || '')} · ${esc(payName(o.payment_status))}</span></div>
      ${o.comment ? `<div class="divider"></div><div class="small muted">${esc(t('comment'))}</div><div style="font-size:13px">${esc(o.comment)}</div>` : ''}
      ${o.payment_method === 'card' && o.payment_status !== 'paid' && o.status !== 'cancelled' ? `<div class="note" style="margin-top:10px;display:flex;gap:9px;align-items:flex-start">
        <div style="width:17px;height:17px;flex:0 0 auto;margin-top:1px;color:var(--gold)">${ic('info')}</div>
        <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600">${esc(t('checkHint'))}</div>
        <button class="btn sm ghost" style="margin-top:7px" data-act="go" data-val="support">${ic('chat')}${esc(t('support'))}</button></div>
      </div>` : ''}
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="sec-head"><h2 style="font-size:14px">${esc(t('timeline'))}</h2></div>
      <div class="tl">${flow.map((s, i) => `<div class="it ${i > idx && o.status !== 'cancelled' ? 'dim' : ''}"><b>${esc(statusName(s))}</b><span>${i <= idx ? dt((hist.find((h) => h.status === s) || {}).at || o.created_date) : ''}</span></div>`).join('')}
      ${o.status === 'cancelled' ? `<div class="it"><b style="color:#F0A5A3">${esc(statusName('cancelled'))}</b><span>${dt((hist.find((h) => h.status === 'cancelled') || {}).at || '')}</span></div>` : ''}</div>
    </div>
    <div class="row" style="margin-bottom:10px">
      <button class="btn ghost sm" data-act="repeat" data-val="${esc(o.id)}">${ic('bag')}${esc(t('repeat'))}</button>
      <button class="btn ghost sm" data-act="support">${ic('send')}${esc(t('support'))}</button>
    </div>
    ${o.status === 'new' ? `<button class="btn ghost sm" data-act="cancelorder" data-val="${esc(o.id)}" style="width:100%">${esc(t('cancel'))}</button>` : ''}
    ${o.status === 'delivered' ? `<button class="btn sm" data-act="review" data-val="${esc((o.items || [])[0] ? o.items[0].product_id : '')}" style="width:100%;margin-top:10px">${ic('star')}${esc(t('leaveReview'))}</button>` : ''}
  </div>${nav()}`;
};

views.profile = () => {
  const u = S.user || {};
  const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Mehmon';
  const initial = (fullName || 'J').slice(0, 1).toUpperCase();
  const row = (act, val, ico, tone, title, sub) => `<div class="ios-row has-ico" data-act="${act}"${val ? ` data-val="${val}"` : ''}>
      <div class="ios-ico ${tone}">${ic(ico)}</div>
      <div class="t"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>${ic('chev', 'chev')}</div>`;
  return `${header()}<div class="screen">
    <div class="page-head"><div><h1>${esc(t('profile'))}</h1><p>${esc(S.settings.shop_name || 'Javzi Joynamoz')}</p></div><span class="ar">حسابي</span></div>

    <div class="profile-card">
      <div class="avatar">${esc(initial)}</div>
      <div style="flex:1;min-width:0">
        <div class="nm">${esc(fullName)}</div>
        <div class="sub">${u.username ? '@' + esc(u.username) : esc(u.phone || (u.telegram_id ? String(u.telegram_id) : ''))}</div>
        <div style="margin-top:7px"><span class="pill ${u.is_registered ? 'gold' : ''}">${esc(u.is_registered ? t('registered') : t('notRegistered'))}</span></div>
      </div>
    </div>

    ${!u.is_registered ? `<button class="btn wide" style="margin-bottom:20px" data-act="go" data-val="register">${esc(t('register'))}</button>` : ''}

    <div class="ios-sec">
      <h2>${esc(t('settings'))}</h2>
      <div class="ios-group">
        <div class="ios-row">
          <div class="ios-ico blue">${ic('info')}</div>
          <div class="t"><b>${esc(t('language'))}</b></div>
          <div class="lang-switch"><button class="${S.lang === 'uz' ? 'on' : ''}" data-act="lang" data-val="uz">UZ</button><button class="${S.lang === 'ru' ? 'on' : ''}" data-act="lang" data-val="ru">RU</button></div>
        </div>
        <div class="ios-row">
          <div class="ios-ico gray">${ic('moon')}</div>
          <div class="t"><b>${esc(t('appearance'))}</b></div>
          <div class="lang-switch"><button class="${S.theme === 'auto' ? 'on' : ''}" data-act="theme" data-val="auto">${esc(t('auto'))}</button><button class="${S.theme === 'light' ? 'on' : ''}" data-act="theme" data-val="light">${esc(t('day'))}</button><button class="${S.theme === 'dark' ? 'on' : ''}" data-act="theme" data-val="dark">${esc(t('night'))}</button></div>
        </div>
        ${S.isAdmin ? `<div class="ios-row has-ico" data-act="logout">
          <div class="ios-ico gray">${ic('back')}</div>
          <div class="t"><b>${esc(t('switchAcc'))}</b><span>${esc(u.username ? '@' + u.username : (u.phone || ''))}</span></div>${ic('chev', 'chev')}</div>` : ''}
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('myPoints'))}</h2>
      <div class="ios-group">
        <div class="ios-row"><div class="ios-ico gold">${ic('star')}</div>
          <div class="t"><b>${Number(S.bonusPoints != null ? S.bonusPoints : ((S.user && S.user.bonus_points) || 0))} ${esc(t('ball'))}</b><span>${esc(t('pointsAvail'))} · 1 ${esc(t('ball'))} = 1 so'm</span></div></div>
        ${(S.user && S.user.birthday)
          ? `<div class="ios-row"><div class="ios-ico gold">${ic('gift')}</div>
          <div class="t"><b>${esc(t('birthday'))}</b><span>${esc(S.user.birthday)} · ${esc(t('bdLocked'))}</span></div><span class="lockic">${ic('lock')}</span></div>`
          : `<div class="ios-row has-ico" data-act="birthday">
          <div class="ios-ico gold">${ic('gift')}</div>
          <div class="t"><b>${esc(t('birthday'))}</b><span>${esc(t('birthdayHint'))}</span></div>${ic('chev', 'chev')}</div>`}
        <div class="ios-row has-ico" data-act="copyref">
          <div class="ios-ico teal">${ic('send')}</div>
          <div class="t"><b>${esc(t('refTitle'))}</b><span>${esc(t('refHint'))}</span></div>${ic('chev', 'chev')}</div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('myOrders'))}</h2>
      <div class="ios-group">
        ${row('go', 'orders', 'bag', 'blue', t('myOrders'), t('orderHistory'))}
        ${row('go', 'favorites', 'heart', 'red', t('favorites'), t('favoritesSub'))}
        ${row('go', 'addresses', 'pin', 'green', t('addresses'), '')}
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('support'))}</h2>
      <div class="ios-group">
        <div class="ios-row has-ico" data-act="support">
          <div class="ios-ico teal">${ic('send')}</div>
          <div class="t"><b>${esc(t('support'))}${S.chatUnread ? `<i class="badge inline alert">${S.chatUnread > 9 ? '9+' : S.chatUnread}</i>` : ''}</b><span>${esc('@' + (S.settings.support_username || BOT_USER))}</span></div>${ic('chev', 'chev')}
        </div>
        ${row('go', 'about', 'info', 'gray', t('about'), '')}
      </div>
    </div>

    ${S.isAdmin ? `<div class="ios-sec">
      <h2>${esc(t('admin'))}</h2>
      <div class="ios-group">
        <div class="ios-row has-ico" data-act="go" data-val="admin">
          <div class="ios-ico gold">${ic('gear')}</div>
          <div class="t"><b>${esc(t('adminPanel'))}${S.chatUnread ? `<i class="badge inline alert">${S.chatUnread > 9 ? '9+' : S.chatUnread}</i>` : ''}</b><span>${esc(t('dashboard'))} · ${esc(t('products'))} · ${esc(t('orders'))}</span></div>${ic('chev', 'chev')}
        </div>
      </div>
    </div>` : ''}

    <div class="center small muted" style="margin:8px 0 4px">
      <div class="ar" style="font-size:16px;color:var(--gold);margin-bottom:6px">بسم الله الرحمن الرحيم</div>
      Javzi Joynamoz · v2.0
    </div>
  </div>${nav()}`;
};

views.favorites = () => `${header({ back: true })}<div class="screen">
  <div class="sec-head"><h2>${esc(t('favorites'))}</h2><span class="ar">مفضلة</span></div>
  ${S.params.list && S.params.list.length ? `<div class="grid">${S.params.list.map(productCard).join('')}</div>`
    : emptyState('قلب', t('emptyFav'), t('emptyFavSub'), t('catalog'), 'catalog')}
</div>${nav()}`;

views.addresses = () => `${header({ back: true, title: t('addresses') })}<div class="screen">
  <div class="page-head"><div><h1>${esc(t('addresses'))}</h1><p>${esc(t('savedAddresses'))}</p></div><span class="ar">عناوين</span></div>
  ${S.addresses.length ? `<div class="ios-group">${S.addresses.map((a) => `<div class="ios-row has-ico">
    <div class="ios-ico green">${ic('pin')}</div>
    <div class="t"><b>${esc(a.title || 'Uy')}${a.is_default ? ' · ★' : ''}</b><span>${esc([a.region, a.city, a.district, a.street, a.landmark].filter(Boolean).join(', '))}</span></div>
    <button class="icon-btn" data-act="deladdr" data-val="${esc(a.id)}" style="width:30px;height:30px;color:#FF3B30">${ic('trash')}</button></div>`).join('')}</div>`
    : `<div class="ios-group"><div class="ios-row"><div class="t"><b>${esc(t('noAddresses'))}</b></div></div></div>`}
  <button class="btn wide" style="margin-top:18px" data-act="newaddr">${ic('plus')}${esc(t('newAddress'))}</button>
</div>${nav()}`;

views.about = () => `${header({ back: true, title: t('about') })}<div class="screen">
  <div class="page-head"><div><h1>${esc(t('about'))}</h1><p>${esc(S.settings.shop_name || 'Javzi Joynamoz')}</p></div><span class="ar">عنّا</span></div>
  <div class="profile-card" style="flex-direction:column;text-align:center;align-items:center;gap:10px">
    <div class="avatar" style="border-radius:18px;width:64px;height:64px;font-size:26px">J</div>
    <div>
      <div class="nm">Javzi Joynamoz</div>
      <div class="ar" style="font-size:16px;color:var(--gold);margin-top:4px">جوازي جوينماز</div>
    </div>
    <p class="muted" style="font-size:14px;line-height:1.6;margin:4px 0 0">${esc(t('aboutText'))}</p>
  </div>
  <div class="ios-group">
    <div class="ios-row has-ico"><div class="ios-ico orange">${ic('clock')}</div><div class="t"><b>${esc(t('workingHours'))}</b><span>${esc(S.settings.working_hours || '')}</span></div></div>
    <div class="ios-row has-ico" data-act="call"><div class="ios-ico green">${ic('phone')}</div><div class="t"><b>${esc(t('callUs'))}</b><span>${esc(S.settings.phone || '')}</span></div>${ic('chev', 'chev')}</div>
    <div class="ios-row has-ico" data-act="support"><div class="ios-ico blue">${ic('chat')}</div><div class="t"><b>${esc(t('writeUs'))}</b><span>@${esc(S.settings.support_username || BOT_USER)}</span></div>${ic('chev', 'chev')}</div>
  </div>
</div>${nav()}`;

views.register = () => {
  const r = S.reg;
  const a = r.address;
  const steps = [t('step1'), t('step2'), t('step3')];
  let body = '';
  if (r.step === 1) {
    body = `<button class="btn ghost sm" style="width:100%;margin-bottom:12px" data-act="regfast">${ic('send')}${esc(t('regFast'))}</button>
      <div class="field"><label>${esc(t('firstName'))}</label><input class="input" data-model="reg.first_name" value="${esc(r.first_name || (S.user && S.user.first_name) || '')}"></div>
      <div class="field"><label>${esc(t('lastName'))}</label><input class="input" data-model="reg.last_name" value="${esc(r.last_name || (S.user && S.user.last_name) || '')}"></div>
      <div class="switch"><div class="lbl">${esc(t('language'))}</div><div class="lang-switch" style="width:130px"><button class="${r.lang === 'uz' ? 'on' : ''}" data-act="reglang" data-val="uz">UZ</button><button class="${r.lang === 'ru' ? 'on' : ''}" data-act="reglang" data-val="ru">RU</button></div></div>
      <div class="small muted" style="margin-top:10px">Telegram: ${esc((S.user && S.user.username) ? '@' + S.user.username : (S.user && S.user.telegram_id) || '')}</div>`;
  } else if (r.step === 2) {
    body = `<div style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid rgba(128,128,128,.22)">
        <div class="small muted" style="margin-bottom:6px">${esc(t('codeTitle'))}</div>
        <div class="row" style="gap:8px"><input class="input" id="tgcode" inputmode="numeric" maxlength="6" placeholder="${esc(t('codeEnter'))}" style="flex:1"><button class="btn sm" data-act="codesend" style="flex:0 0 auto">${esc(t('codeGet'))}</button></div>
        <button class="btn ghost sm" style="width:100%;margin-top:8px" data-act="codelogin">${esc(t('codeLogin'))}</button>
      </div>
      <div class="field"><label>${esc(t('phone'))}</label><input class="input" id="phone" inputmode="tel" data-model="reg.phone" value="${esc(r.phone)}" placeholder="+998 90 123 45 67"></div>
      <div class="small muted">${esc(t('phoneHint'))}</div>
      <button class="btn ghost" style="margin-top:14px" data-act="sharephone">${ic('send')}${esc(t('sharePhone'))}</button>`;
  } else {
    body = `<div id="map"></div>
      <div class="row" style="margin-bottom:6px"><input class="input" id="addr-search" placeholder="${esc(t('searchAddress'))}" autocomplete="off"><button class="btn sm" data-act="geolocate" style="flex:0 0 auto;min-width:52px;padding:0">${ic('pin')}</button></div>
      <div id="addr-suggest" class="geo-suggest"></div>
      <div class="small muted" id="geo-status" style="margin:0 0 10px">${esc(t('geoHint'))}</div>
      <div class="field"><label>${esc(t('region'))}</label><input class="input" data-model="reg.address.region" value="${esc(a.region)}"></div>
      <div class="field"><label>${esc(t('city'))}</label><input class="input" data-model="reg.address.city" value="${esc(a.city)}"></div>
      <div class="field"><label>${esc(t('district'))}</label><input class="input" data-model="reg.address.district" value="${esc(a.district)}"></div>
      <div class="field"><label>${esc(t('street'))}</label><input class="input" data-model="reg.address.street" value="${esc(a.street)}"></div>
      <div class="field"><label>${esc(t('landmark'))} <span class="muted">(${esc(t('optional'))})</span></label><input class="input" data-model="reg.address.landmark" value="${esc(a.landmark)}"></div>`;
  }
  return `${header({ back: true, title: t('register') })}<div class="screen" style="padding-bottom:180px">
    <div class="page-head"><div><h1>${esc(t('register'))}</h1><p>${r.step}/3 · ${esc(steps[r.step - 1])}</p></div><span class="ar">مرحباً بكم</span></div>
    <div class="steps">${[1, 2, 3].map((i) => `<div class="s ${i <= r.step ? 'on' : ''}"><i></i></div>`).join('')}</div>
    <div class="ios-group" style="padding:14px">
    ${body}
    </div>
  </div>
  <div class="cta">
    ${r.step > 1 ? `<button class="btn ghost" style="flex:0 0 auto;width:56px;padding:0" data-act="regstep" data-val="-1">${ic('back')}</button>` : ''}
    <button class="btn" data-act="${r.step === 3 ? 'regfinish' : 'regstep'}" data-val="1">${esc(r.step === 3 ? t('finish') : t('next'))}</button>
  </div>${nav()}`;
};

views.support = () => {
  const faq = (S.support && S.support.faq) || [];
  const uname = S.settings.support_username || BOT_USER;
  const phone = S.settings.phone || '';
  const row = (act, ico, tone, title, sub) => `<div class="ios-row has-ico" data-act="${act}">
      <div class="ios-ico ${tone}">${ic(ico)}</div>
      <div class="t"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>${ic('chev', 'chev')}</div>`;
  return `${header({ back: true, title: t('support'), backLabel: t('profile') })}<div class="screen">
    <div class="page-head"><div><h1>${esc(t('support'))}</h1><p>${esc(t('online'))}</p></div><span class="ar">دعم</span></div>
    <div class="live-card">
      <span class="live-dot"></span>
      <div style="flex:1;min-width:0">
        <b>${esc(t('online'))}</b>
        <div class="small muted">${esc(S.settings.working_hours || '09:00 - 21:00')}</div>
      </div>
      <span class="pill gold">${esc(t('online'))}</span>
    </div>

    ${faq.length ? `<div class="ios-sec"><h2>${esc(t('faqTitle'))}</h2>
      <div class="ios-group faq-group">${faq.map((f, i) => `<details class="faq"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}${ic('chev', 'chev')}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    </div>` : ''}

    ${((S.support && S.support.thread) || []).length ? `<div class="ios-sec"><h2>${esc(t('chatTelegram'))}</h2>
      <div class="ios-group chat-thread">${S.support.thread.map((m) => `<div class="bubble ${m.from === 'shop' ? 'in' : 'out'}">${esc(m.text)}</div>`).join('')}</div>
    </div>` : ''}

    <div class="ios-sec"><h2>${esc(t('writeUs'))}</h2>
      <div class="ios-group"><div class="ios-row" style="align-items:flex-start;padding:12px 14px">
        <textarea class="ios-textarea" id="sftext" data-model="support.text" placeholder="${esc(t('writeUs'))}...">${esc((S.support && S.support.text) || '')}</textarea>
      </div></div>
      <button class="btn wide" style="margin-top:10px" data-act="ssend" ${S.support && S.support.sending ? 'disabled' : ''}>${ic('send')}${esc(S.support && S.support.sending ? '...' : t('send'))}</button>
      <div class="small muted" style="text-align:center;margin-top:9px">${esc(t('supportHint'))}</div>
    </div>

    <div class="ios-sec"><h2>${esc(t('chatTelegram'))}</h2>
      <div class="ios-group">
        ${row('supportchat', 'send', 'blue', '@' + uname, 'Telegram')}
        ${phone ? row('call', 'phone', 'green', phone, t('callNow')) : ''}
      </div>
    </div>
  </div>${nav()}`;
};

views.admin = () => (window.Admin ? Admin.render() : '');

/* ---------- render ---------- */
function render() {
  if (!S.ready) { $('#app').innerHTML = skHome(); return; }
  document.documentElement.lang = S.lang;
  const fn = views[S.route] || views.home;
  const app = $('#app');
  const prev = app.dataset.route || '';
  app.innerHTML = fn();
  if (prev !== S.route) {
    app.classList.remove('v-enter');
    void app.offsetWidth;
    app.classList.add('v-enter');
    app.dataset.route = S.route;
  }
  try {
    const h = '#' + S.route + (S.route === 'product' && S.params.id ? '/' + S.params.id : '');
    if (location.hash !== h) history.replaceState(null, '', h);
  } catch (e) { }
  afterRender();
}

/* ---------- live (24/7, без кредитов) ---------- */
let liveTimer = null, liveLastAdmin = null, liveBadgeShown = false;
function paintBadges() {
  document.querySelectorAll('.badge').forEach((b) => { b.textContent = S.cartCount; });
}
async function liveTick() {
  if (document.hidden || !S.ready) return;
  const r = await liveApi('ping');
  if (!r || !r.ok) return;
  if (Number(r.cartCount) !== Number(S.cartCount)) { S.cartCount = Number(r.cartCount) || 0; paintBadges(); }
  if (Number(r.chatUnread) !== Number(S.chatUnread)) {
    S.chatUnread = Number(r.chatUnread) || 0;
    if (S.route === 'profile' || S.route === 'support') render();
    else if (S.route === 'admin' && S.admin && S.admin.tab === 'chat' && !S.admin.chatTid) { S.admin.tab_loaded = false; render(); }
    else if (S.route === 'admin' && S.admin) render();
  }
  if (S.isAdmin && r.admin) {
    if (liveLastAdmin && r.admin.lastId && r.admin.lastId !== liveLastAdmin) {
      toast('🆕 ' + t('newOrder'));
      if (S.route === 'admin') { S.admin.tab_loaded = false; render(); }
    }
    liveLastAdmin = r.admin.lastId || liveLastAdmin;
    if (r.admin.new > 0 && !liveBadgeShown) {
      liveBadgeShown = true;
      const tab = document.querySelector('.nav-i[data-val="profile"]');
      if (tab && !tab.querySelector('.badge')) { const i = document.createElement('i'); i.className = 'badge'; i.textContent = r.admin.new; tab.appendChild(i); }
    }
  }
}
function startLive() {
  if (liveTimer) return;
  liveTimer = setInterval(liveTick, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) liveTick(); });
  setTimeout(liveTick, 2500);
}

let mapObj = null, markerObj = null;
function afterRender() {
  if (S.route === 'register' && S.reg.step === 2) {
    const ph = document.getElementById('phone');
    if (ph) {
      ph.onblur = () => { if (applyRegPhone(ph.value)) { S.reg.phone = normalizePhone(ph.value); ph.value = S.reg.phone; } };
      if (!S.reg.phone && S.user && S.user.phone) { S.reg.phone = normalizePhone(S.user.phone) || S.user.phone; ph.value = S.reg.phone; }
      if (!normalizePhone(S.reg.phone || '')) prefillPhoneFromServer();
    }
  }
  if (S.route === 'register' && S.reg.step === 3) {
    initMap('reg');
    const a = S.reg.address || {};
    if (!S.reg.geoTried && !a.region && !a.city && !a.street) {
      S.reg.geoTried = true;
      setTimeout(() => { if (S.route === 'register' && S.reg.step === 3) ACT.geolocate(); }, 600);
    }
    if (!S.reg.autoTimer) {
      let tries = 0;
      S.reg.autoTimer = setInterval(() => {
        tries++;
        if (S.route !== 'register' || S.reg.step !== 3) { clearInterval(S.reg.autoTimer); S.reg.autoTimer = null; return; }
        const ad = S.reg.address || {};
        if (!S.reg.saving && ad.region && ad.city && ad.street) {
          clearInterval(S.reg.autoTimer); S.reg.autoTimer = null;
          S.reg.saving = true;
          setTimeout(() => { if (S.route === 'register' && S.reg.step === 3) ACT.regfinish(); }, 900);
        }
        if (tries > 25) { clearInterval(S.reg.autoTimer); S.reg.autoTimer = null; }
      }, 800);
    }
  }
  if (S.route === 'checkout' && $('#map')) initMap('checkout');
  document.querySelectorAll('#app [data-act]').forEach((el) => {
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
  });
  const ri = $('#receipt-input');
  if (ri) ri.onchange = (e) => compressImage(e.target.files[0], 900, 0.6).then((d) => { S.checkout.receipt = d; render(); });
  if (window.Admin && S.route === 'admin') Admin.afterRender();
  if (S.route === 'orders' && S.user && !S.ordersLoaded) loadOrders().then(render);
  if ((S.route === 'cart' || S.route === 'checkout') && S.user && !S.cartLoaded) loadCart().then(render);
}

function initMap(which) {
  if (!window.L) return;
  const el = $('#map');
  if (!el) return;
  const start = which === 'reg'
    ? [S.reg.address.lat || 41.3111, S.reg.address.lng || 69.2797]
    : [((S.checkout.addr || {}).lat) || 41.3111, ((S.checkout.addr || {}).lng) || 69.2797];
  try {
    try { if (mapObj) mapObj.remove(); } catch (e) { }
    mapObj = null; markerObj = null;
    mapObj = L.map('map', { zoomControl: true, attributionControl: true }).setView(start, 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(mapObj);
    markerObj = L.marker(start, { draggable: true }).addTo(mapObj);
    const apply = async (lat, lng) => {
      const st = $('#geo-status');
      if (st) st.textContent = '📍 ' + t('geoSaving');
      await applyGeoLocation(lat, lng, which);
      render();
    };
    markerObj.on('dragend', () => { const p = markerObj.getLatLng(); apply(p.lat, p.lng); });
    mapObj.on('click', (e) => { markerObj.setLatLng(e.latlng); apply(e.latlng.lat, e.latlng.lng); });
    const searchEl = $('#addr-search');
    if (searchEl) {
      let deb = null;
      const box = $('#addr-suggest');
      const showItems = (items) => {
        if (!box) return;
        box.innerHTML = items.map((it, i) => `<div class="geo-item" data-i="${i}"><b>${esc(it.street || it.city || it.label)}</b><span>${esc(it.label)}</span></div>`).join('');
        box.querySelectorAll('.geo-item[data-i]').forEach((el) => {
          el.onclick = () => {
            const it = items[Number(el.dataset.i)];
            fillAddr(which, it);
            if (mapObj && markerObj && isFinite(it.lat) && isFinite(it.lng)) { mapObj.setView([it.lat, it.lng], 16); markerObj.setLatLng([it.lat, it.lng]); }
            render();
            toast('📍 ' + (it.street || it.city || ''));
          };
        });
      };
      const doSearch = async () => {
        const q = searchEl.value.trim();
        if (!box) return;
        if (q.length < 3) { box.innerHTML = ''; return; }
        box.innerHTML = `<div class="geo-item muted">${esc(t('geoSearching'))}</div>`;
        const a0 = addrTarget(which);
        const r = await geoApi('search', { q, lat: a0.lat, lng: a0.lng });
        const items = (r && r.items) || [];
        if (!items.length) { box.innerHTML = `<div class="geo-item muted">${esc(t('nothingFound'))}</div>`; return; }
        showItems(items);
      };
      searchEl.oninput = () => { clearTimeout(deb); deb = setTimeout(doSearch, 400); };
      searchEl.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(deb); doSearch(); } };
    }
  } catch { }
}

function compressImage(file, max, quality) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve('');
      img.src = rd.result;
    };
    rd.onerror = () => resolve('');
    rd.readAsDataURL(file);
  });
}

/* ---------- data loaders ---------- */
async function loadProduct(id) {
  if (!S.product || S.product.id !== id) { S.product = null; S.reviews = []; S.related = []; }
  go('product', { id, sel: { qty: 1 } });
  let r = await api('product', { id });
  if (!r.ok) r = await api('product', { id });
  if (r.ok) {
    S.product = r.product; S.reviews = r.reviews || [];
    S.related = (r.related || []).filter((x) => Number(x.price) > 0);
    S.imgIndex = 0; render();
  } else {
    toast(t('error'), true);
    back();
  }
}
async function loadCart() {
  const r = await api('cart');
  S.cartLoaded = true;
  if (r.ok) { S.cart = r.items || []; S.subtotal = r.subtotal || 0; }
}
async function loadOrders() {
  const r = await api('orders');
  S.ordersLoaded = true;
  if (r.ok) S.orders = r.orders || [];
}
function refStartParam() {
  try {
    const sp = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || '';
    const m = String(sp).match(/^ref_(\d+)$/);
    return m ? m[1] : '';
  } catch (e) { return ''; }
}
async function captureRef() {
  const ref = refStartParam();
  if (!ref) return;
  try {
    const r = await apiProfile('setRef', { ref });
    if (r && r.ok && !r.skipped) toast("🎁 Do'stingiz sizni taklif qildi");
  } catch (e) { /* noop */ }
}
async function loadMe() {
  const r = await api('me');
  if (r.ok) { S.user = r.user; S.isAdmin = !!r.isAdmin; S.addresses = r.addresses || []; S.orders = r.orders || []; S.cartCount = r.cartCount || 0; }
}
async function loadFavorites() {
  const r = await api('favorites');
  if (r.ok) go('favorites', { list: r.products || [] });
}

/* ---------- actions ---------- */
const ACT = {
  reboot: () => boot(),
  go: (v) => {
    haptic();
    if (v === 'cart') { loadCart().then(() => go('cart')); return; }
    if (v === 'orders') { loadOrders().then(() => go('orders')); return; }
    if (v === 'favorites') { loadFavorites(); return; }
    if (v === 'addresses') { loadMe().then(() => go('addresses')); return; }
    if (v === 'admin') {
      const a = S.admin;
      a.tab = 'dash'; a.tab_loaded = false; a.order = null; a.editing = null; a.stats = null; a.orders = null; a.products = null;
      go('admin'); return;
    }
    if (v === 'catalog') { go('catalog'); return; }
    go(v);
  },
  back: () => back(),
  closesheet: () => closeSheet(),
  catgo: (v) => { S.catalog.cat = v || ''; go('catalog'); },
  sort: (v) => { S.catalog.sort = v; render(); },
  togglefilters: () => { S.catalog.showFilters = !S.catalog.showFilters; render(); },
  togflag: (v) => { S.catalog[v] = !S.catalog[v]; render(); },
  resetfilters: () => { S.catalog = { q: '', cat: '', sort: 'popular', min: '', max: '', onlyCustom: false, inStock: false, showFilters: false }; render(); },
  product: (id) => loadProduct(id),
  img: (i) => { S.videoOn = false; S.imgIndex = Number(i); render(); },
  video: () => { S.videoOn = !S.videoOn; render(); },
  sel: (v) => { const [k, val] = v.split(':'); S.params.sel = Object.assign({}, S.params.sel, { [k]: val }); render(); },
  qty: (d) => { const cur = (S.params.sel && S.params.sel.qty) || 1; S.params.sel = Object.assign({}, S.params.sel, { qty: Math.max(1, Math.min(20, cur + Number(d))) }); render(); },
  fav: async (id) => {
    if (!S.user || !S.user.is_registered) { openRegisterSheet(); return; }
    haptic();
    const r = await api('favoriteToggle', { product_id: id });
    if (r.ok) {
      if (r.active) S.favorites.push(id); else S.favorites = S.favorites.filter((x) => x !== id);
      render();
      toast(r.active ? '❤️' : '🤍');
    }
  },
  addcart: async (id) => {
    if (!S.user) { openRegisterSheet(); return; }
    if (!S.user.is_registered) { openRegisterSheet(); return; }
    const sel = S.params.sel || {};
    const r = await api('cartAdd', {
      product_id: id, quantity: sel.qty || 1, size: sel.size || ((S.product && S.product.sizes) || [])[0] || '',
      color: sel.color || ((S.product && S.product.colors) || [])[0] || '',
    });
    if (r.ok) { S.cartCount = r.cartCount; haptic('medium'); toast('✓ ' + t('added')); render(); }
    else if (r.error === 'registration') openRegisterSheet();
    else toast(t('error'), true);
  },
  buynow: async (id) => {
    if (!S.user || !S.user.is_registered) { openRegisterSheet(); return; }
    const sel = S.params.sel || {};
    const p = S.product || {};
    const r = await api('cartAdd', {
      product_id: id, quantity: sel.qty || 1, size: sel.size || (p.sizes || [])[0] || '',
      color: sel.color || (p.colors || [])[0] || '',
    });
    if (r.ok) { S.cartCount = r.cartCount; await loadCart(); go('checkout'); }
    else if (r.error === 'registration') openRegisterSheet();
    else toast(t('error'), true);
  },
  builderadd: async () => {
    if (!S.user || !S.user.is_registered) { openRegisterSheet(); return; }
    const b = S.builder;
    if (!b.name.trim()) { toast(t('nameEmpty'), true); return; }
    const cfg = (() => { try { return JSON.parse(S.settings.custom || '{}'); } catch { return {}; } })();
    const base = S.products.find((p) => p.is_custom && Number(p.price) === 0) || S.products.find((p) => p.is_custom);
    if (!base) { toast(t('error'), true); return; }
    const r = await api('cartAdd', {
      product_id: base.id, quantity: 1, custom_name: b.name.trim(), custom_font: b.font,
      custom_template: b.template, arabic: b.arabic, size: '', color: b.pal,
    });
    if (r.ok) { S.cartCount = r.cartCount; haptic('medium'); toast('✓ ' + t('added')); go('cart'); loadCart().then(() => render()); }
    else if (r.error === 'registration') openRegisterSheet();
    else toast(t('error'), true);
  },
  bfont: (v) => { S.builder.font = v; refreshBuilder(); },
  btpl: (v) => { S.builder.template = v; refreshBuilder(); },
  bpal: (v) => { S.builder.pal = v; refreshBuilder(); },
  barabic: () => { S.builder.arabic = !S.builder.arabic; render(); },
  cqty: async (v) => {
    const [id, d] = v.split(':');
    const it = S.cart.find((x) => x.id === id);
    if (!it) return;
    const q = Math.max(1, Math.min(20, (it.quantity || 1) + Number(d)));
    it.quantity = q; render();
    await api('cartUpdate', { id, quantity: q });
    await loadCart(); render();
  },
  cremove: async (id) => { await api('cartRemove', { id }); await loadCart(); S.cartCount = S.cart.reduce((s, i) => s + i.quantity, 0); render(); },
  clear: async () => { if (!confirm(t('emptyCart') + '?')) return; await api('cartClear'); await loadCart(); S.cartCount = 0; render(); },
  promo: async () => {
    const code = (S.checkout.promo || '').trim();
    if (!code) return;
    const r = await api('promoCheck', { code });
    if (r.ok) {
      const sub = S.subtotal || 0;
      const p = r.promo;
      const disc = p.discount_type === 'percent' ? Math.round(sub * Number(p.value) / 100) : Number(p.value);
      S.checkout.discount = Math.min(disc, sub);
      S.checkout.promoApplied = true;
      toast('✓ ' + t('promoOk'));
    } else { S.checkout.discount = 0; S.checkout.promoApplied = false; toast(t('promoBad'), true); }
    render();
  },
  checkout: async () => {
    if (!S.user) { openRegisterSheet(); return; }
    await loadMe();
    S.checkout.step = 1;
    S.checkout.token = uid();
    if (!S.checkout.phone && S.user.phone) S.checkout.phone = S.user.phone;
    if (!S.checkout.delivery) {
      try { const d = JSON.parse(S.settings.delivery_methods || '[]')[0]; S.checkout.delivery = d ? d.id : 'courier'; } catch { }
      try { const p = JSON.parse(S.settings.payment_methods || '[]').filter((x) => x.enabled !== false)[0]; S.checkout.payment = p ? p.id : 'cash'; } catch { }
    }
    if (!S.checkout.address && S.addresses.length) S.checkout.address = S.addresses.find((a) => a.is_default) || S.addresses[0];
    go('checkout');
  },
  cstep: async (d) => {
    const n = Number(d);
    if (n > 0) {
      const c = S.checkout;
      if (c.step === 1 && !c.address) { toast(t('noAddresses'), true); return; }
      if (c.step === 2 && !c.delivery) { toast(t('choose'), true); return; }
      if (c.step === 3 && !c.payment) { toast(t('choose'), true); return; }
    }
    S.checkout.step = Math.max(1, Math.min(4, S.checkout.step + n));
    render();
  },
  quickadd: async (id) => {
    const p = S.products.find((x) => x.id === id);
    if (!S.user) { openRegisterSheet(); return; }
    if (p && p.is_custom) { go('product', { id }); return; }
    if (!S.user.is_registered) { openRegisterSheet(); return; }
    const r = await api('cartAdd', { product_id: id, quantity: 1 });
    if (r.ok) { S.cartCount = r.cartCount || (S.cartCount + 1); haptic('light'); toast('✓ ' + t('added')); render(); }
    else toast(t('error'), true);
  },
  pickaddr: (id) => { S.checkout.address = S.addresses.find((a) => a.id === id) || null; render(); },
  setdelivery: (v) => { S.checkout.delivery = v; render(); },
  setpayment: (v) => { S.checkout.payment = v; render(); },
  saveaddr: async () => {
    const a = S.checkout.addr || {};
    if (!a.street && !a.city) { toast(t('region'), true); return; }
    const r = await api('addressSave', { address: Object.assign({ is_default: true }, a) });
    if (r.ok) { await loadMe(); S.checkout.address = r.address; S.checkout.addr = {}; S.checkout.showNew = false; toast('✓ ' + t('saved')); render(); }
    else toast(t('error'), true);
  },
  newaddr: () => { S.checkout.showNew = true; go('checkout', {}); },
  tognew: () => { S.checkout.showNew = !S.checkout.showNew; render(); },
  deladdr: async (id) => { await api('addressDelete', { id }); await loadMe(); render(); },
  copycard: async () => {
    try { await navigator.clipboard.writeText(String(S.settings.bank_card || '').replace(/\s/g, '')); toast('✓ ' + t('copiedCard')); }
    catch { toast(String(S.settings.bank_card || '')); }
  },
  placeorder: async () => {
    if (S.checkout.placing) return;
    const c = S.checkout;
    const addr = c.address || c.addr || {};
    if (!c.address && !(addr.street || addr.city)) { toast(t('addrRequired'), true); return; }
    const phone = String(c.phone || (S.user && S.user.phone) || '').replace(/[^\d+]/g, '');
    if (!/^\+?\d{9,15}$/.test(phone)) { toast(t('phoneRequired'), true); return; }
    if (c.payment === 'card' && !c.receipt) { toast(t('receiptRequired'), true); S.checkout.step = 3; render(); return; }
    const cartSnapshot = (S.cart || []).slice();
    S.checkout.placing = true; render(); haptic('medium');
    if (!S.checkout.token) S.checkout.token = uid();
    const r = await apiOrder({
      address: addr, delivery_method: c.delivery, payment_method: c.payment,
      promo_code: c.promoApplied ? c.promo : '', comment: c.comment, phone,
      receipt_file: c.receipt || '', client_token: c.token,
      is_gift: !!c.gift, gift_text: String(c.giftText || '').slice(0, 200),
      points_used: Math.min(Number(c.pointsUsed || 0), Math.min(Number((S.user && S.user.bonus_points) || 0), Math.round(Math.max(0, (S.subtotal || 0) - (c.discount || 0) - bundleDiscountOf(S.cart)) * 0.2))),
      customer_name: [S.user && S.user.first_name, S.user && S.user.last_name].filter(Boolean).join(' '),
    });
    S.checkout.placing = false;
    if (r.ok) {
      S.cart = []; S.cartCount = 0; S.subtotal = 0; S.cartLoaded = false;
      S.checkout = { step: 1, address: null, delivery: '', payment: '', promo: '', discount: 0, comment: '', phone: '', receipt: '', token: '', placing: false, showNew: false };
      haptic('heavy');
      const customItem = cartSnapshot.find((x) => x.custom_name) || cartSnapshot[0];
      if (customItem && r.order && r.order.id) {
        rugPreviewJpeg(customItem).then((jpg) => {
          if (jpg) apiPreview({ order_id: r.order.id, preview: jpg, preview_name: customItem.custom_name || '' });
        }).catch(() => { });
      }
      go('success', { order: r.order }, false);
      loadOrders();
    } else {
      const map = { empty_cart: t('emptyCart'), phone: t('phoneRequired'), register_required: t('registerFirst'), min_order: t('minOrder') + ' ' + money(r.min) };
      toast(map[r.error] || t('error'), true);
      if (r.error === 'register_required') openRegisterSheet();
      render();
    }
  },
  birthday: async () => {
    if (S.user && S.user.birthday) { toast(t('bdLocked')); return; }
    const v = String(prompt('TT.OO.YYYY', '') || '').trim();
    if (!v) return;
    const m = v.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/);
    if (!m) { toast(t('bdBad'), true); return; }
    const dd = Number(m[1]), mm = Number(m[2]), yy = Number(m[3]);
    const dt = new Date(yy, mm - 1, dd);
    const now = new Date();
    if (dt.getDate() !== dd || dt.getMonth() !== mm - 1 || yy < 1930 || dt.getTime() > now.getTime()) { toast(t('bdBad'), true); return; }
    const pad = (n) => String(n).padStart(2, '0');
    const iso = pad(dd) + '.' + pad(mm) + '.' + yy;
    const r = await apiProfile('save', { birthday: iso });
    if (r.ok) { S.user = Object.assign({}, S.user, r.user || { birthday: iso }); toast('✓ ' + t('birthdaySaved')); render(); }
    else toast(t('error'), true);
  },
  copyref: () => {
    const link = 'https://t.me/' + BOT_USER + '?startapp=ref_' + ((S.user && S.user.telegram_id) || '');
    try { navigator.clipboard.writeText(link); } catch (e) { /* noop */ }
    haptic('light'); toast('✓ ' + link);
  },
  gifttoggle: () => { S.checkout.gift = !S.checkout.gift; render(); },
  pointstoggle: (v) => { S.checkout.pointsUsed = S.checkout.pointsUsed ? 0 : Number(v || 0); render(); },
  applyfirst: () => { S.checkout.promo = 'FIRST10'; S.checkout.promoApplied = false; ACT.promo(); },
  order: async (id) => {
    const r = await api('orderGet', { id });
    if (r.ok) go('order', { order: Object.assign({}, r.order, { items: r.items }) });
    else toast(t('error'), true);
  },
  cancelorder: async (id) => {
    if (!confirm(t('cancelConfirm'))) return;
    const r = await api('orderCancel', { id });
    if (r.ok) { toast('✓'); await loadOrders(); back(); }
    else toast(t('error'), true);
  },
  repeat: async (id) => {
    const r = await api('orderRepeat', { id });
    if (r.ok) { await loadCart(); S.cartCount = S.cart.reduce((s, i) => s + i.quantity, 0); go('cart'); }
  },
  review: (pid) => {
    if (!S.user || !S.user.is_registered) { openRegisterSheet(); return; }
    openReviewSheet(pid);
  },
  supportchat: () => {
    const u = S.settings.support_username || BOT_USER;
    const url = 'https://t.me/' + u;
    if (tg && tg.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
  },
  ssend: async () => {
    const text = String((S.support && S.support.text) || '').trim();
    if (text.length < 2) return toast(t('error'), true);
    S.support.sending = true; render();
    const r = await apiChat('send', { text });
    S.support.sending = false;
    if (r && r.ok) {
      S.support.text = ''; S.support.sent = true;
      S.support.thread = (r.thread || []);
      render(); toast('✓');
    }
    else { render(); toast(t('error'), true); }
  },
  support: () => {
    go('support');
    apiChat('list').then((r) => {
      if (r && r.ok) { S.support.thread = r.thread || []; S.chatUnread = 0; if (S.route === 'support') render(); }
    }).catch(() => { });
    setTimeout(() => {
      if (S.route !== 'support') return;
      apiChat('list').then((r) => { if (r && r.ok) { S.support.thread = r.thread || []; if (S.route === 'support') render(); } }).catch(() => { });
    }, 15000);
  },
  call: () => { const p = String(S.settings.phone || '').replace(/[^\d+]/g, ''); location.href = 'tel:' + p; },
  share: async (id) => {
    const url = `https://t.me/${BOT_USER}?startapp=p_${id}`;
    if (tg && tg.openTelegramLink) tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent('Javzi Joynamoz')}`);
    else { try { await navigator.clipboard.writeText(url); toast('✓ ' + t('copied')); } catch { } }
  },
  lang: async (v) => { S.lang = v; localStorage.setItem('jj_lang', v); render(); api('setLanguage', { lang: v }); },
  theme: (v) => { localStorage.setItem('jj_theme', v); applyTheme(v); render(); },
  reglang: (v) => { S.reg.lang = v; S.lang = v; localStorage.setItem('jj_lang', v); render(); },
  regstep: (d) => {
    const r = S.reg;
    const n = Number(d);
    if (n > 0) {
      if (r.step === 1 && !(r.first_name || (S.user && S.user.first_name))) { toast(t('firstName'), true); return; }
      if (r.step === 2 && String(r.phone).replace(/\D/g, '').length < 9) { toast(t('phone'), true); return; }
    }
    S.reg.step = Math.max(1, Math.min(3, S.reg.step + n));
    render();
  },
  regfinish: async () => {
    if (S.reg.saving) return;
    const r = S.reg;
    const phone = String(r.phone || '').replace(/[^\d+]/g, '');
    if (phone.replace(/\D/g, '').length < 9) { toast(t('phone'), true); S.reg.step = 2; render(); return; }
    S.reg.saving = true;
    const btn = document.querySelector('[data-act="regfinish"]');
    if (btn) btn.disabled = true;
    let res = await api('register', {
      first_name: r.first_name || (S.user && S.user.first_name) || '',
      last_name: r.last_name || (S.user && S.user.last_name) || '',
      phone, lang: r.lang || S.lang, address: r.address,
    });
    if (!res || !res.ok) {
      // the server may have saved it anyway (timeout / retry) — check before showing an error
      try {
        const me = await api('me');
        if (me && me.ok && me.user && me.user.is_registered) res = { ok: true };
      } catch (e) { }
    }
    S.reg.saving = false;
    if (res && res.ok) {
      await loadMe();
      S.reg.step = 1;
      toast('🎉 ' + t('welcome'));
      go('home', {}, false);
    } else {
      if (btn) btn.disabled = false;
      const code = (res && res.error) || '';
      const msg = code === 'auth' ? t('errAuth')
        : code === 'network' ? t('errNetwork')
          : code === 'blocked' ? t('errAuth')
            : ((res && res.message) || t('error'));
      toast(msg, true);
    }
  },
  logout: () => {
    try { localStorage.removeItem('jj_sess'); } catch (e) { }
    S.user = null; S.isAdmin = false;
    toast(t('switchAcc'));
    setTimeout(() => location.reload(), 250);
  },
  codesend: async () => {
    const u = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
    const tgId = u.id || (S.user && S.user.telegram_id) || 0;
    if (!tgId) { toast(t('errAuth'), true); return; }
    const r = await post(AUTH_URL, { action: 'send', tgId, firstName: u.first_name || '', username: u.username || '' });
    if (r && r.ok) toast(t('codeSent')); else toast((r && r.message) || t('errNetwork'), true);
  },
  codelogin: async () => {
    const el = document.getElementById('tgcode');
    const code = (((el && el.value) || '') + '').replace(/\D/g, '');
    const u = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
    const tgId = u.id || (S.user && S.user.telegram_id) || 0;
    if (!tgId) { toast(t('errAuth'), true); return; }
    if (code.length < 4) { toast(t('codeEnter'), true); return; }
    const r = await post(AUTH_URL, { action: 'verify', tgId, code, firstName: u.first_name || '', lastName: u.last_name || '', username: u.username || '', lang: S.lang || 'uz' });
    if (r && r.ok && r.initData) {
      try { localStorage.setItem('jj_sess', r.initData); } catch (e) { }
      toast(t('codeSent'));
      setTimeout(() => location.reload(), 400);
    } else toast((r && r.message) || t('codeBad'), true);
  },
  regfast: () => {
    const u = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
    const su = S.user || {};
    const fn = su.first_name || u.first_name || '';
    const ln = su.last_name || u.last_name || '';
    const ph = normalizePhone(su.phone || '');
    if (fn) S.reg.first_name = fn;
    if (ln) S.reg.last_name = ln;
    if (ph) S.reg.phone = ph;
    if (!fn && !ph) { toast(t('errAuth'), true); return; }
    S.reg.step = ph ? 3 : 2;
    render();
    if (!ph) prefillPhoneFromServer();
  },
  sharephone: () => {
    const manual = () => {
      const el = document.getElementById('phone');
      if (el) { try { el.focus(); el.select(); } catch (e) { } }
      toast(t('phoneManual'), true);
    };
    if (applyRegPhone((S.user && S.user.phone) || '')) { render(); toast('✓'); return; }
    if (tg && typeof tg.requestContact === 'function') {
      try {
        tg.requestContact((sent) => { if (sent === false) manual(); });
        toast(t('phoneSent'));
        setTimeout(() => { if (!normalizePhone(S.reg.phone || '')) prefillPhoneFromServer(); }, 4000);
        return;
      } catch (e) { }
    }
    prefillPhoneFromServer((ok) => { if (ok) { render(); toast('✓'); } else manual(); });
  },
  geolocate: () => {
    const which = S.route === 'register' ? 'reg' : 'checkout';
    const st = $('#geo-status');
    const say = (msg) => { if (st) st.textContent = msg; };
    const finish = (lat, lng) => {
      say('📍 ' + t('geoLocating'));
      applyGeoLocation(lat, lng, which).then(() => {
        render();
        setTimeout(() => { if (mapObj && markerObj) { mapObj.setView([lat, lng], 16); markerObj.setLatLng([lat, lng]); } }, 80);
        const a = addrTarget(which);
        toast('📍 ' + (a.street || a.district || a.city || ''));
      });
    };
    const browserGeo = () => {
      if (!navigator.geolocation) { say(t('geoDenied')); toast(t('geoDenied'), true); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => finish(pos.coords.latitude, pos.coords.longitude),
        () => { say(t('geoDenied')); toast(t('geoDenied'), true); },
        { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 },
      );
    };
    say('📍 ' + t('geoLocating'));
    try {
      if (tg && tg.LocationManager) {
        tg.LocationManager.init();
        if (tg.LocationManager.isLocationAvailable === false) {
          say(t('geoNeedPermission'));
          try { tg.LocationManager.openLocationSettings(); } catch (e) { }
          setTimeout(() => { if (tg.LocationManager.isLocationAvailable) browserGeo(); }, 1200);
          return;
        }
        tg.LocationManager.getLocation((loc) => {
          if (loc && isFinite(loc.latitude) && isFinite(loc.longitude)) finish(loc.latitude, loc.longitude);
          else browserGeo();
        });
        return;
      }
    } catch (e) { }
    browserGeo();
  },
};
ACT.reboot = () => location.reload();

function refreshBuilder() {
  const cfg = (() => { try { return JSON.parse(S.settings.custom || '{}'); } catch { return {}; } })();
  const fonts = cfg.fonts || [{ id: 'amiri', family: "'Amiri', serif" }];
  const b = S.builder;
  const f = fonts.find((x) => x.id === b.font) || fonts[0];
  const el = $('#rug-preview');
  if (el) el.innerHTML = rugArt({ pal: b.pal, name: b.name, font: f.family, template: b.template, arabic: b.arabic ? 'بسم الله الرحمن الرحيم' : '' });
  const len = [...b.name].length;
  const price = Number(cfg.base_price || 0) + len * Number(cfg.price_per_char || 0) + (b.arabic ? Number(cfg.arabic_extra || 0) : 0);
  const pe = $('#bprice');
  if (pe) pe.textContent = money(price);
  document.querySelectorAll('[data-act="bfont"]').forEach((x) => x.classList.toggle('on', x.dataset.val === b.font));
  document.querySelectorAll('[data-act="btpl"]').forEach((x) => x.classList.toggle('on', x.dataset.val === b.template));
  document.querySelectorAll('[data-act="bpal"]').forEach((x) => x.classList.toggle('on', x.dataset.val === b.pal));
  const addBtn = document.querySelector('[data-act="builderadd"]');
  if (addBtn) addBtn.disabled = !b.name.trim();
}

function openRegisterSheet() {
  sheet(`<div class="center" style="padding:6px 0 14px">
    <div style="font-size:34px">🔐</div>
    <h3 style="margin:10px 0 6px">${esc(t('loginNeeded'))}</h3>
    <p class="small muted" style="margin:0 0 18px">${esc(t('registerHint'))}</p>
    <button class="btn" data-act="gosheetreg">${esc(t('goReg'))}</button>
    <button class="btn ghost" style="margin-top:10px" data-act="closesheet">${esc(t('back'))}</button>
  </div>`);
}

function openReviewSheet(productId) {
  sheet(`<h3 style="margin:0 0 4px">${esc(t('leaveReview'))}</h3>
    <p class="small muted" style="margin:0 0 14px">${esc(t('writeReview'))}</p>
    <div class="chips" id="stars" style="justify-content:center;margin-bottom:14px">
      ${[1, 2, 3, 4, 5].map((i) => `<button class="chip" data-act="setstar" data-val="${i}" style="font-size:20px;padding:6px 10px">★</button>`).join('')}
    </div>
    <div class="field"><textarea class="input" id="revtext" placeholder="${esc(t('writeReview'))}"></textarea></div>
    <button class="btn" data-act="sendreview" data-val="${esc(productId)}">${esc(t('send'))}</button>`);
  S.reviewRating = 5;
  document.querySelectorAll('#stars .chip').forEach((c, i) => c.classList.toggle('on', i < 5));
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const val = el.dataset.val;
  if (act === 'gosheetreg') { closeSheet(); go('register'); return; }
  if (act === 'setstar') {
    S.reviewRating = Number(val);
    document.querySelectorAll('#stars .chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.val) <= S.reviewRating));
    return;
  }
  if (act === 'sendreview') {
    const text = ($('#revtext') || {}).value || '';
    api('reviewCreate', { product_id: val, rating: S.reviewRating || 5, text }).then((r) => {
      closeSheet();
      toast(r.ok ? '✓ ' + t('saved') : t('error'), !r.ok);
    });
    return;
  }
  if (ACT[act]) { e.preventDefault(); ACT[act](val, el); }
});

document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-model]');
  if (!el) return;
  const path = el.dataset.model.split('.');
  let obj = S;
  for (let i = 0; i < path.length - 1; i++) obj = obj[path[i]] = obj[path[i]] || {};
  obj[path[path.length - 1]] = el.value;
  if (path[0] === 'builder' && path[1] === 'name') refreshBuilder();
  if (path[0] === 'admin' && path[1] === 'q') {
    clearTimeout(window.__af);
    window.__af = setTimeout(() => {
      const el2 = document.activeElement; const pos = el2 && el2.selectionStart;
      render();
      const again = document.querySelector('[data-model="admin.q"]');
      if (again && el2 && el2.dataset && el2.dataset.model === 'admin.q') { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) { } }
    }, 300);
  }
  if (path[0] === 'catalog') {
    clearTimeout(window.__cf);
    window.__cf = setTimeout(() => {
      const active = document.activeElement;
      render();
      const q = $('#q');
      if (q && active && active.id === 'q') { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    }, 320);
  }
});

if (tg) {
  tg.onEvent && tg.onEvent('backButtonClicked', () => back());
  tg.BackButton && tg.BackButton.show && tg.BackButton.show();
}
setTimeout(() => {
  try {
    if (getInit()) return;
    if (document.getElementById('noTgbanner')) return;
    const ru = (S.lang || 'uz') === 'ru';
    const d = document.createElement('div');
    d.id = 'noTgbanner';
    d.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:9999;background:#B4232A;color:#fff;border-radius:12px;padding:10px 12px;font:13px/1.35 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center';
    const t1 = document.createElement('div');
    t1.style.flex = '1';
    t1.textContent = ru ? 'Нет связи с Telegram. Откройте магазин заново через бота.' : "Telegram bilan aloqa yo'q. Do'konni bot orqali qayta oching.";
    const b = document.createElement('button');
    b.textContent = ru ? 'Открыть бота' : 'Botni ochish';
    b.style.cssText = 'background:#fff;color:#B4232A;border:0;border-radius:9px;padding:7px 11px;font-weight:600;font-size:12px';
    b.onclick = () => { location.href = 'https://t.me/joynamoz_app?startapp=shop'; };
    d.appendChild(t1); d.appendChild(b);
    document.body.appendChild(d);
  } catch (e) { }
}, 1500);
setTimeout(() => {
  try {
    post('https://base44.app/api/apps/6a8ebf8be830bf55da9a6047/functions/jjDiag', { initData: getInit(), src: INIT_SRC.v, ua: navigator.userAgent || '' });
  } catch (e) { }
}, 2200);
window.addEventListener('popstate', () => back());

boot();

/* ---------- instagram link ---------- */
(function () {
  const IG = 'https://www.instagram.com/javzi_joynamoz';
  const url = function () { return ((window.S && S.settings && S.settings.instagram) ? S.settings.instagram : IG); };
  const svg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" style="flex:none"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/></svg>';
  function paint() {
    document.querySelectorAll('[data-act="support"]').forEach(function (el) {
      const host = el.parentElement; if (!host) return;
      if (host.querySelector('.iglink')) return;
      const a = document.createElement('a');
      a.className = 'iglink';
      a.href = url(); a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', 'Instagram');
      a.innerHTML = svg + '<span>Instagram</span>';
      a.style.cssText = 'display:inline-flex;align-items:center;gap:7px;padding:8px 13px;margin:8px 8px 0 0;border-radius:14px;background:linear-gradient(135deg,#F58529,#DD2A7B,#8134AF);color:#fff;font-size:13px;font-weight:700;text-decoration:none';
      host.appendChild(a);
    });
    const pf = document.querySelector('[data-act="go"][data-val="admin"]');
    if (pf && pf.parentElement && !pf.parentElement.querySelector('.iglink')) {
      const a = document.createElement('a');
      a.className = 'iglink';
      a.href = url(); a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.innerHTML = svg + '<span>Instagram</span>';
      a.style.cssText = 'display:flex;align-items:center;gap:9px;padding:14px 16px;color:inherit;text-decoration:none;font-size:15px';
      pf.parentElement.appendChild(a);
    }
  }
  let tm = 0;
  const obs = new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(paint, 120); });
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    obs.observe(document.body, { childList: true, subtree: true });
  });
  setTimeout(paint, 1200);
})();

/* ---------- social block (telegram + instagram) ---------- */
(function () {
  const TG = 'https://t.me/javzi_joynamoz';
  const IG = 'https://www.instagram.com/javzi_joynamoz';
  const tgUrl = function () { return (window.S && S.settings && S.settings.telegram_channel) ? S.settings.telegram_channel : TG; };
  const igUrl = function () { return (window.S && S.settings && S.settings.instagram) ? S.settings.instagram : IG; };
  const icoTg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="flex:none"><path d="M21.9 4.3 19 20.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.4 12.6 2.9 11.2c-1-.3-1-1 .2-1.5L20.4 3c.8-.3 1.6.2 1.5 1.3z"/></svg>';
  const icoIg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="flex:none"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/></svg>';
  function btn(href, ico, label, bg) {
    const a = document.createElement('a');
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.style.cssText = 'flex:1;display:flex;align-items:center;justify-content:center;gap:7px;padding:11px 10px;border-radius:14px;background:' + bg + ';color:#fff;font-size:13px;font-weight:700;text-decoration:none';
    a.innerHTML = ico + '<span>' + label + '</span>';
    return a;
  }
  function paint() {
    const hero = document.querySelector('.hero');
    if (!hero || true) return;
    const scr = hero.closest('.screen') || hero.parentElement;
    if (!scr || scr.querySelector('.socialblock')) return;
    const wrap = document.createElement('div');
    wrap.className = 'socialblock';
    wrap.style.cssText = 'display:flex;gap:8px;margin:2px 0 12px';
    wrap.appendChild(btn(tgUrl(), icoTg, 'Telegram', 'linear-gradient(135deg,#2AABEE,#229ED9)'));
    wrap.appendChild(btn(igUrl(), icoIg, 'Instagram', 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)'));
    const heroWrap = hero.parentElement;
    if (heroWrap && heroWrap !== scr) heroWrap.insertAdjacentElement('afterend', wrap);
    else scr.appendChild(wrap);
  }
  let tm = 0;
  const obs = new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(paint, 150); });
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    obs.observe(document.body, { childList: true, subtree: true });
  });
  setTimeout(paint, 1400);
})();

/* ---------- profile social pair (telegram + instagram) ---------- */
(function () {
  const TG = 'https://t.me/javzi_joynamoz';
  const IG = 'https://www.instagram.com/javzi_joynamoz';
  const u = function (k, f) { return (window.S && S.settings && S.settings[k]) ? S.settings[k] : f; };
  const icoTg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="flex:none"><path d="M21.9 4.3 19 20.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.4 12.6 2.9 11.2c-1-.3-1-1 .2-1.5L20.4 3c.8-.3 1.6.2 1.5 1.3z"/></svg>';
  const icoIg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="flex:none"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/></svg>';
  function mk(href, label, bg, ico) {
    const a = document.createElement('a');
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.style.cssText = 'flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 8px;border-radius:13px;background:' + bg + ';color:#fff;font-size:13px;font-weight:700;text-decoration:none;line-height:1';
    a.innerHTML = ico + '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + label + '</span>';
    return a;
  }
  function paint() {
    document.querySelectorAll('[data-act="support"]').forEach(function (el) {
      const host = el.parentElement; if (!host || host.querySelector('.igpair')) return;
      const row = document.createElement('div');
      row.className = 'igpair';
      row.style.cssText = 'display:flex;gap:8px;padding:10px 14px';
      row.appendChild(mk(u('telegram_channel', TG), 'Telegram', 'linear-gradient(135deg,#37B4EC,#1F93D6)', icoTg));
      row.appendChild(mk(u('instagram', IG), 'Instagram', 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)', icoIg));
      host.appendChild(row);
    });
  }
  let tm = 0;
  const obs = new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(paint, 150); });
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    obs.observe(document.body, { childList: true, subtree: true });
  });
  setTimeout(paint, 1500);
})();

/* ---------- name embroidery price (paid, editable) ---------- */
(function () {
  const DEF = 15000;
  function price() {
    const v = Number((window.S && S.settings && S.settings.name_price) || DEF);
    return isFinite(v) && v > 0 ? v : DEF;
  }
  function paint() {
    const free = ['Bepul', 'Бесплатно', 'Free'];
    document.querySelectorAll('.qcard, .qcards .qcard').forEach(function (q) {
      const b = q.querySelector('b'); if (!b) return;
      const cur = (b.textContent || '').trim();
      if (free.indexOf(cur) === -1) return;
      b.textContent = money(price());
    });
  }
  let tm = 0;
  const obs = new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(paint, 150); });
  document.addEventListener('DOMContentLoaded', function () {
    paint();
    obs.observe(document.body, { childList: true, subtree: true });
  });
  setTimeout(paint, 1500);
})();
