/* Tiện ích giao diện: tạo thẻ HTML, hộp thoại, bảng, danh sách chọn page. */
function el(the, thuoc = {}, ...con) {
  const e = document.createElement(the);
  for (const [k, v] of Object.entries(thuoc || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && typeof v !== 'string') e[k] = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...con.flat(Infinity).filter(c => c != null && c !== false));
  return e;
}
/** Nút bấm: việc lỗi bất ngờ thì báo ra màn hình, không im lặng. */
function nut(chu, viec, loai = '') {
  return el('button', { type: 'button', class: loai, onclick: async e => {
    try { await viec(e); } catch (l) { console.error(l); await baoTin('Có lỗi', String(l.message || l)); }
  } }, chu);
}
const nho = (...c) => el('span', { class: 'nho' }, ...c);
const hangNut = (...c) => el('div', { class: 'hang' }, ...c);
const cach = () => el('span', { class: 'cach' });
const day = () => el('span', { class: 'day' });

/** Hộp thoại. nut_ds: [[chữ, giá trị trả về hoặc hàm (trả undefined = chưa đóng), kiểu]]. Esc = null. */
function hop(tieu_de, than, nut_ds, rong = 520) {
  return new Promise(ok => {
    const d = el('dialog', { style: `width:min(${rong}px,calc(100vw - 24px))` });
    let kq = null;
    const dong = v => { kq = v; d.close(); };
    const cac_nut = nut_ds.map(([chu, v, loai]) => nut(chu, async () => {
      const r = typeof v === 'function' ? await v() : v;
      if (r !== undefined) dong(r);
    }, loai));
    d.append(el('h3', {}, tieu_de), el('div', { class: 'than' }, than), el('div', { class: 'chan' }, cac_nut));
    d.addEventListener('close', () => { d.remove(); ok(kq); });
    document.body.append(d);
    d.showModal();
    (d.querySelector('[autofocus]') || cac_nut[0]).focus();
  });
}
const doanChu = s => el('p', { class: 'xuong-dong' }, s);
const baoTin = (t, s) => hop(t, doanChu(s), [['OK', true, 'chinh']]);
const hoiCo = (t, s, co = 'Có', khong = 'Không') => hop(t, doanChu(s), [[co, true, 'chinh'], [khong, false]]).then(v => v === true);
function hoiChu(t, s, cu = '') {
  const o = el('input', { value: String(cu), autofocus: true });
  o.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); o.closest('dialog').querySelector('.chan .chinh').click(); } });
  return hop(t, [doanChu(s), o], [['OK', () => o.value, 'chinh'], ['Hủy', null]]);
}
async function hoiSo(t, s, cu = 0) {
  const v = await hoiChu(t, s, cu);
  return v === null ? null : Math.max(0, docSo(v, 0));
}

/** Mở link ở tab mới; trình duyệt chặn thì đưa link ra cho bấm. */
async function mo(...link) {
  const chan = link.filter(l => { const w = window.open(l, '_blank'); if (w) w.opener = null; return !w; });
  if (chan.length) await hop('Bấm để mở', [doanChu('Trình duyệt chặn mở nhiều trang cùng lúc. Bấm từng link, hoặc cho phép “Cửa sổ bật lên” (pop-up) với trang này ở thanh địa chỉ.'),
    chan.map((l, i) => el('p', {}, el('a', { href: l, target: '_blank', rel: 'noopener' }, `Trang ${i + 1}: ${decodeURIComponent(l).slice(0, 90)}`)))], [['Đóng', true]]);
}
async function chep(chu) {
  try { await navigator.clipboard.writeText(chu); return true; }
  catch (e) { await hop('Chép bằng tay', el('textarea', { rows: '8' }, chu), [['Đóng', true]]); return false; }
}

/** Hộp nhập liệu chung (hop_form). Trả về {khoa: chữ} hoặc null. */
function hopForm(tieu_de, truong, gt = {}, rong = 640) {
  const o = {};
  const than = el('div', { class: 'luoi' }, truong.map((t, i) => {
    let v = gt[t.khoa] ?? '';
    if (t.kieu === 'ngay') v = hienNgay(v);
    else if (t.kieu === 'so' && v) v = typeof v === 'number' ? hienSo(v) : v;
    const id = 'f_' + t.khoa;
    const e = o[t.khoa] = t.kieu === 'dai' ? el('textarea', { rows: String(t.cao || 3), id }, String(v))
      : t.kieu === 'chon' ? el('select', { id }, t.lua_chon.map(c => el('option', { value: c }, c)))
        : el('input', { id, value: String(v) });
    if (t.kieu === 'chon') e.value = t.lua_chon.includes(v) ? v : t.lua_chon[0];
    if (!i) e.setAttribute('autofocus', '');
    return [el('label', { for: id }, t.nhan), el('div', {}, e, t.goi_y && nho(t.goi_y))];
  }));
  return hop(tieu_de, than, [['Lưu', async () => {
    const kq = Object.fromEntries(Object.entries(o).map(([k, e]) => [k, e.value.trim()]));
    for (const t of truong) {
      if (t.bat_buoc && !kq[t.khoa]) { await baoTin('Thiếu thông tin', `Chưa nhập: ${t.nhan}`); return undefined; }
      if (t.kieu === 'ngay' && kq[t.khoa] && !docNgay(kq[t.khoa])) { await baoTin('Sai ngày', `${t.nhan}: gõ kiểu 25/12/2026`); return undefined; }
    }
    return kq;
  }, 'chinh'], ['Hủy', null]], rong);
}

/** Bảng có chọn dòng. cot: [[tên, rộng px]]; ve([{id, o:[...], mau}]). Ô { chu, link } mở trang khác khi bấm; { chu, bam } gọi hàm. */
class Bang {
  /** khi_tick: có thì thêm cột ô tick chọn nhiều dòng (this.tick = các mã đã tick), gọi lại mỗi lần đổi. */
  constructor(cot, { bam_dup, chon, khi_tick } = {}) {
    this.id = null; this.khi_chon = chon; this.bam_dup = bam_dup; this.khi_tick = khi_tick; this.tick = new Set();
    if (khi_tick) {
      this.tick_het = el('input', { type: 'checkbox', 'aria-label': 'Tick tất cả', onchange: () => { for (const r of this.than.children) this.datTick(r.dataset.id, this.tick_het.checked); this.xongTick(); } });
      cot = [[this.tick_het, 34], ...cot];
    }
    this.than = el('tbody');
    this.e = el('div', { class: 'bang' }, el('table', {},
      el('colgroup', {}, cot.map(c => el('col', { style: `width:${c[1]}px` }))),
      el('thead', {}, el('tr', {}, cot.map(c => el('th', {}, c[0])))), this.than));
  }
  ve(dong) {
    this.than.replaceChildren(...dong.map(d => el('tr', { class: d.mau || '', 'data-id': d.id, tabindex: '0',
      onclick: () => this.dat(d.id), ondblclick: () => { this.dat(d.id); this.bam_dup?.(d.id); },
      onkeydown: e => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter') { this.dat(d.id); this.bam_dup?.(d.id); } if (e.key === ' ') { e.preventDefault(); this.dat(d.id); } } },
      this.khi_tick && el('td', {}, el('input', { type: 'checkbox', 'aria-label': `Tick ${d.o[0]?.chu ?? d.o[0]}`, checked: this.tick.has(d.id), onclick: e => e.stopPropagation(), ondblclick: e => e.stopPropagation(),
        onchange: e => { this.datTick(d.id, e.target.checked); this.xongTick(); } })),
      d.o.map(v => el('td', { title: String(v?.chu ?? v ?? '') }, v?.chu == null ? String(v ?? '') : v.link ? el('a', { href: v.link, target: '_blank', rel: 'noopener noreferrer', ondblclick: e => e.stopPropagation() }, v.chu)
        : el('button', { type: 'button', class: 'nhu-link', onclick: v.bam, ondblclick: e => e.stopPropagation() }, v.chu))))));
    if (this.khi_tick) { const con = new Set(dong.map(d => d.id)); for (const id of this.tick) if (!con.has(id)) this.tick.delete(id); this.xongTick(); }
    this.dat(dong.some(d => d.id === this.id) ? this.id : null);
  }
  datTick(id, co) { co ? this.tick.add(id) : this.tick.delete(id); }
  xongTick() {
    for (const r of this.than.children) r.querySelector('input').checked = this.tick.has(r.dataset.id);
    this.tick_het.checked = !!this.tick.size && this.tick.size === this.than.children.length;
    this.tick_het.indeterminate = !!this.tick.size && !this.tick_het.checked;
    this.khi_tick();
  }
  dat(id) {
    this.id = id;
    for (const r of this.than.children) r.classList.toggle('dang-chon', r.dataset.id === id);
    this.khi_chon?.(id);
  }
}

/** Danh sách fanpage có ô tìm kiếm, đếm số page đã chọn. */
class DanhSachChonPage {
  constructor(ten, da_chon, so_cot = 2) {
    this.ten = ten; this.chon = new Set(ten.filter(t => da_chon.has(chuanTen(t))));
    this.tim = el('input', { type: 'search', 'aria-label': 'Tìm page', oninput: () => this.ve() });
    this.chi = el('input', { type: 'checkbox', onchange: () => this.ve() });
    this.dem = nho(); this.ds = el('div', { class: 'ds-page', style: `--cot:${so_cot}` });
    this.e = el('div', { class: 'chon-page' },
      hangNut('Tìm page:', this.tim, el('label', {}, this.chi, 'Chỉ hiện page đã chọn')),
      hangNut(nut('Chọn hết các page đang hiện', () => this.het(true)), nut('Bỏ chọn các page đang hiện', () => this.het(false)), day(), this.dem), this.ds);
    this.ve();
  }
  hien() {
    const tu = boDau(this.tim.value).split(/\s+/).filter(Boolean);
    return this.ten.filter(t => tu.every(x => boDau(t).includes(x)) && (!this.chi.checked || this.chon.has(t)));
  }
  ve() {
    const ds = this.hien();
    this.ds.replaceChildren(...(ds.length ? ds.map(t => el('label', {}, el('input', { type: 'checkbox', checked: this.chon.has(t),
      onchange: e => { e.target.checked ? this.chon.add(t) : this.chon.delete(t); this.ghiDem(); } }), t)) : [nho('Không có page nào khớp.')]));
    this.ghiDem();
  }
  het(co) { for (const t of this.hien()) co ? this.chon.add(t) : this.chon.delete(t); this.ve(); }
  ghiDem() { this.dem.textContent = `Đã chọn ${this.chon.size} / ${this.ten.length} page`; }
  lay() { return this.ten.filter(t => this.chon.has(t)); }
}

/** Dải thẻ (tab). ds: [[tên, phần tử, khi mở]] */
function theTab(ds, lop) {
  const thanh = el('div', { class: 'tab ' + lop, role: 'tablist' }), e = el('div', { class: 'khoi-tab' }, thanh);
  const mo_ = i => ds.forEach(([, p, khi], j) => {
    thanh.children[j].setAttribute('aria-selected', i === j);
    if (i !== j && !p.hidden) p.dispatchEvent(new Event('roi'));   // vừa rời thẻ này
    p.hidden = i !== j;
    if (i === j) khi?.();
  });
  ds.forEach(([ten, p], i) => { thanh.append(el('button', { type: 'button', role: 'tab', onclick: () => mo_(i) }, ten)); p.classList.add('trang'); e.append(p); });
  return { e, thanh, mo: mo_, dau: () => mo_(0) };
}
