function receiptSrc(o) {
  const raw = String(o.receipt_file || '');
  if (!raw) return '';
  if (raw.startsWith('http')) return raw;
  return `${RECEIPT_URL}?id=${encodeURIComponent(o.id)}&initData=${encodeURIComponent(getInit())}`;
}

/* ================= JAVZI JOYNAMOZ · Admin panel ================= */
(function () {
  const A = S.admin;
  A.dms = A.dms || []; A.pms = A.pms || []; A.cfg = A.cfg || {};
  const TABS = [
    ['dash', 'dashboard', 'chart'], ['orders', 'orders', 'bag'], ['products', 'products', 'gift'],
    ['categories', 'categories', 'grid'], ['banners', 'banners', 'star'], ['promos', 'promos', 'gift'],
    ['reviews', 'reviews', 'star'], ['customers', 'customers', 'user'], ['broadcast', 'broadcast', 'send'],
    ['settings', 'settings', 'gear'],
  ];

  function tabbar() {
    return `<div class="tabs" style="margin-top:4px">${TABS.map(([k, lbl, i]) => `<button class="tab ${A.tab === k ? 'on' : ''}" data-act="adtab" data-val="${k}">${lbl ? t(lbl) : k}</button>`).join('')}</div>`;
  }

  function shell(inner) {
    return `${header({ back: true, right: `<button class="pill gold" data-act="go" data-val="home">${esc(t('toShop'))}</button>` })}
    <div class="screen">
      <div class="sec-head"><h2>${esc(t('adminPanel'))}</h2><span class="ar">لوحة</span></div>
      ${tabbar()}
      ${inner}
    </div>${nav()}`;
  }

  function loader() { return `<div class="panel"><div class="sk" style="height:70px;margin-bottom:10px"></div><div class="sk" style="height:70px;margin-bottom:10px"></div><div class="sk" style="height:70px"></div></div>`; }

  /* ---------------- dashboard ---------------- */
  function dash() {
    const st = A.stats;
    if (!st) return loader();
    const maxRev = Math.max(1, ...st.days.map((d) => d.revenue));
    return `<div class="tiles" style="margin-bottom:12px">
      <div class="tile"><div class="k">${esc(t('revenueToday'))}</div><div class="v">${shortMoney(st.revenueToday)}</div></div>
      <div class="tile"><div class="k">${esc(t('ordersToday'))}</div><div class="v">${st.todayOrders}</div></div>
      <div class="tile"><div class="k">${esc(t('newOrders'))}</div><div class="v">${st.newOrders}</div></div>
      <div class="tile"><div class="k">${esc(t('clients'))}</div><div class="v">${st.clients}</div></div>
      <div class="tile"><div class="k">${esc(t('revenueWeek'))}</div><div class="v">${shortMoney(st.revenueWeek)}</div></div>
      <div class="tile"><div class="k">${esc(t('revenueMonth'))}</div><div class="v">${shortMoney(st.revenueMonth)}</div></div>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="small muted" style="margin-bottom:6px">${esc(t('revenueWeek'))}</div>
      <div class="bars">${st.days.map((d) => `<div class="b"><i style="height:${Math.max(4, Math.round((d.revenue / maxRev) * 100))}%"></i><span>${d.date.slice(8)}</span></div>`).join('')}</div>
    </div>
    ${st.top && st.top.length ? `<div class="panel" style="margin-bottom:12px"><div class="small muted" style="margin-bottom:8px">${esc(t('topProducts'))}</div>
      ${st.top.map((x, i) => `<div style="display:flex;justify-content:space-between;font-size:13px;padding:5px 0"><span>${i + 1}. ${esc(x.title)}</span><b style="color:var(--gold-2)">${x.qty}</b></div>`).join('')}</div>` : ''}
    <div class="sec-head"><h2 style="font-size:14px">${esc(t('lastOrders'))}</h2></div>
    ${(st.recent || []).map((o) => `<div class="alist"><div class="ar-row" data-act="adorder" data-val="${esc(o.id)}">
      <div class="t"><b>${esc(o.order_number)} · ${esc(o.customer_name || '')}</b><span>${dt(o.created_date)} · ${money(o.total)}</span></div>${stPill(o.status)}</div></div>`).join('') || `<div class="small muted">${esc(t('emptyOrders'))}</div>`}`;
  }

  /* ---------------- orders ---------------- */
  function orders() {
    if (!A.orders) return loader();
    const q = (A.q || '').toLowerCase();
    const st = A.ostatus || '';
    let list = A.orders;
    if (st) list = list.filter((o) => o.status === st);
    if (q) list = list.filter((o) => `${o.order_number} ${o.customer_name} ${o.phone}`.toLowerCase().includes(q));
    const statuses = ['', 'new', 'confirmed', 'making', 'ready', 'delivering', 'delivered', 'cancelled'];
    return `<div class="field" style="margin-bottom:10px"><input class="input" data-model="admin.q" value="${esc(A.q || '')}" placeholder="${esc(t('search'))}"></div>
    <div class="tabs">${statuses.map((s) => `<button class="tab ${st === s ? 'on' : ''}" data-act="adostatus" data-val="${s}">${s ? esc(statusName(s)) : esc(t('all'))}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:12px"><button class="btn ghost sm" data-act="adexport">${esc(t('save'))} CSV</button><button class="btn ghost sm" data-act="adprint">🖨</button></div>
    ${list.length ? list.map((o) => `<div class="alist"><div class="ar-row" data-act="adorder" data-val="${esc(o.id)}">
      <div class="t"><b>${esc(o.order_number)} · ${esc(o.customer_name || '')}</b><span>${dt(o.created_date)} · ${money(o.total)} · ${esc(o.phone || '')}</span></div>
      ${stPill(o.status)}</div></div>`).join('') : `<div class="small muted">${esc(t('nothingFound'))}</div>`}`;
  }

  function orderCard() {
    const o = A.order;
    if (!o) return loader();
    const statuses = ['new', 'confirmed', 'making', 'ready', 'delivering', 'delivered', 'cancelled'];
    const items = o.items || [];
    return `<div class="panel" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:16px">${esc(o.order_number)}</b>${stPill(o.status)}</div>
      <div class="small muted">${dt(o.created_date)}</div>
      <div class="divider"></div>
      <div style="font-size:13.5px"><b>${esc(o.customer_name || '')}</b></div>
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
        <a class="pill gold" href="tel:${esc(o.phone)}">📞 ${esc(o.phone || '')}</a>
        ${o.user_telegram_id ? `<a class="pill" href="tg://user?id=${esc(o.user_telegram_id)}">💬 Telegram</a>` : ''}
        ${o.lat && o.lng ? `<a class="pill" href="https://www.google.com/maps?q=${o.lat},${o.lng}" target="_blank">🗺 ${esc(t('myLocation'))}</a>` : ''}
      </div>
      <div class="small muted" style="margin-top:10px">${esc(t('stepAddress'))}</div>
      <div style="font-size:13px">${esc(o.address_text || '')}</div>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="small muted" style="margin-bottom:8px">${esc(t('orderItems'))}</div>
      ${items.map((it) => `<div style="display:flex;gap:10px;margin-bottom:10px">
        <div class="thumb-mini">${it.image ? `<img src="${esc(it.image)}">` : rugArt({ pal: 'emerald', name: it.custom_name || '' })}</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:600">${esc(it.title)}</div>
        <div class="small muted">${[it.size, it.color ? colorLabel(it.color) : '', '×' + it.quantity].filter(Boolean).join(' · ')}</div>
        ${it.custom_name ? `<div class="pill gold" style="margin-top:5px">✒️ ${esc(it.custom_name)} · ${esc(it.custom_font || '')} · ${esc(it.custom_template || '')}</div>` : ''}</div>
        <b style="font-size:12.5px;color:var(--gold-2)">${money((it.unit_price || 0) * (it.quantity || 1))}</b></div>`).join('')}
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('subtotal'))}</span><span>${money(o.subtotal)}</span></div>
      ${Number(o.discount) ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:var(--ok)"><span>${esc(t('discount'))}</span><span>−${money(o.discount)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('delivery'))}</span><span>${money(o.delivery_price)}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:8px"><b>${esc(t('total'))}</b><b class="price-big" style="font-size:18px">${money(o.total)}</b></div>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div><div class="small muted">${esc(t('stepPayment'))}</div><div style="font-size:13px">${esc(o.payment_method || '')} · ${esc(payName(o.payment_status))}</div></div>
        <button class="btn sm ${o.payment_status === 'paid' ? 'ghost' : ''}" data-act="adpaid" data-val="${esc(o.id)}">${o.payment_status === 'paid' ? '↩︎' : '✓'} ${esc(t('pay_paid'))}</button>
      </div>
      ${o.receipt_file ? `<div class="small muted" style="margin-bottom:6px">${esc(t('receipt'))}</div><a href="${receiptSrc(o)}" target="_blank" rel="noopener"><img src="${receiptSrc(o)}" style="border-radius:12px;max-height:260px;margin:0 auto;display:block;width:auto" alt="chek"></a>` : ''}
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="small muted" style="margin-bottom:8px">${esc(t('status'))}</div>
      <div class="chips">${statuses.map((s) => `<button class="chip ${o.status === s ? 'on' : ''}" data-act="adstatus" data-val="${s}">${esc(statusName(s))}</button>`).join('')}</div>
    </div>
    <div class="field"><label>${esc(t('comment'))} (admin)</label><textarea class="input" data-model="admin.note" placeholder="...">${esc(A.note != null ? A.note : (o.admin_note || ''))}</textarea></div>
    <button class="btn ghost" data-act="adnote" data-val="${esc(o.id)}">${esc(t('save'))}</button>
    <div style="height:20px"></div>`;
  }

  /* ---------------- products ---------------- */
  function products() {
    if (!A.products) return loader();
    const list = A.products.filter((p) => !(p.is_custom && Number(p.price) === 0));
    const hidden = A.products.filter((p) => p.is_custom && Number(p.price) === 0);
    return `<button class="btn" style="margin-bottom:14px" data-act="adnewproduct">${ic('plus')}${esc(t('addProduct'))}</button>
    ${list.map((p) => `<div class="alist"><div class="ar-row">
      <div class="thumb-mini">${p.images && p.images[0] ? `<img src="${esc(p.images[0])}">` : rugArt({ pal: (p.colors || [])[0] || 'emerald' })}</div>
      <div class="t" data-act="adproduct" data-val="${esc(p.id)}"><b>${esc(p.title_uz || '')}</b><span>${Number(p.price) ? money(p.price) : '⚠️ narx kiritilmagan'} · ${esc(t('stockLeft'))}: ${p.stock || 0}</span></div>
      <button class="icon-btn" data-act="adproduct" data-val="${esc(p.id)}" style="width:34px;height:34px">${ic('pen')}</button>
      <button class="icon-btn" data-act="addelproduct" data-val="${esc(p.id)}" style="width:34px;height:34px">${ic('trash')}</button>
    </div></div>`).join('')}
    ${hidden.length ? `<div class="small muted" style="margin-top:10px">${esc(t('hidden'))}: ${hidden.map((p) => esc(p.title_uz)).join(', ')}</div>` : ''}`;
  }

  function productForm() {
    const p = A.editing || {};
    const cats = A.categories || [];
    return `<div class="panel">
      <div class="field"><label>${esc(t('titleUz'))}</label><input class="input" data-model="admin.editing.title_uz" value="${esc(p.title_uz || '')}"></div>
      <div class="field"><label>${esc(t('titleRu'))}</label><input class="input" data-model="admin.editing.title_ru" value="${esc(p.title_ru || '')}"></div>
      <div class="field"><label>${esc(t('category'))}</label><select class="input" data-model="admin.editing.category_id">
        ${cats.map((c) => `<option value="${esc(c.id)}" ${p.category_id === c.id ? 'selected' : ''}>${esc(c.name_uz)}</option>`).join('')}</select></div>
      <div class="row">
        <div class="field"><label>${esc(t('price'))} (so'm)</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.price" value="${esc(p.price || '')}" placeholder="0"></div>
        <div class="field"><label>${esc(t('oldPrice'))}</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.old_price" value="${esc(p.old_price || '')}" placeholder="0"></div>
      </div>
      <div class="field"><label>${esc(t('descUz'))}</label><textarea class="input" data-model="admin.editing.desc_uz">${esc(p.desc_uz || '')}</textarea></div>
      <div class="field"><label>${esc(t('descRu'))}</label><textarea class="input" data-model="admin.editing.desc_ru">${esc(p.desc_ru || '')}</textarea></div>
      <div class="row">
        <div class="field"><label>${esc(t('sizes'))} (A,B)</label><input class="input" id="psizes" value="${esc((p.sizes || []).join(', '))}" placeholder="60x100, 70x120"></div>
        <div class="field"><label>${esc(t('colors'))} (A,B)</label><input class="input" id="pcolors" value="${esc((p.colors || []).join(', '))}" placeholder="emerald, maroon"></div>
      </div>
      <div class="row">
        <div class="field"><label>${esc(t('stockLeft'))}</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.stock" value="${esc(p.stock || 0)}"></div>
        <div class="field"><label>${esc(t('days'))}</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.production_days" value="${esc(p.production_days || 3)}"></div>
      </div>
      <div class="field"><label>${esc(t('material'))}</label><input class="input" data-model="admin.editing.material" value="${esc(p.material || '')}"></div>
      <div class="field"><label>${esc(t('images'))}</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          ${(p.images || []).map((im, i) => `<div style="position:relative;width:70px;height:70px;border-radius:12px;overflow:hidden;border:1px solid var(--line)"><img src="${esc(im)}" style="width:100%;height:100%;object-fit:cover"><button data-act="adimgdel" data-val="${i}" style="position:absolute;top:2px;right:2px;background:rgba(0,0,0,.6);border-radius:50%;width:20px;height:20px;font-size:11px">✕</button></div>`).join('')}
          <label class="upload" style="width:70px;height:70px;display:grid;place-items:center;padding:0;font-size:20px">＋<input type="file" accept="image/*" id="pimg" style="display:none"></label>
        </div>
      </div>
      <div class="switch"><div class="lbl">${esc(t('active'))}</div><button class="tgl ${p.is_active !== false ? 'on' : ''}" data-act="adtoggle" data-val="is_active"></button></div>
      <div class="switch"><div class="lbl">${esc(t('featured'))}</div><button class="tgl ${p.is_featured ? 'on' : ''}" data-act="adtoggle" data-val="is_featured"></button></div>
      <div class="switch"><div class="lbl">${esc(t('isNew'))}</div><button class="tgl ${p.is_new ? 'on' : ''}" data-act="adtoggle" data-val="is_new"></button></div>
      <div class="switch"><div class="lbl">${esc(t('isCustom'))}</div><button class="tgl ${p.is_custom ? 'on' : ''}" data-act="adtoggle" data-val="is_custom"></button></div>
      <div class="row" style="margin-top:14px"><button class="btn" data-act="adsaveproduct">${esc(t('save'))}</button>
      <button class="btn ghost" data-act="adbacktab">${esc(t('back'))}</button></div>
    </div>`;
  }

  /* ---------------- categories / banners / promos ---------------- */
  function categories() {
    if (!A.categories) return loader();
    return `<button class="btn" style="margin-bottom:14px" data-act="adnewcat">${ic('plus')}${esc(t('categories'))}</button>
    ${A.categories.map((c) => `<div class="alist"><div class="ar-row">
      <div style="font-size:20px">${esc(c.icon || '🕌')}</div>
      <div class="t" data-act="adcat" data-val="${esc(c.id)}"><b>${esc(c.name_uz)}</b><span>${esc(c.name_ru || '')} · ${c.is_active !== false ? '✓' : '✕'}</span></div>
      <button class="icon-btn" data-act="adcat" data-val="${esc(c.id)}" style="width:34px;height:34px">${ic('pen')}</button>
      <button class="icon-btn" data-act="addelcat" data-val="${esc(c.id)}" style="width:34px;height:34px">${ic('trash')}</button>
    </div></div>`).join('')}`;
  }

  function banners() {
    if (!A.banners) return loader();
    return `<button class="btn" style="margin-bottom:14px" data-act="adnewbanner">${ic('plus')}${esc(t('banners'))}</button>
    ${A.banners.map((b) => `<div class="alist"><div class="ar-row">
      <div class="thumb-mini">${b.image ? `<img src="${esc(b.image)}">` : rugArt({})}</div>
      <div class="t" data-act="adbanner" data-val="${esc(b.id)}"><b>${esc(b.title_uz || '')}</b><span>${esc(b.subtitle_uz || '')}</span></div>
      <button class="icon-btn" data-act="adbanner" data-val="${esc(b.id)}" style="width:34px;height:34px">${ic('pen')}</button>
      <button class="icon-btn" data-act="addelbanner" data-val="${esc(b.id)}" style="width:34px;height:34px">${ic('trash')}</button>
    </div></div>`).join('')}`;
  }

  function promos() {
    if (!A.promos) return loader();
    return `<button class="btn" style="margin-bottom:14px" data-act="adnewpromo">${ic('plus')}${esc(t('promos'))}</button>
    ${A.promos.map((p) => `<div class="alist"><div class="ar-row">
      <div style="font-size:18px">🎟</div>
      <div class="t" data-act="adpromo" data-val="${esc(p.id)}"><b>${esc(p.code)}</b><span>${p.discount_type === 'percent' ? p.value + '%' : money(p.value)} · ${esc(p.is_active !== false ? '✓' : '✕')}</span></div>
      <button class="icon-btn" data-act="adpromo" data-val="${esc(p.id)}" style="width:34px;height:34px">${ic('pen')}</button>
      <button class="icon-btn" data-act="addelpromo" data-val="${esc(p.id)}" style="width:34px;height:34px">${ic('trash')}</button>
    </div></div>`).join('')}`;
  }

  /* ---------------- reviews / customers ---------------- */
  function reviews() {
    if (!A.reviews) return loader();
    if (!A.reviews.length) return `<div class="small muted">${esc(t('noReviews'))}</div>`;
    return A.reviews.map((r) => `<div class="panel" style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between"><b style="font-size:13px">${esc(r.user_name || '')}</b><span class="stars">${'★'.repeat(r.rating || 5)}</span></div>
      <div class="small muted" style="margin:4px 0 8px">${esc(r.text || '')}</div>
      <div class="small" style="color:var(--muted-2);margin-bottom:8px">${dt(r.created_date)} · ${esc(r.status)}</div>
      <div class="row"><button class="btn sm ${r.status === 'approved' ? 'ghost' : ''}" data-act="adreview" data-val="${esc(r.id)}:approved">${esc(t('approve'))}</button>
      <button class="btn ghost sm" data-act="adreview" data-val="${esc(r.id)}:rejected">${esc(t('reject'))}</button></div>
    </div>`).join('');
  }

  function customers() {
    if (!A.customers) return loader();
    if (!A.customers.length) return `<div class="small muted">${esc(t('clients'))}: 0</div>`;
    return A.customers.map((c) => `<div class="alist"><div class="ar-row">
      <div style="width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:#123029;border:1px solid var(--line);color:var(--gold-2);font-weight:800">${esc((c.first_name || 'M').slice(0, 1).toUpperCase())}</div>
      <div class="t"><b>${esc([c.first_name, c.last_name].filter(Boolean).join(' ') || c.telegram_id)}${c.is_blocked ? ' 🚫' : ''}</b>
      <span>${esc(c.phone || '')} · ${c.orders_count} ${esc(t('ordersCount'))} · ${money(c.total_spent)}</span></div>
      <button class="btn sm ghost" data-act="adblock" data-val="${esc(c.telegram_id)}:${c.is_blocked ? 0 : 1}" style="min-width:auto;padding:0 10px">${esc(c.is_blocked ? t('unblock') : t('block'))}</button>
    </div></div>`).join('');
  }

  /* ---------------- broadcast ---------------- */
  function broadcast() {
    const seg = A.segment || 'all';
    return `<div class="panel">
      <div class="field"><label>${esc(t('broadcastText'))}</label><textarea class="input" data-model="admin.btext" style="min-height:130px" placeholder="Assalomu alaykum! ...">${esc(A.btext || '')}</textarea></div>
      <div class="field"><label>${esc(t('segment'))}</label>
        <div class="chips">${[['all', 'segAll'], ['with_orders', 'segWith'], ['no_orders', 'segNo']].map(([k, l]) => `<button class="chip ${seg === k ? 'on' : ''}" data-act="adseg" data-val="${k}">${esc(t(l))}</button>`).join('')}</div></div>
      <button class="btn" data-act="adsend">${ic('send')}${esc(t('send'))}</button>
    </div>
    ${(A.broadcasts || []).length ? `<div class="sec-head" style="margin-top:16px"><h2 style="font-size:14px">${esc(t('broadcast'))}</h2></div>
      ${A.broadcasts.map((b) => `<div class="panel" style="margin-bottom:8px"><div style="font-size:12.5px">${esc((b.text || '').slice(0, 120))}</div>
      <div class="small muted" style="margin-top:6px">${dt(b.created_date)} · ${esc(t('sent'))}: ${b.sent}/${b.total} · ${esc(t('failed'))}: ${b.failed}</div></div>`).join('')}` : ''}`;
  }

  /* ---------------- settings ---------------- */
  function settings() {
    const s = A.settings || S.settings || {};
    let cfg = {}; try { cfg = JSON.parse(s.custom || '{}'); } catch { }
    let dms = []; try { dms = JSON.parse(s.delivery_methods || '[]'); } catch { }
    let pms = []; try { pms = JSON.parse(s.payment_methods || '[]'); } catch { }
    return `<div class="panel" style="margin-bottom:12px">
      <div class="sec-head"><h2 style="font-size:14px">${esc(t('settings'))}</h2></div>
      <div class="field"><label>${esc(t('shopName'))}</label><input class="input" data-model="admin.settings.shop_name" value="${esc(s.shop_name || '')}"></div>
      <div class="field"><label>${esc(t('phone'))}</label><input class="input" data-model="admin.settings.phone" value="${esc(s.phone || '')}"></div>
      <div class="field"><label>${esc(t('supportUsername'))}</label><input class="input" data-model="admin.settings.support_username" value="${esc(s.support_username || '')}"></div>
      <div class="field"><label>${esc(t('workingHours'))}</label><input class="input" data-model="admin.settings.working_hours" value="${esc(s.working_hours || '')}"></div>
      <div class="row">
        <div class="field"><label>${esc(t('bankCard'))}</label><input class="input" data-model="admin.settings.bank_card" value="${esc(s.bank_card || '')}"></div>
        <div class="field"><label>${esc(t('cardHolder'))}</label><input class="input" data-model="admin.settings.card_holder" value="${esc(s.card_holder || '')}"></div>
      </div>
      <div class="field"><label>${esc(t('minOrder'))}</label><input class="input" type="number" data-model="admin.settings.min_order" value="${esc(s.min_order || 0)}"></div>
      <div class="field"><label>${esc(t('admins'))} (ID, vergul bilan)</label><input class="input" data-model="admin.settings.admin_ids" value="${esc(s.admin_ids || '')}"></div>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="sec-head"><h2 style="font-size:14px">${esc(t('basePriceField'))}</h2></div>
      <div class="row">
        <div class="field"><label>${esc(t('basePrice'))}</label><input class="input" type="number" data-model="admin.cfg.base_price" value="${esc(cfg.base_price || 0)}"></div>
        <div class="field"><label>${esc(t('perCharField'))}</label><input class="input" type="number" data-model="admin.cfg.price_per_char" value="${esc(cfg.price_per_char || 0)}"></div>
      </div>
      <div class="row">
        <div class="field"><label>${esc(t('arabicField'))}</label><input class="input" type="number" data-model="admin.cfg.arabic_extra" value="${esc(cfg.arabic_extra || 0)}"></div>
        <div class="field"><label>${esc(t('maxLen'))}</label><input class="input" type="number" data-model="admin.cfg.max_len" value="${esc(cfg.max_len || 16)}"></div>
      </div>
      <div class="small muted">${esc(t('fonts'))}: ${(cfg.fonts || []).map((f) => f.name).join(', ')}</div>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="sec-head"><h2 style="font-size:14px">${esc(t('deliveryMethods'))}</h2></div>
      ${dms.map((d, i) => `<div class="switch" style="flex-wrap:wrap">
        <div style="flex:1"><input class="input" data-model="admin.dms.${i}.name_uz" value="${esc(d.name_uz)}" style="min-height:40px;margin-bottom:6px">
        <input class="input" type="number" data-model="admin.dms.${i}.price" value="${esc(d.price)}" style="min-height:40px"></div>
        <button class="tgl ${d.enabled !== false ? 'on' : ''}" data-act="adtoggledm" data-val="${i}"></button>
      </div>`).join('')}
      <button class="btn ghost sm" data-act="adsavedm" style="width:100%;margin-top:8px">${esc(t('save'))}</button>
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div class="sec-head"><h2 style="font-size:14px">${esc(t('paymentMethods'))}</h2></div>
      ${pms.map((p, i) => `<div class="switch"><div class="lbl">${esc(p.name_uz)}</div>
        <button class="tgl ${p.enabled !== false ? 'on' : ''}" data-act="adtogglepm" data-val="${i}"></button></div>`).join('')}
      <button class="btn ghost sm" data-act="adsavepm" style="width:100%;margin-top:8px">${esc(t('save'))}</button>
    </div>
    <button class="btn" data-act="adsavesettings">${esc(t('save'))}</button>
    <div style="height:16px"></div>`;
  }

  /* ---------------- public ---------------- */
  window.Admin = {
    render() {
      if (S.isAdmin && !A.tab_loaded) { A.tab_loaded = true; setTimeout(() => load(A.tab || 'dash'), 0); }
      if (!S.isAdmin) {
        return `${header({ back: true })}<div class="screen">${emptyState('ممنوع', t('noAccess'), '', t('home'), 'home')}</div>${nav()}`;
      }
      let inner = '';
      if (A.editing != null && A.tab === 'products') inner = productForm();
      else if (A.order && A.tab === 'orders') inner = orderCard();
      else if (A.tab === 'dash') inner = dash();
      else if (A.tab === 'orders') inner = orders();
      else if (A.tab === 'products') inner = products();
      else if (A.tab === 'categories') inner = categories();
      else if (A.tab === 'banners') inner = banners();
      else if (A.tab === 'promos') inner = promos();
      else if (A.tab === 'reviews') inner = reviews();
      else if (A.tab === 'customers') inner = customers();
      else if (A.tab === 'broadcast') inner = broadcast();
      else if (A.tab === 'settings') inner = settings();
      return shell(inner);
    },
    afterRender() {
      const pi = document.querySelector('#pimg');
      if (pi) pi.onchange = async (e) => {
        const d = await compressImage(e.target.files[0], 900, 0.72);
        if (d) { A.editing = A.editing || {}; A.editing.images = (A.editing.images || []).concat([d]).slice(0, 6); render(); }
      };
    },
  };

  async function load(tab) {
    A.tab = tab || A.tab;
    if (A.tab === 'dash') { const r = await api('adminStats'); if (r.ok) A.stats = r; }
    if (A.tab === 'orders') { const r = await api('adminOrders'); if (r.ok) A.orders = r.orders; }
    if (A.tab === 'products') { const r = await api('adminProducts'); if (r.ok) { A.products = r.products; A.categories = r.categories; } }
    if (A.tab === 'categories') { const r = await api('adminProducts'); if (r.ok) A.categories = r.categories; }
    if (A.tab === 'banners') { const r = await api('bootstrap'); if (r.ok) A.banners = r.banners; }
    if (A.tab === 'promos') { const r = await api('adminPromos'); if (r.ok) A.promos = r.promos; }
    if (A.tab === 'reviews') { const r = await api('adminReviews'); if (r.ok) A.reviews = r.reviews; }
    if (A.tab === 'customers') { const r = await api('adminCustomers'); if (r.ok) A.customers = r.customers; }
    if (A.tab === 'broadcast') { const r = await api('adminBroadcasts'); if (r.ok) A.broadcasts = r.broadcasts; }
    if (A.tab === 'settings') { const r = await api('adminSettings'); if (r.ok) { A.settings = r.settings; S.settings = r.settings; try { A.dms = JSON.parse(r.settings.delivery_methods || '[]'); A.pms = JSON.parse(r.settings.payment_methods || '[]'); A.cfg = JSON.parse(r.settings.custom || '{}'); } catch { } } }
    render();
  }

  function refreshShop() { return api('bootstrap').then((r) => { if (r.ok) { S.products = r.products; S.categories = r.categories; S.banners = r.banners; S.settings = r.settings; } }); }

  Object.assign(ACT, {
    adtab: (v) => { A.order = null; A.editing = null; load(v); },
    adbacktab: () => { A.editing = null; render(); },
    adostatus: (v) => { A.ostatus = v; render(); },
    adorder: async (id) => {
      const r = await api('orderGet', { id });
      if (r.ok) {
        A.order = Object.assign({}, r.order, { items: r.items });
        A.note = null;
        A.tab = 'orders';
        if (!A.orders) A.orders = [];
        render();
      } else toast(t('error'), true);
    },
    adstatus: async (v) => {
      const r = await api('adminOrderStatus', { id: A.order.id, status: v });
      if (r.ok) { A.order = Object.assign({}, A.order, r.order); toast('✓ ' + statusName(v)); render(); }
      else toast(t('error'), true);
    },
    adpaid: async (id) => {
      const paid = A.order.payment_status !== 'paid';
      const r = await api('adminOrderPaid', { id, paid });
      if (r.ok) { A.order.payment_status = paid ? 'paid' : 'unpaid'; toast('✓'); render(); }
    },
    adnote: async (id) => { await api('adminOrderNote', { id, note: A.note || '' }); toast('✓ ' + t('saved')); },
    adnewproduct: () => { A.editing = { is_active: true, images: [], sizes: ['60x100', '70x120'], colors: ['emerald', 'maroon'], production_days: 3, stock: 10 }; render(); },
    adproduct: (id) => { A.editing = JSON.parse(JSON.stringify(A.products.find((p) => p.id === id) || {})); render(); },
    adtoggle: (k) => { A.editing[k] = !A.editing[k]; render(); },
    adimgdel: (i) => { A.editing.images.splice(Number(i), 1); render(); },
    adsaveproduct: async () => {
      const e = A.editing;
      e.sizes = (($('#psizes') || {}).value || '').split(',').map((x) => x.trim()).filter(Boolean);
      e.colors = (($('#pcolors') || {}).value || '').split(',').map((x) => x.trim()).filter(Boolean);
      const r = await api('adminProductSave', { product: e });
      if (r.ok) { toast('✓ ' + t('saved')); A.editing = null; await load('products'); refreshShop(); }
      else toast(t('error'), true);
    },
    addelproduct: async (id) => { if (!confirm(t('delete') + '?')) return; await api('adminProductDelete', { id }); await load('products'); refreshShop(); },
    adnewcat: () => {
      const name = prompt('Kategoriya nomi (uz)');
      if (!name) return;
      api('adminCategorySave', { category: { name_uz: name, name_ru: name, icon: '🕌' } }).then(() => load('categories'));
    },
    adcat: (id) => {
      const c = (A.categories || []).find((x) => x.id === id) || {};
      const name = prompt('Nomi (uz)', c.name_uz || '');
      if (!name) return;
      const icon = prompt('Emoji', c.icon || '🕌') || '🕌';
      api('adminCategorySave', { category: Object.assign({}, c, { name_uz: name, name_ru: c.name_ru || name, icon }) }).then(() => load('categories'));
    },
    addelcat: async (id) => { if (!confirm(t('delete') + '?')) return; await api('adminCategoryDelete', { id }); await load('categories'); refreshShop(); },
    adnewbanner: () => {
      const title = prompt('Banner sarlavhasi');
      if (!title) return;
      api('adminBannerSave', { banner: { title_uz: title, subtitle_uz: '', link_type: 'catalog' } }).then(() => load('banners'));
    },
    adbanner: (id) => {
      const b = (A.banners || []).find((x) => x.id === id) || {};
      const title = prompt('Sarlavha (uz)', b.title_uz || '');
      if (title === null) return;
      const sub = prompt('Matn (uz)', b.subtitle_uz || '') || '';
      const img = prompt('Rasm URL (bo\'sh qoldirsangiz naqsh)', b.image || '') || '';
      api('adminBannerSave', { banner: Object.assign({}, b, { title_uz: title, subtitle_uz: sub, image: img }) }).then(() => load('banners'));
    },
    addelbanner: async (id) => { if (!confirm(t('delete') + '?')) return; await api('adminBannerDelete', { id }); await load('banners'); },
    adnewpromo: () => {
      const code = prompt('Promo kod');
      if (!code) return;
      const val = Number(prompt('Chegirma (%)', '10') || 10);
      api('adminPromoSave', { promo: { code, discount_type: 'percent', value: val, is_active: true } }).then(() => load('promos'));
    },
    adpromo: (id) => {
      const p = (A.promos || []).find((x) => x.id === id) || {};
      const val = prompt('Chegirma qiymati', String(p.value || 10));
      if (val === null) return;
      api('adminPromoSave', { promo: Object.assign({}, p, { value: Number(val) }) }).then(() => load('promos'));
    },
    addelpromo: async (id) => { if (!confirm(t('delete') + '?')) return; await api('adminPromoDelete', { id }); await load('promos'); },
    adreview: async (v) => {
      const [id, status] = v.split(':');
      await api('adminReviewModerate', { id, status });
      await load('reviews');
    },
    adblock: async (v) => {
      const [tid, blocked] = v.split(':');
      await api('adminCustomerBlock', { telegram_id: Number(tid), blocked: blocked === '1' });
      await load('customers');
    },
    adseg: (v) => { A.segment = v; render(); },
    adsend: async () => {
      if (!A.btext || !A.btext.trim()) { toast(t('broadcastText'), true); return; }
      toast(t('loading'));
      const r = await api('adminBroadcast', { text: A.btext, segment: A.segment || 'all' });
      if (r.ok) { toast(`✓ ${r.sent}/${r.total}`); A.btext = ''; await load('broadcast'); }
      else toast(t('error'), true);
    },
    adtoggledm: (i) => { A.dms[i].enabled = !(A.dms[i].enabled !== false); render(); },
    adtoggledmX: () => { },
    adsavedm: async () => { await api('adminSettingsSave', { settings: { delivery_methods: JSON.stringify(A.dms) } }); toast('✓ ' + t('saved')); },
    adtogglepm: (i) => { A.pms[i].enabled = !(A.pms[i].enabled !== false); render(); },
    adsavepm: async () => { await api('adminSettingsSave', { settings: { payment_methods: JSON.stringify(A.pms) } }); toast('✓ ' + t('saved')); },
    adsavesettings: async () => {
      const s = A.settings || {};
      const payload = {
        shop_name: s.shop_name, phone: s.phone, support_username: s.support_username, working_hours: s.working_hours,
        bank_card: s.bank_card, card_holder: s.card_holder, min_order: s.min_order, admin_ids: s.admin_ids,
        custom: JSON.stringify(A.cfg || {}),
      };
      const r = await api('adminSettingsSave', { settings: payload });
      if (r.ok) { S.settings = r.settings; toast('✓ ' + t('saved')); }
      else toast(t('error'), true);
    },
    adexport: () => {
      const rows = [['order', 'date', 'client', 'phone', 'status', 'payment', 'total', 'address']];
      (A.orders || []).forEach((o) => rows.push([o.order_number, dt(o.created_date), o.customer_name, o.phone, o.status, o.payment_status, o.total, (o.address_text || '').replace(/[;\n]/g, ' ')]));
      const csv = rows.map((r) => r.map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(';')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'javzi-orders.csv'; a.click();
    },
    adprint: () => window.print(),
  });

})();
