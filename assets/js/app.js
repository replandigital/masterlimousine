/* ماستر ليموزين: حجز تجريبي بحساب السعر فورًا. مفيش أي بيانات بتتبعت؛ الحجز بيتحفظ في المتصفح بس. */
{
const D = window.ML;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IMG = (id, w = 800) => { const m = innerWidth <= 640; return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${m ? Math.min(w, 800) : Math.min(w, 1600)}&q=${m ? 60 : 75}`; };
const egp = n => Math.round(n).toLocaleString('en-US') + ' ج.م';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem('ml_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ml_' + k, JSON.stringify(v)); } catch (e) {} }};
const F = D.fleet.map(([id, n, cls, seats, bags, img, ap, km, feat]) => ({id, n, cls, seats, bags, img, ap, km, feat}));
const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const fdate = iso => { const d = new Date(iso + 'T12:00'); return `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
const t12 = hm => { let [h, m] = hm.split(':').map(Number); const ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
let bookings = store.get('bookings', []), type = 'airport';

$$('[data-bg]').forEach(el => el.style.setProperty('--img', `url(${IMG(el.dataset.bg, 1800)})`));
$$('img[data-src]').forEach(i => { i.src = IMG(i.dataset.src, 700); i.loading = 'lazy'; });
let tt; const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('is-on'), 2500); };
const waLink = txt => `https://wa.me/${D.wa}?text=${encodeURIComponent(txt)}`;
$$('.waL').forEach(a => { a.href = waLink('أهلًا ماستر ليموزين، عايز أحجز مشوار'); a.target = '_blank'; a.rel = 'noopener'; });
$('#callBtn').href = 'tel:' + D.phone;

/* ---------- form ---------- */
$('#fAirport').innerHTML = D.airports.map(a => `<option>${a}</option>`).join('');
$('#fArea').innerHTML = D.areas.map(a => `<option>${a}</option>`).join('');
$('#fTo').innerHTML = D.dests.slice(1).map(([n, k]) => `<option value="${k}">${n}</option>`).join('');
const tmr = new Date(); tmr.setDate(tmr.getDate() + 1); const isoD = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
$('#fDate').min = isoD(new Date()); $('#fDate').value = isoD(tmr);
const setType = t => { type = t; $$('.bk-tabs button').forEach(b => b.classList.toggle('is-on', b.dataset.type === t)); $$('.mode').forEach(m => m.hidden = m.dataset.for !== t); };
$$('.bk-tabs button').forEach(b => b.onclick = () => setType(b.dataset.type));

const FAR = ['الشيخ زايد', '6 أكتوبر', 'العاصمة الإدارية', 'الرحاب ومدينتي'];
const quote = (car, q) => {
  if (q.type === 'airport') return car.ap * (FAR.includes(q.area) ? 1.2 : 1) * (q.airport.includes('القاهرة') ? 1 : 1.15);
  if (q.type === 'city') return Math.max(car.ap * 1.5, q.km * car.km) * (q.trip === '2' ? 1.8 : 1);
  return Math.round(car.ap * .38 * q.hours / 10) * 10;
};
const readQ = () => ({type, date: $('#fDate').value, time: $('#fTime').value, pax: +$('#fPax').value, dir: $('[name=dir]:checked').value, airport: $('#fAirport').value, area: $('#fArea').value, flight: $('#fFlight').value.trim(),
  from: $('#fFrom').value, toName: $('#fTo').selectedOptions[0].text, km: +$('#fTo').value, trip: $('[name=trip]:checked').value, hours: +$('#fHours').value, occ: $('#fOcc').value});
const routeTxt = q => q.type === 'airport' ? (q.dir === 'from' ? `${q.airport} ← ${q.area}` : `${q.area} ← ${q.airport}`) : q.type === 'city' ? `${q.from} ← ${q.toName}${q.trip === '2' ? ' (ذهاب وعودة)' : ''}` : `${q.hours} ساعات · ${q.occ}`;
$('#bk').onsubmit = e => { e.preventDefault(); const q = readQ(); if (!q.date) return toast('اختار التاريخ'); results(q); };

/* ---------- sheet ---------- */
const sheet = $('#sheet'), scrim = $('#scrim'); let lastFocus;
const open = html => { lastFocus = lastFocus || document.activeElement; sheet.innerHTML = html; sheet.classList.add('is-open'); scrim.classList.add('is-open'); document.body.classList.add('lock'); sheet.scrollTop = 0; setTimeout(() => sheet.querySelector('button,input')?.focus(), 50); };
const close = () => { sheet.classList.remove('is-open'); scrim.classList.remove('is-open'); document.body.classList.remove('lock'); lastFocus?.focus?.(); lastFocus = null; };
scrim.onclick = close; document.addEventListener('keydown', e => e.key === 'Escape' && close());
const head = (t, s = '', back) => `<div class="sh-h">${back ? '<button class="ibtn" data-back aria-label="رجوع"><svg class="ic" style="transform:scaleX(-1)"><use href="#i-arrow"/></svg></button>' : ''}<div><h3>${t}</h3>${s ? `<small>${s}</small>` : ''}</div><button class="ibtn" data-close aria-label="إغلاق"><svg class="ic"><use href="#i-x"/></svg></button></div>`;

let cur = null;
const results = q => {
  cur = {q};
  const list = F.map(c => ({c, p: quote(c, q), fit: c.seats >= q.pax})).sort((a, b) => b.fit - a.fit || a.p - b.p);
  open(head('اختار عربيتك', `${routeTxt(q)} · ${fdate(q.date)} ${t12(q.time)}`) + `<div class="sh-body">${list.map(({c, p, fit}) => `
    <article class="car ${fit ? '' : 'nofit'}"><img src="${IMG(c.img, 400)}" alt=""><div class="car-m"><span class="cls">${c.cls}</span><h4>${c.n}</h4>
      <div class="cap"><span><svg class="ic"><use href="#i-user"/></svg>${c.seats}</span><span><svg class="ic"><use href="#i-bag"/></svg>${c.bags}</span></div><small>${c.feat.join(' · ')}</small></div>
      <div class="car-p"><b>${egp(p)}</b><small>السعر النهائي</small>${fit ? `<button class="btn btn-y btn-sm" data-pick="${c.id}">اختار</button>` : `<small class="red">مش هتكفي ${q.pax} ركاب</small>`}</div></article>`).join('')}
    <p class="dim sm">السعر شامل البنزين والكارتة والسواق${q.type === 'airport' ? ' وانتظار لحد ساعة من وقت هبوط الطيارة' : ''}. مفيش أي رسوم مخفية.</p></div>`);
};
const details = id => {
  const c = F.find(x => x.id === id), q = cur.q, p = quote(c, q), prof = store.get('profile', {}); cur.car = c; cur.price = p;
  open(head('بيانات الحجز', `${c.n} · ${egp(p)}`, 1) + `<form class="sh-body" id="dF" novalidate>
    <div class="sumc"><img src="${IMG(c.img, 300)}" alt=""><div><b>${routeTxt(q)}</b><small>${fdate(q.date)} · ${t12(q.time)} · ${q.pax} ركاب</small></div></div>
    <label class="f"><span>الاسم بالكامل *</span><input id="dName" value="${esc(prof.name || '')}" autocomplete="name"></label>
    <div class="row2"><label class="f"><span>الموبايل *</span><input id="dPhone" type="tel" dir="ltr" placeholder="01xxxxxxxxx" value="${esc(prof.phone || '')}" autocomplete="tel"></label><label class="f"><span>واتساب (لو مختلف)</span><input id="dWa" type="tel" dir="ltr" placeholder="اختياري"></label></div>
    <label class="f"><span>${q.type === 'airport' && q.dir === 'from' ? 'عنوان التوصيل بالتفصيل *' : 'هنعدّي عليك فين؟ *'}</span><input id="dAddr" placeholder="مثلًا: التجمع الخامس، الحي الأول، عمارة 12"></label>
    <h4>إضافات</h4><div class="adds">
      <label><input type="checkbox" value="sign:0"><span>لافتة باسمك في المطار<small>مجانًا</small></span></label>
      <label><input type="checkbox" value="seat:150"><span>كرسي أطفال<small>+150 ج.م</small></span></label>
      <label><input type="checkbox" value="flow:400"><span>ورد زينة للعربية<small>+400 ج.م</small></span></label>
      <label><input type="checkbox" value="en:300"><span>سواق بيتكلم إنجليزي<small>+300 ج.م</small></span></label></div>
    <h4>الدفع</h4><div class="pays"><label class="pay"><input type="radio" name="pay" value="cash" checked><span><b>كاش للسواق</b><small>تدفع بعد المشوار</small></span></label><label class="pay dis"><input type="radio" name="pay" disabled><span><b>فيزا / إنستاباي / فودافون كاش</b><small>مش متاح في النسخة التجريبية</small></span></label></div>
    <div class="tot"><span>الإجمالي</span><b id="dTot">${egp(p)}</b></div><p class="msg" id="dOut" role="alert"></p></form>
    <div class="sh-foot"><button class="btn btn-y btn-full" form="dF">أكّد الحجز</button></div>`);
  const extra = () => $$('.adds input:checked').reduce((s, i) => s + +i.value.split(':')[1], 0);
  $('.adds').onchange = () => $('#dTot').textContent = egp(p + extra());
  $('#dF').onsubmit = e => { e.preventDefault(); const n = $('#dName').value.trim(), ph = $('#dPhone').value.replace(/\D/g, ''), ad = $('#dAddr').value.trim(), o = $('#dOut');
    const err = n.length < 3 ? 'اكتب اسمك بالكامل' : !/^01[0125]\d{8}$/.test(ph) ? 'رقم الموبايل لازم 11 رقم ويبدأ بـ 01' : ad.length < 5 ? 'اكتب العنوان بالتفصيل' : '';
    if (err) { o.className = 'msg is-err'; o.textContent = err; return; }
    store.set('profile', {name: n, phone: ph});
    const b = {code: 'ML' + String(Date.now()).slice(-6), car: c.n, img: c.img, route: routeTxt(q), date: q.date, time: q.time, pax: q.pax, flight: q.flight, addr: ad, name: n, phone: ph, total: p + extra(), adds: $$('.adds input:checked').map(i => i.parentElement.querySelector('span').firstChild.textContent)};
    bookings.unshift(b); store.set('bookings', bookings); done(b.code, true); };
};
const done = (code, fresh) => {
  const b = bookings.find(x => x.code === code); if (!b) return;
  const msg = `حجز ماستر ليموزين ${b.code}\n${b.route}\n${fdate(b.date)} ${t12(b.time)}\n${b.car} · ${b.pax} ركاب\nالعنوان: ${b.addr}\nالإجمالي: ${egp(b.total)}`;
  open(head(fresh ? 'تم الحجز ✅' : 'تفاصيل الحجز', `رقم الحجز ${b.code}`) + `<div class="sh-body">
    <div class="tk"><img src="${IMG(b.img, 600)}" alt=""><div class="tk-b"><h4>${b.route}</h4>
      <div class="tk-g"><div><small>الميعاد</small><b>${fdate(b.date)} · ${t12(b.time)}</b></div><div><small>العربية</small><b>${b.car}</b></div><div><small>الركاب</small><b>${b.pax}</b></div>${b.flight ? `<div><small>الرحلة</small><b dir="ltr">${esc(b.flight)}</b></div>` : ''}<div class="w"><small>العنوان</small><b>${esc(b.addr)}</b></div>${b.adds.length ? `<div class="w"><small>إضافات</small><b>${b.adds.join('، ')}</b></div>` : ''}</div>
      <div class="tk-t"><span>هتدفع كاش للسواق</span><b>${egp(b.total)}</b></div></div></div>
    <ol class="next"><li>هنكلمك على <span dir="ltr">${b.phone}</span> خلال 15 دقيقة نأكد الحجز.</li><li>قبل المشوار بـ 3 ساعات هيوصلك اسم السواق ورقمه ونمرة العربية.</li><li>إلغاء مجاني لحد 12 ساعة قبل الميعاد.</li></ol>
    <p class="dim sm">نسخة تجريبية: الحجز محفوظ على جهازك بس ومش بيتبعت لأي حد.</p></div>
    <div class="sh-foot two"><a class="btn btn-wa" href="${waLink(msg)}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-wa"/></svg>ابعته واتساب</a><button class="btn btn-line" data-mine>حجوزاتي</button></div>`);
};
const mine = () => open(head('حجوزاتي') + `<div class="sh-body">${bookings.length ? bookings.map(b => `<button class="mine" data-code="${b.code}"><img src="${IMG(b.img, 200)}" alt=""><span><b>${b.route}</b><small>${fdate(b.date)} · ${t12(b.time)} · ${b.car}</small></span><b>${egp(b.total)}</b></button>`).join('') : '<p class="dim">مفيش حجوزات لسه.</p>'}</div>`);

/* ---------- fleet + price table ---------- */
$('#fleetGrid').innerHTML = F.map(c => `<article class="fc"><div class="fc-img"><img src="${IMG(c.img, 600)}" alt="${c.n}" loading="lazy"><span class="cls">${c.cls}</span></div><div class="fc-b"><h3>${c.n}</h3><div class="cap"><span><svg class="ic"><use href="#i-user"/></svg>${c.seats} ركاب</span><span><svg class="ic"><use href="#i-bag"/></svg>${c.bags} شنط</span></div><div class="fc-f"><span><small>المطار من</small><b>${egp(c.ap)}</b></span><button class="btn btn-line btn-sm" data-car="${c.id}">احجزها</button></div></div></article>`).join('');
$('#ptable').innerHTML = `<thead><tr><th>العربية</th><th>مطار القاهرة</th><th>الساحل</th><th>الغردقة</th><th>يوم كامل (8 ساعات)</th></tr></thead><tbody>${F.map(c => `<tr><td><b>${c.n}</b><small>${c.seats} ركاب</small></td><td>${egp(c.ap)}</td><td>${egp(quote(c, {type: 'city', km: 260, trip: '1'}))}</td><td>${egp(quote(c, {type: 'city', km: 460, trip: '1'}))}</td><td>${egp(quote(c, {type: 'hours', hours: 8}))}</td></tr>`).join('')}</tbody>`;

/* ---------- clicks ---------- */
document.addEventListener('click', e => {
  const g = s => e.target.closest(s);
  if (g('[data-close]')) return close();
  if (g('[data-pick]')) return details(g('[data-pick]').dataset.pick);
  if (g('[data-back]')) return results(cur.q);
  if (g('[data-mine]')) { setMenu(false); return mine(); }
  if (g('[data-code]')) return done(g('[data-code]').dataset.code);
  if (g('[data-svc]')) { setType(g('[data-svc]').dataset.svc); $('#top').scrollIntoView({behavior: 'smooth'}); setTimeout(() => $('#bk select:not([hidden])')?.focus(), 500); return; }
  if (g('[data-car]')) { const id = g('[data-car]').dataset.car; const q = readQ(); cur = {q}; const c = F.find(x => x.id === id); if (c.seats < q.pax) q.pax = c.seats; details(id); return; }
});
$('#mnav').innerHTML = $('#nav').innerHTML + '<button data-mine>حجوزاتي</button>';
const drawer = $('#drawer'), ovl = $('#ovl');
function setMenu(on) { drawer.classList.toggle('is-open', on); ovl.classList.toggle('is-open', on); drawer.setAttribute('aria-hidden', !on); }
$('#burger').onclick = () => setMenu(true); ovl.onclick = () => setMenu(false);
drawer.addEventListener('click', e => { if (e.target.closest('a,[data-close-menu]')) setMenu(false); });
addEventListener('scroll', () => $('#hd').classList.toggle('is-stuck', scrollY > 30), {passive: true});
$('#yr').textContent = new Date().getFullYear();
}
