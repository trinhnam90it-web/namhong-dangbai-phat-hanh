/* Thẻ Nội dung: Chèn logo và Làm video (cong-cu/*.html, lấy từ Công cụ Nam Hồng 2.19).
   Ảnh gốc từ điện thoại nằm ở AnhGoc; ảnh có logo và video lưu vào AnhMoi_<Tên> để Trang chính đăng. */
const DUOI_GOC_ANH = /\.(jpe?g|png|webp)$/i, DUOI_GOC_CLIP = /\.(mp4|mov|m4v|webm)$/i;

class TheNoiDung {
  constructor() {
    this.khung = {};
    this.nv = el('select', { 'aria-label': 'Lưu ảnh cho', onchange: () => this.khung.logo?.contentWindow.postMessage({ nh: 'noi-luu' }, location.origin) });
    this.bo_cu = el('input', { type: 'checkbox', checked: true });
    this.o_logo = el('div'); this.o_video = el('div');
    this.bao = { logo: nho(), video: nho() };
    this.chon = { logo: this.oChonGoc(), video: this.oChonGoc() };
    const thanh = (loai, chu, ...them) => el('div', { class: 'hang' }, 'Ảnh gốc:', this.chon[loai], nut(chu, () => this.layGoc(loai), 'chinh'), nut('Đổi thư mục gốc ảnh…', () => this.doiGoc()), ...them);
    const logo = el('section', {}, thanh('logo', 'Lấy ảnh', el('label', {}, this.bo_cu, 'Bỏ qua ảnh đã chèn logo'), cach(), 'Lưu vào thư mục của:', this.nv), this.bao.logo, this.o_logo);
    const video = el('section', {}, thanh('video', 'Lấy ảnh, clip gốc'), this.bao.video, this.o_video);
    video.addEventListener('roi', () => this.dungXem());
    this.tab = theTab([['Chèn logo', logo, () => this.moCongCu('logo')], ['Làm video', video, () => this.moCongCu('video')]], 'phu');
    this.e = el('section', { class: 'noi-dung' }, this.tab.e);
    this.e.addEventListener('roi', () => this.dungXem());
    this.dang_mo = 0;
    window.CAU_NOI = {                                   // 2 công cụ gọi ra ngoài qua đây
      noiLuu: () => this.nvDangChon()?.thu_muc_anh.replace(/\\/g, '/').split('/').pop() || '',
      luuAnh: (ten, blob, goc) => this.luuAnh(ten, blob, goc),
      thuMucNhanVien: () => this.thuMucNhanVien(),
      chonGoc: async () => { const h = await chonThuMuc('nh-goc'); if (h) await kv.ghi('goc', h); return h && this.thuMucNhanVien(); },
      hoiCo, hoiChu,
    };
  }
  oChonGoc() { return el('select', { 'aria-label': 'Thư mục ảnh gốc' }, el('option', { value: '' }, 'AnhGoc')); }
  dungXem() { this.khung.video?.contentWindow.postMessage({ nh: 'pause' }, location.origin); }

  /* ---------- thư mục ---------- */
  dsNhanVien() { const cfg = docConfig(); return cfg.nhan_vien?.length ? cfg.nhan_vien.filter(n => n.thu_muc_anh) : cfg.thu_muc_anh ? [{ ten: 'Ảnh chung', thu_muc_anh: cfg.thu_muc_anh }] : []; }
  nvDangChon() { return this.dsNhanVien().find(n => n.ten === this.nv.value) || null; }
  thuMucCha() { return cacDoan(this.dsNhanVien()[0]?.thu_muc_anh).slice(0, -1).join('/'); }
  duongDanGoc() { const cha = this.thuMucCha(); return docConfig().thu_muc_anh_goc || (cha ? cha + '/' : '') + 'AnhGoc'; }
  async thuMucNhanVien() { return await timThuMuc(this.thuMucCha()) || await kv.doc('goc') || null; }
  async doiGoc() {
    const p = await chonThuMucLayDuongDan(this.duongDanGoc());
    if (!p) return;
    const cfg = docConfig();
    if (this.dsNhanVien().some(n => cacDoan(n.thu_muc_anh).at(-1) === cacDoan(p).at(-1)))
      return baoTin('Không dùng được', 'Đây là thư mục ảnh chờ đăng của nhân viên. Ảnh gốc phải để ở thư mục riêng (ví dụ AnhGoc), nếu không ảnh chưa có logo sẽ bị đăng.');
    cfg.thu_muc_anh_goc = p;
    await luuConfig(cfg);
    await this.taiDsGoc();
  }
  /** Ghi tên thư mục con của AnhGoc vào ô chọn, để lấy riêng ảnh của từng người. */
  async taiDsGoc() {
    const p = this.duongDanGoc(), tm = await timThuMuc(p), ten = cacDoan(p).at(-1), con = [];
    if (tm) for await (const h of tm.values()) if (h.kind === 'directory' && !h.name.startsWith('.')) con.push(h.name);
    con.sort((a, b) => a.localeCompare(b, 'vi'));
    for (const o of Object.values(this.chon)) {
      const cu = o.value;
      o.replaceChildren(el('option', { value: '' }, `${ten} (tất cả)`), ...con.map(c => el('option', { value: c }, `${ten} / ${c}`)));
      o.value = con.includes(cu) ? cu : '';
    }
    return tm;
  }
  async docGoc(tm, tien_to = '') {
    const kq = [];
    for await (const h of tm.values()) {
      if (h.name.startsWith('.')) continue;
      if (h.kind === 'directory') kq.push(...await this.docGoc(h, tien_to + h.name + '/'));
      else kq.push({ h, rel: tien_to + h.name });
    }
    return kq;
  }
  async layGoc(loai) {
    if (!await kv.doc('goc') && !await kv.doc('tm:' + this.duongDanGoc())) return baoTin('Chưa chọn thư mục', 'Vào thẻ Cài đặt, bấm “Chọn…” ở mục Thư mục gốc trên máy này trước (mỗi máy làm 1 lần).');
    const con = this.chon[loai].value, p = this.duongDanGoc();
    let tm = await this.taiDsGoc();
    if (!tm) {
      if (!await hoiCo('Chưa có thư mục ảnh gốc', `Chưa thấy thư mục “${p}” trên máy này.\nTạo mới? Sau đó anh tải ảnh, clip từ điện thoại vào thư mục này trên Google Drive.`, 'Tạo thư mục', 'Thôi')) return;
      tm = await timThuMuc(p, true);
      await baoTin(tm ? 'Đã tạo' : 'Không tạo được', tm ? `Đã tạo “${p}”. Tải ảnh vào đó rồi bấm lại nút lấy ảnh.` : 'Kiểm tra lại Thư mục gốc ở thẻ Cài đặt.');
      return;
    }
    const bao = this.bao[loai];
    bao.textContent = 'Đang đọc thư mục ảnh gốc…';
    const tat_ca = await this.docGoc(con ? await tm.getDirectoryHandle(con) : tm, con ? con + '/' : '');
    const lay = tat_ca.filter(x => DUOI_GOC_ANH.test(x.h.name) || (loai === 'video' && DUOI_GOC_CLIP.test(x.h.name)));
    const heic = tat_ca.filter(x => /\.hei[cf]$/i.test(x.h.name)).length;
    const da = new Set(loai === 'logo' && this.bo_cu.checked ? await kv.doc('da_logo') || [] : []), files = [];
    for (const x of lay) { const file = await x.h.getFile(); if (!da.has(this.dauAnh(file))) files.push({ file, rel: x.rel }); }
    const bo = lay.length - files.length;
    bao.textContent = `${files.length ? `Đã lấy ${files.length} ${loai === 'logo' ? 'ảnh' : 'ảnh, clip'}` : 'Không có ảnh mới'} từ ${p}${con ? '/' + con : ''}.`
      + (bo ? ` Bỏ qua ${bo} ảnh đã chèn logo trên máy này.` : '') + (heic ? ` Có ${heic} ảnh HEIC của iPhone chưa đọc được: trên iPhone chọn Cài đặt → Camera → Định dạng → Tương thích nhất.` : '');
    if (files.length) (await this.moCongCu(loai)).contentWindow.postMessage({ nh: 'photos', files }, location.origin);
  }
  dauAnh(f) { return `${f.name}|${f.size}|${f.lastModified}`; }
  async luuAnh(ten, blob, goc) {
    const nv = this.nvDangChon();
    if (!nv) throw new Error('chưa có nhân viên, thêm ở thẻ Nhân viên trước');
    const tm = await timThuMuc(nv.thu_muc_anh, true);
    if (!tm) throw new Error(`chưa mở được thư mục ${nv.thu_muc_anh}; chọn Thư mục gốc ở thẻ Cài đặt`);
    const cham = ten.lastIndexOf('.'), dau = ten.slice(0, cham), duoi = ten.slice(cham);
    for (let i = 2; await coFile(tm, ten); i++) ten = `${dau}-${i}${duoi}`;
    await ghiFile(tm, ten, blob);
    if (goc) {                                           // nhớ ảnh đã làm để lần sau không lấy lại, đăng trùng
      const da = new Set(await kv.doc('da_logo') || []);
      da.add(this.dauAnh(goc));
      await kv.ghi('da_logo', [...da].slice(-5000));
    }
    return `${tm.name}/${ten}`;
  }

  /* ---------- 2 công cụ ---------- */
  async lamMoi() {
    const cu = this.nv.value, ds = this.dsNhanVien();
    this.nv.replaceChildren(...ds.map(n => el('option', { value: n.ten }, `${n.ten} (${cacDoan(n.thu_muc_anh).at(-1)})`)));
    if (ds.some(n => n.ten === cu)) this.nv.value = cu;
    if (await kv.doc('goc')) await this.taiDsGoc();      // xin quyền mở thư mục ngay lúc vừa bấm thẻ
    this.tab.mo(this.dang_mo);
  }
  /** Mở công cụ lần đầu thì tải, sau đó giữ nguyên để chuyển thẻ qua lại không mất việc đang làm. */
  moCongCu(loai) {
    this.dang_mo = loai === 'logo' ? 0 : 1;
    if (this.khung[loai]) { if (loai === 'logo') this.khung.logo.contentWindow.postMessage({ nh: 'noi-luu' }, location.origin); return this.khung[loai].xong; }
    const [file, ten] = loai === 'logo' ? ['chen-logo.html', 'Chèn logo'] : ['lam-video.html', 'Làm video'];
    const k = this.khung[loai] = el('iframe', { class: 'cong-cu', title: ten, src: `${file}?ban=${BAN_ONLINE}`, allow: 'clipboard-write' });
    k.xong = new Promise(ok => { k.addEventListener('load', () => ok(k), { once: true }); });
    this['o_' + loai].replaceChildren(k);
    return k.xong;
  }
}
