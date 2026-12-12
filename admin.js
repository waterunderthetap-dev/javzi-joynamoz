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
    ['chat', 'chatInbox', 'chat'], ['reviews', 'reviews', 'star'], ['customers', 'customers', 'user'], ['broadcast', 'broadcast', 'send'],
    ['settings', 'settings', 'gear'],
  ];

  function tabbar() {
    return `<div class="tabs tabs-sticky">${TABS.map(([k, lbl, i]) => `<button class="tab ${A.tab === k ? 'on' : ''}" data-act="adtab" data-val="${k}">${esc(lbl ? t(lbl) : k)}${k === 'chat' && S.chatUnread ? `<i class="badge inline alert">${S.chatUnread > 9 ? '9+' : S.chatUnread}</i>` : ''}</button>`).join('')}</div>`;
  }

  function shell(inner) {
    const shop = (S.settings && S.settings.shop_name) || 'Javzi Joynamoz';
    return `${header({ back: true, title: t('adminPanel'), backLabel: t('profile'), right: `<button class="icon-btn" data-act="go" data-val="home" aria-label="${esc(t('toShop'))}">${ic('home')}</button>` })}
    <div class="screen">
      <div class="page-head"><div><h1>${esc(t('adminPanel'))}</h1><p>${esc(shop)}</p></div><span class="ar">لوحة</span></div>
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
    const tile = (k, v) => `<div class="tile"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;
    return `<div class="ios-sec">
      <h2>${esc(t('dashboard'))}</h2>
      <div class="tiles">
        ${tile(t('revenueToday'), shortMoney(st.revenueToday))}
        ${tile(t('ordersToday'), st.todayOrders)}
        ${tile(t('newOrders'), st.newOrders)}
        ${tile(t('clients'), st.clients)}
        ${tile(t('revenueWeek'), shortMoney(st.revenueWeek))}
        ${tile(t('revenueMonth'), shortMoney(st.revenueMonth))}
      </div>
    </div>
    <div class="ios-sec">
      <h2>${esc(t('revenueWeek'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div class="bars">${st.days.map((d) => `<div class="b"><i style="height:${Math.max(4, Math.round((d.revenue / maxRev) * 100))}%"></i><span>${d.date.slice(8)}</span></div>`).join('')}</div>
      </div>
    </div>
    ${st.top && st.top.length ? `<div class="ios-sec"><h2>${esc(t('topProducts'))}</h2><div class="ios-group">
      ${st.top.map((x, i) => `<div class="ios-row"><div class="t"><b>${i + 1}. ${esc(x.title)}</b></div><span class="val">${x.qty}</span></div>`).join('')}</div></div>` : ''}
    <div class="ios-sec">
      <h2>${esc(t('lastOrders'))}</h2>
      ${(st.recent || []).length ? `<div class="ios-group">${(st.recent || []).map((o) => `<div class="ios-row" data-act="adorder" data-val="${esc(o.id)}">
        <div class="t"><b>${esc(o.order_number)} · ${esc(o.customer_name || '')}</b><span>${dt(o.created_date)} · ${money(o.total)}</span></div>${stPill(o.status)}${ic('chev', 'chev')}</div>`).join('')}</div>` : `<div class="ios-group"><div class="ios-row"><div class="t"><b>${esc(t('emptyOrders'))}</b></div></div></div>`}
    </div>`;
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
    return `<div class="searchbar" style="margin-bottom:12px;padding:0 12px">
      ${ic('search')}<input class="input" data-model="admin.q" value="${esc(A.q || '')}" placeholder="${esc(t('search'))}" style="background:none;border:0;height:38px;padding:0;flex:1;font-size:16px">
    </div>
    <div class="tabs">${statuses.map((s) => `<button class="tab ${st === s ? 'on' : ''}" data-act="adostatus" data-val="${s}">${s ? esc(statusName(s)) : esc(t('all'))}</button>`).join('')}</div>
    ${list.length ? `<div class="ios-group">${list.map((o) => `<div class="ios-row" data-act="adorder" data-val="${esc(o.id)}">
      <div class="t"><b>${esc(o.order_number)} · ${esc(o.customer_name || '')}</b><span>${dt(o.created_date)} · ${money(o.total)}</span></div>
      ${stPill(o.status)}${ic('chev', 'chev')}</div>`).join('')}</div>` : `<div class="ios-group"><div class="ios-row"><div class="t"><b>${esc(t('nothingFound'))}</b></div></div></div>`}
    <div class="row" style="margin-top:16px"><button class="btn ghost sm" data-act="adexport">${esc(t('save'))} CSV</button><button class="btn ghost sm" data-act="adprint">${ic('copy')}${esc(t('save'))} PDF</button></div>`;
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
    </div>
    <div class="ios-group" style="margin-bottom:14px">
      <a class="ios-row has-ico" href="tel:${esc(o.phone)}">
        <div class="ios-ico green">${ic('phone')}</div>
        <div class="t"><b>${esc(o.phone || '')}</b><span>${esc(t('callUs'))}</span></div>${ic('chev', 'chev')}
      </a>
      ${o.user_telegram_id ? `<a class="ios-row has-ico" href="tg://user?id=${esc(o.user_telegram_id)}">
        <div class="ios-ico blue">${ic('chat')}</div>
        <div class="t"><b>Telegram</b><span>${esc(o.customer_name || '')}</span></div>${ic('chev', 'chev')}
      </a>` : ''}
      ${o.lat && o.lng ? `<a class="ios-row has-ico" href="https://www.google.com/maps?q=${o.lat},${o.lng}" target="_blank">
        <div class="ios-ico orange">${ic('pin')}</div>
        <div class="t"><b>${esc(t('myLocation'))}</b><span>${esc(o.address_text || '')}</span></div>${ic('chev', 'chev')}
      </a>` : `<div class="ios-row has-ico">
        <div class="ios-ico gray">${ic('pin')}</div>
        <div class="t"><b>${esc(t('stepAddress'))}</b><span>${esc(o.address_text || '')}</span></div>
      </div>`}
    </div>
    ${(() => {
      const c = items.find((x) => x.custom_name);
      return c ? `<div class="panel" style="margin-bottom:12px;text-align:center">
      <div class="small muted" style="margin-bottom:8px">🎨 ${esc(t('customerWish'))}</div>
      <div style="max-width:210px;margin:0 auto">${rugArt({ pal: c.color || 'emerald', name: c.custom_name, font: c.custom_font, template: c.custom_template })}</div>
      <div class="small" style="margin-top:8px">${esc(c.custom_name)} · ${esc(c.custom_font || '')} · ${esc(c.custom_template || '')}</div>
    </div>` : '';
    })()}
    <div class="panel" style="margin-bottom:12px">
      <div class="small muted" style="margin-bottom:8px">${esc(t('orderItems'))}</div>
      ${items.map((it) => `<div style="display:flex;gap:10px;margin-bottom:10px">
        <div class="thumb-mini">${it.image ? `<img src="${esc(it.image)}">` : rugArt({ pal: it.color || 'emerald', name: it.custom_name || '', font: it.custom_font, template: it.custom_template })}</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:600">${esc(it.title)}</div>
        <div class="small muted">${[it.size, it.color ? colorLabel(it.color) : '', '×' + it.quantity].filter(Boolean).join(' · ')}</div>
        ${it.custom_name ? `<div class="pill gold" style="margin-top:5px">✒️ ${esc(it.custom_name)} · ${esc(it.custom_font || '')} · ${esc(it.custom_template || '')}</div>` : ''}</div>
        <b style="font-size:12.5px;color:var(--gold-2)">${money((it.unit_price || 0) * (it.quantity || 1))}</b></div>`).join('')}
      <div class="divider"></div>
      <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('subtotal'))}</span><span>${money(o.subtotal)}</span></div>
      ${Number(o.discount) ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:var(--ok)"><span>${esc(t('discount'))}</span><span>−${money(o.discount)}</span></div>` : ''}
      ${Number(o.bundle_discount) ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:var(--ok)"><span>${esc(t('bundle'))}</span><span>−${money(o.bundle_discount)}</span></div>` : ''}
      ${Number(o.gift_wrap) ? `<div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('giftWrap'))}</span><span>${money(o.gift_wrap)}</span></div>` : ''}
      ${Number(o.points_used) ? `<div style="display:flex;justify-content:space-between;font-size:13px;color:var(--gold)"><span>${esc(t('points'))}</span><span>−${money(o.points_used)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:13px"><span class="muted">${esc(t('delivery'))}</span><span>${money(o.delivery_price)}</span></div>
      <div style="display:flex;justify-content:space-between;margin-top:8px"><b>${esc(t('total'))}</b><b class="price-big" style="font-size:18px">${money(o.total)}</b></div>
      ${o.is_gift ? `<div class="note" style="margin-top:10px">🎁 <b>${esc(t('giftTitle'))}</b><div style="margin-top:3px">${esc(o.gift_text || '')}</div></div>` : ''}
    </div>
    <div class="panel" style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div><div class="small muted">${esc(t('stepPayment'))}</div><div style="font-size:13px">${esc(o.payment_method || '')} · ${esc(payName(o.payment_status))}</div></div>
        <button class="btn sm ${o.payment_status === 'paid' ? 'ghost' : ''}" data-act="adpaid" data-val="${esc(o.id)}">${o.payment_status === 'paid' ? '↩︎' : '✓'} ${esc(t('pay_paid'))}</button>
      </div>
      ${o.receipt_file ? `<div class="small muted" style="margin-bottom:6px">${esc(t('receipt'))}</div><a href="${receiptSrc(o)}" target="_blank" rel="noopener"><img src="${receiptSrc(o)}" style="border-radius:12px;max-height:260px;margin:0 auto;display:block;width:auto" alt="chek"></a>` : ''}
      ${o.payment_method === 'card' && o.payment_status !== 'paid' && o.status !== 'cancelled' ? `<div class="note" style="margin-top:9px;font-size:12px;font-weight:600">${esc(t('checkHint'))}</div>` : ''}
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
    return `<button class="btn wide" style="margin-bottom:18px" data-act="adnewproduct">${ic('plus')}${esc(t('addProduct'))}</button>
    <div class="ios-group">
      ${list.map((p) => `<div class="ios-row has-ico" style="gap:12px">
        <div class="thumb-mini" style="width:44px;height:44px;border-radius:10px;flex:0 0 auto" data-act="adproduct" data-val="${esc(p.id)}">${p.images && p.images[0] ? `<img src="${esc(msrc(p.images[0]))}">` : rugArt({ pal: (p.colors || [])[0] || 'emerald' })}</div>
        <div class="t" data-act="adproduct" data-val="${esc(p.id)}"><b>${esc(p.title_uz || '')}</b><span>${Number(p.price) ? money(p.price) : '⚠️ ' + esc(t('price'))} · ${esc(t('stockLeft'))}: ${p.stock || 0}</span></div>
        <button class="icon-btn" data-act="adproduct" data-val="${esc(p.id)}" style="width:30px;height:30px">${ic('pen')}</button>
        <button class="icon-btn" data-act="addelproduct" data-val="${esc(p.id)}" style="width:30px;height:30px;color:#FF3B30">${ic('trash')}</button>
      </div>`).join('')}
    </div>
    ${hidden.length ? `<div class="small muted" style="margin-top:12px">${esc(t('hidden'))}: ${hidden.map((p) => esc(p.title_uz)).join(', ')}</div>` : ''}`;
  }

  function productForm() {
    const p = A.editing || {};
    const cats = A.categories || [];
    return `<div class="ios-sec">
      <h2>${esc(t('editProduct'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div class="field"><label>${esc(t('titleUz'))}</label><input class="input" data-model="admin.editing.title_uz" value="${esc(p.title_uz || '')}"></div>
        <div class="field"><label>${esc(t('titleRu'))}</label><input class="input" data-model="admin.editing.title_ru" value="${esc(p.title_ru || '')}"></div>
        <div class="field" style="margin-bottom:0"><label>${esc(t('category'))}</label><select class="input" data-model="admin.editing.category_id">
          ${cats.map((c) => `<option value="${esc(c.id)}" ${p.category_id === c.id ? 'selected' : ''}>${esc(c.name_uz)}</option>`).join('')}</select></div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('price'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div class="row">
          <div class="field" style="flex:1"><label>${esc(t('price'))} (so'm)</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.price" value="${esc(p.price || '')}" placeholder="0"></div>
          <div class="field" style="flex:1"><label>${esc(t('oldPrice'))}</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.old_price" value="${esc(p.old_price || '')}" placeholder="0"></div>
        </div>
        <div class="row" style="margin-bottom:0">
          <div class="field" style="flex:1;margin-bottom:0"><label>${esc(t('stockLeft'))}</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.stock" value="${esc(p.stock || 0)}"></div>
          <div class="field" style="flex:1;margin-bottom:0"><label>${esc(t('days'))}</label><input class="input" type="number" inputmode="numeric" data-model="admin.editing.production_days" value="${esc(p.production_days || 3)}"></div>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('desc'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div class="field"><label>${esc(t('descUz'))}</label><textarea class="input" data-model="admin.editing.desc_uz">${esc(p.desc_uz || '')}</textarea></div>
        <div class="field" style="margin-bottom:0"><label>${esc(t('descRu'))}</label><textarea class="input" data-model="admin.editing.desc_ru">${esc(p.desc_ru || '')}</textarea></div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('size'))} · ${esc(t('color'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div class="row">
          <div class="field" style="flex:1"><label>${esc(t('sizes'))} (A,B)</label><input class="input" id="psizes" value="${esc((p.sizes || []).join(', '))}" placeholder="60x100, 70x120"></div>
          <div class="field" style="flex:1"><label>${esc(t('colors'))} (A,B)</label><input class="input" id="pcolors" value="${esc((p.colors || []).join(', '))}" placeholder="emerald, maroon"></div>
        </div>
        <div class="field" style="margin-bottom:0"><label>${esc(t('material'))}</label><input class="input" data-model="admin.editing.material" value="${esc(p.material || '')}"></div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('images'))}</h2>
      <div class="ios-group" style="padding:14px">
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          ${(p.images || []).map((im, i) => `<div style="position:relative;width:72px;height:72px;border-radius:12px;overflow:hidden;background:#EFEDE8"><img src="${esc(msrc(im))}" style="width:100%;height:100%;object-fit:cover"><button data-act="adimgdel" data-val="${i}" style="position:absolute;top:3px;right:3px;background:rgba(0,0,0,.6);color:#fff;border-radius:50%;width:20px;height:20px;font-size:11px;display:grid;place-items:center">✕</button></div>`).join('')}
          <label class="upload" style="width:72px;height:72px;display:grid;place-items:center;padding:0;border-radius:12px;font-size:24px;color:var(--tint);background:rgba(118,118,128,.08);border:0">${ic('plus')}<input type="file" accept="image/*" id="pimg" style="display:none"></label>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>🎬 ${esc(t('video'))}</h2>
      <div class="ios-group" style="padding:14px">
        <label class="btn ghost sm wide" style="margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:8px">${ic('plus')}📱 Galereyadan video yuklash<input type="file" accept="video/*" id="pvid" style="display:none"></label>
        <div class="small muted" style="margin-bottom:10px">Telefondan video tanlang (19 MB gacha) yoki pastga havola qo'ying.</div>
        <div class="field" style="margin-bottom:0"><label>MP4 / WebM URL</label><input class="input" data-model="admin.editing.video_url" value="${esc(p.video_url || '')}" placeholder="https://.../video.mp4"></div>
        <div class="small muted" style="margin-top:8px">${esc(t('videoHint'))}</div>
        ${p.video_url ? `<video src="${esc(msrc(p.video_url))}" controls playsinline style="width:100%;border-radius:12px;margin-top:10px;background:#000"></video>` : ''}
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('status'))}</h2>
      <div class="ios-group">
        <div class="ios-row"><div class="t"><b>${esc(t('active'))}</b></div><button class="tgl ${p.is_active !== false ? 'on' : ''}" data-act="adtoggle" data-val="is_active"></button></div>
        <div class="ios-row"><div class="t"><b>${esc(t('featured'))}</b></div><button class="tgl ${p.is_featured ? 'on' : ''}" data-act="adtoggle" data-val="is_featured"></button></div>
        <div class="ios-row"><div class="t"><b>${esc(t('isNew'))}</b></div><button class="tgl ${p.is_new ? 'on' : ''}" data-act="adtoggle" data-val="is_new"></button></div>
        <div class="ios-row"><div class="t"><b>${esc(t('isCustom'))}</b></div><button class="tgl ${p.is_custom ? 'on' : ''}" data-act="adtoggle" data-val="is_custom"></button></div>
      </div>
    </div>

    <button class="btn wide" data-act="adsaveproduct">${esc(t('save'))}</button>
    <button class="btn ghost wide" style="margin-top:10px" data-act="adbacktab">${esc(t('back'))}</button>
    <div style="height:20px"></div>`;
  }

  /* ---------------- categories / banners / promos ---------------- */
  function categories() {
    if (!A.categories) return loader();
    return `<button class="btn wide" style="margin-bottom:18px" data-act="adnewcat">${ic('plus')}${esc(t('categories'))}</button>
    <div class="ios-group">
      ${A.categories.map((c) => `<div class="ios-row has-ico">
        <div class="ios-ico gray" style="font-size:16px">${esc(c.icon || '🕌')}</div>
        <div class="t" data-act="adcat" data-val="${esc(c.id)}"><b>${esc(c.name_uz)}</b><span>${esc(c.name_ru || '')} · ${c.is_active !== false ? '✓' : '✕'}</span></div>
        <button class="icon-btn" data-act="adcat" data-val="${esc(c.id)}" style="width:30px;height:30px">${ic('pen')}</button>
        <button class="icon-btn" data-act="addelcat" data-val="${esc(c.id)}" style="width:30px;height:30px;color:#FF3B30">${ic('trash')}</button>
      </div>`).join('')}
    </div>`;
  }

  function banners() {
    if (!A.banners) return loader();
    return `<button class="btn wide" style="margin-bottom:18px" data-act="adnewbanner">${ic('plus')}${esc(t('banners'))}</button>
    <div class="ios-group">
      ${A.banners.map((b) => `<div class="ios-row has-ico">
        <div class="thumb-mini" style="width:44px;height:44px;border-radius:10px">${b.image ? `<img src="${esc(msrc(b.image))}">` : rugArt({})}</div>
        <label class="icon-btn" style="width:30px;height:30px;cursor:pointer">${ic('plus')}<input type="file" accept="image/*,video/*" data-bimg="${esc(b.id)}" style="display:none"></label>
        <div class="t" data-act="adbanner" data-val="${esc(b.id)}"><b>${esc(b.title_uz || '')}</b><span>${esc(b.subtitle_uz || '')}</span></div>
        <button class="icon-btn" data-act="adbanner" data-val="${esc(b.id)}" style="width:30px;height:30px">${ic('pen')}</button>
        <button class="icon-btn" data-act="addelbanner" data-val="${esc(b.id)}" style="width:30px;height:30px;color:#FF3B30">${ic('trash')}</button>
      </div>`).join('')}
    </div>`;
  }

  function promos() {
    if (!A.promos) return loader();
    return `<button class="btn wide" style="margin-bottom:18px" data-act="adnewpromo">${ic('plus')}${esc(t('promos'))}</button>
    <div class="ios-group">
      ${A.promos.map((p) => `<div class="ios-row has-ico">
        <div class="ios-ico orange">${ic('tag')}</div>
        <div class="t" data-act="adpromo" data-val="${esc(p.id)}"><b>${esc(p.code)}</b><span>${p.discount_type === 'percent' ? p.value + '%' : money(p.value)} · ${esc(p.is_active !== false ? '✓' : '✕')}</span></div>
        <button class="icon-btn" data-act="adpromo" data-val="${esc(p.id)}" style="width:30px;height:30px">${ic('pen')}</button>
        <button class="icon-btn" data-act="addelpromo" data-val="${esc(p.id)}" style="width:30px;height:30px;color:#FF3B30">${ic('trash')}</button>
      </div>`).join('')}
    </div>`;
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

  function chatInbox() {
    if (A.chatTid) {
      const rows = (A.thread || []).map((m) => `<div class="bubble ${m.from === 'shop' ? 'out' : 'me'}">${esc(m.text)}</div>`).join('');
      return `<div class="ios-sec"><h2>${esc(String(A.chatTid))}</h2>
        <div class="ios-group chat-thread">${rows || `<div class="bubble in">...</div>`}</div>
        <div class="ios-group" style="margin-top:10px;padding:12px">
          <textarea class="input" data-model="admin.ctext" style="min-height:88px" placeholder="${esc(t('writeUs'))}...">${esc(A.ctext || '')}</textarea>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button class="btn ghost" style="flex:0 0 auto;padding:0 14px" data-act="adchatback">${ic('back')}</button>
          <button class="btn" data-act="adsendchat">${ic('send')}${esc(t('send'))}</button>
        </div>
      </div>`;
    }
    if (!A.threads) return loader();
    if (!A.threads.length) return `<div class="ios-group"><div class="ios-row"><div class="t"><b>${esc(t('chatInbox'))}: 0</b><span>${esc(t('supportHint'))}</span></div></div></div>`;
    return `<div class="ios-group">${A.threads.map((c) => `<div class="ios-row has-ico" data-act="adchat" data-val="${c.tid}">
      <div class="ios-ico blue" style="border-radius:50%;font-weight:600">${esc(String(c.name || 'M').slice(0, 1).toUpperCase())}</div>
      <div class="t"><b>${esc(c.name || c.tid)}${c.unread ? `<i class="badge inline alert">${c.unread > 9 ? '9+' : c.unread}</i>` : ''}</b><span>${esc(c.last || '')}</span></div>${ic('chev', 'chev')}</div>`).join('')}</div>`;
  }

  function customers() {
    if (!A.customers) return loader();
    if (!A.customers.length) return `<div class="ios-group"><div class="ios-row"><div class="t"><b>${esc(t('clients'))}: 0</b></div></div></div>`;
    return `<div class="ios-group">${A.customers.map((c) => `<div class="ios-row has-ico">
      <div class="ios-ico" style="border-radius:50%;font-weight:600">${esc((c.first_name || 'M').slice(0, 1).toUpperCase())}</div>
      <div class="t"><b>${esc([c.first_name, c.last_name].filter(Boolean).join(' ') || c.telegram_id)}${c.is_blocked ? ' · ⛔' : ''}</b>
      <span>${esc(c.phone || '')} · ${c.orders_count} ${esc(t('ordersCount'))} · ${money(c.total_spent)}</span></div>
      <button class="btn sm ghost" data-act="adblock" data-val="${esc(c.telegram_id)}:${c.is_blocked ? 0 : 1}" style="min-width:auto;padding:0 10px">${esc(c.is_blocked ? t('unblock') : t('block'))}</button>
    </div>`).join('')}</div>`;
  }

  function broadcast() {
    const seg = A.segment || 'all';
    return `<div class="ios-sec">
      <h2>${esc(t('broadcastText'))}</h2>
      <div class="ios-group" style="padding:14px">
        <textarea class="input" data-model="admin.btext" style="min-height:140px" placeholder="Assalomu alaykum! ...">${esc(A.btext || '')}</textarea>
      </div>
    </div>
    <div class="ios-sec">
      <h2>${esc(t('segment'))}</h2>
      <div class="ios-group" style="padding:12px 14px">
        <div class="chips">${[['all', 'segAll'], ['with_orders', 'segWith'], ['no_orders', 'segNo']].map(([k, l]) => `<button class="chip ${seg === k ? 'on' : ''}" data-act="adseg" data-val="${k}">${esc(t(l))}</button>`).join('')}</div>
      </div>
    </div>
    <button class="btn wide" data-act="adsend">${ic('send')}${esc(t('send'))}</button>
    ${(A.broadcasts || []).length ? `<div class="ios-sec" style="margin-top:22px"><h2>${esc(t('broadcast'))}</h2>
      <div class="ios-group">${A.broadcasts.map((b) => `<div class="ios-row"><div class="t"><b>${esc((b.text || '').slice(0, 80))}</b><span>${dt(b.created_date)} · ${esc(t('sent'))}: ${b.sent}/${b.total} · ${esc(t('failed'))}: ${b.failed}</span></div></div>`).join('')}</div></div>` : ''}`;
  }

  /* ---------------- settings ---------------- */
  function settings() {
    const s = A.settings || S.settings || {};
    let cfg = {}; try { cfg = JSON.parse(s.custom || '{}'); } catch { }
    if (A.cfg && Object.keys(A.cfg).length) cfg = A.cfg;
    let dms = []; try { dms = JSON.parse(s.delivery_methods || '[]'); } catch { }
    let pms = []; try { pms = JSON.parse(s.payment_methods || '[]'); } catch { }
    if (A.dms && A.dms.length) dms = A.dms;
    if (A.pms && A.pms.length) pms = A.pms;
    const fieldRow = (label, key, val, type) => `<div class="ios-row" style="align-items:center;gap:10px">
      <div class="t"><b style="font-size:16px">${esc(label)}</b></div>
      <input class="input" type="${type || 'text'}" ${type === 'number' ? 'inputmode="numeric"' : ''} data-model="${key}" value="${esc(val)}"
        style="flex:0 0 52%;width:52%;height:38px;text-align:right;font-size:16px;background:rgba(118,118,128,.08)">
    </div>`;
    return `<div class="ios-sec">
      <h2>${esc(t('settings'))}</h2>
      <div class="ios-group">
        ${fieldRow(t('shopName'), 'admin.settings.shop_name', s.shop_name || '')}
        ${fieldRow(t('phone'), 'admin.settings.phone', s.phone || '', 'tel')}
        ${fieldRow(t('supportUsername'), 'admin.settings.support_username', s.support_username || '')}
        ${fieldRow(t('workingHours'), 'admin.settings.working_hours', s.working_hours || '')}
        ${fieldRow('Ism bitish narxi', 'admin.settings.name_price', s.name_price || '15000')}
        ${fieldRow('Instagram', 'admin.settings.instagram', s.instagram || '')}
        <div class="ios-row" style="align-items:center">
          <div class="t"><b>Bosh ekran foni</b><span>${s.hero_bg ? '✓ yuklangan' : 'standart'}</span></div>
          <label class="icon-btn" style="width:34px;height:34px;cursor:pointer">${ic('plus')}<input type="file" accept="image/*" id="heroimg" style="display:none"></label>
        </div>
        <div class="ios-row" style="align-items:center">
          <div class="t"><b>Kirish zastavkasi</b><span>${String(s.intro_on == null ? '1' : s.intro_on) !== '0' ? 'yoniq' : "o'chirilgan"}</span></div>
          <button class="btn sm" id="introbtn" data-on="${String(s.intro_on == null ? '1' : s.intro_on) !== '0' ? 1 : 0}">${String(s.intro_on == null ? '1' : s.intro_on) !== '0' ? "O'chirish" : 'Yoqish'}</button>
        </div>
        <div class="ios-row" style="align-items:center">
          <div class="t"><b>Zastavka videosi</b><span>${s.intro_video ? '✓ yuklangan' : 'standart'}</span></div>
          <label class="icon-btn" style="width:34px;height:34px;cursor:pointer">${ic('plus')}<input type="file" accept="video/*" id="introvid" style="display:none"></label>
        </div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('stepPayment'))}</h2>
      <div class="ios-group">
        ${fieldRow(t('bankCard'), 'admin.settings.bank_card', s.bank_card || '')}
        ${fieldRow(t('cardHolder'), 'admin.settings.card_holder', s.card_holder || '')}
        ${fieldRow(t('minOrder'), 'admin.settings.min_order', s.min_order || 0, 'number')}
        ${fieldRow(t('giftWrap'), 'admin.settings.gift_wrap_price', s.gift_wrap_price || 0, 'number')}
        ${fieldRow(t('firstOrder'), 'admin.settings.promo_title', s.promo_title || '')}
        ${fieldRow(t('promoEnds'), 'admin.settings.promo_end', s.promo_end || '')}
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('basePriceField'))}</h2>
      <div class="ios-group">
        ${fieldRow(t('basePrice'), 'admin.cfg.base_price', cfg.base_price || 0, 'number')}
        ${fieldRow(t('perCharField'), 'admin.cfg.price_per_char', cfg.price_per_char || 0, 'number')}
        ${fieldRow(t('arabicField'), 'admin.cfg.arabic_extra', cfg.arabic_extra || 0, 'number')}
        ${fieldRow(t('maxLen'), 'admin.cfg.max_len', cfg.max_len || 16, 'number')}
        <div class="ios-row"><div class="t"><b style="font-size:16px">${esc(t('fonts'))}</b><span>${esc((cfg.fonts || []).map((f) => f.name).join(', '))}</span></div></div>
      </div>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('deliveryMethods'))}</h2>
      <div class="ios-group">
        ${dms.map((d, i) => `<div class="ios-row" style="gap:10px;flex-wrap:wrap">
          <input class="input" data-model="admin.dms.${i}.name_uz" value="${esc(d.name_uz)}" style="flex:1;min-width:120px;height:38px;font-size:16px">
          <input class="input" type="number" inputmode="numeric" data-model="admin.dms.${i}.price" value="${esc(d.price)}" style="width:96px;flex:0 0 96px;height:38px;font-size:16px;text-align:right">
          <button class="tgl ${d.enabled !== false ? 'on' : ''}" data-act="adtoggledm" data-val="${i}" aria-label="${esc(d.name_uz || '')}"></button>
        </div>`).join('')}
      </div>
      <button class="btn ghost sm wide" style="margin-top:10px" data-act="adsavedm">${esc(t('save'))}</button>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('paymentMethods'))}</h2>
      <div class="ios-group">
        ${pms.map((p, i) => `<div class="ios-row"><div class="t"><b style="font-size:16px">${esc(p.name_uz)}</b></div>
          <button class="tgl ${p.enabled !== false ? 'on' : ''}" data-act="adtogglepm" data-val="${i}" aria-label="${esc(p.name_uz || '')}"></button></div>`).join('')}
      </div>
      <button class="btn ghost sm wide" style="margin-top:10px" data-act="adsavepm">${esc(t('save'))}</button>
    </div>

    <div class="ios-sec">
      <h2>${esc(t('admins'))}</h2>
      <div class="ios-group">
        ${fieldRow(t('admins'), 'admin.settings.admin_ids', s.admin_ids || '')}
      </div>
    </div>

    <button class="btn wide" data-act="adsavesettings" style="margin-bottom:20px">${esc(t('save'))}</button>`;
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
      else if (A.tab === 'chat') inner = chatInbox();
      else if (A.tab === 'customers') inner = customers();
      else if (A.tab === 'broadcast') inner = broadcast();
      else if (A.tab === 'settings') inner = settings();
      return shell(inner);
    },
    afterRender() {
      const pi = document.querySelector('#pimg');
      if (pi) pi.onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        toast('⏳ ...');
        let src = await uploadMedia(f, 'photo');
        if (!src) src = await compressImage(f, 900, 0.72);
        if (src) { A.editing = A.editing || {}; A.editing.images = (A.editing.images || []).concat([src]).slice(0, 6); render(); toast('✓'); }
        else toast(t('error'), true);
      };
      const pv = document.querySelector('#pvid');
      if (pv) pv.onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 19 * 1024 * 1024) { toast('Video 19 MB dan katta. Qisqaroq video tanlang.', true); return; }
        toast('⏳ video yuklanmoqda...');
        const ref = await uploadMedia(f, 'video');
        if (!ref) { toast(t('error'), true); return; }
        A.editing = A.editing || {};
        A.editing.video_url = ref;
        render(); toast('✓');
      };
      document.querySelectorAll('[data-bimg]').forEach((inp) => {
        inp.onchange = async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          toast('⏳ ...');
          const bkind = String(f.type || '').startsWith('video') ? 'video' : 'photo';
          const ref = await uploadMedia(f, bkind);
          if (!ref) { toast(t('error'), true); return; }
          const b = (A.banners || []).find((x) => x.id === inp.getAttribute('data-bimg')) || {};
          await api('adminBannerSave', { banner: Object.assign({}, b, { image: ref }) });
          load('banners');
        };
      });
      const introBtn = document.getElementById('introbtn');
      if (introBtn) introBtn.onclick = async () => {
        const on = introBtn.getAttribute('data-on') === '1' ? '0' : '1';
        await apiSettings('save', { settings: { intro_on: on } });
        toast('✓ ' + t('saved'));
        load('settings');
      };
      const introVid = document.getElementById('introvid');
      if (introVid) introVid.onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 19 * 1024 * 1024) { toast('Video 19 MB dan katta. Qisqaroq video tanlang.', true); return; }
        toast('⏳ video yuklanmoqda...');
        const ref = await uploadMedia(f, 'video');
        if (!ref) { toast(t('error'), true); return; }
        await apiSettings('save', { settings: { intro_video: ref, intro_on: '1' } });
        toast('✓ ' + t('saved'));
        load('settings');
      };
      const heroInp = document.getElementById('heroimg');
      if (heroInp) heroInp.onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        toast('⏳ ...');
        const ref = await uploadMedia(f, 'photo');
        if (!ref) { toast(t('error'), true); return; }
        await apiSettings('save', { settings: { hero_bg: ref } });
        toast('✓ ' + t('saved'));
        load('settings');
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
    if (A.tab === 'chat') { const r = await apiChat('adminThreads'); if (r.ok) A.threads = r.threads; if (A.chatTid) { const t2 = await apiChat('adminThread', { tid: A.chatTid }); if (t2.ok) A.thread = t2.thread; } }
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
    adchat: async (v) => {
      A.chatTid = Number(v); A.thread = null; A.ctext = ''; render();
      const r = await apiChat('adminThread', { tid: A.chatTid });
      if (r.ok) { A.thread = r.thread; render(); }
      liveApi('ping').then((p) => { if (p && p.ok) { S.chatUnread = Number(p.chatUnread) || 0; render(); } });
    },
    adchatback: () => { A.chatTid = null; A.thread = null; A.ctext = ''; load('chat'); },
    adsendchat: async () => {
      const text = String(A.ctext || '').trim();
      if (!text) return toast(t('error'), true);
      const r = await apiChat('adminReply', { tid: A.chatTid, text });
      if (r && r.ok) { A.ctext = ''; A.thread = r.thread || A.thread; render(); toast('✓'); }
      else toast(t('error'), true);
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
    adsavedm: async () => { await apiSettings('save', { settings: { delivery_methods: JSON.stringify(A.dms) } }); toast('✓ ' + t('saved')); },
    adtogglepm: (i) => { A.pms[i].enabled = !(A.pms[i].enabled !== false); render(); },
    adsavepm: async () => { await apiSettings('save', { settings: { payment_methods: JSON.stringify(A.pms) } }); toast('✓ ' + t('saved')); },
    adsavesettings: async () => {
      const s = A.settings || {};
      const payload = {
        shop_name: s.shop_name, phone: s.phone, support_username: s.support_username, working_hours: s.working_hours,
        bank_card: s.bank_card, card_holder: s.card_holder, min_order: s.min_order, admin_ids: s.admin_ids,
        gift_wrap_price: s.gift_wrap_price, promo_title: s.promo_title, promo_end: s.promo_end,
        custom: JSON.stringify(A.cfg || {}),
      };
      const r = await apiSettings('save', { settings: payload });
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
