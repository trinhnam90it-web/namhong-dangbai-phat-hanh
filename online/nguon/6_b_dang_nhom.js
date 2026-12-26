/* Hội nhóm › Đăng nhóm: mỗi thẻ nhóm có nội dung soạn sẵn (the_nhom[].dang), chép thành link mở trang dang-nhom.html ở trình duyệt đã đăng nhập Facebook.
   Link chỉ chứa tên nhóm, link nhóm, luật nhóm và nội dung; KHÔNG chứa mã Facebook, khách hàng. Người dùng tự dán, tự đăng. */
const DANG_TRONG = { via: '', chu_ky: 7, moi_ngay: 10, mau: [''] };
const dangCua = t => ({ ...DANG_TRONG, ...(t.dang || {}) });
/** Nhóm đăng được trong thẻ: có link, không cấm đăng bán. */
function nhomDeDang(d, ma) {
  const ds = d.nhom.filter(n => n.the === ma), link = ds.filter(n => /^[\w.-]+$/.test(maNhomTuLink(n.link)));
  return { ds: link.filter(n => n.cho_dang_ban !== 'khong'), thieu: ds.length - link.length, cam: link.filter(n => n.cho_dang_ban === 'khong').length };
}
function goiDangNhom(d, t) {
  const c = dangCua(t);
  return { v: 1, the: t.id, ten: t.ten, via: c.via, ck: c.chu_ky, mn: c.moi_ngay, mau: c.mau.filter(m => m.trim()),
    n: nhomDeDang(d, t.id).ds.map(n => { const v = viecCuaNhom(d, n.id, 'dang_bai'); return [maNhomTuLink(n.link), n.ten, n.thanh_vien || 0, (n.luat || '').slice(0, 200), v.map(x => x.ngay).sort().at(-1) || '', v.length, tong(v, x => x.so)]; }) };
}
/** Phần anh soạn và danh sách nhóm; đổi thì link đã chép thành cũ. */
const dauDangNhom = g => JSON.stringify([g.ten, g.via, g.ck, g.mn, g.mau, g.n.map(n => n.slice(0, 4))]);
async function linkDangNhom(g) {
  const b = new Uint8Array(await new Response(new Blob([JSON.stringify({ ...g, luc: Date.now() })]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return new URL('dang-nhom.html', location.href.split('#')[0]).href + '#' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Kết quả chép từ trang đăng nhóm -> nhật ký. Dán lại nhiều lần không ghi trùng (mỗi lượt có mã riêng). */
function nhanKetQuaDang(d, chu) {
  const m = /NHDN1\s+(\{[\s\S]*\})/.exec(chu);
  let g = null;
  try { g = JSON.parse(m[1]); } catch (e) { /* báo bên dưới */ }
  if (!Array.isArray(g?.luot)) throw new Error('Không đọc được kết quả. Ở trang đăng nhóm bấm “Chép kết quả” rồi dán lại vào đây.');
  const theo = new Map(d.nhom.map(n => [maNhomTuLink(n.link), n])), kq = { moi: 0, sua: 0, khong_thay: 0 };
  for (const l of g.luot) {
    if (!/^\w{6,20}$/.test(l.id) || !docNgay(l.ngay)) continue;
    const cu = tim(d.nhat_ky, l.id), n = theo.get(l.s);
    if (l.x) { if (cu) { d.nhat_ky = d.nhat_ky.filter(v => v !== cu); kq.sua++; } continue; }
    const moi = { so: docSo(l.hoi), ghi_chu: `Mẫu ${docSo(l.m)}${l.kq === 'cho' ? ' · chờ duyệt' : ''}` };
    if (cu) { moi.so = Math.max(cu.so || 0, moi.so); if (cu.so !== moi.so || cu.ghi_chu !== moi.ghi_chu) { Object.assign(cu, moi); kq.sua++; } continue; }
    if (!n) { kq.khong_thay++; continue; }
    Object.assign(ghiViec(d, 'dang_bai', { nhom_id: n.id, nick: String(l.via || '').slice(0, 60), ...moi }), { id: l.id, ngay: docNgay(l.ngay), luc: '' });
    if (n.trang_thai === 'chua_vao') { n.trang_thai = 'lam_quen'; n.ngay_vao = docNgay(l.ngay); }   // đã đăng được bài nghĩa là đã ở trong nhóm
    kq.moi++;
  }
  return kq;
}

class TheDangNhom {
  constructor(hoi_nhom) {
    this.hn = hoi_nhom; this.the = '';
    this.o_the = el('select', { 'aria-label': 'Thẻ nhóm', onchange: () => { this.the = this.o_the.value; this.ve(); } });
    this.dem = nho();
    const luu = () => this.luu();
    this.o_via = el('input', { maxlength: '60', onchange: luu }); this.o_ck = el('input', { type: 'number', min: '1', max: '60', onchange: luu }); this.o_mn = el('input', { type: 'number', min: '1', max: '50', onchange: luu });
    this.ds_mau = el('div'); this.bao = el('p', { class: 'nho', role: 'status' }); this.o_link = el('input', { readOnly: true, 'aria-label': 'Link đăng nhóm', placeholder: 'Bấm “Chép link” để tạo', onclick: () => this.o_link.select() });
    this.nhac = el('p', { class: 'canh-bao' });
    this.o_kq = el('textarea', { rows: '2', 'aria-label': 'Dán kết quả', placeholder: 'Bấm vào đây rồi Ctrl+V', oninput: () => this.nhan() }); this.bao_kq = el('p', { class: 'nho', role: 'status' });
    const o = (ten, e, goi_y) => el('label', { class: 'o' }, ten, e, goi_y && nho(goi_y));
    this.trong = el('p', {}, 'Chưa có thẻ nhóm nào. Vào thẻ 1. Nhóm bấm “+ Thêm thẻ nhóm”, rồi chuyển nhóm vào thẻ.');
    this.than = el('div', {},
      hangNut('Thẻ nhóm:', this.o_the, this.dem),
      el('fieldset', {}, el('legend', {}, 'Bước 1 · Soạn nội dung cho thẻ nhóm này'),
        el('div', { class: 'ba-cot' }, o('Via phụ trách', this.o_via, 'Tên để anh nhớ, VD: Via 1 (Chrome 1)'), o('Đăng lại sau (ngày)', this.o_ck, 'Nhóm vừa đăng nghỉ chừng này ngày'), o('Mỗi ngày (nhóm)', this.o_mn, 'Đủ số thì trang nhắc nghỉ')),
        this.ds_mau, hangNut(nut('+ Thêm mẫu', () => this.themMau()), nut('Lưu nội dung', async () => { await this.luu(); this.bao_luu.textContent = 'Đã lưu nội dung.'; }, 'chinh'), this.bao_luu = nho('Nhiều mẫu thì mỗi lần tới lượt nhóm nhận mẫu kế tiếp.'))),
      el('fieldset', {}, el('legend', {}, 'Bước 2 · Chép link sang trình duyệt đã đăng nhập via'),
        hangNut(nut('Chép link', () => this.chepLink(), 'chinh'), this.o_link), this.nhac, this.bao,
        el('p', { class: 'nho' }, 'Dán link vào thanh địa chỉ của trình duyệt kia. Bấm tên nhóm là nội dung được chép và nhóm mở ra; anh dán, chọn ảnh, đăng, rồi bấm “Đã đăng”.')),
      el('fieldset', {}, el('legend', {}, 'Bước 3 · Lấy kết quả về'), el('p', { class: 'nho' }, 'Ở trang đăng nhóm bấm “Chép kết quả”, rồi dán vào ô dưới. Dán lại nhiều lần cũng không bị ghi trùng.'), this.o_kq, this.bao_kq));
    this.e = el('div', { class: 'dang-nhom' }, this.trong, this.than);
  }
  get d() { return this.hn.d; }
  get t() { return tim(this.d.the_nhom, this.the); }
  ve() {
    const ds = this.d.the_nhom;
    if (!this.t) this.the = ds[0]?.id || '';
    this.trong.hidden = !!ds.length; this.than.hidden = !ds.length;
    if (!ds.length) return;
    this.o_the.replaceChildren(...ds.map(t => el('option', { value: t.id }, `${t.ten} (${this.hn.cacNhom(t.id).length} nhóm)`))); this.o_the.value = this.the;
    const c = dangCua(this.t);
    this.o_via.value = c.via; this.o_ck.value = c.chu_ky; this.o_mn.value = c.moi_ngay;
    if (this.dang_ve !== this.the) { this.o_link.value = ''; this.bao.textContent = ''; }
    this.dang_ve = this.the;
    if (!this.ds_mau.contains(document.activeElement)) this.veMau(c.mau);   // đang gõ dở thì không vẽ đè
    this.veDem();
  }
  veMau(mau) {
    this.ds_mau.replaceChildren(...mau.map((m, i) => el('div', { class: 'mau-dang' }, hangNut(el('b', {}, `Mẫu ${i + 1}`), day(), mau.length > 1 && nut('Xóa mẫu', () => this.xoaMau(i))),
      el('textarea', { rows: '5', 'aria-label': `Nội dung mẫu ${i + 1}`, placeholder: 'Nội dung bài đăng cho các nhóm trong thẻ này', onchange: () => this.luu() }, m))));
  }
  veDem() {
    const { ds, thieu, cam } = nhomDeDang(this.d, this.the), tu = congNgay(homNay(), 1 - dangCua(this.t).chu_ky), nghi = ds.filter(n => viecCuaNhom(this.d, n.id, 'dang_bai', tu).length).length;
    this.dem.textContent = `${ds.length} nhóm để đăng · ${ds.length - nghi} tới lượt · ${nghi} đang nghỉ` + (thieu ? ` · ${thieu} nhóm chưa có link` : '') + (cam ? ` · ${cam} nhóm cấm đăng bán, không đưa vào` : '');
    this.nhac.textContent = this.t.dang?.da_chep && this.t.dang.da_chep !== dauDangNhom(goiDangNhom(this.d, this.t)) ? 'Nội dung hoặc danh sách nhóm đã đổi. Bấm “Chép link” rồi mở lại ở trình duyệt via; nhóm đã đăng ở đó vẫn được nhớ.' : '';
  }
  mauDangGo() { return [...this.ds_mau.querySelectorAll('textarea')].map(e => e.value); }
  async luu(mau = this.mauDangGo()) {
    if (!this.t) return;
    const so = (o, mac, max) => Math.min(max, Math.max(1, docSo(o.value) || mac));
    this.t.dang = { ...this.t.dang, via: this.o_via.value.trim(), chu_ky: so(this.o_ck, 7, 60), moi_ngay: so(this.o_mn, 10, 50), mau };
    this.o_link.value = ''; this.bao.textContent = ''; this.bao_luu.textContent = 'Nhiều mẫu thì mỗi lần tới lượt nhóm nhận mẫu kế tiếp.';
    await luuHoiNhom(); this.veDem();
  }
  async themMau() { const m = [...this.mauDangGo(), '']; await this.luu(m); this.veMau(m); this.ds_mau.lastChild.querySelector('textarea').focus(); }
  async xoaMau(i) {
    const m = this.mauDangGo();
    if (m[i].trim() && !await hoiCo('Xóa mẫu', `Xóa mẫu ${i + 1}?\n“${m[i].slice(0, 120)}”`, 'Xóa')) return;
    m.splice(i, 1); await this.luu(m); this.veMau(m);
  }
  async chepLink() {
    await this.luu();
    const g = goiDangNhom(this.d, this.t);
    if (!g.mau.length) return baoTin('Chưa có nội dung', 'Soạn ít nhất một mẫu nội dung ở Bước 1 trước.');
    if (!g.n.length) return baoTin('Chưa có nhóm', 'Thẻ này chưa có nhóm nào đăng được (nhóm cần có link và không cấm đăng bán).');
    const link = await linkDangNhom(g);
    this.o_link.value = link;
    if (!await chep(link)) return;
    this.t.dang.da_chep = dauDangNhom(g);
    await luuHoiNhom(); this.veDem();
    this.bao.textContent = `Đã chép link của thẻ “${g.ten}” (${g.n.length} nhóm, ${g.mau.length} mẫu). Sang trình duyệt${g.via ? ` ${g.via}` : ' đã đăng nhập via'}, dán vào thanh địa chỉ rồi Enter.`;
  }
  async nhan() {
    const chu = this.o_kq.value;
    if (!chu.trim()) return;
    this.o_kq.value = '';
    try {
      const kq = nhanKetQuaDang(this.d, chu);
      await this.hn.luu();
      this.bao_kq.textContent = `Đã nhận: ${kq.moi} lượt đăng mới` + (kq.sua ? `, cập nhật ${kq.sua} lượt` : '') + (kq.khong_thay ? `, ${kq.khong_thay} lượt của nhóm không còn trong phần mềm` : '') + '.';
    } catch (e) { this.bao_kq.textContent = e.message; }
  }
}
