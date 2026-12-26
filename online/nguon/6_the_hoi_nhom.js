/* Thẻ "Hội nhóm" – giao diện, chuyển từ giao_dien_hoi_nhom.py 2.2.1. */
const CHUA_CO_THE = 'Chưa có thẻ nhóm', THE_MOI = '+ Thẻ nhóm mới…';

class TheHoiNhom {
  constructor() {
    this.kq_ai = null; this.da_san = new Set(); this.sap = [];
    this.dong_hom_nay = el('div', { class: 'xuong-dong' });
    this.tim_nhom = new TheTimNhom(this);
    this.dang_nhom = new TheDangNhom(this);
    this.tab = theTab([['1. Nhóm', this.theNhom()], ['2. Tìm nhóm FB', this.tim_nhom.e], ['3. Săn nhu cầu', this.theSan()], ['4. Khách', this.theKhach()],
      ['5. Đối tác', this.theDoiTac()], ['6. Báo cáo', this.theBaoCao(), () => this.veBaoCao()]], 'phu');
    this.e = el('section', {}, el('fieldset', { class: 'hom-nay' }, el('legend', {}, 'Việc hôm nay'), this.dong_hom_nay, hangNut(nut('Làm mới', () => this.lamMoi()), nut('⚙ Cài đặt', () => this.caiDat()))), this.tab.e);
  }
  get d() { return DEM.hoi_nhom; }
  async luu() { await luuHoiNhom(); this.lamMoi(); }
  lamMoi() { this.veHomNay(); this.veNhom(); this.tim_nhom.ve(); this.dang_nhom.ve(); this.veKhach(); this.veDoiTac(); this.veSan(); }
  get nick() { return this.d.cai_dat.nick || []; }
  get gioiHan() { return this.d.cai_dat.gioi_han_nhan_tin ?? 5; }
  veHomNay() {
    const v = viecHomNay(this.d), tin = this.nick.map(n => `${n} ${demNhanTin(this.d, n)}/${this.gioiHan}`).join(', ') || 'chưa đặt nick';
    let s = `Nhóm cần làm: ${v.nhom_can_lam}   ·   Khách cần nhắn lại: ${v.khach_nhan_lai}   ·   Đối tác cần liên hệ: ${v.doi_tac_nhan_lai}   ·   Săn hôm nay: ${v.san_hom_nay} bài   ·   Tin nhắn: ${tin}`;
    if (v.nhom_cham_diem) s += `\n${v.nhom_cham_diem} nhóm đã đủ ngày làm quen → vào thẻ "1. Nhóm" bấm "Chấm điểm giữ / xóa".`;
    else if (!this.d.nhom.length) s += '\nBắt đầu: vào thẻ "2. Tìm nhóm FB" lấy nhóm, chọn thẻ nhóm rồi bấm Lưu.';
    this.dong_hom_nay.textContent = s;
  }
  async lay(bang, ds, ten) {
    const x = bang.id && tim(ds, bang.id);
    if (!x) await baoTin('Chọn trước', `Bấm chọn ${ten} trong bảng trước.`);
    return x;
  }

  /* ================= 1. NHÓM */
  theNhom() {
    this.hien_chua_vao = el('input', { type: 'checkbox', checked: true, onchange: () => this.veNhom() });
    this.dem_tick = nho();
    this.bang_nhom = new Bang([['Tên nhóm', 185], ['Thẻ nhóm', 110], ['Thành viên', 85], ['Đăng bán', 112], ['Trạng thái', 112], ['Khách', 55], ['Chốt', 50], ['Điểm', 50], ['Việc hôm nay', 330]],
      { bam_dup: () => this.suaNhom(), chon: () => this.veChiTietNhom(), khi_tick: () => { this.dem_tick.textContent = this.bang_nhom.tick.size ? `Đã tick ${this.bang_nhom.tick.size} nhóm` : ''; } });
    this.chi_tiet = el('p', { class: 'nho xuong-dong' });
    this.loc_the = null;
    this.ds_the = el('div', { class: 'luoi-the' });
    this.ten_the = el('h2');
    this.trang_ds = el('div', {},
      hangNut(nut('+ Thêm thẻ nhóm', () => this.taoThe(), 'chinh'), nut('Sửa thẻ nhóm…', () => this.suaThe()), nut('Xóa thẻ nhóm…', () => this.xoaThe()),
        day(), nut('Chấm điểm giữ / xóa', () => this.chamDiem())),
      el('p', { class: 'nho' }, 'Bấm vào một thẻ nhóm để xem chi tiết các nhóm bên trong. Lấy thêm nhóm ở thẻ 2. Tìm nhóm FB.'), this.ds_the);
    this.trang_ct = el('div', { hidden: true },
      hangNut(nut('← Các thẻ nhóm', async () => { if (!this.dang_nhom.v || await this.dang_nhom.roiVia()) this.moThe(null); }), this.ten_the), (this.tab_the = theTab([['Danh sách nhóm', this.danh_sach = el('div')], ['Đăng nhóm', this.dang_nhom.e, () => { if (this.loc_the) { this.dang_nhom.ve(); this.dang_nhom.dongBo(false); } }]], 'trong')).e);
    this.danh_sach.append(
      el('p', { class: 'nho' }, 'Lịch làm quen 7 ngày: ngày 1–3 chỉ bình luận giúp · ngày 4–5 đăng 1 bài giá trị (cuối bài: ai cần mẫu inbox) · ngày 6 trả lời, nhắn người hỏi · ngày 7 chấm điểm, giữ 3–5 nhóm ra khách nhiều nhất.'),
      this.nut_ct = hangNut(), this.nut_lam = hangNut('Đã làm:', nut('✓ Bình luận', () => this.ghiViecNhom('binh_luan')), nut('✓ Đăng bài', () => this.ghiViecNhom('dang_bai')), nut('Ghi tương tác bài', () => this.ghiTuongTac()), cach(),
        nut('Đã vào nhóm', () => this.daVaoNhom()), nut('Giữ', () => this.datTrangThai('giu')), day(), nut('Tìm trong nhóm…', () => this.timTrongNhom())),
      this.bang_nhom.e, this.chi_tiet);
    return el('div', {}, this.trang_ds, this.trang_ct);
  }
  /** Nhóm để làm từng việc: nhóm duy nhất đang tick, không thì nhóm đang bấm chọn. */
  async layNhom() {
    const tick = [...this.bang_nhom.tick];
    if (tick.length > 1) { await baoTin('Chọn một nhóm', `Việc này làm từng nhóm, anh đang tick ${tick.length} nhóm. Bỏ bớt, chỉ để lại một.`); return undefined; }
    return tim(this.d.nhom, tick[0]) || this.lay(this.bang_nhom, this.d.nhom, 'một nhóm');
  }
  async formNhom(n) {
    const kq = await hopForm(n ? 'Sửa nhóm' : 'Thêm nhóm', [
      { khoa: 'ten', nhan: 'Tên nhóm', bat_buoc: true },
      { khoa: 'link', nhan: 'Link nhóm', goi_y: 'Dán link dạng facebook.com/groups/… để bấm Mở / Tìm trong nhóm.' },
      { khoa: 'thanh_vien', nhan: 'Số thành viên', kieu: 'so' },
      { khoa: 'ten_the', nhan: 'Thẻ nhóm', kieu: 'chon', lua_chon: [CHUA_CO_THE, ...this.d.the_nhom.map(t => t.ten), ...(n?.the === DA_XOA ? [tenThe(this.d, DA_XOA)] : [])] },
      { khoa: 'chu_de', nhan: 'Chủ đề / khách trong nhóm', goi_y: 'VD: đại lý xe máy, chủ shop, agency sự kiện…' },
      { khoa: 'cho_dang_ban', nhan: 'Đăng bán', kieu: 'chon', lua_chon: cacTen(CHO_DANG_BAN) },
      { khoa: 'luat', nhan: 'Luật nhóm', kieu: 'dai', goi_y: 'VD: chỉ đăng bán thứ 7, cấm để SĐT…' },
      { khoa: 'admin', nhan: 'Admin' },
      { khoa: 'ngay_vao', nhan: 'Ngày vào nhóm', kieu: 'ngay', goi_y: 'dd/mm/yyyy – bỏ trống là hôm nay.' },
      ...(n?.the === DA_XOA ? [] : [{ khoa: 'trang_thai', nhan: 'Trạng thái', kieu: 'chon', lua_chon: cacTen(TRANG_THAI_NHOM.filter(x => x[0] !== 'bo')) }]),
      { khoa: 'mo_ta', nhan: 'Mô tả nhóm', kieu: 'dai', cao: 2 }, { khoa: 'ghi_chu', nhan: 'Ghi chú', kieu: 'dai', cao: 2 },
    ], { ...n, ten_the: tenThe(this.d, n ? n.the : this.loc_the) || CHUA_CO_THE, cho_dang_ban: tenCua(CHO_DANG_BAN, n?.cho_dang_ban || 'chua_ro'), trang_thai: tenCua(TRANG_THAI_NHOM, n?.trang_thai || 'lam_quen') });
    if (kq) Object.assign(kq, { the: this.d.the_nhom.find(t => t.ten === kq.ten_the)?.id || (n?.the === DA_XOA && kq.ten_the === tenThe(this.d, DA_XOA) ? DA_XOA : ''), cho_dang_ban: maCua(CHO_DANG_BAN, kq.cho_dang_ban), ...(kq.trang_thai && { trang_thai: maCua(TRANG_THAI_NHOM, kq.trang_thai) }), thanh_vien: docSo(kq.thanh_vien), ngay_vao: docNgay(kq.ngay_vao) || homNay() });
    return kq;
  }
  async themNhom() { const kq = await this.formNhom(null); if (kq) { this.bang_nhom.id = themNhom(this.d, kq).id; await this.luu(); } }
  async suaNhom(nhom) { const n = nhom || await this.layNhom(), kq = n && await this.formNhom(n); if (kq) { const { the, ...con } = kq; layTruong(n, con); ganThe(n, the); await this.luu(); } }
  /** Các nhóm đã tick; chưa tick thì nhóm đang bấm chọn. */
  async layCacNhom() {
    const ds = this.d.nhom.filter(n => this.bang_nhom.tick.has(n.id));
    if (ds.length) return ds;
    const n = tim(this.d.nhom, this.bang_nhom.id);
    if (!n) await baoTin('Chọn trước', 'Tick một hoặc nhiều nhóm trong bảng trước.');
    return n ? [n] : null;
  }
  keTen(ds) { return ds.slice(0, 8).map(n => `• ${n.ten}`).join('\n') + (ds.length > 8 ? `\n… và ${ds.length - 8} nhóm nữa` : ''); }
  /** Cất vào ô “Đã xóa”, không mất dữ liệu. */
  async xoaNhom() {
    const ds = await this.layCacNhom();
    if (!ds || !await hoiCo('Xóa nhóm', `Chuyển ${ds.length} nhóm sang ô “Đã xóa”?\n${this.keTen(ds)}\n\nNhóm bỏ thẻ đang gắn và không còn trong việc hôm nay. Số liệu, ghi chú, khách vẫn giữ; chuyển sang thẻ nhóm khác là dùng tiếp.`, 'Xóa')) return;
    for (const n of ds) ganThe(n, DA_XOA);
    await this.xongNhieu();
  }
  async xoaHan() {
    const ds = await this.layCacNhom();
    if (!ds || !await hoiCo('Xóa hẳn', `Xóa hẳn ${ds.length} nhóm khỏi phần mềm? Không lấy lại được.\n${this.keTen(ds)}\n\nKhách từ các nhóm này vẫn giữ lại.`, 'Xóa hẳn')) return;
    for (const n of ds) xoaNhom(this.d, n.id);
    await this.xongNhieu();
  }
  async xongNhieu() { this.bang_nhom.tick.clear(); await this.luu(); }
  /* ---------- thẻ phân loại nhóm */
  /** Hỏi tên rồi tạo thẻ. Trả về mã thẻ, hoặc null nếu hủy. */
  async taoThe() {
    const ten = await hoiChu('Thêm thẻ nhóm', 'Tên thẻ nhóm (VD: Cửa hàng xe, Quà tặng doanh nghiệp):');
    const t = ten === null ? null : themThe(this.d, ten);
    if (t) await this.luu();
    return t?.id || null;
  }
  /** Ô chọn một thẻ nhóm đã tạo; chưa có thẻ nào thì báo và trả về null. */
  async oChonTheCoSan(khi_doi) {
    if (!this.d.the_nhom.length) { await baoTin('Chưa có thẻ nhóm', 'Bấm “+ Thêm thẻ nhóm” để tạo trước.'); return null; }
    return el('select', { 'aria-label': 'Thẻ nhóm', autofocus: true, onchange: khi_doi }, this.d.the_nhom.map(t => el('option', { value: t.id }, `${t.ten} (${this.cacNhom(t.id).length} nhóm)`)));
  }
  async suaThe() {
    const ten = el('input', { 'aria-label': 'Tên mới', maxlength: '60' }), dien = () => { ten.value = tim(this.d.the_nhom, o.value).ten; }, o = await this.oChonTheCoSan(dien);
    if (!o) return;
    dien();
    if (!await hop('Sửa thẻ nhóm', [el('label', { class: 'o' }, 'Thẻ nhóm cần sửa', o), el('p', {}), el('label', { class: 'o' }, 'Tên mới', ten)], [['Lưu', true, 'chinh'], ['Hủy', null]])) return;
    const t = tim(this.d.the_nhom, o.value), moi = ten.value.replace(/\s+/g, ' ').trim();
    if (!moi || moi === t.ten) return;
    if (this.d.the_nhom.some(x => x !== t && x.ten.toLowerCase() === moi.toLowerCase())) return baoTin('Trùng tên', `Đã có thẻ nhóm “${moi}”.`);
    t.ten = moi;
    await this.luu();
  }
  async xoaThe() {
    const o = await this.oChonTheCoSan();
    if (!o || !await hop('Xóa thẻ nhóm', [el('label', { class: 'o' }, 'Thẻ nhóm cần xóa', o), doanChu(`Chỉ xóa thẻ. Các nhóm bên trong vẫn còn, chuyển về “${CHUA_CO_THE}”. Các via ở Đăng nhóm của thẻ này sẽ mất, lịch sử đăng vẫn giữ.`)], [['Xóa thẻ nhóm', true, 'chinh'], ['Hủy', null]])) return;
    xoaThe(this.d, o.value);
    await this.luu();
  }
  async doiThe() {
    const ds = await this.layCacNhom();
    if (!ds) return;
    const the_cu = new Set(ds.map(n => n.the)), cu = the_cu.size === 1 && !the_cu.has(DA_XOA) ? tenThe(this.d, ds[0].the) : '';
    const o = el('select', { 'aria-label': 'Thẻ nhóm', autofocus: true }, [...this.d.the_nhom.map(t => t.ten), CHUA_CO_THE, THE_MOI].map(t => el('option', { value: t }, t)));
    o.value = this.d.the_nhom.find(t => t.ten !== cu)?.ten || THE_MOI;   // đang ở thẻ nào thì gợi ý thẻ khác
    if (!await hop('Chuyển thẻ nhóm', [doanChu(`Chuyển ${ds.length} nhóm:\n${this.keTen(ds)}\n\nSang thẻ nhóm:`), o], [['Chuyển', true, 'chinh'], ['Hủy', null]])) return;
    const ma = o.value === THE_MOI ? await this.taoThe() : this.d.the_nhom.find(t => t.ten === o.value)?.id || '';
    if (ma === null) return;
    for (const n of ds) ganThe(n, ma);
    await this.xongNhieu();
  }
  /** ma: null = danh sách thẻ nhóm; '' = tất cả nhóm; CHUA_CO_THE; DA_XOA; hoặc mã thẻ nhóm. */
  moThe(ma) { this.loc_the = ma; this.dang_nhom.via = ''; this.tab_the.dau(); this.bang_nhom.id = null; this.bang_nhom.tick.clear(); this.veNhom(); }
  cacNhom(ma) { return this.d.nhom.filter(n => !ma ? n.the !== DA_XOA : ma === CHUA_CO_THE ? !n.the : n.the === ma); }
  /** Ô một thẻ nhóm ở màn hình đầu. */
  oThe(ma, ten) {
    const ds = this.cacNhom(ma), sl = ds.map(n => soLieuNhom(this.d, n)), can = ds.filter(n => !['bo', 'chua_vao'].includes(n.trang_thai) && !viecHomNayNhom(this.d, n).includes('✓')).length;
    return el('button', { type: 'button', class: 'o-the', onclick: () => this.moThe(ma) }, el('b', {}, ten), el('span', { class: 'so' }, `${ds.length} nhóm`),
      nho(ma === DA_XOA ? 'Nhóm chưa hiệu quả, vẫn giữ trong phần mềm. Chuyển sang thẻ nhóm khác là dùng tiếp.' : TRANG_THAI_NHOM.map(([k, t]) => [t, ds.filter(n => n.trang_thai === k).length]).filter(x => x[1]).map(([t, so]) => `${t}: ${so}`).join(' · ') || 'Chưa có nhóm nào'),
      ds.length && ma !== DA_XOA ? nho(`Khách: ${tong(sl, s => s.khach)} · Chốt: ${tong(sl, s => s.chot)}` + (can ? ` · Cần làm hôm nay: ${can}` : '')) : null);
  }
  veThe() {
    const t = tim(this.d.the_nhom, this.loc_the);
    const da_xoa = this.loc_the === DA_XOA;
    if (this.loc_the && this.loc_the !== CHUA_CO_THE && !da_xoa && !t) this.loc_the = null;
    this.trang_ds.hidden = this.loc_the !== null; this.trang_ct.hidden = this.loc_the === null;
    this.ds_the.replaceChildren(...this.d.the_nhom.map(t => this.oThe(t.id, t.ten)), this.oThe(CHUA_CO_THE, CHUA_CO_THE), this.oThe('', 'Tất cả nhóm'), this.oThe(DA_XOA, tenThe(this.d, DA_XOA)));
    this.ten_the.textContent = `${tenThe(this.d, this.loc_the) || this.loc_the || 'Tất cả nhóm'} (${this.cacNhom(this.loc_the).length} nhóm)`;
    this.nut_lam.hidden = da_xoa; this.tab_the.thanh.hidden = !t;
    if (!t) this.tab_the.dau();
    this.nut_ct.replaceChildren(...(da_xoa ? [] : [nut('+ Thêm nhóm', () => this.themNhom(), 'chinh')]), nut('Sửa nhóm', () => this.suaNhom()), da_xoa ? nut('Xóa hẳn', () => this.xoaHan()) : nut('Xóa nhóm', () => this.xoaNhom()), cach(),
      nut('⇄ Chuyển thẻ nhóm…', () => this.doiThe(), 'chinh'), this.dem_tick, day(), ...(da_xoa ? [] : [el('label', {}, this.hien_chua_vao, 'Hiện nhóm chưa vào')]));
  }
  async daVaoNhom() { const n = await this.layNhom(); if (n) { n.trang_thai = 'lam_quen'; n.ngay_vao = homNay(); await this.luu(); } }
  async datTrangThai(tt) { const n = await this.layNhom(); if (n) { n.trang_thai = tt; await this.luu(); } }
  /** Tên nhóm trong bảng: bấm là mở Facebook; chưa có link thì mời dán link. */
  oTen(n) {
    return /^https?:/.test(n.link || '') ? { chu: n.ten, link: n.link }
      : { chu: n.ten, bam: async () => { if (await hoiCo('Chưa có link', `“${n.ten}” chưa có link nên chưa mở được. Dán link nhóm vào bây giờ?`, 'Sửa nhóm', 'Để sau')) await this.suaNhom(n); } };
  }
  async timTrongNhom() {
    const n = await this.layNhom();
    if (!n) return;
    if (!maNhomTuLink(n.link)) return baoTin('Chưa có link', 'Cần link nhóm dạng facebook.com/groups/… (bấm Sửa nhóm).');
    const t = await hoiChu('Tìm trong nhóm', 'Từ khóa cần tìm:', this.d.tu_khoa[0] || 'quà tặng');
    if (t) await mo(linkTim(t, n.link));
  }
  async ghiViecNhom(loai) {
    const n = await this.layNhom();
    if (!n) return;
    let ghi_chu = '';
    if (loai === 'dang_bai') {
      if (n.trang_thai === 'lam_quen' && ngayThu(n) <= 3 && !await hoiCo('Còn sớm', `Mới ngày ${ngayThu(n)} trong nhóm. Đăng bài sớm dễ bị admin xóa, chặn nick.\nVẫn ghi là đã đăng?`)) return;
      ghi_chu = await hoiChu('Đã đăng bài', 'Đăng bài gì? (vài chữ để nhớ, có thể bỏ trống)') || '';
    }
    ghiViec(this.d, loai, { nhom_id: n.id, ghi_chu });
    await this.luu();
  }
  async ghiTuongTac() {
    const n = await this.layNhom();
    if (!n) return;
    const v = viecCuaNhom(this.d, n.id, 'dang_bai').at(-1);
    if (!v) return baoTin('Chưa có bài', 'Nhóm này chưa ghi bài đăng nào.');
    const so = await hoiSo('Tương tác', `Bài ngày ${hienNgay(v.ngay)} ${v.ghi_chu || ''}\nTổng số bình luận + tin nhắn hỏi mua bài này nhận được:`, v.so || 0);
    if (so !== null) { v.so = so; await this.luu(); }
  }
  async chamDiem() {
    const dx = Object.entries(deXuatGiuBo(this.d)).sort((a, b) => (a[1] !== 'giu') - (b[1] !== 'giu'));
    if (!dx.length) return baoTin('Chấm điểm', `Chưa có nhóm nào đủ ngày làm quen (${this.d.cai_dat.ngay_danh_gia ?? 7} ngày).`);
    const dong = dx.map(([ma, kq]) => { const n = tim(this.d.nhom, ma), s = soLieuNhom(this.d, n); return `${kq === 'giu' ? 'GIỮ' : 'XÓA'}  ${n.ten}  –  ${s.khach} khách, ${s.chot} chốt, ${s.tuong_tac} tương tác, điểm ${s.diem}`; });
    if (await hoiCo('Chấm điểm giữ / xóa', `Đề xuất (điểm = khách×10 + chốt×30 + tương tác):\n\n${dong.join('\n')}\n\nÁp dụng đề xuất này? Nhóm XÓA chuyển sang ô “Đã xóa”, dữ liệu vẫn giữ.`)) {
      for (const [ma, kq] of dx) { const n = tim(this.d.nhom, ma); kq === 'bo' ? ganThe(n, DA_XOA) : (n.trang_thai = kq); }
      await this.luu();
    }
  }
  veNhom() {
    const dx = deXuatGiuBo(this.d), tt = { lam_quen: 0, giu: 1, chua_vao: 2, bo: 3 };
    this.veThe();
    const ds = this.cacNhom(this.loc_the).filter(n => (n.trang_thai !== 'chua_vao' || this.hien_chua_vao.checked))
      .sort((a, b) => (tt[a.trang_thai] ?? 4) - (tt[b.trang_thai] ?? 4) || (a.trang_thai === 'chua_vao' ? (b.thanh_vien || 0) - (a.thanh_vien || 0) : 0) || a.ten.localeCompare(b.ten, 'vi'));
    this.bang_nhom.ve(ds.map(n => {
      const s = soLieuNhom(this.d, n);
      let viec = viecHomNayNhom(this.d, n);
      if (dx[n.id]) viec += `  → đề xuất ${dx[n.id] === 'giu' ? 'GIỮ' : 'XÓA'}`;
      const mau = n.trang_thai === 'bo' ? 'mo' : n.trang_thai === 'chua_vao' ? 'cho' : viec.includes('✓') ? 'xanh' : viec ? 'do' : '';
      return { id: n.id, mau, o: [this.oTen(n), tenThe(this.d, n.the), n.thanh_vien ? hienSo(n.thanh_vien) : '', tenCua(CHO_DANG_BAN, n.cho_dang_ban), tenCua(TRANG_THAI_NHOM, n.trang_thai), s.khach, s.chot, s.diem, viec] };
    }));
  }
  veChiTietNhom() {
    const n = tim(this.d.nhom, this.bang_nhom.id);
    if (!n) { this.chi_tiet.textContent = 'Bấm tên nhóm để mở Facebook. Muốn sửa, xóa, chuyển thẻ thì tick ô đầu dòng. Bấm vào chỗ khác trên dòng để xem luật nhóm và việc đã làm gần đây.'; return; }
    const via = tim(cacVia(tim(this.d.the_nhom, n.the) || {}), n.via);
    const gan = viecCuaNhom(this.d, n.id).slice(-5).reverse().map(v => `${hienNgay(v.ngay).slice(0, 5)} ${tenCua(LOAI_VIEC, v.loai).toLowerCase()}` + (v.loai === 'dang_bai' && v.so ? ` (${v.so} tương tác)` : '')).join('; ') || 'chưa có';
    this.chi_tiet.textContent = (n.trang_thai === 'bo' ? `${n.ten} · đã xóa` + (n.ngay_xoa ? ` ngày ${hienNgay(n.ngay_xoa)}` : '') : n.trang_thai === 'chua_vao' ? `${n.ten} · chưa vào nhóm` : `${n.ten} · ngày thứ ${ngayThu(n)} · vào ${hienNgay(n.ngay_vao)}`)
      + [n.quyen, n.bai_ngay].filter(Boolean).map(x => ` · ${x}`).join('') + (n.tu_khoa_tim ? ` · tìm theo “${n.tu_khoa_tim}”` : '') + (n.admin ? ` · admin: ${n.admin}` : '') + (via ? ` · ${via.ten}` : '')
      + (n.mo_ta ? `\nMô tả: ${n.mo_ta.slice(0, 220)}` : '') + (n.luat ? `\nLuật: ${n.luat}` : '') + (n.ghi_chu ? `\nGhi chú: ${n.ghi_chu}` : '') + `\nGần đây: ${gan}`;
  }

  /* ================= 3. SĂN NHU CẦU */
  theSan() {
    this.tu_khoa = el('select', { size: 12, 'aria-label': 'Từ khóa', ondblclick: () => this.timFb() });
    this.o_bai = el('textarea', { rows: '3', 'aria-label': 'Nội dung bài' }); this.o_nguoi = el('input'); this.o_link = el('input'); this.o_nhom = el('select'); this.o_ghi = el('input');
    this.o_bl = el('textarea', { rows: '6' }); this.o_tn = el('textarea', { rows: '6' });
    this.o_nick = el('select', { 'aria-label': 'Nick', onchange: () => this.veDemTin() }); this.dem_tin = nho(); this.nhan_ai = el('p', { class: 'nho' });
    this.nut_viet = nut('✨ Viết bình luận + tin nhắn', () => this.vietAi(), 'chinh');
    const o = (ten, e) => el('label', { class: 'o' }, ten, e);
    return el('div', { class: 'san' },
      el('fieldset', {}, el('legend', {}, 'Bước 1 · Tìm bài người đang cần mua'), this.tu_khoa,
        hangNut(nut('+ Từ khóa', () => this.themTuKhoa()), nut('Xóa', () => this.xoaTuKhoa())),
        nut('🔎 Tìm trên Facebook (bài mới nhất)', () => this.timFb(), 'chinh rong'), nut('Tìm trong các nhóm đang làm', () => this.timCacNhom(), 'rong'),
        el('p', { class: 'nho' }, 'Mở bằng trình duyệt đã đăng nhập Facebook. Gặp bài hỏi mua quà tặng, in logo, khai trương… thì chép nội dung bài sang ô bên phải.')),
      el('div', {},
        el('fieldset', {}, el('legend', {}, 'Bước 2 · Dán bài vừa tìm được'), this.o_bai,
          el('div', { class: 'hai-cot' }, o('Người đăng:', this.o_nguoi), o('Link bài:', this.o_link), o('Trong nhóm:', this.o_nhom), o('Ghi chú cho AI:', this.o_ghi)),
          hangNut(this.nut_viet, nut('Xóa ô', () => this.xoaO())), this.nhan_ai),
        el('fieldset', {}, el('legend', {}, 'Bước 3 · Bình luận trước, nhắn sau – sửa lại cho tự nhiên rồi tự gửi'),
          el('div', { class: 'hai-cot' }, el('div', {}, o('Bình luận công khai', this.o_bl), hangNut(nut('Chép bình luận', () => this.chep(this.o_bl)))),
            el('div', {}, o('Tin nhắn riêng (nhắn fanpage DN an toàn hơn)', this.o_tn), hangNut(nut('Chép tin nhắn', () => this.chep(this.o_tn)), nut('Mở bài', () => /^https?:/.test(this.o_link.value) && mo(this.o_link.value)))))),
        hangNut(nut('💾 Lưu khách (đã bình luận)', () => this.luuKhachSan('binh_luan'), 'chinh'), 'Nick:', this.o_nick, nut('Lưu + đã nhắn', () => this.luuKhachSan('nhan_tin')), this.dem_tin)));
  }
  veSan() {
    const giu = (s, ds) => { const cu = s.value; s.replaceChildren(...ds.map(([v, t]) => el('option', { value: v }, t))); s.value = ds.some(x => x[0] === cu) ? cu : ds[0]?.[0] ?? ''; };
    giu(this.tu_khoa, this.d.tu_khoa.map(t => [t, t]));
    giu(this.o_nhom, [['', '(không rõ)'], ...this.d.nhom.filter(n => !['bo', 'chua_vao'].includes(n.trang_thai)).map(n => [n.id, n.ten])]);
    giu(this.o_nick, this.nick.map(t => [t, t]));
    this.veDemTin();
  }
  veDemTin() {
    const nk = this.o_nick.value, so = demNhanTin(this.d, nk);
    this.dem_tin.textContent = nk ? `${so}/${this.gioiHan} tin hôm nay` : '';
    this.dem_tin.classList.toggle('canh-bao', so >= this.gioiHan);
  }
  async themTuKhoa() {
    const t = (await hoiChu('Thêm từ khóa', 'Từ khóa người mua hay gõ khi đăng bài hỏi:'))?.trim();
    if (t && !this.d.tu_khoa.includes(t)) { this.d.tu_khoa.push(t); await this.luu(); }
  }
  async xoaTuKhoa() { const i = this.tu_khoa.selectedIndex; if (i >= 0) { this.d.tu_khoa.splice(i, 1); await this.luu(); } }
  async timFb() { if (this.tu_khoa.value) await mo(linkTim(this.tu_khoa.value)); }
  async timCacNhom() {
    const t = this.tu_khoa.value, nhom = this.d.nhom.filter(n => !['bo', 'chua_vao'].includes(n.trang_thai) && maNhomTuLink(n.link));
    if (!nhom.length) return baoTin('Chưa có nhóm', 'Chưa có nhóm nào có link (thẻ 1. Nhóm).');
    if (nhom.length > 5 && !await hoiCo('Mở nhiều trang', `Sẽ mở ${nhom.length} trang tìm “${t}”, mỗi nhóm một trang. Tiếp tục?`)) return;
    await mo(...nhom.map(n => linkTim(t, n.link)));
  }
  xoaO() { for (const o of [this.o_bai, this.o_bl, this.o_tn, this.o_nguoi, this.o_link, this.o_ghi]) o.value = ''; this.kq_ai = null; this.nhan_ai.textContent = ''; }
  async chep(o) { if (o.value.trim() && await chep(o.value.trim())) this.nhan_ai.textContent = 'Đã chép – dán vào Facebook (Ctrl+V).'; }
  async vietAi() {
    const bai = this.o_bai.value.trim();
    if (!bai) return baoTin('Chưa có bài', 'Dán nội dung bài người ta đăng vào ô Bước 2 trước.');
    if (!this.da_san.has(bai)) {
      this.da_san.add(bai);
      ghiViec(this.d, 'san_bai', { nhom_id: this.o_nhom.value, ghi_chu: bai.slice(0, 80) });
      await luuHoiNhom(); this.veHomNay();
    }
    this.nut_viet.disabled = true; this.nhan_ai.textContent = 'Đang viết…';
    try {
      const kq = this.kq_ai = await vietTraLoi(docConfig(), bai, this.o_nguoi.value, this.o_ghi.value);
      this.o_bl.value = kq.binh_luan || ''; this.o_tn.value = kq.tin_nhan || '';
      this.nhan_ai.textContent = `Mức độ: ${(kq.muc_do || '').toUpperCase()} · ${(kq.nhu_cau || '').slice(0, 70)} · (${kq._nguon})`;
      this.nhan_ai.classList.toggle('canh-bao', kq.muc_do === 'nóng');
    } finally { this.nut_viet.disabled = false; }
  }
  async kiemGioiHan(nick) {
    if (!nick) { await baoTin('Chọn nick', 'Chọn nick dùng để nhắn (thêm nick ở ⚙ Cài đặt).'); return false; }
    const so = demNhanTin(this.d, nick);
    return so < this.gioiHan || hoiCo('Quá giới hạn tin nhắn', `${nick} đã nhắn ${so}/${this.gioiHan} người lạ hôm nay.\nNhắn thêm dễ bị Facebook chặn tính năng nhắn tin hoặc khóa nick.\n\nNên để mai, hoặc nhắn qua fanpage / Zalo. Vẫn ghi nhận tin này?`);
  }
  async luuKhachSan(buoc) {
    const bai = this.o_bai.value.trim(), nguoi = this.o_nguoi.value.trim(), nick = this.o_nick.value, nhom_id = this.o_nhom.value;
    if (!bai && !nguoi) return baoTin('Chưa có gì', 'Dán bài và tên người đăng trước.');
    if (buoc === 'nhan_tin' && !await this.kiemGioiHan(nick)) return;
    const kq = this.kq_ai || {}, bl = this.o_bl.value.trim(), tn = this.o_tn.value.trim();
    const k = themKhach(this.d, { ten: nguoi || '(chưa rõ tên)', link_fb: this.o_link.value.trim(), nguon_nhom_id: nhom_id, nick, buoc, nhu_cau: kq.nhu_cau || bai.slice(0, 200), loai_khach: kq.loai_khach || '', ghi_chu: this.o_ghi.value.trim() });
    if (bl) ghiLichSu(k, `Bình luận: ${bl.slice(0, 300)}`);
    if (nhom_id) ghiViec(this.d, 'binh_luan', { nhom_id, khach_id: k.id, ghi_chu: 'trả lời bài nhu cầu' });
    if (buoc === 'nhan_tin') { ghiLichSu(k, `Nhắn (${nick}): ${tn.slice(0, 300)}`); ghiViec(this.d, 'nhan_tin', { nick, khach_id: k.id }); }
    this.xoaO();
    await this.luu();
    this.nhan_ai.textContent = `Đã lưu “${k.ten}” vào thẻ 4. Khách, hẹn nhắn lại ${hienNgay(k.ngay_nhan_lai)}.`;
  }

  /* ================= 4. KHÁCH */
  theKhach() {
    this.loc_khach = el('select', { 'aria-label': 'Xem', onchange: () => this.veKhach() }, ['Đang theo', 'Cần nhắn lại hôm nay', 'Tất cả', ...cacTen(BUOC_KHACH)].map(t => el('option', { value: t }, t)));
    this.tim_khach = el('input', { type: 'search', 'aria-label': 'Tìm khách', oninput: () => this.veKhach() });
    this.bang_khach = new Bang([['Tên', 130], ['Doanh nghiệp', 140], ['Bước', 110], ['Nhắn lại', 90], ['Từ nhóm', 140], ['SĐT/Zalo', 100], ['Giá trị', 110], ['Nhu cầu', 180]], { bam_dup: () => this.suaKhach(), chon: () => this.veLichSu() });
    this.lich_su = el('div', { class: 'lich-su xuong-dong' });
    return el('div', {},
      hangNut(nut('+ Thêm khách', () => this.themKhach(), 'chinh'), nut('Sửa', () => this.suaKhach()), nut('Xóa', () => this.xoaKhach()), cach(),
        nut('Bước tiếp →', () => this.buocTiepKhach()), nut('Chốt đơn', () => this.datBuocKhach('chot')), nut('Không mua', () => this.datBuocKhach('mat')), cach(), nut('Ghi liên hệ…', () => this.ghiLienHe())),
      hangNut('Xem:', this.loc_khach, 'Tìm:', this.tim_khach, day(), nut('Mở Facebook', () => this.moFb()), nut('Mở Zalo', () => this.moZalo()), nut('Làm mẫu nón', () => this.moLogo())),
      this.bang_khach.e, this.lich_su);
  }
  layKhach() { return this.lay(this.bang_khach, this.d.khach, 'một khách'); }
  async formKhach(k) {
    const kq = await hopForm(k ? 'Sửa khách' : 'Thêm khách', [
      { khoa: 'ten', nhan: 'Tên người liên hệ', bat_buoc: true }, { khoa: 'doanh_nghiep', nhan: 'Cửa hàng / doanh nghiệp' },
      { khoa: 'loai_khach', nhan: 'Loại khách', kieu: 'chon', lua_chon: ['', ...LOAI_KHACH] }, { khoa: 'sdt', nhan: 'SĐT / Zalo' }, { khoa: 'link_fb', nhan: 'Link Facebook / bài đăng' },
      { khoa: 'fanpage', nhan: 'Fanpage doanh nghiệp', goi_y: 'Nhắn vào fanpage an toàn hơn nhắn nick cá nhân.' },
      { khoa: 'nguon', nhan: 'Từ nhóm', kieu: 'chon', lua_chon: ['(không rõ)', ...this.d.nhom.map(n => n.ten)] }, { khoa: 'nick', nhan: 'Nick phụ trách', kieu: 'chon', lua_chon: ['', ...this.nick] },
      { khoa: 'buoc', nhan: 'Bước', kieu: 'chon', lua_chon: cacTen(BUOC_KHACH) }, { khoa: 'nhu_cau', nhan: 'Nhu cầu', kieu: 'dai', cao: 2 }, { khoa: 'so_luong', nhan: 'Số lượng nón', kieu: 'so' },
      { khoa: 'gia_tri', nhan: 'Giá trị đơn (đ)', kieu: 'so', goi_y: 'VD: 12.000.000 hoặc 12tr' }, { khoa: 'ngay_nhan_lai', nhan: 'Hẹn nhắn lại', kieu: 'ngay' }, { khoa: 'ghi_chu', nhan: 'Ghi chú', kieu: 'dai', cao: 2 },
    ], { ...k, buoc: tenCua(BUOC_KHACH, k?.buoc || 'nhan_tin'), nguon: tim(this.d.nhom, k?.nguon_nhom_id)?.ten || '(không rõ)' }, 680);
    if (kq) { kq.buoc = maCua(BUOC_KHACH, kq.buoc); kq.nguon_nhom_id = this.d.nhom.find(n => n.ten === kq.nguon)?.id || ''; }
    return kq;
  }
  async themKhach() { const kq = await this.formKhach(null); if (kq) { this.bang_khach.id = themKhach(this.d, kq).id; await this.luu(); } }
  async suaKhach() {
    const k = await this.layKhach(), kq = k && await this.formKhach(k);
    if (!kq) return;
    const { buoc, ...con } = kq;
    layTruong(k, con); chuanHoaKhach(k); doiBuoc(this.d, k, buoc);
    await this.luu();
  }
  async xoaKhach() {
    const k = await this.layKhach();
    if (k && await hoiCo('Xóa khách', `Xóa “${k.ten}” khỏi danh sách?\n(Khách không mua thì nên bấm “Không mua” để giữ số liệu báo cáo.)`)) { this.d.khach.splice(this.d.khach.indexOf(k), 1); await this.luu(); }
  }
  async buocTiepKhach() {
    const k = await this.layKhach();
    if (!k) return;
    const moi = buocTiep(BUOC_KHACH, 'mat', k.buoc), nick = k.nick || this.o_nick.value;
    if (moi === 'nhan_tin' && moi !== k.buoc) { if (!await this.kiemGioiHan(nick)) return; ghiViec(this.d, 'nhan_tin', { nick, khach_id: k.id }); }
    doiBuoc(this.d, k, moi);
    await this.luu();
  }
  async datBuocKhach(buoc) {
    const k = await this.layKhach();
    if (!k) return;
    let ghi = '';
    if (buoc === 'chot') {
      const gt = await hoiChu('Chốt đơn', 'Giá trị đơn (VD 12tr) – bỏ trống nếu đã nhập:', k.gia_tri ? hienSo(k.gia_tri) : '');
      if (gt === null) return;
      if (gt.trim()) k.gia_tri = docSo(gt);
    } else ghi = await hoiChu('Không mua', 'Lý do (giá, thời gian, đã mua chỗ khác…):') || '';
    doiBuoc(this.d, k, buoc, ghi);
    await this.luu();
  }
  async ghiLienHe() {
    const k = await this.layKhach();
    if (!k) return;
    const fb_ = 'Tin nhắn Facebook (tính vào giới hạn nick)';
    const kq = await hopForm(`Ghi liên hệ – ${k.ten}`, [{ khoa: 'noi_dung', nhan: 'Đã trao đổi gì', kieu: 'dai', bat_buoc: true },
      { khoa: 'kenh', nhan: 'Qua', kieu: 'chon', lua_chon: [fb_, 'Zalo', 'Điện thoại', 'Bình luận', 'Gặp trực tiếp'] }, { khoa: 'nick', nhan: 'Nick', kieu: 'chon', lua_chon: this.nick.length ? this.nick : [''] },
      { khoa: 'hen', nhan: 'Hẹn nhắn lại', kieu: 'ngay', goi_y: `Bỏ trống = sau ${this.d.cai_dat.ngay_nhan_lai ?? 2} ngày.` }], { nick: k.nick || this.o_nick.value, kenh: k.sdt ? 'Zalo' : fb_ });
    if (!kq) return;
    const fb = kq.kenh === fb_;
    if (fb && !await this.kiemGioiHan(kq.nick)) return;
    ghiLienHe(this.d, k, `[${kq.kenh.split(' (')[0]}] ${kq.noi_dung}`, kq.hen);
    if (fb) { ghiViec(this.d, 'nhan_tin', { nick: kq.nick, khach_id: k.id }); if (k.buoc === 'binh_luan') doiBuoc(this.d, k, 'nhan_tin'); }
    await this.luu();
  }
  async moFb() {
    const k = await this.layKhach(), l = k && [k.fanpage, k.link_fb].find(x => /^https?:/.test(x || ''));
    if (k) l ? await mo(l) : await baoTin('Chưa có link', 'Khách chưa có link Facebook / fanpage.');
  }
  async moZalo() { const k = await this.layKhach(), z = k && linkZalo(k.sdt); if (k) z ? await mo(z) : await baoTin('Chưa có SĐT', 'Khách chưa có số điện thoại / Zalo.'); }
  async moLogo() {
    const b = await kv.doc('logo_html');
    if (!b) return baoTin('Chưa chọn công cụ', 'Vào ⚙ Cài đặt (góc trên phải) chọn file công cụ ghép logo (.html). Mỗi máy chọn 1 lần.');
    await mo(URL.createObjectURL(b));
    const k = tim(this.d.khach, this.bang_khach.id);
    if (k && ['binh_luan', 'nhan_tin', 'zalo'].includes(k.buoc) && await hoiCo('Gửi mẫu', `Làm mẫu xong và gửi cho “${k.ten}”, chuyển khách sang bước “Đã gửi mẫu nón”?`)) { doiBuoc(this.d, k, 'gui_mau'); await this.luu(); }
  }
  veKhach() {
    const loc = this.loc_khach.value, t = boDau(this.tim_khach.value.trim()), hom = homNay(), nhom = Object.fromEntries(this.d.nhom.map(n => [n.id, n.ten]));
    let ds = loc === 'Đang theo' ? this.d.khach.filter(k => !xongRoi(k)) : loc === 'Cần nhắn lại hôm nay' ? canNhanLai(this.d) : loc === 'Tất cả' ? [...this.d.khach] : this.d.khach.filter(k => k.buoc === maCua(BUOC_KHACH, loc));
    if (t) ds = ds.filter(k => boDau([k.ten, k.doanh_nghiep, k.sdt, k.nhu_cau, k.ghi_chu].join(' ')).includes(t));
    ds.sort((a, b) => (a.ngay_nhan_lai || '9999').localeCompare(b.ngay_nhan_lai || '9999') || a.ten.localeCompare(b.ten, 'vi'));
    this.bang_khach.ve(ds.map(k => {
      const h = k.ngay_nhan_lai;
      return { id: k.id, mau: k.buoc === 'chot' ? 'xanh' : k.buoc === 'mat' ? 'mo' : h && h <= hom ? 'do' : '', o: [k.ten, k.doanh_nghiep, tenCua(BUOC_KHACH, k.buoc), !h ? '' : h === hom ? 'HÔM NAY' : hienNgay(h).slice(0, 5) + (h < hom ? ' (trễ)' : ''),
        nhom[k.nguon_nhom_id] || '', k.sdt, hienTien(k.gia_tri), (k.nhu_cau || '').replace(/\n/g, ' ').slice(0, 80)] };
    }));
  }
  veLichSu() {
    const k = tim(this.d.khach, this.bang_khach.id);
    this.lich_su.textContent = k ? k.ten + (k.doanh_nghiep ? ` – ${k.doanh_nghiep}` : '') + (k.so_luong ? ` · ${k.so_luong} nón` : '') + '\n' + [...(k.lich_su || [])].reverse().map(x => `${hienNgay(x.ngay)}: ${x.noi_dung}`).join('\n')
      : 'Chọn một khách để xem lịch sử liên hệ. Dòng đỏ = đến hạn nhắn lại.';
  }

  /* ================= 5. ĐỐI TÁC */
  theDoiTac() {
    this.nhan_dt = el('p', { class: 'nho' });
    this.bang_dt = new Bang([['Tên', 160], ['Loại', 90], ['Bước', 110], ['C.khấu', 65], ['H.hồng', 65], ['Đơn', 45], ['Giá trị đơn', 115], ['HH chưa trả', 105], ['Nhắn lại', 75], ['Ghi chú', 150]], { bam_dup: () => this.suaDt(), chon: () => this.veDon() });
    this.bang_don = new Bang([['Ngày', 92], ['Khách của đối tác', 200], ['Số lượng', 75], ['Giá trị', 110], ['Hoa hồng', 105], ['Đã trả', 65], ['Ghi chú', 220]], { bam_dup: id => this.daoTra(id) });
    return el('div', {}, this.nhan_dt,
      hangNut(nut('+ Thêm đối tác', () => this.themDt(), 'chinh'), nut('Sửa', () => this.suaDt()), nut('Xóa', () => this.xoaDt()), cach(), nut('Bước tiếp →', () => this.buocTiepDt()), nut('Ngừng', () => this.datBuocDt('ngung')), nut('Liên hệ', () => this.moDt()), cach(),
        nut('+ Thêm đơn', () => this.themDon(), 'chinh'), nut('Trả hoa hồng', () => this.traHoaHong())),
      this.bang_dt.e, el('p', {}, 'Đơn của đối tác đang chọn (bấm đúp một đơn để đổi Đã trả / Chưa trả hoa hồng):'), this.bang_don.e, hangNut(nut('Xóa đơn', () => this.xoaDon())));
  }
  layDt() { return this.lay(this.bang_dt, this.d.doi_tac, 'một đối tác'); }
  async formDt(p) {
    const kq = await hopForm(p ? 'Sửa đối tác' : 'Thêm đối tác', [{ khoa: 'ten', nhan: 'Tên agency / admin', bat_buoc: true }, { khoa: 'loai', nhan: 'Loại', kieu: 'chon', lua_chon: cacTen(LOAI_DOI_TAC) },
      { khoa: 'lien_he', nhan: 'Link Facebook / fanpage' }, { khoa: 'sdt', nhan: 'SĐT / Zalo' }, { khoa: 'buoc', nhan: 'Bước', kieu: 'chon', lua_chon: cacTen(BUOC_DOI_TAC) },
      { khoa: 'chiet_khau', nhan: 'Chiết khấu giá sỉ (%)', goi_y: 'Giảm giá cho agency để họ báo giá lại khách của họ.' }, { khoa: 'hoa_hong', nhan: 'Hoa hồng giới thiệu (%)', goi_y: 'Cho admin nhóm / người giới thiệu đơn. Tự tính khi thêm đơn.' },
      { khoa: 'ngay_nhan_lai', nhan: 'Hẹn liên hệ lại', kieu: 'ngay' }, { khoa: 'ghi_chu', nhan: 'Ghi chú', kieu: 'dai' }], { ...p, loai: tenCua(LOAI_DOI_TAC, p?.loai || 'agency'), buoc: tenCua(BUOC_DOI_TAC, p?.buoc || 'moi') });
    if (kq) { kq.loai = maCua(LOAI_DOI_TAC, kq.loai); kq.buoc = maCua(BUOC_DOI_TAC, kq.buoc); }
    return kq;
  }
  async themDt() { const kq = await this.formDt(null); if (kq) { themDoiTac(this.d, kq); this.bang_dt.id = this.d.doi_tac.at(-1).id; await this.luu(); } }
  async suaDt() { const p = await this.layDt(), kq = p && await this.formDt(p); if (kq) { layTruong(p, kq); chuanHoaDoiTac(p); await this.luu(); } }
  async xoaDt() { const p = await this.layDt(); if (p && await hoiCo('Xóa đối tác', `Xóa “${p.ten}” và ${p.don.length} đơn của họ?`)) { this.d.doi_tac.splice(this.d.doi_tac.indexOf(p), 1); await this.luu(); } }
  async buocTiepDt() { const p = await this.layDt(); if (p && p.buoc !== 'ngung') await this.datBuocDt(buocTiep(BUOC_DOI_TAC, 'ngung', p.buoc)); }
  async datBuocDt(buoc) {
    const p = await this.layDt();
    if (!p) return;
    p.buoc = buoc;
    if (buoc === 'lien_he' || buoc === 'bang_gia') p.ngay_nhan_lai = congNgay(homNay(), 3); else if (buoc === 'ngung') p.ngay_nhan_lai = '';
    await this.luu();
  }
  async moDt() { const p = await this.layDt(), l = p && (/^https?:/.test(p.lien_he || '') ? p.lien_he : linkZalo(p.sdt)); if (p) l ? await mo(l) : await baoTin('Chưa có liên hệ', 'Đối tác chưa có link hoặc SĐT.'); }
  async themDon() {
    const p = await this.layDt();
    if (!p) return;
    const kq = await hopForm(`Đơn mới – ${p.ten}`, [{ khoa: 'ngay', nhan: 'Ngày', kieu: 'ngay' }, { khoa: 'khach', nhan: 'Khách của đối tác' }, { khoa: 'so_luong', nhan: 'Số lượng nón', kieu: 'so' }, { khoa: 'gia_tri', nhan: 'Giá trị đơn (đ)', kieu: 'so', bat_buoc: true },
      { khoa: 'hoa_hong', nhan: 'Hoa hồng (đ)', kieu: 'so', goi_y: `Bỏ trống = tự tính ${p.hoa_hong || 0}% giá trị đơn.` }, { khoa: 'ghi_chu', nhan: 'Ghi chú' }], { ngay: homNay() });
    if (kq) { themDon(p, kq); await this.luu(); }
  }
  async traHoaHong() {
    const p = await this.layDt();
    if (!p) return;
    const no = soLieuDoiTac(p).chua_tra;
    if (!no) return baoTin('Hoa hồng', 'Không còn hoa hồng chưa trả.');
    if (await hoiCo('Hoa hồng', `Đánh dấu đã trả ${hienTien(no)} cho ${p.ten}?`)) { for (const o of p.don) o.da_tra = true; await this.luu(); }
  }
  async daoTra(id) { const o = tim(tim(this.d.doi_tac, this.bang_dt.id)?.don || [], id); if (o) { o.da_tra = !o.da_tra; await this.luu(); } }
  async xoaDon() {
    const p = tim(this.d.doi_tac, this.bang_dt.id), o = await this.lay(this.bang_don, p?.don || [], 'một đơn');
    if (o && await hoiCo('Xóa đơn', `Xóa đơn ${hienTien(o.gia_tri)} ngày ${hienNgay(o.ngay)}?`)) { p.don.splice(p.don.indexOf(o), 1); await this.luu(); }
  }
  veDoiTac() {
    const hom = homNay(), tt = m => BUOC_DOI_TAC.findIndex(x => x[0] === m);
    const ds = [...this.d.doi_tac].sort((a, b) => (a.buoc === 'ngung') - (b.buoc === 'ngung') || tt(b.buoc) - tt(a.buoc) || a.ten.localeCompare(b.ten, 'vi'));
    this.nhan_dt.textContent = `Đang hợp tác: ${this.d.doi_tac.filter(p => p.buoc === 'hop_tac').length} / mục tiêu 10 đối tác · Tổng đơn qua đối tác: ${hienTien(tong(this.d.doi_tac, p => soLieuDoiTac(p).gia_tri)) || '0 đ'}. Agency bán lại cả năm – đưa giá sỉ / chiết khấu; admin nhóm lớn – tặng nón hoặc hoa hồng khi giới thiệu đơn.`;
    this.bang_dt.ve(ds.map(p => {
      const s = soLieuDoiTac(p), h = p.ngay_nhan_lai;
      return { id: p.id, mau: p.buoc === 'ngung' ? 'mo' : h && h <= hom ? 'do' : p.buoc === 'hop_tac' ? 'xanh' : '', o: [p.ten, tenCua(LOAI_DOI_TAC, p.loai).split(' (')[0], tenCua(BUOC_DOI_TAC, p.buoc), p.chiet_khau ? p.chiet_khau + '%' : '', p.hoa_hong ? p.hoa_hong + '%' : '',
        s.so_don || '', hienTien(s.gia_tri), hienTien(s.chua_tra), h ? hienNgay(h).slice(0, 5) : '', (p.ghi_chu || '').replace(/\n/g, ' ').slice(0, 60)] };
    }));
  }
  veDon() {
    const p = tim(this.d.doi_tac, this.bang_dt.id);
    this.bang_don.ve([...(p?.don || [])].sort((a, b) => a.ngay < b.ngay ? 1 : -1).map(o => ({ id: o.id, mau: o.da_tra ? '' : 'do', o: [hienNgay(o.ngay), o.khach, o.so_luong || '', hienTien(o.gia_tri), hienTien(o.hoa_hong), o.da_tra ? 'Rồi' : 'Chưa', o.ghi_chu] })));
  }

  /* ================= 6. BÁO CÁO */
  theBaoCao() {
    this.khoang = el('select', { 'aria-label': 'Khoảng', onchange: () => this.veBaoCao() }, CAC_KHOANG.map(k => el('option', { value: k }, k)));
    this.o_bc = el('pre', { class: 'bao-cao' });
    return el('div', {}, hangNut('Khoảng:', this.khoang, nut('Xem', () => this.veBaoCao(), 'chinh'), day(), nut('Xuất Excel (CSV)', () => this.xuatExcel()), nut('Mở thư mục sao lưu', () => this.saoLuu())), this.o_bc);
  }
  veBaoCao() {
    const ten = this.khoang.value, [tu, den] = khoangNgay(ten), r = baoCao(this.d, tu, den), v = r.viec, ra = [];
    const td = s => ra.push(el('b', { class: 'td' }, s + '\n')), dong = s => ra.push(s + '\n'), dam = s => ra.push(el('b', {}, s + '\n'));
    const trai = (s, n) => String(s).slice(0, n - 1).padEnd(n), phai = (s, n) => String(s).padStart(n);
    td(`BÁO CÁO HỘI NHÓM · ${ten} (${tu ? `${hienNgay(tu)} – ${hienNgay(den)}` : 'toàn bộ dữ liệu'})`);
    dong(`Bình luận giúp: ${v.binh_luan}   Bài đăng nhóm: ${v.dang_bai}   Bài nhu cầu săn được: ${v.san_bai}   Tin nhắn: ${v.nhan_tin}`);
    if (Object.keys(r.nick).length) dong('Tin nhắn theo nick: ' + Object.entries(r.nick).map(([k, s]) => `${k} ${s}`).join(', ') + ` (giới hạn ${this.gioiHan}/ngày/nick)`);
    dam(`Khách mới: ${r.khach_moi}   Chốt: ${r.khach_chot}   Doanh số khách: ${hienTien(r.doanh_so_khach) || '0 đ'}   Qua đối tác: ${hienTien(r.doanh_so_doi_tac) || '0 đ'}`);
    td('\nKhách mới đang ở bước nào');
    for (const [m, t] of BUOC_KHACH) dong(`${t.padEnd(16)}${phai(r.pheu[m], 4)}  ${'█'.repeat(Math.round(r.pheu[m] / Math.max(1, r.khach_moi) * 30))}`);
    td('\nNhóm nào ra khách');
    dam(`${trai('Nhóm', 34)}${trai('Trạng thái', 15)}${phai('BL', 4)}${phai('Bài', 5)}${phai('Khách', 7)}${phai('Chốt', 6)}  Doanh số`);
    for (const n of r.nhom) dong(`${trai(n.ten, 34)}${trai(n.trang_thai, 15)}${phai(n.binh_luan, 4)}${phai(n.bai, 5)}${phai(n.khach, 7)}${phai(n.chot, 6)}  ${hienTien(n.doanh_so)}`);
    if (!r.nhom.length) dong('(chưa có nhóm)');
    td(`\nĐối tác (đang hợp tác: ${r.doi_tac_hop_tac})`);
    const co = r.doi_tac.filter(x => x.so_don);
    for (const x of co) dong(`${trai(x.ten, 34)}${phai(x.so_don, 3)} đơn  ${phai(hienTien(x.gia_tri), 14)}  HH ${hienTien(x.hoa_hong)}` + (x.chua_tra ? ` (chưa trả ${hienTien(x.chua_tra)})` : ''));
    if (!co.length) dong('(chưa có đơn qua đối tác trong khoảng này)');
    td('\nGợi ý');
    for (const g of r.goi_y.length ? r.goi_y : ['Chưa có gì cần lưu ý.']) dong(`• ${g}`);
    this.o_bc.replaceChildren(...ra);
  }
  async xuatExcel() {
    const ds = Object.entries(xuatCsv(this.d)), blob = r => new Blob([csvChu(r)], { type: 'text/csv;charset=utf-8' });
    await hop('Xuất Excel (CSV)', [doanChu('Bấm từng file để tải về, mở bằng Excel.'), ds.map(([t, r]) => hangNut(nut(`Tải ${t}`, () => taiXuong(`hoi_nhom_${homNay()}_${t}`, blob(r))), nho(`${r.length - 1} dòng`)))], [['Đóng', true]]);
  }
  async saoLuu() {
    const ds = (await kv.khoa('sl:')).sort().reverse();
    await hop('Bản sao lưu Hội nhóm', [doanChu('Tự sao lưu mỗi ngày trong trình duyệt máy này, giữ 30 bản. Nên tải về 1 bản mỗi tuần để phòng máy hỏng.'), ds.length ? ds.map(k => hangNut(hienNgay(k.slice(3)),
      nut('Tải về', async () => taiXuong(`hoi_nhom_${k.slice(3)}.json`, new Blob([JSON.stringify(await kv.doc(k), null, 1)], { type: 'application/json' }))),
      nut('Khôi phục bản này', async () => { if (await hoiCo('Khôi phục', `Thay dữ liệu Hội nhóm hiện tại bằng bản ngày ${hienNgay(k.slice(3))}?`)) { await kv.ghi('sl:' + homNay(), sao(this.d)); DEM.hoi_nhom = chuanHoaHoiNhom(await kv.doc(k)); await kv.ghi('hoi_nhom', sao(DEM.hoi_nhom)); this.lamMoi(); await baoTin('Xong', 'Đã khôi phục.'); } }))) : nho('Chưa có bản nào.')], [['Đóng', true]]);
  }

  /* ================= cài đặt */
  async caiDat() {
    const cd = this.d.cai_dat;
    const kq = await hopForm('Cài đặt hội nhóm', [{ khoa: 'nick', nhan: 'Các nick / fanpage dùng để nhắn', goi_y: 'Cách nhau dấu phẩy. VD: Nick Nam, Nick Hồng, Fanpage LION' },
      { khoa: 'gioi_han_nhan_tin', nhan: 'Tối đa tin nhắn người lạ / nick / ngày', goi_y: 'Nên 5–10. Quá mức phần mềm sẽ cảnh báo.' }, { khoa: 'ngay_nhan_lai', nhan: 'Tự hẹn nhắn lại sau (ngày)' },
      { khoa: 'ngay_danh_gia', nhan: 'Số ngày làm quen trước khi chấm điểm nhóm' }, { khoa: 'so_nhom_giu', nhan: 'Giữ tối đa bao nhiêu nhóm tốt nhất', goi_y: 'Nên 3–5 nhóm để làm kỹ.' },
      { khoa: 'chon_logo', nhan: 'File công cụ ghép logo (.html)', kieu: 'chon', lua_chon: [(await kv.doc('logo_html')) ? `Đang dùng: ${cd.cong_cu_logo || 'đã chọn'}` : 'Chưa chọn', 'Chọn file khác sau khi bấm Lưu'], goi_y: 'Để nút “Làm mẫu nón” mở thẳng công cụ. File lưu trong trình duyệt máy này.' }],
      { ...cd, nick: this.nick.join(', ') });
    if (!kq) return;
    cd.nick = kq.nick.split(',').map(x => x.trim()).filter(Boolean);
    for (const k of ['gioi_han_nhan_tin', 'ngay_nhan_lai', 'ngay_danh_gia', 'so_nhom_giu']) cd[k] = Math.max(1, docSo(kq[k], cd[k] || 1));
    if (kq.chon_logo.startsWith('Chọn file')) { const f = await chonFile('.html,.htm'); if (f) { await kv.ghi('logo_html', new Blob([await f.arrayBuffer()], { type: 'text/html;charset=utf-8' })); cd.cong_cu_logo = f.name; } }
    await this.luu();
  }
}
