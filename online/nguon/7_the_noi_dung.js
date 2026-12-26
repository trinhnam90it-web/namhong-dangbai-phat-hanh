/* Thẻ Nội dung: Chèn logo và Làm video (cong-cu/*.html, lấy từ Công cụ Nam Hồng 2.19).
   Ảnh gốc từ điện thoại nằm ở AnhGoc. Ảnh có logo lưu vào một thư mục tự chọn (Làm video lấy ảnh từ đó),
   anh Nam tự chia ảnh về thư mục từng kinh doanh, thường nằm trong chính thư mục đó.
   Làm video: mỗi người một khung riêng chạy song song, lấy ảnh và lưu video ở cùng một thư mục của người đó
   (khung.thu_muc nếu chọn riêng, không thì thư mục ảnh ở thẻ Nhân viên). Cài đặt khung_video {so, dang_mo, ds: [{id, ten, nv, thu_muc}], bo}. */
const DUOI_GOC_ANH = /\.(jpe?g|png|webp)$/i, DUOI_GOC_CLIP = /\.(mp4|mov|m4v|webm)$/i;

class TheNoiDung {
  constructor() {
    this.khung = {}; this.kv = {}; this.tien_do = {};     // kv: các khung Làm video đang mở, theo id
    this.thanh_nv = el('div', { class: 'hang ds-khung', role: 'tablist', 'aria-label': 'Làm video cho' }); this.hop_khung = el('div', { class: 'hop-khung' });
    this.ten_luu = el('b');
    this.nut_bo = nut('Bỏ', () => this.datNoiLuu(''));
    this.bo_cu = el('input', { type: 'checkbox', checked: true });
    this.o_logo = el('div'); this.o_video = el('div');
    this.bao = { logo: nho(), video: nho() };
    this.chon_goc = el('select', { 'aria-label': 'Thư mục ảnh gốc' }, el('option', { value: '' }, 'AnhGoc'));
    this.ten_khung = el('span'); this.tm_khung = el('b'); this.mo_duoc = {};
    const logo = el('section', {}, hangNut('Ảnh gốc:', this.chon_goc, nut('Lấy ảnh', () => this.layGoc(), 'chinh'), nut('Chọn từng ảnh…', () => this.chonAnh('logo')), nut('Đổi thư mục gốc ảnh…', () => this.doiGoc()), el('label', {}, this.bo_cu, 'Bỏ qua ảnh đã chèn logo')),
      hangNut('Ảnh xong lưu vào:', this.ten_luu, nut('Chọn thư mục…', () => this.chonNoiLuu()), this.nut_bo), this.bao.logo, this.o_logo);
    this.o_video.append(this.hop_khung);
    const video = el('section', {}, this.thanh_nv,
      hangNut(this.ten_khung, this.tm_khung, nut('Chọn thư mục…', () => this.chonThuMucKhung(this.dsKhung().dang_mo))),
      hangNut(nut('Lấy ảnh, clip', () => this.layAnhKhung(), 'chinh'), nut('Chọn từng ảnh…', () => this.chonAnh('video')), nho('Ảnh lấy từ thư mục này, video xuất ra cũng lưu vào đây.')), this.bao.video, this.o_video);
    video.addEventListener('roi', () => this.dungXem());
    this.tab = theTab([['Chèn logo', logo, () => this.moCongCu('logo')], ['Làm video', video, () => this.moCongCu('video')]], 'phu');
    this.dong_bo = new DongBo(this);
    this.e = el('section', { class: 'noi-dung' }, this.dong_bo.e, this.tab.e);
    this.e.addEventListener('roi', () => { this.dungXem(); this.dong_bo.hen(); });
    this.dang_mo = 0;
    window.CAU_NOI = {                                   // 2 công cụ gọi ra ngoài qua đây
      dau_ls: DAU_LS,
      noiLuu: () => cacDoan(docConfig().thu_muc_anh_logo).at(-1) || '',
      moNoiLuu: () => this.moNoiLuu(),
      luuAnh: (ten, blob, goc) => this.luuAnh(ten, blob, goc),
      // kho nhạc: mỗi máy chọn một lần, mọi khung dùng chung; chỉ xin quyền đọc, không ghi gì vào đó
      khoNhac: async hoi => { const h = await kv.doc('tm_nhac'); return h && { h, duoc: hoi ? await xinQuyen(h, 'read') : !h.queryPermission || await h.queryPermission({ mode: 'read' }) === 'granted' }; },
      chonKhoNhac: async () => { const h = await chonThuMuc('nh-kho', 'read'); if (h) { await kv.ghi('tm_nhac', h); for (const k of Object.values(this.kv)) k.contentWindow?.postMessage({ nh: 'kho' }, location.origin); } return !!h; },
      thuMucNhanVien: () => this.thuMucNhanVien(), gocDrive: () => kv.doc('goc'),
      hoiCo, hoiChu,
      thuMucKhung: id => this.thuMucKhung(id),
      chonThuMucKhung: id => this.chonThuMucKhung(id),
      dangTuKhung: id => !!this.nvCuaKhung(id) && !this.dsKhung().ds.find(k => k.id === id).thu_muc,   // Trang chính có đăng từ thư mục của khung này không
      daVideo: ds => this.nhoDaVideo(ds),
      tienDo: (id, chu) => { this.tien_do[id] = chu; const o = this.thanh_nv.querySelector(`[data-id="${id}"] .tien-do`); if (o) o.textContent = chu; },
      ghiViec: (o, id) => db('nhat_ky', 'readwrite', s => s.add([bayGioChu(), id ? this.dsKhung().ds.find(k => k.id === id)?.ten || '' : '', o.tool === 'video' ? 'làm video' : 'chèn logo', '', `${o.qty} ${o.tool === 'video' ? 'video' : 'ảnh'} · ${o.note || ''}`])),
    };
  }
  dungXem(tru) { for (const [id, k] of Object.entries(this.kv)) if (id !== tru) k.contentWindow?.postMessage({ nh: 'pause' }, location.origin); }

  /* ---------- Làm video: mỗi người một khung ---------- */
  /** Danh sách khung. Đã khai nhân viên thì mỗi nhân viên một khung; chưa khai thì 5 khung như Công cụ Nam Hồng. */
  dsKhung() {
    const cfg = docConfig(), nv = (cfg.nhan_vien || []).filter(n => n.thu_muc_anh).map(n => n.ten);
    const kh = { so: 0, dang_mo: '', ds: [], bo: [], ...cfg.khung_video };
    const them = (ten, nv_) => { kh.so++; kh.ds.push({ id: 'e' + kh.so, ten, nv: nv_ }); };
    kh.ds = kh.ds.filter(k => !k.nv || nv.includes(k.nv));
    kh.bo = kh.bo.filter(t => nv.includes(t));
    if (nv.length) kh.ds = kh.ds.filter(k => k.nv || !/^Nhân viên \d+$/.test(k.ten) || this.kv[k.id]);
    for (const t of nv) if (!kh.ds.some(k => k.nv === t) && !kh.bo.includes(t)) them(t, t);
    if (!kh.ds.length) { if (nv.length) { kh.bo = []; nv.forEach(t => them(t, t)); } else for (let i = 1; i <= 5; i++) them('Nhân viên ' + i, ''); }
    if (!kh.ds.some(k => k.id === kh.dang_mo)) kh.dang_mo = kh.ds[0].id;
    return kh;
  }
  async luuKhung(kh) { const cfg = docConfig(); cfg.khung_video = kh; await luuConfig(cfg); this.dong_bo.hen(); }
  nvCuaKhung(id) { const ten = this.dsKhung().ds.find(k => k.id === id)?.nv; return ten ? docConfig().nhan_vien.find(n => n.ten === ten) : null; }
  duongDanKhung(id) { return this.dsKhung().ds.find(k => k.id === id)?.thu_muc || this.nvCuaKhung(id)?.thu_muc_anh || ''; }
  /** Thư mục của một khung. Chưa chọn hoặc máy này chưa mở được thì trả về null, không tự tạo, không lấy của người khác. */
  async thuMucKhung(id) {
    const p = this.duongDanKhung(id), h = await timThuMuc(p);
    this.mo_duoc[id] = h ? p : '';
    this.veThuMucKhung();
    return h;
  }
  veThuMucKhung() {
    const kh = this.dsKhung(), k = kh.ds.find(x => x.id === kh.dang_mo), p = this.duongDanKhung(k.id);
    this.ten_khung.textContent = `Thư mục của ${k.ten}:`;
    this.tm_khung.textContent = !p ? 'chưa chọn' : p + (this.mo_duoc[k.id] === '' ? ' (máy này chưa mở được, bấm Chọn thư mục…)' : '');
  }
  /** Chọn thư mục vừa lấy ảnh vừa lưu video cho một người. Chỉ đổi nơi Trang chính đăng khi anh đồng ý. */
  async chonThuMucKhung(id) {
    if (this.tien_do[id]) { await baoTin('Đang làm video', 'Chờ khung này làm xong video rồi hãy đổi thư mục.'); return false; }
    const p = await chonThuMucLayDuongDan(this.duongDanKhung(id));
    if (!p) return false;
    const h = await timThuMuc(p), goc = await timThuMuc(this.duongDanGoc());
    if (!h) return false;
    if (goc && await goc.resolve(h)) { await baoTin('Chọn thư mục khác', 'Đây là thư mục ảnh gốc, ảnh trong này chưa có logo. Chọn thư mục đã chia ảnh có logo cho người này.'); return false; }
    const la = async q => { if (q === p) return true; const r = q && await kv.doc('tm:' + q); return !!r && r.isSameEntry(h); };
    const ten = this.dsKhung().ds.find(k => k.id === id).ten;
    for (const x of this.dsKhung().ds) if (x.id !== id && await la(this.duongDanKhung(x.id)) && !await hoiCo('Trùng thư mục', `Thư mục “${h.name}” đang là của ${x.ten}.\nVẫn dùng cho ${ten}?`)) return false;
    const nv = this.nvCuaKhung(id), giong = nv && await la(nv.thu_muc_anh);
    const dang = nv && !giong && await hoiCo('Dùng thư mục này để đăng bài?', `Trang chính đang đăng ảnh, video của ${ten} từ:\n${nv.thu_muc_anh}\n\nTừ giờ đăng từ thư mục vừa chọn luôn?\n${p}`, 'Đăng từ thư mục mới', 'Giữ như cũ');
    const cfg = docConfig(), kh = this.dsKhung(), k = kh.ds.find(x => x.id === id);
    if (dang) { cfg.thu_muc_anh_goc = this.duongDanGoc(); cfg.nhan_vien.find(n => n.ten === nv.ten).thu_muc_anh = p; }   // giữ nguyên chỗ AnhGoc đang dùng
    if (giong || dang) delete k.thu_muc; else k.thu_muc = p;
    cfg.khung_video = kh;
    await luuConfig(cfg);
    this.mo_duoc[id] = this.duongDanKhung(id);
    this.veThuMucKhung();
    if (this.kv[id]) { this.kv[id].duong_dan = this.duongDanKhung(id); this.kv[id].contentWindow.postMessage({ nh: 'thu-muc' }, location.origin); }
    return true;
  }
  async layAnhKhung() {
    const id = this.dsKhung().dang_mo;
    if (!await this.thuMucKhung(id) && !await this.chonThuMucKhung(id)) return;
    this.bao.video.textContent = '';
    (await this.moKhung(id)).contentWindow.postMessage({ nh: 'lay' }, location.origin);
  }
  nhoDaVideo(ds) { return kv.doc('da_video').then(cu => kv.ghi('da_video', [...new Set([...cu || [], ...ds.map(f => this.dauAnh(f))])].slice(-5000))); }
  dangLamVideo() { return Object.entries(this.tien_do).some(([id, t]) => t && this.kv[id]); }
  veThanhNv(kh) {
    this.thanh_nv.replaceChildren('Làm video cho:', ...kh.ds.map(k => {
      const mo_ = k.id === kh.dang_mo;
      return el('span', { class: 'khung-nv' + (mo_ ? ' dang' : ''), 'data-id': k.id }, el('button', { type: 'button', role: 'tab', 'aria-selected': String(mo_), onclick: () => this.moKhung(k.id) }, k.ten, ' ', el('span', { class: 'tien-do' }, this.tien_do[k.id] || '')),
        mo_ && nut('✎', () => this.doiTenKhung(k.id), 'nho-nut'), mo_ && kh.ds.length > 1 && nut('✕', () => this.boKhung(k.id), 'nho-nut'));
    }), nut('+ Thêm người', () => this.themKhung()));
    for (const [i, t] of [[0, 'Đổi tên'], [1, 'Bỏ khung này']]) this.thanh_nv.querySelectorAll('.nho-nut')[i]?.setAttribute('aria-label', t);
  }
  async moKhung(id) {
    const kh = this.dsKhung();
    if (id && kh.ds.some(k => k.id === id)) kh.dang_mo = id;
    if (JSON.stringify(kh) !== JSON.stringify(docConfig().khung_video)) await this.luuKhung(kh);
    for (const i of Object.keys(this.kv)) if (!kh.ds.some(k => k.id === i)) { this.kv[i].remove(); delete this.kv[i]; delete this.tien_do[i]; }
    const moi = kh.dang_mo;
    let k = this.kv[moi];
    if (!k) {
      k = this.kv[moi] = this.taoKhung('lam-video.html', '#emp=' + moi, 'Làm video – ' + kh.ds.find(x => x.id === moi).ten);
      this.hop_khung.append(k);
    }
    for (const [i, x] of Object.entries(this.kv)) x.classList.toggle('dang', i === moi);
    this.dungXem(moi);
    this.veThanhNv(kh); this.veThuMucKhung();
    if (k.duong_dan !== undefined && k.duong_dan !== this.duongDanKhung(moi)) k.contentWindow.postMessage({ nh: 'thu-muc' }, location.origin);   // vừa đổi thư mục ở thẻ Nhân viên
    k.duong_dan = this.duongDanKhung(moi);
    return k.xong;
  }
  async doiTenKhung(id) {
    const ten = await hoiChu('Đổi tên', 'Tên người làm video:', this.dsKhung().ds.find(k => k.id === id).ten);
    if (!ten?.trim()) return;
    const kh = this.dsKhung();
    kh.ds.find(k => k.id === id).ten = ten.trim().slice(0, 30);
    await this.luuKhung(kh); this.veThanhNv(kh); this.veThuMucKhung();
  }
  async themKhung() {
    const ten = await hoiChu('Thêm người', 'Tên người làm video:');
    if (!ten?.trim()) return;
    const kh = this.dsKhung();
    const nv = kh.bo.find(t => chuanTen(t) === chuanTen(ten)) || '';   // nhân viên từng bị bỏ khung: nối lại đúng thư mục
    kh.bo = kh.bo.filter(t => t !== nv);
    kh.so++; kh.ds.push({ id: 'e' + kh.so, ten: ten.trim().slice(0, 30), nv });
    await this.luuKhung(kh); await this.moKhung('e' + kh.so);
  }
  async boKhung(id) {
    if (this.tien_do[id]) return baoTin('Đang làm video', 'Chờ khung này làm xong video rồi hãy bỏ.');
    const k = this.dsKhung().ds.find(x => x.id === id);
    if (!await hoiCo('Bỏ khung', `Bỏ khung làm video của ${k.ten}?\nẢnh, video trong thư mục và nhân viên ở thẻ Nhân viên vẫn giữ nguyên.`)) return;
    const kh = this.dsKhung();
    kh.ds = kh.ds.filter(x => x.id !== id);
    if (k.nv) kh.bo.push(k.nv);
    await this.luuKhung(kh); await this.moKhung();
  }

  baoNoiLuu() {
    const p = docConfig().thu_muc_anh_logo;
    this.ten_luu.textContent = p || 'chưa chọn';
    this.nut_bo.hidden = !p;
    this.khung.logo?.contentWindow.postMessage({ nh: 'noi-luu' }, location.origin);
  }
  async datNoiLuu(p) {
    const cfg = docConfig();
    cfg.thu_muc_anh_logo = p;
    await luuConfig(cfg);
    this.baoNoiLuu();
    await this.taiDsGoc();
  }
  async chonNoiLuu() {
    const p = await chonThuMucLayDuongDan(docConfig().thu_muc_anh_logo);
    if (!p) return;
    const h = await timThuMuc(p), goc = await timThuMuc(this.duongDanGoc());
    if (h && goc && await goc.resolve(h)) return baoTin('Chọn thư mục khác', 'Thư mục này nằm trong thư mục ảnh gốc. Lưu vào đây thì ảnh đã có logo lẫn với ảnh gốc và bị chèn logo lần nữa.');
    await this.datNoiLuu(p);
  }

  /** Trước khi xuất ảnh: nơi lưu phải mở được. Chưa được (máy mới, thư mục đổi tên) thì chọn lại ngay, không để chạy xong mới báo lỗi. */
  async moNoiLuu() {
    const p = docConfig().thu_muc_anh_logo;
    if (p && await timThuMuc(p)) return true;
    if (!await hop('Chọn thư mục lưu ảnh', doanChu(p ? `Máy này chưa mở được thư mục “${p}”. Chọn lại thư mục để lưu ảnh đã chèn logo.` : 'Chọn thư mục để lưu ảnh đã chèn logo.'), [['Chọn thư mục', true, 'chinh'], ['Hủy', null]])) return false;
    await this.chonNoiLuu();
    return !!await timThuMuc(docConfig().thu_muc_anh_logo);
  }

  /* ---------- thư mục ---------- */
  dsNhanVien() { const cfg = docConfig(); return cfg.nhan_vien?.length ? cfg.nhan_vien.filter(n => n.thu_muc_anh) : cfg.thu_muc_anh ? [{ ten: 'Ảnh chung', thu_muc_anh: cfg.thu_muc_anh }] : []; }
  thuMucCha() { return cacDoan(this.dsNhanVien()[0]?.thu_muc_anh).slice(0, -1).join('/'); }
  /** Mặc định AnhGoc nằm cạnh các thư mục nhân viên; thư mục nhân viên nằm trong thư mục ảnh đã chèn logo thì tính từ ngoài thư mục đó. */
  duongDanGoc() {
    const d = cacDoan(this.thuMucCha()), i = d.indexOf(cacDoan(docConfig().thu_muc_anh_logo).at(-1)), cha = (i < 0 ? d : d.slice(0, i)).join('/');
    return docConfig().thu_muc_anh_goc || (cha ? cha + '/' : '') + 'AnhGoc';
  }
  /** Nơi tìm kho nhạc KhoNhac. */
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
    const o = this.chon_goc, cu = o.value;
    o.replaceChildren(el('option', { value: '' }, `${ten} (tất cả)`), ...con.map(c => el('option', { value: c }, `${ten} / ${c}`)));
    o.value = con.includes(cu) ? cu : '';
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
  async layGoc() {
    if (!await kv.doc('goc') && !await kv.doc('tm:' + this.duongDanGoc())) return baoTin('Chưa chọn thư mục', 'Vào thẻ Cài đặt, bấm “Chọn…” ở mục Thư mục gốc trên máy này trước (mỗi máy làm 1 lần).');
    const con = this.chon_goc.value, p = this.duongDanGoc();
    let tm = await this.taiDsGoc();
    if (!tm) {
      if (!await hoiCo('Chưa có thư mục ảnh gốc', `Chưa thấy thư mục “${p}” trên máy này.\nTạo mới? Sau đó anh tải ảnh, clip từ điện thoại vào thư mục này trên Google Drive.`, 'Tạo thư mục', 'Thôi')) return;
      tm = await timThuMuc(p, true);
      await baoTin(tm ? 'Đã tạo' : 'Không tạo được', tm ? `Đã tạo “${p}”. Tải ảnh vào đó rồi bấm lại nút lấy ảnh.` : 'Kiểm tra lại Thư mục gốc ở thẻ Cài đặt.');
      return;
    }
    const bao = this.bao.logo;
    bao.textContent = 'Đang đọc thư mục ảnh gốc…';
    const tat_ca = await this.docGoc(con ? await tm.getDirectoryHandle(con) : tm, con ? con + '/' : '');
    const lay = tat_ca.filter(x => DUOI_GOC_ANH.test(x.h.name));
    const heic = tat_ca.filter(x => /\.hei[cf]$/i.test(x.h.name)).length;
    const da = new Set(this.bo_cu.checked ? await kv.doc('da_logo') || [] : []), files = [];
    for (const x of lay) { const file = await x.h.getFile(); if (!da.has(this.dauAnh(file))) files.push({ file, rel: x.rel }); }
    const bo = lay.length - files.length;
    bao.textContent = `${files.length ? `Đã lấy ${files.length} ảnh` : 'Không có ảnh mới'} từ ${p}${con ? '/' + con : ''}.`
      + (bo ? ` Bỏ qua ${bo} ảnh đã chèn logo trên máy này.` : '') + (heic ? ` Có ${heic} ảnh HEIC của iPhone chưa đọc được: trên iPhone chọn Cài đặt → Camera → Định dạng → Tương thích nhất.` : '');
    if (files.length) await this.guiAnh('logo', files);
  }
  /** Chọn từng ảnh theo thứ tự rồi đưa sang công cụ (như thẻ Tải ảnh của Công cụ Nam Hồng). */
  async chonAnh(loai) {
    const cua_khung = loai === 'video', id = this.dsKhung().dang_mo, con = cua_khung ? '' : this.chon_goc.value;
    if (cua_khung && !await this.thuMucKhung(id) && !await this.chonThuMucKhung(id)) return;
    const p = cua_khung ? this.duongDanKhung(id) : this.duongDanGoc();
    let tm = await timThuMuc(p);
    if (!tm) return this.layGoc();                       // đã có phần hướng dẫn khi chưa có thư mục
    if (con) tm = await tm.getDirectoryHandle(con);
    const ds = [], da_logo = new Set(await kv.doc('da_logo') || []), da_video = new Set(await kv.doc('da_video') || []);
    this.bao[loai].textContent = 'Đang đọc thư mục…';
    for (const x of cua_khung ? (await this.docGoc(tm)).filter(x => /^(clip[^/]*\/)?[^/]+$/i.test(x.rel) && !/^video_\d{4}-\d\d-\d\d/i.test(x.rel)) : await this.docGoc(tm, con ? con + '/' : ''))
      if (DUOI_GOC_ANH.test(x.h.name) || (loai === 'video' && DUOI_GOC_CLIP.test(x.h.name))) ds.push({ rel: x.rel, file: await x.h.getFile() });
    this.bao[loai].textContent = '';
    if (!ds.length) return baoTin('Chưa có ảnh', `Thư mục ${p} chưa có ảnh nào.`);
    ds.sort((a, b) => b.file.lastModified - a.file.lastModified);
    const chon = [], url = [], dem = nho();
    let mo_ = true, hang_doi = Promise.resolve();
    const ve = () => { ds.forEach(d => { const i = chon.indexOf(d); d.o.classList.toggle('co', i >= 0); d.so.textContent = i >= 0 ? i + 1 : ''; d.nut.setAttribute('aria-pressed', String(i >= 0)); }); dem.textContent = `Đang chọn ${chon.length} / ${ds.length}. Bấm ảnh theo thứ tự muốn đưa sang.`; };
    const anhNho = async d => {                          // ảnh thu nhỏ, làm lần lượt khi cuộn tới để không nặng máy
      if (!mo_) return;
      const u = URL.createObjectURL(d.file); url.push(u);
      if (!DUOI_GOC_ANH.test(d.file.name)) { d.hinh.replaceWith(el('video', { src: u, muted: true, preload: 'metadata' })); return; }
      try {
        const b = await createImageBitmap(d.file, { resizeWidth: 240, resizeQuality: 'medium' }), c = el('canvas', { width: b.width, height: b.height });
        c.getContext('2d').drawImage(b, 0, 0); b.close(); d.hinh.replaceWith(c);
      } catch (e) { d.hinh.textContent = 'Không đọc được'; }
    };
    const luoi = el('div', { class: 'luoi-anh' }), theo = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { theo.unobserve(e.target); const d = ds.find(x => x.o === e.target); hang_doi = hang_doi.then(() => anhNho(d)); } }, { rootMargin: '300px' });
    const xemTo = d => { const u = URL.createObjectURL(d.file); return hop(d.rel, DUOI_GOC_ANH.test(d.file.name) ? el('img', { class: 'xem-to', src: u, alt: d.rel }) : el('video', { class: 'xem-to', src: u, controls: true }), [['Đóng', true]], 1100).then(() => URL.revokeObjectURL(u)); };
    for (const d of ds) {
      const k = this.dauAnh(d.file), nhan = [da_logo.has(k) && 'Đã chèn logo', da_video.has(k) && 'Đã làm video'].filter(Boolean).join(' · ');
      d.hinh = el('span', { class: 'cho-anh' }); d.so = el('i');
      d.nut = el('button', { type: 'button', title: d.rel, 'aria-label': 'Chọn ' + d.rel, onclick: () => { const i = chon.indexOf(d); if (i >= 0) chon.splice(i, 1); else chon.push(d); ve(); } }, d.hinh, d.so);
      d.o = el('div', { class: 'o-anh' }, d.nut, el('div', { class: 'hang sat' }, el('span', { class: 'ten-anh', title: d.rel }, d.rel.split('/').pop()), nut('Xem to', () => xemTo(d))), nhan && nho(nhan));
      luoi.append(d.o); theo.observe(d.o);
    }
    ve();
    const dong_y = await hop(loai === 'logo' ? 'Chọn ảnh đưa vào Chèn logo' : `Chọn ảnh, clip đưa vào Làm video`, [hangNut(nut('Chọn hết', () => { chon.splice(0, chon.length, ...ds); ve(); }), nut('Bỏ hết', () => { chon.length = 0; ve(); }), dem), luoi],
      [['Đưa ảnh đã chọn sang', async () => { if (chon.length) return true; await baoTin('Chưa chọn ảnh', 'Bấm vào ít nhất một ảnh.'); return undefined; }, 'chinh'], ['Hủy', null]], 1100);
    mo_ = false; theo.disconnect(); url.forEach(u => URL.revokeObjectURL(u));
    if (dong_y) await this.guiAnh(loai, chon.map(({ file, rel }) => ({ file, rel })), { thu_tu: true }, `Đã đưa ${chon.length} ảnh đã chọn sang.`);
  }
  async guiAnh(loai, files, them, bao) {
    (await this.moCongCu(loai)).contentWindow.postMessage({ nh: 'photos', files, ...them }, location.origin);
    if (bao) this.bao[loai].textContent = bao;
    if (loai === 'video') await this.nhoDaVideo(files.map(f => f.file));
  }
  dauAnh(f) { return `${f.name}|${f.size}|${f.lastModified}`; }
  async luuAnh(ten, blob, goc) {
    const p = docConfig().thu_muc_anh_logo, tm = await timThuMuc(p);
    if (!tm) throw new Error(p ? `chưa mở được thư mục ${p}` : 'chưa chọn nơi lưu ảnh');
    const cham = ten.lastIndexOf('.'), dau = ten.slice(0, cham), duoi = ten.slice(cham);
    let t = ten;
    for (let i = 2; await coFile(tm, t); i++) t = `${dau}-${i}${duoi}`;
    await ghiFile(tm, t, blob);
    if (goc) {                                           // nhớ ảnh đã làm để lần sau không lấy lại, đăng trùng
      const da = new Set(await kv.doc('da_logo') || []);
      da.add(this.dauAnh(goc));
      await kv.ghi('da_logo', [...da].slice(-5000));
    }
    return `${tm.name}/${t}`;
  }

  /* ---------- 2 công cụ ---------- */
  async lamMoi() {
    this.baoNoiLuu();
    await this.taiDsGoc();      // xin quyền mở thư mục ngay lúc vừa bấm thẻ
    if (await thuMucPhanMem()) await this.dong_bo.chay(true); else this.dong_bo.bao('Chọn Thư mục phần mềm ở thẻ Cài đặt để dùng chung cài đặt hai máy');   // nhận cài đặt trước khi mở công cụ
    this.san_sang = true;
    this.tab.mo(this.dang_mo);
  }
  /** Mở công cụ lần đầu thì tải, sau đó giữ nguyên để chuyển thẻ qua lại không mất việc đang làm. */
  moCongCu(loai) {
    this.dang_mo = loai === 'logo' ? 0 : 1;
    if (loai === 'video') return this.moKhung();
    if (this.khung.logo) { this.khung.logo.contentWindow.postMessage({ nh: 'noi-luu' }, location.origin); return this.khung.logo.xong; }
    this.o_logo.replaceChildren(this.khung.logo = this.taoKhung('chen-logo.html', '', 'Chèn logo'));
    return this.khung.logo.xong;
  }
  taoKhung(file, duoi, ten) {
    const k = el('iframe', { class: 'cong-cu', title: ten, src: `${file}?ban=${MA_DUNG || PHIEN_BAN}${duoi}`, allow: 'clipboard-write' });
    k.xong = new Promise(ok => { k.addEventListener('load', () => ok(k), { once: true }); });
    return k;
  }
}
