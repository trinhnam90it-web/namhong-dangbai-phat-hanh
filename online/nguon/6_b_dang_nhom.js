/* Hội nhóm › (một thẻ nhóm) › Đăng nhóm: nhiều via cùng lo một thẻ nhóm. Mỗi via có cài đặt, nhóm quản lý riêng (the_nhom[].dang.via, nhom[].via); một nhóm chỉ một via.
   Nội dung bài anh dán ngay ở trang dang-nhom.html, phần mềm không soạn (mau: chỉ còn để chuyển nội dung đã soạn ở bản cũ sang trang).
   Link chép ra: dang-nhom.html#via=<mã>&d=<danh sách nhóm>. Trang nhớ danh sách rồi tự rút còn #via=<mã>, dùng mãi được.
   Thư mục trao đổi NamHong_DangNhom nằm trong Thư mục phần mềm (thuMucPhanMem, chọn ở Cài đặt). Trang nối thư mục đó một lần (không bắt buộc) thì mỗi lần thêm, bớt nhóm phần mềm ghi noidung_<mã>.json vào đó, trang tự đọc;
   trang ghi lượt đăng vào ketqua_<mã>.json, phần mềm tự lấy về nhật ký rồi ghi da_nhan.json (đã nhận tới lượt nào) cho trang báo lại. Mỗi file chỉ một bên ghi nên không đè nhau.
   Chưa nối thì chép link dán lại, chép kết quả dán về, xem từng nhóm rồi lưu. Số người hỏi luôn do người dùng tự ghi.
   Link và kết quả chỉ có tên nhóm, link nhóm, luật nhóm, lượt đăng; KHÔNG chứa mã Facebook, khách hàng. Người dùng tự dán, tự đăng. */
const TM_DANG = LA_DEMO ? 'NamHong_DangNhom_demo' : 'NamHong_DangNhom';
/** Từ thư mục anh chọn làm Thư mục phần mềm: chọn đúng, hay chọn nhầm lên một cấp (DANG BAI thay cho HE_THONG) đều ra đúng chỗ các via đang gửi kết quả. */
async function timTmPhanMem(h) {
  const trong_no = x => x.getDirectoryHandle(TM_DANG).catch(() => null);
  if (await trong_no(h)) return h;
  const co = [];
  for await (const x of h.values()) {
    const tm = x.kind === 'directory' && await trong_no(x);
    if (!tm) continue;
    let luc = 0;
    for await (const f of tm.values()) if (/^ketqua_\w+\.json$/.test(f.name)) luc = Math.max(luc, (await f.getFile()).lastModified);
    if (luc) co.push({ x, luc });
  }
  return co.sort((a, b) => b.luc - a.luc)[0]?.x || h;
}
/** Chọn thư mục chỉ để file của phần mềm (NamHong_DangNhom, NamHong_CaiDat). Trả về thư mục, null nếu thôi. */
async function chonTmPhanMem() {
  let h = await chonThuMuc('nh-phan-mem');
  if (!h) return null;
  if ([TM_DANG, TM_CAI_DAT].includes(h.name)) { await baoTin('Chọn thư mục bên ngoài', `“${h.name}” là thư mục phần mềm tự tạo. Anh chọn thư mục đang chứa nó, ví dụ HE_THONG.`); return null; }
  try { h = await timTmPhanMem(h); } catch (e) { await baoTin('Không mở được thư mục', e.message || String(e)); return null; }
  await kv.ghi('tm_phan_mem', h);
  dispatchEvent(new Event('doi-tm-phan-mem'));
  return h;
}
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
/** tm: tên Thư mục gốc, để trang chỉ cho anh chọn đúng. */
async function linkVia(g, tm) {
  const b = new Uint8Array(await new Response(new Blob([JSON.stringify({ ...g, tm, luc: Date.now() })]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return `${trangDang()}#via=${g.the}&d=` + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** So lượt đăng chép về với nhật ký: { viec: [{ kieu: 'moi' | 'sua' | 'bo', l, n, cu, so, ghi_chu }], khong_thay }. Chưa ghi gì; lượt đã lưu y hệt thì bỏ qua nên dán lại không trùng. */
function soLuot(d, luot) {
  const theo = new Map(d.nhom.map(n => [maNhomTuLink(n.link), n])), kq = { viec: [], khong_thay: 0 };
  for (const l of luot) {
    if (!/^\w{6,20}$/.test(l?.id) || !docNgay(l.ngay)) continue;
    const cu = tim(d.nhat_ky, l.id), n = tim(d.nhom, cu?.nhom_id) || theo.get(l.s);
    if (l.x) { if (cu) kq.viec.push({ kieu: 'bo', l, n, cu, so: cu.so, ghi_chu: cu.ghi_chu }); continue; }
    const hoi = docSo(l.hoi), so = cu && hoi === (cu.hoi_goc ?? cu.so) ? cu.so : hoi, ghi_chu = `${typeof l.b === 'string' && l.b.trim() ? l.b.replace(/\s+/g, ' ').trim().slice(0, 80) : `Mẫu ${docSo(l.m)}`}${l.kq === 'cho' ? ' · chờ duyệt' : ''}`;
    if (cu) { if (cu.so !== so || cu.ghi_chu !== ghi_chu) kq.viec.push({ kieu: 'sua', l, n, cu, so, ghi_chu }); } else if (n || l.ten) kq.viec.push({ kieu: 'moi', l, n, so, ghi_chu }); else kq.khong_thay++;
  }
  return kq;
}
/** Ghi các việc đã xem vào nhật ký (giữ mãi). */
function ghiLuot(d, viec) {
  for (const { kieu, l, n, cu, so, ghi_chu } of viec) {
    if (kieu === 'bo') { d.nhat_ky = d.nhat_ky.filter(v => v !== cu); continue; }
    if (kieu === 'sua') { Object.assign(cu, { so, ghi_chu, hoi_goc: docSo(l.hoi) }); continue; }
    Object.assign(ghiViec(d, 'dang_bai', { nhom_id: n?.id || '', nick: String(l.via || '').slice(0, 60), so, ghi_chu }), { id: l.id, ngay: docNgay(l.ngay), luc: /^\d\d:\d\d$/.test(l.gio) ? l.gio : '', via_id: String(l.v || '').slice(0, 40), ten_nhom: n?.ten || String(l.ten).slice(0, 200), hoi_goc: docSo(l.hoi) });   // hoi_goc: số ghi ở trang của via, để biết trang có sửa thêm không; so là số anh chốt
    if (n?.trang_thai === 'chua_vao') { n.trang_thai = 'lam_quen'; n.ngay_vao = docNgay(l.ngay); }   // đã đăng được bài nghĩa là đã ở trong nhóm
  }
}
function docKetQua(chu) {
  let g = null;
  try { g = JSON.parse(/NHDN1\s+(\{[\s\S]*\})/.exec(chu)[1]); } catch (e) { /* báo bên dưới */ }
  if (!Array.isArray(g?.luot)) throw new Error('Không đọc được kết quả. Ở trang đăng nhóm bấm “Chép kết quả” rồi dán lại vào đây.');
  return g.luot;
}

class TheDangNhom {
  constructor(hoi_nhom) {
    this.hn = hoi_nhom; this.via = ''; this.chon = null;
    this.da_noi = new Map(); this.da_doc = {}; this.nhan = {};   // via đã nối thư mục; file kết quả đã lấy về
    const luu = () => this.luu();
    /* màn hình các via */
    this.ds_via = el('div', { class: 'luoi-the' }); this.chua_giao = nho();
    this.loc_ls = el('select', { 'aria-label': 'Lịch sử của via', onchange: () => this.veLichSu() }); this.dem_ls = nho(); this.bao_lay = nho();
    this.bang_ls = new Bang([['Ngày', 125], ['Via', 130], ['Nhóm', 300], ['Bài đăng', 230], ['Người hỏi', 90]]);
    this.o_kq = el('textarea', { rows: '2', 'aria-label': 'Dán kết quả', placeholder: 'Bấm vào đây rồi Ctrl+V', oninput: () => this.nhanDan() }); this.bao_kq = el('p', { class: 'nho', role: 'status' });
    this.trang_ds = el('div', {},
      hangNut(nut('+ Thêm via', () => this.themVia(), 'chinh'), this.chua_giao), el('p', { class: 'nho' }, 'Mỗi via có nhóm quản lý và link riêng. Bấm vào một via để cài đặt.'), this.ds_via,
      hangNut(this.bao_noi = nho(), this.nut_tm = nut('Chọn thư mục phần mềm…', chonTmPhanMem)),
      this.khung_kq = el('fieldset', {}, el('legend', {}, 'Nhận kết quả của via chưa nối thư mục'), el('p', { class: 'nho' }, 'Via đã nối thư mục thì kết quả tự về, không cần làm gì. Via chưa nối: ở trang của via bấm “Chép kết quả” rồi dán vào đây. Phần mềm hiện từng nhóm để anh xem, sửa số người hỏi rồi mới lưu.'), this.o_kq, this.bao_kq),
      el('fieldset', {}, el('legend', {}, 'Lịch sử đăng'), hangNut('Xem:', this.loc_ls, this.dem_ls), el('p', { class: 'nho' }, 'Bấm vào số ở cột Người hỏi để sửa. ', this.bao_lay), this.bang_ls.e));
    /* màn hình một via */
    this.ten_via = el('h2');
    this.o_ten = el('input', { maxlength: '60', onchange: luu }); this.o_ck = el('input', { type: 'number', min: '1', max: '60', onchange: luu }); this.o_mn = el('input', { type: 'number', min: '1', max: '50', onchange: luu });
    this.dem_nhom = nho(); this.ds_nhom = el('div', { class: 'ds-page', style: '--cot:2' });
    this.bao = el('p', { class: 'nho', role: 'status' });
    const o = (ten, e, goi_y) => el('label', { class: 'o' }, ten, e, goi_y && nho(goi_y));
    this.trang_via = el('div', { hidden: true },
      hangNut(nut('← Các via', () => this.roiVia()), this.ten_via, day(), nut('Xóa via', () => this.xoaVia())),
      el('fieldset', {}, el('legend', {}, '1 · Cài đặt của via'),
        el('div', { class: 'ba-cot' }, o('Tên via', this.o_ten, 'Tên để anh nhớ, VD: Via 1 (Chrome 1)'), o('Đăng lại sau (ngày)', this.o_ck, 'Nhóm vừa đăng nghỉ chừng này ngày'), o('Mỗi ngày (nhóm)', this.o_mn, 'Đủ số thì trang nhắc nghỉ'))),
      el('fieldset', {}, el('legend', {}, '2 · Nhóm via này quản lý'), hangNut(this.nut_sua = nut('Sửa nhóm', () => this.suaNhom(), 'chinh'), this.nut_luu = nut('Lưu', () => this.luuNhom(), 'chinh'), this.nut_huy = nut('Hủy', () => this.huyNhom()), this.nut_het = nut('Chọn hết nhóm chưa giao', () => this.giaoHet()), this.dem_nhom), this.bao_nhom = el('p', { class: 'nho', role: 'status' }), this.ds_nhom,
        el('p', { class: 'nho' }, 'Bấm Sửa nhóm để thêm, bớt; bấm Lưu thì trang của via mới cập nhật. Nhóm via khác đã nhận thì không hiện ở đây. Muốn chuyển nhóm sang via này thì bỏ tick ở via kia và lưu trước.')),
      el('fieldset', {}, el('legend', {}, '3 · Link của via'), hangNut(nut('Chép link', () => this.chepLink(), 'chinh')), this.bao,
        el('p', { class: 'nho' }, 'Dán link vào Chrome đã đăng nhập via là dùng được ngay, rồi lưu dấu trang để lần sau mở lại. Nội dung bài anh dán thẳng ở trang đó.'),
        this.noi_tm = el('p', { class: 'nho' })));
    this.bao_tm = nho('Phần mềm và trang của các via chưa trao đổi được vì Chrome cần hỏi lại quyền mở thư mục.');
    this.hang_tm = hangNut(this.bao_tm, nut('Cho phép thư mục', () => this.dongBo(true))); this.hang_tm.hidden = true;
    this.e = el('div', { class: 'dang-nhom' }, this.hang_tm, this.trang_ds, this.trang_via);
    addEventListener('doi-tm-phan-mem', () => { this.da_doc = {}; this.nhan = {}; this.da_noi = new Map(); this.dongBo(true).then(() => this.ve()); });
    const nghe = () => { if (!document.hidden) this.dongBo(false); };
    document.addEventListener('visibilitychange', nghe); setInterval(nghe, 10000);
  }
  get d() { return this.hn.d; }
  get t() { return tim(this.d.the_nhom, this.hn.loc_the); }
  get v() { return this.t && tim(cacVia(this.t), this.via); }
  moVia(id) { this.via = id; this.chon = null; if (id && !nhomCuaVia(this.d, this.t, this.v).length) this.chon = new Set(); this.bao_nhom.textContent = this.bao.textContent = this.bao_kq.textContent = ''; document.activeElement?.blur(); this.ve(); }

  /* ---------- hiện */
  ve() {
    if (!this.t) { this.via = ''; this.chon = null; return; }
    const v = this.v;
    this.trang_ds.hidden = !!v; this.trang_via.hidden = !v;
    if (!v) { this.via = ''; this.chon = null; this.veDs(); return; }
    for (const [o, x] of [[this.o_ten, v.ten], [this.o_ck, v.chu_ky], [this.o_mn, v.moi_ngay]]) if (o !== document.activeElement) o.value = x;
    thuMucPhanMem().then(g => { this.noi_tm.textContent = g ? `Thêm, bớt nhóm rồi bấm Lưu thì trang của via tự đổi theo, kết quả đăng cũng tự về phần mềm. Chỉ cần ở trang đó bấm “Nối thư mục” một lần, chọn “${g.name}”. Chưa nối thì chép link này dán lại, kết quả tự chép về.`
      : 'Muốn danh sách nhóm và kết quả tự qua lại thì chọn Thư mục phần mềm ở thẻ Cài đặt trước. Chưa có thì chép link này dán lại.'; });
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
      nho(`Hôm nay đã đăng ${s.hom}/${v.moi_ngay} · ${s.toi} tới lượt · ${s.nghi} đang nghỉ`), nho(s.luot ? `Tổng ${s.luot} lượt, ${s.hoi} người hỏi · gần nhất ${hienNgay(s.cuoi)}` : 'Chưa đăng lượt nào'), nho(this.da_noi.has(v.id) ? `✓ Đã nối, kết quả tự về${this.da_noi.get(v.id) ? ` · trang của via gửi lần cuối ${this.da_noi.get(v.id)}` : ''}` : 'Chưa nối: mở trang của via này, bấm “Nối thư mục” hoặc “Cho phép thư mục”')); }));
    this.khung_kq.hidden = ds.length > 0 && ds.every(v => this.da_noi.has(v.id) || !nhomCuaVia(this.d, this.t, v).length);
    this.veTm();
    if (!ds.length) this.ds_via.append(el('p', {}, 'Chưa có via nào. Bấm “+ Thêm via” để bắt đầu.'));
    this.veLichSu();
  }
  /** Đang trao đổi với các via qua thư mục nào. Nút chọn chỉ hiện khi chưa chọn, chọn rồi thì đổi ở Cài đặt. */
  async veTm() {
    const h = await thuMucPhanMem(), rieng = !!await kv.doc('tm_phan_mem'), via = this.d.the_nhom.flatMap(cacVia), so = via.filter(v => this.da_noi.has(v.id)).length;
    this.nut_tm.hidden = rieng || !CO_THU_MUC;
    this.bao_noi.textContent = (h ? `Trao đổi với các via qua thư mục “${h.name}”. ` : 'Chọn thư mục phần mềm một lần để danh sách nhóm và kết quả đăng tự qua lại với các via. ')
      + (!h || !via.length ? '' : so ? `${so}/${via.length} via đang gửi kết quả vào đây.` : `Chưa thấy via nào gửi kết quả vào đây. Nếu các via nối thư mục khác thì ${rieng ? 'vào Cài đặt đổi Thư mục phần mềm' : 'bấm nút bên cạnh'}, chọn đúng thư mục đó.`);
  }
  veLichSu() {
    const ds = cacVia(this.t), trong = this.trongThe, cu = this.loc_ls.value, ten = x => tim(ds, x.via_id)?.ten || x.nick || '';
    const het = this.d.nhat_ky.filter(x => x.loai === 'dang_bai' && (trong.has(x.nhom_id) || tim(ds, x.via_id))), cac = [...new Set([...ds.map(v => v.ten), ...het.map(ten)])].filter(Boolean);
    this.loc_ls.replaceChildren(el('option', { value: '' }, 'Tất cả via'), ...cac.map(x => el('option', { value: x }, x))); this.loc_ls.value = cac.includes(cu) ? cu : '';
    const loc = het.filter(x => !this.loc_ls.value || ten(x) === this.loc_ls.value).sort((a, b) => a.ngay + a.luc < b.ngay + b.luc ? 1 : -1);
    this.dem_ls.textContent = `${loc.length} lượt · ${tong(loc, x => x.so)} người hỏi` + (loc.length > 500 ? ' · bảng hiện 500 lượt mới nhất' : '');
    this.bang_ls.ve(loc.slice(0, 500).map(x => { const n = tim(this.d.nhom, x.nhom_id); return { id: x.id, o: [`${hienNgay(x.ngay)} ${x.luc}`, ten(x), n ? this.hn.oTen(n) : x.ten_nhom || '(nhóm đã xóa)', x.ghi_chu, { chu: String(x.so || 0), bam: () => this.suaHoi(x) }] }; }));
  }
  async suaHoi(x) {
    const y = await hoiChu('Số người hỏi', `${x.ten_nhom || tim(this.d.nhom, x.nhom_id)?.ten || 'Nhóm'}, đăng ngày ${hienNgay(x.ngay)}:`, String(x.so || 0));
    if (y === null || !/^\s*\d+\s*$/.test(y)) return;
    x.hoi_goc ??= x.so || 0; x.so = docSo(y);   // giữ số này tới khi anh sửa lại ở trang của via
    await this.hn.luu();
  }
  /** Bình thường chỉ xem. Bấm Sửa mới tick được (this.chon là bản đang sửa), bấm Lưu mới ghi và cập nhật sang trang của via. */
  veNhom() {
    const ds = cacVia(this.t), chon = this.chon, trong = this.d.nhom.filter(n => n.the === this.t.id), cua = n => n.via === this.via;
    const hien = trong.filter(n => cua(n) || chon && !tim(ds, n.via)).sort((a, b) => cua(b) - cua(a) || (b.thanh_vien || 0) - (a.thanh_vien || 0));
    this.nut_sua.hidden = !!chon; this.nut_luu.hidden = this.nut_huy.hidden = this.nut_het.hidden = !chon;
    this.ds_nhom.replaceChildren(...hien.map(n => el('label', {},
      el('input', { type: 'checkbox', checked: chon ? chon.has(n.id) : true, disabled: !chon, onchange: e => { e.target.checked ? this.chon.add(n.id) : this.chon.delete(n.id); this.veDem(); } }),
      el('span', {}, n.ten, ' ', nho([n.thanh_vien && hienSo(n.thanh_vien), !maNhomTuLink(n.link) && 'chưa có link', n.cho_dang_ban === 'khong' && 'cấm đăng bán'].filter(Boolean).join(' · '))))));
    if (!hien.length) this.ds_nhom.append(nho(!trong.length ? 'Thẻ này chưa có nhóm nào.' : chon ? 'Nhóm trong thẻ đã giao hết cho các via khác.' : 'Via này chưa có nhóm. Bấm “Sửa nhóm” để chọn.'));
  }
  /** Số nhóm đang tick thêm, bỏ bớt mà chưa lưu. */
  get chuaLuu() {
    if (!this.chon) return { them: 0, bot: 0 };
    const cu = new Set(nhomCuaVia(this.d, this.t, this.v).map(n => n.id));
    return { them: [...this.chon].filter(x => !cu.has(x)).length, bot: [...cu].filter(x => !this.chon.has(x)).length };
  }
  suaNhom() { this.chon = new Set(nhomCuaVia(this.d, this.t, this.v).map(n => n.id)); this.bao_nhom.textContent = ''; this.veNhom(); this.veDem(); }
  huyNhom() { this.chon = null; this.veNhom(); this.veDem(); }
  async luuNhom() {
    const ds = cacVia(this.t), { them, bot } = this.chuaLuu;
    for (const n of this.d.nhom) if (n.the === this.t.id && (n.via === this.via || !tim(ds, n.via))) n.via = this.chon.has(n.id) ? this.via : '';
    this.chon = null;
    await this.luu(); this.veNhom();
    this.bao_nhom.textContent = them || bot ? `Đã lưu: ${[them && `thêm ${them} nhóm`, bot && `bớt ${bot} nhóm`].filter(Boolean).join(', ')}.` : 'Không có gì thay đổi.';
  }
  /** Rời màn hình khi còn tick chưa lưu: hỏi. Trả về false nếu anh muốn ở lại. */
  async roiVia() {
    const { them, bot } = this.chuaLuu;
    if (them || bot) {
      const y = await hop('Chưa lưu nhóm đã chọn', [el('p', {}, `Anh đang sửa nhóm của ${this.v.ten} mà chưa bấm Lưu.`)], [['Lưu', 'luu', 'chinh'], ['Bỏ thay đổi', 'bo'], ['Ở lại', null]]);
      if (!y) return false;
      if (y === 'luu') await this.luuNhom();
    }
    this.moVia(''); return true;
  }
  veDem() {
    const s = this.soLieu(this.v);
    const ds = cacVia(this.t), khac = this.d.nhom.filter(n => n.the === this.t.id && n.via !== this.via && tim(ds, n.via)).length;
    const { them, bot } = this.chuaLuu;
    this.ten_via.textContent = this.v.ten;
    this.dem_nhom.textContent = `Đang quản lý ${s.nhom} nhóm` + (khac ? ` · ${khac} nhóm via khác đã nhận` : '') + (s.nhom > s.dang ? `, ${s.nhom - s.dang} nhóm không đưa vào link vì chưa có link hoặc cấm đăng bán` : '') + (them || bot ? ` · chưa lưu: ${[them && `thêm ${them}`, bot && `bớt ${bot}`].filter(Boolean).join(', ')}` : '');
  }

  /* ---------- sửa */
  async luu() {
    const v = this.v;
    if (!v) return;
    const so = (o, mac, max) => Math.min(max, Math.max(1, docSo(o.value) || mac)), ten = this.o_ten.value.replace(/\s+/g, ' ').trim();
    Object.assign(v, { ten: ten || v.ten, chu_ky: so(this.o_ck, 7, 60), moi_ngay: so(this.o_mn, 10, 50) });
    await luuHoiNhom(); this.veDem();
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
    for (const n of this.d.nhom) if (n.via === v.id) n.via = '';
    await this.gui(false);   // trang của via này nhận danh sách trống, không đăng chồng lên via khác
    t.dang.via = cacVia(t).filter(x => x !== v);
    await luuHoiNhom(); this.moVia('');
  }
  giaoHet() {
    const ds = cacVia(this.t);
    for (const n of this.d.nhom) if (n.the === this.t.id && !tim(ds, n.via)) this.chon.add(n.id);
    this.veNhom(); this.veDem();
  }

  /* ---------- link, kết quả */
  async chepLink() {
    const { them, bot } = this.chuaLuu;
    if (them || bot) return baoTin('Chưa lưu nhóm', 'Anh đang sửa nhóm mà chưa lưu. Bấm Lưu ở mục 2 rồi chép link.');
    await this.luu();
    const g = goiVia(this.d, this.t, this.v), goc = await thuMucPhanMem();
    if (!g.n.length) return baoTin('Chưa có nhóm', 'Via này chưa có nhóm nào đăng được. Tick nhóm ở mục 2 (nhóm cần có link và không cấm đăng bán).');
    if (goc) await this.gui(true);
    if (await chep(await linkVia(g, goc?.name || ''))) this.bao.textContent = `Đã chép link của ${g.via} (${g.n.length} nhóm). Sang Chrome của via, dán vào thanh địa chỉ rồi Enter.`;
  }
  /** Ghi danh sách nhóm của các via vào thư mục chung cho trang đọc. hoi = true khi anh vừa bấm: được phép hiện hộp xin quyền. Các lần gọi xếp hàng để không ghi chồng. */
  gui(hoi) { return this.dang_gui = (this.dang_gui || Promise.resolve()).then(() => this.lamGui(hoi)).catch(e => { console.warn('chưa ghi được danh sách nhóm cho via', e); this.hang_tm.hidden = false; }); }
  async lamGui(hoi) {
    const goc = await thuMucPhanMem(), can = this.d.the_nhom.flatMap(t => cacVia(t).map(v => [v.id, JSON.stringify({ ...goiVia(this.d, t, v), tm: goc?.name || '' })]));
    if (!goc || !can.length) return;
    if (goc.queryPermission && await goc.queryPermission({ mode: 'readwrite' }) !== 'granted' && !(hoi && await xinQuyen(goc))) { this.hang_tm.hidden = false; return; }
    const tm = await goc.getDirectoryHandle(TM_DANG, { create: true });
    for (const [id, chu] of can) {
      const ten = `noidung_${id}.json`; let cu = null;
      try { cu = JSON.parse(await (await (await tm.getFileHandle(ten)).getFile()).text()); } catch (e) { /* chưa có file */ }
      const { luc, ...con } = cu || {};
      if (JSON.stringify(con) !== chu) await ghiFile(tm, ten, JSON.stringify({ ...JSON.parse(chu), luc: Date.now() }));
    }
    this.hang_tm.hidden = true;
  }
  /** Tự lấy lượt đăng các via đã ghi. Chỉ đọc file mới đổi; mỗi lượt có mã riêng nên không ghi trùng. */
  layKetQua(hoi) { return this.dang_gui = (this.dang_gui || Promise.resolve()).then(() => this.lamLay(hoi)).catch(e => console.warn('chưa lấy được kết quả đăng nhóm', e)); }
  async lamLay(hoi) {
    const goc = await thuMucPhanMem(), dl = this.d;
    if (!goc || !dl.the_nhom.some(t => cacVia(t).length)) return;
    if (goc.queryPermission && await goc.queryPermission({ mode: 'readwrite' }) !== 'granted' && !(hoi && await xinQuyen(goc))) { this.hang_tm.hidden = false; return; }
    const tm = await goc.getDirectoryHandle(TM_DANG, { create: true }), nhan = {}, noi = new Map(), luot = [], doc = {}, hong = [];
    if (this.dl_cu !== dl) { this.dl_cu = dl; this.da_doc = {}; this.nhan = {}; }   // vừa nạp dữ liệu khác: đọc lại hết
    for await (const h of tm.values()) {
      const m = h.kind === 'file' && /^ketqua_(\w+)( \(\d+\))?\.json$/.exec(h.name);
      if (!m) continue;
      try {
        const f = await h.getFile(), dau = f.size + ':' + f.lastModified;
        noi.set(m[1], hienGio(f.lastModified / 1000));
        if (this.da_doc[h.name] === dau) continue;
        const ds = JSON.parse(await f.text()).luot;
        luot.push(...ds); doc[h.name] = dau; nhan[m[1]] = Math.max(nhan[m[1]] || 0, ...ds.map(l => +l?.t || 0));
      } catch (e) { noi.set(m[1], noi.get(m[1]) || ''); hong.push(h.name); console.info('đọc lại sau', h.name, e); }   // Drive chưa chép xong
    }
    this.hang_tm.hidden = true;
    const doi_noi = noi.size !== this.da_noi.size || [...noi].some(([k, luc]) => this.da_noi.get(k) !== luc); this.da_noi = noi;
    this.bao_lay.textContent = `Kiểm tra kết quả các via lần cuối lúc ${bayGioChu().slice(11)}.` + (hong.length ? ` ${hong.length} file Drive chưa chép xong, phần mềm tự đọc lại.` : '');
    if (dl !== this.d) return;
    const { viec } = soLuot(dl, luot);
    if (viec.length) { ghiLuot(dl, viec); await this.hn.luu(); } else if (doi_noi) this.ve();
    Object.assign(this.da_doc, doc);
    if (Object.entries(nhan).some(([k, t]) => this.nhan[k] !== t)) { Object.assign(this.nhan, nhan); await ghiFile(tm, 'da_nhan.json', JSON.stringify(this.nhan)); }   // cho trang của via biết phần mềm đã nhận tới đâu
  }
  dongBo(hoi) { const y = this.layKetQua(hoi); return hoi ? y.then(() => this.gui(true)) : y; }
  async nhanDan() {
    const chu = this.o_kq.value;
    if (!chu.trim()) return;
    this.o_kq.value = '';
    let luot;
    try { luot = docKetQua(chu); } catch (e) { this.bao_kq.textContent = e.message; return; }
    const { viec, khong_thay } = soLuot(this.d, luot), thieu = khong_thay ? ` ${khong_thay} lượt của nhóm không còn trong phần mềm, không nhận.` : '';
    if (!viec.length) { this.bao_kq.textContent = 'Không có gì mới, các lượt này đã lưu rồi.' + thieu; return; }
    if (!await this.xemKetQua(viec, thieu)) { this.bao_kq.textContent = 'Chưa lưu. Dán lại khi nào cần.'; return; }
    ghiLuot(this.d, viec);
    await this.hn.luu();
    this.bao_kq.textContent = `Đã lưu ${viec.length} lượt.` + thieu;
  }
  /** Bảng xem từng lượt, sửa số người hỏi trước khi lưu. */
  async xemKetQua(viec, thieu) {
    viec.sort((a, b) => a.l.ngay + (a.l.gio || '') < b.l.ngay + (b.l.gio || '') ? 1 : -1);
    const than = el('table', { class: 'xem-kq' }, el('thead', {}, el('tr', {}, ['Ngày', 'Nhóm', 'Bài đăng', 'Người hỏi'].map(x => el('th', {}, x)))), el('tbody', {}, viec.map(v => el('tr', {},
      el('td', {}, hienNgay(v.l.ngay).slice(0, 5)), el('td', {}, v.n?.ten || v.cu?.ten_nhom || v.l.ten || '', !v.n && nho(' · nhóm đã xóa khỏi phần mềm'), v.kieu !== 'moi' && nho(v.kieu === 'bo' ? ' · bỏ ghi, sẽ xóa khỏi lịch sử' : ' · cập nhật lượt đã lưu')), el('td', {}, v.ghi_chu),
      el('td', {}, v.kieu === 'bo' ? '' : el('input', { type: 'number', min: '0', value: String(v.so), 'aria-label': `Người hỏi ở ${v.n?.ten || v.l.ten || ''}`, oninput: e => { v.so = Math.max(0, docSo(e.target.value)); } }))))));
    const via = [...new Set(viec.map(v => String(v.l.via || '')))].filter(Boolean).join(', ');
    return hop(`Kết quả ${via || 'của via'}: ${viec.length} lượt`, [el('p', { class: 'nho' }, 'Xem từng nhóm, sửa số người hỏi cho đúng rồi bấm Lưu. Số người hỏi được cộng vào Điểm của nhóm.' + thieu), than], [['Lưu', true, 'chinh'], ['Hủy', null]], 900);
  }
}
