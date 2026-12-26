/* Hội nhóm › (một thẻ nhóm) › Đăng nhóm: nhiều via cùng lo một thẻ nhóm. Mỗi via có cài đặt, nhóm quản lý riêng (the_nhom[].dang.via, nhom[].via); một nhóm chỉ một via.
   Nội dung bài anh dán ngay ở trang dang-nhom.html, phần mềm không soạn (mau: chỉ còn để chuyển nội dung đã soạn ở bản cũ sang trang).
   Link chép ra: dang-nhom.html#via=<mã>&d=<danh sách nhóm>. Trang nhớ danh sách rồi tự rút còn #via=<mã>, dùng mãi được.
   Nối thêm thư mục <Thư mục gốc>/NamHong_DangNhom thì khỏi chép qua lại: phần mềm ghi danh sách nhóm vào noidung_<mã>.json, trang đọc;
   trang ghi lượt đăng vào ketqua_<mã>.json, phần mềm đọc về nhật ký. Mỗi file chỉ một bên ghi nên không đè nhau.
   Các file này chỉ có tên nhóm, link nhóm, luật nhóm, nội dung, lượt đăng; KHÔNG chứa mã Facebook, khách hàng. Người dùng tự dán, tự đăng. */
const TM_DANG = LA_DEMO ? 'NamHong_DangNhom_demo' : 'NamHong_DangNhom';
const viaMoi = (ten, f = {}) => ({ id: maMoi(), ten, chu_ky: 7, moi_ngay: 10, mau: [], ...f });
const cacVia = t => t.dang?.via || [];
/** Bản 2.3.6: mỗi thẻ một bộ cài đặt. Đổi thành một via giữ mọi nhóm của thẻ; mã via = mã thẻ để trang đã mở ở trình duyệt via nhận ra. */
function doiDangCu(d) {
  for (const t of d.the_nhom) if (t.dang && !Array.isArray(t.dang.via)) {
    const { via, chu_ky = 7, moi_ngay = 10, mau = [''] } = t.dang, co = via || mau.some(m => m.trim());
    t.dang = { via: co ? [viaMoi(via || 'Via 1', { id: t.id, chu_ky, moi_ngay, mau })] : [] };
    if (!co) continue;
    const cua = new Set(d.nhom.filter(n => n.the === t.id).map(n => { n.via = t.id; return n.id; }));
    for (const v of d.nhat_ky) if (v.loai === 'dang_bai' && /^Mẫu \d/.test(v.ghi_chu) && !v.via_id && cua.has(v.nhom_id)) v.via_id = t.id;
  }
}
const nhomCuaVia = (d, t, v) => d.nhom.filter(n => n.the === t.id && n.via === v.id);
/** Nhóm via đăng được: có link, không cấm đăng bán. */
const deDang = ds => ds.filter(n => /^[\w.-]+$/.test(maNhomTuLink(n.link)) && n.cho_dang_ban !== 'khong');
function goiVia(d, t, v) {
  return { v: 1, the: v.id, ten: t.ten, via: v.ten, ck: v.chu_ky, mn: v.moi_ngay, mau: (v.mau || []).filter(m => m.trim()),
    n: deDang(nhomCuaVia(d, t, v)).map(n => { const x = viecCuaNhom(d, n.id, 'dang_bai'); return [maNhomTuLink(n.link), n.ten, n.thanh_vien || 0, (n.luat || '').slice(0, 200), x.map(y => y.ngay).sort().at(-1) || '', x.length, tong(x, y => y.so)]; }) };
}
const trangDang = () => new URL('dang-nhom.html', location.href.split('#')[0]).href;
/** Link mở là chạy ngay, chưa cần nối thư mục. tm: tên Thư mục gốc để trang chỉ cho anh chọn. */
async function linkVia(g, tm) {
  const b = new Uint8Array(await new Response(new Blob([JSON.stringify({ ...g, tm, luc: Date.now() })]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return `${trangDang()}#via=${g.the}&d=` + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Lượt đăng -> nhật ký (giữ mãi). Nhận lại nhiều lần không ghi trùng vì mỗi lượt có mã riêng. */
function nhanLuot(d, luot) {
  const theo = new Map(d.nhom.map(n => [maNhomTuLink(n.link), n])), kq = { moi: 0, sua: 0, khong_thay: 0 };
  for (const l of luot) {
    if (!/^\w{6,20}$/.test(l?.id) || !docNgay(l.ngay)) continue;
    const cu = tim(d.nhat_ky, l.id), n = theo.get(l.s);
    if (l.x) { if (cu) { d.nhat_ky = d.nhat_ky.filter(v => v !== cu); kq.sua++; } continue; }
    const moi = { so: docSo(l.hoi), ghi_chu: `${typeof l.b === 'string' && l.b.trim() ? l.b.replace(/\s+/g, ' ').trim().slice(0, 80) : `Mẫu ${docSo(l.m)}`}${l.kq === 'cho' ? ' · chờ duyệt' : ''}` };
    if (cu) { moi.so = Math.max(cu.so || 0, moi.so); if (cu.so !== moi.so || cu.ghi_chu !== moi.ghi_chu) { Object.assign(cu, moi); kq.sua++; } continue; }
    if (!n) { kq.khong_thay++; continue; }
    Object.assign(ghiViec(d, 'dang_bai', { nhom_id: n.id, nick: String(l.via || '').slice(0, 60), ...moi }), { id: l.id, ngay: docNgay(l.ngay), luc: /^\d\d:\d\d$/.test(l.gio) ? l.gio : '', via_id: String(l.v || '').slice(0, 40), ten_nhom: n.ten });
    if (n.trang_thai === 'chua_vao') { n.trang_thai = 'lam_quen'; n.ngay_vao = docNgay(l.ngay); }   // đã đăng được bài nghĩa là đã ở trong nhóm
    kq.moi++;
  }
  return kq;
}
function docKetQua(chu) {
  let g = null;
  try { g = JSON.parse(/NHDN1\s+(\{[\s\S]*\})/.exec(chu)[1]); } catch (e) { /* báo bên dưới */ }
  if (!Array.isArray(g?.luot)) throw new Error('Không đọc được kết quả. Ở trang đăng nhóm bấm “Chép kết quả” rồi dán lại vào đây.');
  return g.luot;
}

class TheDangNhom {
  constructor(hoi_nhom) {
    this.hn = hoi_nhom; this.via = '';
    const luu = () => this.luu();
    this.bao_dl = nho(); this.nut_dl = nut('Cho phép thư mục', () => this.dongBo(true));
    this.hang_dl = hangNut(this.bao_dl, this.nut_dl);
    /* màn hình các via */
    this.ds_via = el('div', { class: 'luoi-the' }); this.chua_giao = nho();
    this.loc_ls = el('select', { 'aria-label': 'Lịch sử của via', onchange: () => this.veLichSu() }); this.dem_ls = nho();
    this.bang_ls = new Bang([['Ngày', 120], ['Via', 130], ['Nhóm', 300], ['Bài đăng', 230], ['Người hỏi', 90]]);
    this.trang_ds = el('div', {},
      hangNut(nut('+ Thêm via', () => this.themVia(), 'chinh'), this.chua_giao), el('p', { class: 'nho' }, 'Mỗi via có nhóm quản lý và link riêng. Bấm vào một via để cài đặt.'), this.ds_via,
      el('fieldset', {}, el('legend', {}, 'Lịch sử đăng'), hangNut('Xem:', this.loc_ls, this.dem_ls), this.bang_ls.e));
    /* màn hình một via */
    this.ten_via = el('h2');
    this.o_ten = el('input', { maxlength: '60', onchange: luu }); this.o_ck = el('input', { type: 'number', min: '1', max: '60', onchange: luu }); this.o_mn = el('input', { type: 'number', min: '1', max: '50', onchange: luu });
    this.dem_nhom = nho(); this.ds_nhom = el('div', { class: 'ds-page', style: '--cot:2' });
    this.bao = el('p', { class: 'nho', role: 'status' });
    this.o_kq = el('textarea', { rows: '2', 'aria-label': 'Dán kết quả', placeholder: 'Bấm vào đây rồi Ctrl+V', oninput: () => this.nhanDan() }); this.bao_kq = el('p', { class: 'nho', role: 'status' });
    const o = (ten, e, goi_y) => el('label', { class: 'o' }, ten, e, goi_y && nho(goi_y));
    this.trang_via = el('div', { hidden: true },
      hangNut(nut('← Các via', () => this.moVia('')), this.ten_via, day(), nut('Xóa via', () => this.xoaVia())),
      el('fieldset', {}, el('legend', {}, '1 · Cài đặt của via'),
        el('div', { class: 'ba-cot' }, o('Tên via', this.o_ten, 'Tên để anh nhớ, VD: Via 1 (Chrome 1)'), o('Đăng lại sau (ngày)', this.o_ck, 'Nhóm vừa đăng nghỉ chừng này ngày'), o('Mỗi ngày (nhóm)', this.o_mn, 'Đủ số thì trang nhắc nghỉ'))),
      el('fieldset', {}, el('legend', {}, '2 · Nhóm via này quản lý'), hangNut(nut('Chọn hết nhóm chưa giao', () => this.giaoHet()), this.dem_nhom), this.ds_nhom,
        el('p', { class: 'nho' }, 'Nhóm via khác đã nhận thì không hiện ở đây. Muốn chuyển nhóm sang via này thì bỏ tick ở via kia trước.')),
      el('fieldset', {}, el('legend', {}, '3 · Link của via'), hangNut(nut('Chép link', () => this.chepLink(), 'chinh')), this.bao,
        el('p', { class: 'nho' }, 'Dán link vào Chrome đã đăng nhập via là dùng được ngay, rồi lưu dấu trang để lần sau mở lại. Nội dung bài anh dán thẳng ở trang đó.'),
        this.noi_tm = el('p', { class: 'nho' }),
        el('details', {}, el('summary', {}, 'Trang của via chưa nối thư mục? Dán kết quả vào đây'),
          el('p', { class: 'nho' }, 'Ở trang của via bấm “Chép kết quả” rồi dán vào ô dưới. Khi đổi nhóm thì chép lại link.'), this.o_kq, this.bao_kq)));
    this.e = el('div', { class: 'dang-nhom' }, this.hang_dl, this.trang_ds, this.trang_via);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.e.offsetParent) this.dongBo(false); });
  }
  get d() { return this.hn.d; }
  get t() { return tim(this.d.the_nhom, this.hn.loc_the); }
  get v() { return this.t && tim(cacVia(this.t), this.via); }
  mo() { this.ve(); return this.dongBo(false); }
  moVia(id) { this.via = id; this.bao.textContent = this.bao_kq.textContent = ''; document.activeElement?.blur(); this.ve(); }

  /* ---------- hiện */
  ve() {
    if (!this.t) { this.via = ''; return; }
    const v = this.v;
    this.trang_ds.hidden = !!v; this.trang_via.hidden = !v;
    if (!v) { this.via = ''; this.veDs(); return; }
    for (const [o, x] of [[this.o_ten, v.ten], [this.o_ck, v.chu_ky], [this.o_mn, v.moi_ngay]]) if (o !== document.activeElement) o.value = x;
    kv.doc('goc').then(g => { this.noi_tm.textContent = g ? `Nối thư mục một lần ở trang đó thì danh sách nhóm và kết quả tự qua lại: bấm “Nối thư mục”, chọn “${g.name}”.` : 'Muốn danh sách nhóm và kết quả tự qua lại thì chọn Thư mục gốc ở thẻ Cài đặt trước.'; });
    this.veNhom(); this.veDem();
  }
  /** Lượt đăng của một via (lượt ghi ở 2.3.6 chưa có mã via thì theo tên). */
  luotCua(v) { return this.d.nhat_ky.filter(x => x.loai === 'dang_bai' && (x.via_id ? x.via_id === v.id : x.nick === v.ten && this.trongThe.has(x.nhom_id))); }
  get trongThe() { return new Set(this.d.nhom.filter(n => n.the === this.t.id).map(n => n.id)); }
  soLieu(v) {
    const ds = deDang(nhomCuaVia(this.d, this.t, v)), tu = congNgay(homNay(), 1 - v.chu_ky), nghi = ds.filter(n => viecCuaNhom(this.d, n.id, 'dang_bai', tu).length).length, luot = this.luotCua(v);
    return { nhom: nhomCuaVia(this.d, this.t, v).length, dang: ds.length, nghi, toi: ds.length - nghi, hom: luot.filter(x => x.ngay === homNay()).length, luot: luot.length, hoi: tong(luot, x => x.so), cuoi: luot.map(x => x.ngay).sort().at(-1) || '' };
  }
  veDs() {
    const ds = cacVia(this.t), chua = this.d.nhom.filter(n => n.the === this.t.id && !tim(ds, n.via)).length;
    this.chua_giao.textContent = ds.length && chua ? `Còn ${chua} nhóm chưa giao via nào.` : '';
    this.ds_via.replaceChildren(...ds.map(v => { const s = this.soLieu(v); return el('button', { type: 'button', class: 'o-the', onclick: () => this.moVia(v.id) }, el('b', {}, v.ten), el('span', { class: 'so' }, `${s.nhom} nhóm`),
      nho(`Hôm nay đã đăng ${s.hom}/${v.moi_ngay} · ${s.toi} tới lượt · ${s.nghi} đang nghỉ`), nho(s.luot ? `Tổng ${s.luot} lượt, ${s.hoi} người hỏi · gần nhất ${hienNgay(s.cuoi)}` : 'Chưa đăng lượt nào')); }));
    if (!ds.length) this.ds_via.append(el('p', {}, 'Chưa có via nào. Bấm “+ Thêm via” để bắt đầu.'));
    this.veLichSu();
  }
  veLichSu() {
    const ds = cacVia(this.t), trong = this.trongThe, cu = this.loc_ls.value, ten = x => tim(ds, x.via_id)?.ten || x.nick || '';
    const het = this.d.nhat_ky.filter(x => x.loai === 'dang_bai' && (trong.has(x.nhom_id) || tim(ds, x.via_id))), cac = [...new Set([...ds.map(v => v.ten), ...het.map(ten)])].filter(Boolean);
    this.loc_ls.replaceChildren(el('option', { value: '' }, 'Tất cả via'), ...cac.map(x => el('option', { value: x }, x))); this.loc_ls.value = cac.includes(cu) ? cu : '';
    const loc = het.filter(x => !this.loc_ls.value || ten(x) === this.loc_ls.value).sort((a, b) => a.ngay + a.luc < b.ngay + b.luc ? 1 : -1);
    this.dem_ls.textContent = `${loc.length} lượt · ${tong(loc, x => x.so)} người hỏi` + (loc.length > 500 ? ' · bảng hiện 500 lượt mới nhất' : '');
    this.bang_ls.ve(loc.slice(0, 500).map(x => { const n = tim(this.d.nhom, x.nhom_id); return { id: x.id, o: [`${hienNgay(x.ngay)} ${x.luc}`, ten(x), n ? this.hn.oTen(n) : x.ten_nhom || '(nhóm đã xóa)', x.ghi_chu, x.so || ''] }; }));
  }
  veNhom() {
    const ds = cacVia(this.t), trong = this.d.nhom.filter(n => n.the === this.t.id), hien = trong.filter(n => n.via === this.via || !tim(ds, n.via));
    this.ds_nhom.replaceChildren(...hien.sort((a, b) => (b.via === this.via) - (a.via === this.via) || (b.thanh_vien || 0) - (a.thanh_vien || 0)).map(n => el('label', {},
      el('input', { type: 'checkbox', checked: n.via === this.via, onchange: e => { n.via = e.target.checked ? this.via : ''; return this.luu(); } }),
      el('span', {}, n.ten, ' ', nho([n.thanh_vien && hienSo(n.thanh_vien), !maNhomTuLink(n.link) && 'chưa có link', n.cho_dang_ban === 'khong' && 'cấm đăng bán'].filter(Boolean).join(' · '))))));
    if (!hien.length) this.ds_nhom.append(nho(trong.length ? 'Nhóm trong thẻ đã giao hết cho các via khác.' : 'Thẻ này chưa có nhóm nào.'));
  }
  veDem() {
    const s = this.soLieu(this.v);
    const ds = cacVia(this.t), khac = this.d.nhom.filter(n => n.the === this.t.id && n.via !== this.via && tim(ds, n.via)).length;
    this.ten_via.textContent = this.v.ten;
    this.dem_nhom.textContent = `Đang quản lý ${s.nhom} nhóm` + (khac ? ` · ${khac} nhóm via khác đã nhận` : '') + (s.nhom > s.dang ? `, ${s.nhom - s.dang} nhóm không đưa vào link vì chưa có link hoặc cấm đăng bán` : '');
  }

  /* ---------- sửa */
  async luu() {
    const v = this.v;
    if (!v) return;
    const so = (o, mac, max) => Math.min(max, Math.max(1, docSo(o.value) || mac)), ten = this.o_ten.value.replace(/\s+/g, ' ').trim();
    Object.assign(v, { ten: ten || v.ten, chu_ky: so(this.o_ck, 7, 60), moi_ngay: so(this.o_mn, 10, 50) });
    await luuHoiNhom(); this.veDem();
    await this.gui(false);
  }
  async themVia() {
    const ds = cacVia(this.t); let so = ds.length + 1;
    while (ds.some(v => v.ten === `Via ${so}`)) so++;
    const ten = (await hoiChu('Thêm via', 'Tên via (VD: Via 1, Chrome 2):', `Via ${so}`))?.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!ten) return;
    if (ds.some(v => v.ten.toLowerCase() === ten.toLowerCase())) return baoTin('Trùng tên', `Thẻ này đã có “${ten}”.`);
    const v = viaMoi(ten);
    this.t.dang = { ...this.t.dang, via: [...ds, v] };
    await luuHoiNhom(); this.moVia(v.id);
  }
  async xoaVia() {
    const v = this.v, t = this.t;
    if (!await hoiCo('Xóa via', `Xóa “${v.ten}”? Các nhóm của via về “chưa giao via”. Lịch sử đăng vẫn giữ.`, 'Xóa')) return;
    t.dang.via = cacVia(t).filter(x => x !== v);
    for (const n of this.d.nhom) if (n.via === v.id) n.via = '';
    await luuHoiNhom(); this.moVia('');
  }
  async giaoHet() {
    const ds = cacVia(this.t);
    for (const n of this.d.nhom) if (n.the === this.t.id && !tim(ds, n.via)) n.via = this.via;
    await this.luu(); this.veNhom();
  }

  /* ---------- link và thư mục chung */
  async chepLink() {
    await this.luu();
    const v = this.v, g = goiVia(this.d, this.t, v), goc = await kv.doc('goc');
    if (!g.n.length) return baoTin('Chưa có nhóm', 'Via này chưa có nhóm nào đăng được. Tick nhóm ở mục 2 (nhóm cần có link và không cấm đăng bán).');
    if (!v.co_link) { v.co_link = true; await luuHoiNhom(); }
    if (goc) await this.gui(true);
    if (await chep(await linkVia(g, goc ? goc.name : ''))) this.bao.textContent = `Đã chép link của ${v.ten} (${g.n.length} nhóm). Sang Chrome của via, dán vào thanh địa chỉ rồi Enter.`;
  }
  /** Thư mục chung. hoi = true khi anh vừa bấm: được phép hiện hộp xin quyền. */
  async thuMuc(hoi) {
    const goc = await kv.doc('goc');
    if (!goc) return null;
    if (goc.queryPermission && await goc.queryPermission({ mode: 'readwrite' }) !== 'granted' && !(hoi && await xinQuyen(goc))) return null;
    return goc.getDirectoryHandle(TM_DANG, { create: true });
  }
  /** Ghi danh sách nhóm mới cho mọi via đã chép link. Trả về false nếu chưa có quyền. Các lần gọi xếp hàng để không ghi chồng. */
  gui(hoi) { return this.dang_gui = (this.dang_gui || Promise.resolve()).catch(() => {}).then(() => this.lamGui(hoi)); }
  async lamGui(hoi) {
    const can = this.d.the_nhom.flatMap(t => cacVia(t).filter(v => v.co_link).map(v => [v, JSON.stringify(goiVia(this.d, t, v))]));
    if (!can.length) { this.hang_dl.hidden = true; return true; }
    let tm = null;
    try {
      tm = await this.thuMuc(hoi);
      if (tm) for (const [v, chu] of can) {
        const ten = `noidung_${v.id}.json`;
        let cu = null;
        try { cu = JSON.parse(await (await (await tm.getFileHandle(ten)).getFile()).text()); } catch (e) { /* chưa có file */ }
        const { luc, ...con } = cu || {};
        if (JSON.stringify(con) !== chu) await ghiFile(tm, ten, JSON.stringify({ ...JSON.parse(chu), luc: Date.now() }));
      }
    } catch (e) { console.warn('chưa ghi được nội dung đăng nhóm', e); tm = null; }
    this.hang_dl.hidden = false; this.nut_dl.hidden = !!tm;
    this.bao_dl.textContent = tm ? `Đã ghi danh sách nhóm mới nhất vào thư mục ${TM_DANG}, lúc ${bayGioChu().slice(11)}.` : 'Trang các via chưa nhận danh sách nhóm mới, phần mềm cần được phép mở Thư mục gốc.';
    return !!tm;
  }
  /** Lấy lượt đăng các via đã ghi, rồi gửi nội dung mới. */
  async dongBo(hoi) {
    try {
      const co = this.d.the_nhom.some(t => cacVia(t).some(v => v.co_link)), tm = co && await this.thuMuc(hoi);
      if (tm) {
        const luot = [];
        for await (const h of tm.values()) if (h.kind === 'file' && /^ketqua_\w+( \(\d+\))?\.json$/.test(h.name)) try { luot.push(...JSON.parse(await (await h.getFile()).text()).luot); } catch (e) { console.warn('bỏ qua', h.name, e); }   // Drive chưa chép xong
        const kq = nhanLuot(this.d, luot);
        if (kq.moi || kq.sua) await this.hn.luu();
      }
    } catch (e) { console.warn('chưa đọc được kết quả đăng nhóm', e); }
    return this.gui(hoi);
  }
  async nhanDan() {
    const chu = this.o_kq.value;
    if (!chu.trim()) return;
    this.o_kq.value = '';
    try {
      const kq = nhanLuot(this.d, docKetQua(chu));
      await this.hn.luu();
      this.bao_kq.textContent = `Đã nhận: ${kq.moi} lượt đăng mới` + (kq.sua ? `, cập nhật ${kq.sua} lượt` : '') + (kq.khong_thay ? `, ${kq.khong_thay} lượt của nhóm không còn trong phần mềm` : '') + '.';
    } catch (e) { this.bao_kq.textContent = e.message; }
  }
}
