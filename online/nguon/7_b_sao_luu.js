/* Sao lưu toàn bộ dữ liệu của máy này vào MỘT file có mật khẩu, và khôi phục từ file đó (thẻ Hệ thống).
   File chứa mã Facebook, khóa bí mật nên luôn mã hóa: PBKDF2-SHA256 + AES-GCM, làm ngay trong trình duyệt, không gửi đi đâu.
   Dạng file: một dòng JSON {nhan, dang, phien_ban, luc, vong, muoi, iv} + xuống dòng + phần đã mã hóa.
   Không chép được: quyền mở thư mục (goc, tm_du_lieu, tm_backup, tm_nhac, tm:…) vì trình duyệt cấp theo từng máy. */
const NHAN_SL = 'NamHongDangBai-SaoLuu', VONG_SL = 600000;
const KHOA_KHONG_CHEP = /^(goc|tm_phan_mem|he_thong|tm_du_lieu|tm_backup|tm_nhac|khoa_drive|dl_drive|dong_bo|ban_demo|nhan_demo|truoc_nhan_demo|truoc_khoi_phuc|lan_sao_luu|lan_backup)$|^tm:/;
const LS_CONG_CU = /^(wm-|vd-|e:)/;
const laThuMuc = v => typeof FileSystemHandle !== 'undefined' && v instanceof FileSystemHandle;
const soBan = v => String(v).split('.').reduce((t, x) => t * 1000 + +x, 0);

/** Mọi cặp khóa, giá trị trong một bảng IndexedDB, bỏ các thư mục. */
async function docBang(kho) {
  const khoa = await trongKho(kho, 'readonly', s => s.getAllKeys()), gt = await trongKho(kho, 'readonly', s => s.getAll()), o = {};
  khoa.forEach((k, i) => { if (!laThuMuc(gt[i])) o[k] = gt[i]; });
  return o;
}
async function gomDuLieu() {
  const d = { kv: {}, nhat_ky: await db('nhat_ky', 'readonly', s => s.getAll()), ls: {}, logo: await trongKho(KHO_LOGO, 'readonly', s => s.getAll()), video: {}, dong_bo: (await kv.doc('dong_bo'))?.muc || {} };
  for (const k of await kv.khoa('')) if (!KHOA_KHONG_CHEP.test(k)) d.kv[k] = await kv.doc(k);
  d.kv.config = docConfig();
  for (const k of Object.keys(localStorage).sort((a, b) => a.startsWith('demo:') - b.startsWith('demo:'))) {   // demo: giá trị riêng của demo đè lên giá trị đọc nhờ của bản chính
    const x = DAU_LS && k.startsWith(DAU_LS) ? k.slice(DAU_LS.length) : k;
    if (LS_CONG_CU.test(x)) d.ls[x] = localStorage.getItem(k);
  }
  for (const id of ['', ...(d.kv.config.khung_video?.ds || []).map(k => k.id)]) d.video[id] = await docBang(khoKhung(id));
  return d;
}
/** Ghi đè dữ liệu của máy này bằng d. Thư mục đã chọn trên máy được giữ lại.
    noi_tiep: d là bản mới của máy kia, giữ luôn dấu các lần sửa để đồng bộ logo, video hiểu đúng bản nào mới. */
async function thayDuLieu(d, noi_tiep) {
  const khung_cu = (docConfig().khung_video?.ds || []).map(k => k.id);
  for (const k of Object.keys(localStorage)) if (k.startsWith(DAU_LS) && LS_CONG_CU.test(k.slice(DAU_LS.length))) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(d.ls)) localStorage.setItem(DAU_LS + k, v);
  await trongKho(KHO_LOGO, 'readwrite', s => { if (!LA_DEMO) s.clear(); for (const x of d.logo) s.put(x); });   // thư viện logo và kho chung cũ dùng chung với bản chính: demo không xóa
  for (const id of new Set([...khung_cu, ...Object.keys(d.video)])) {
    if (!id && LA_DEMO) continue;
    const cu = Object.keys(await docBang(khoKhung(id))), moi = d.video[id] || {};
    await trongKho(khoKhung(id), 'readwrite', s => { for (const k of cu) s.delete(k); for (const [k, v] of Object.entries(moi)) s.put(v, k); });
  }
  const bo = (await kv.khoa('')).filter(k => !KHOA_KHONG_CHEP.test(k)), dbo = await kv.doc('dong_bo');
  await db('kv', 'readwrite', s => {
    for (const k of bo) s.delete(k);
    for (const [k, v] of Object.entries(d.kv)) if (!KHOA_KHONG_CHEP.test(k)) s.put(v, k);
    if (dbo) s.put({ may: dbo.may, muc: noi_tiep && d.dong_bo || {} }, 'dong_bo');   // khôi phục bản cũ: cài đặt vừa thay khác trên Drive thì lần đồng bộ tới sẽ hỏi
  });
  await db('nhat_ky', 'readwrite', s => { s.clear(); for (const x of d.nhat_ky) s.add(x); });
}

/* ---------- đóng gói: [độ dài JSON 4 byte][JSON][các file nối liền] ---------- */
async function dongGoi(d) {
  const manh = []; let dai = 0;
  const di = async v => {
    if (v instanceof Blob) { const m = { $tep: [dai, v.size], loai: v.type, ten: v.name }; manh.push(v); dai += v.size; return m; }
    if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await di(x)); return o; }
    if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) if (!laThuMuc(x)) o[k] = await di(x); return o; }
    return v;
  };
  const j = new TextEncoder().encode(JSON.stringify(await di(d))), n = new Uint8Array(4);
  new DataView(n.buffer).setUint32(0, j.length);
  return new Blob([n, j, ...manh]).arrayBuffer();
}
function moGoi(b) {
  const n = new DataView(b).getUint32(0), dau = 4 + n;
  return JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)), (k, v) => {
    if (!v?.$tep) return v;
    const manh = [b.slice(dau + v.$tep[0], dau + v.$tep[0] + v.$tep[1])];
    return v.ten ? new File(manh, v.ten, { type: v.loai }) : new Blob(manh, { type: v.loai });
  });
}
const b64 = u => btoa(String.fromCharCode(...u)), tuB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const khoaGoc = mk => crypto.subtle.importKey('raw', new TextEncoder().encode(mk.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
/** mk: mật khẩu dạng chữ, hoặc khóa đã nhớ trên máy (khoaGoc). */
async function khoaTuMatKhau(mk, muoi, vong) {
  const g = typeof mk === 'string' ? await khoaGoc(mk) : mk;
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: muoi, iterations: vong }, g, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function maHoa(d, mk, them = {}) {
  const muoi = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const dau = JSON.stringify({ nhan: NHAN_SL, dang: 1, phien_ban: PHIEN_BAN, luc: bayGioChu(), vong: VONG_SL, muoi: b64(muoi), iv: b64(iv), ...them });
  const kin = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(dau) }, await khoaTuMatKhau(mk, muoi, VONG_SL), await dongGoi(d));
  return new Blob([dau, '\n', kin], { type: 'application/octet-stream' });
}
/** Đọc dòng đầu, chưa cần mật khẩu. Không phải file sao lưu thì trả null. */
async function docDauSaoLuu(f) {
  const u = new Uint8Array(await f.arrayBuffer()), i = u.indexOf(10);
  if (i < 0 || i > 20000) return null;
  try {
    const chu = new TextDecoder().decode(u.subarray(0, i)), o = JSON.parse(chu);
    return o.nhan === NHAN_SL && o.dang === 1 && o.vong <= 5e6 ? { ...o, chu, kin: u.slice(i + 1) } : null;
  } catch (e) { return null; }
}
async function giaiMa(o, mk) {
  const khoa = await khoaTuMatKhau(mk, tuB64(o.muoi), o.vong);
  let ro;
  try { ro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tuB64(o.iv), additionalData: new TextEncoder().encode(o.chu) }, khoa, o.kin); } catch (e) { return null; }
  const d = moGoi(ro);
  if (!d.kv?.config || !Array.isArray(d.nhat_ky) || !Array.isArray(d.logo) || !d.ls || !d.video) throw new Error('File sao lưu thiếu dữ liệu, chưa thay gì trên máy này.');
  return d;
}

function hoiMatKhau(tieu_de, chu, hai_lan, viec) {
  const o = (nhan, ac) => el('input', { type: 'password', 'aria-label': nhan, placeholder: nhan, autocomplete: ac, autofocus: nhan === 'Mật khẩu' });
  const mk = o('Mật khẩu', hai_lan ? 'new-password' : 'current-password'), lai = hai_lan && o('Gõ lại mật khẩu', 'new-password'), loi = el('p', { class: 'canh-bao', role: 'alert' });
  const hien = el('input', { type: 'checkbox', onchange: () => { for (const x of [mk, lai]) if (x) x.type = hien.checked ? 'text' : 'password'; } });
  const than = el('div', { class: 'mat-khau' }, doanChu(chu), mk, lai, el('label', {}, hien, 'Hiện mật khẩu'), loi);
  than.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target !== hien) { e.preventDefault(); than.closest('dialog').querySelector('.chan .chinh').click(); } });
  let dang = false;
  return hop(tieu_de, than, [['Tiếp tục', async () => {
    if (dang) return undefined;
    if (hai_lan && mk.value.length < 8) { loi.textContent = 'Mật khẩu cần ít nhất 8 ký tự.'; return undefined; }
    if (hai_lan && mk.value !== lai.value) { loi.textContent = 'Hai lần gõ không giống nhau.'; return undefined; }
    if (!mk.value) return undefined;
    dang = true; loi.textContent = 'Đang xử lý…';
    try { return await viec(mk.value) ?? void (loi.textContent = 'Mật khẩu không đúng, hoặc file bị hỏng.'); }
    catch (e) { console.error(e); loi.textContent = 'Có lỗi: ' + (e.message || e); return undefined; }
    finally { dang = false; }
  }, 'chinh'], ['Hủy', null]]);
}

class SaoLuu {
  constructor(ud) {
    this.ud = ud; this.lan = nho(); this.nut_lui = nut('Quay lại dữ liệu trước khi khôi phục', () => this.hoanTac());
    this.e = el('div', {}, el('h2', {}, 'Sao lưu bằng file (USB, điện thoại)'),
      el('p', { class: 'nho' }, 'Một file gồm tất cả: cài đặt, fanpage và mã Facebook, nhân viên, nội dung, nhật ký, Hội nhóm, logo, nhạc và cài đặt video. File có mật khẩu do anh đặt.'),
      hangNut(nut('⬇ Tải sao lưu về máy', () => this.taiVe()), nut('⬆ Tải sao lưu lên…', () => this.taiLen())), el('p', {}, this.lan));
    this.ve();
  }
  async ve() {
    const l = await kv.doc('lan_sao_luu');
    this.lan.textContent = l ? `Lần sao lưu gần nhất trên máy này: ${l.slice(11)} ngày ${hienNgay(l.slice(0, 10))}.` : 'Máy này chưa sao lưu lần nào.';
    this.nut_lui.hidden = !await kv.doc('truoc_khoi_phuc');
  }
  dangBan() { return this.ud.dang_chay || this.ud.noi_dung.dangLamVideo(); }
  async taiVe() {
    const blob = await hoiMatKhau('Tải sao lưu về máy', 'Đặt mật khẩu cho file sao lưu (ít nhất 8 ký tự). Khi khôi phục phải gõ đúng mật khẩu này.\nQuên mật khẩu thì không ai mở được file, em cũng không mở được. Anh ghi lại ở chỗ riêng.', true, async mk => maHoa(await gomDuLieu(), mk));
    if (!blob) return;
    const luc = bayGioChu(), ten = `SaoLuu_NamHong_${luc.slice(0, 10)}_${luc.slice(11).replace(':', '')}.nhsl`;
    // nút Lưu là một cú bấm mới: iPhone chỉ cho tải file ngay sau khi bấm
    if (!await hop('File sao lưu đã xong', doanChu(`${ten} (${(blob.size / 1048576).toFixed(1)} MB)\n\nFile sẽ vào thư mục Tải về (Downloads). Trên iPhone, mở ứng dụng Tệp, mục Tải về.`), [['Lưu file', () => { taiXuong(ten, blob); return true; }, 'chinh'], ['Hủy', null]])) return;
    await kv.ghi('lan_sao_luu', luc); await this.ve();
  }
  dem(d) {
    const c = d.kv.config, h = chuanHoaHoiNhom(d.kv.hoi_nhom);
    return [['Fanpage', (c.pages_tat_ca || c.pages || []).length], ['Nhân viên', (c.nhan_vien || []).length], ['Dòng nhật ký', d.nhat_ky.length], ['Nhóm Facebook', h.nhom.length], ['Khách', h.khach.length], ['Đối tác', h.doi_tac.length], ['Logo trong thư viện', d.logo.length], ['Người làm video', (c.khung_video?.ds || []).length]];
  }
  async taiLen() {
    if (this.dangBan()) return baoTin('Đang bận', 'Chờ phần mềm chạy xong rồi khôi phục.');
    const f = await chonFile('');                      // không lọc đuôi: iPhone làm mờ file có đuôi lạ
    if (!f) return;
    const o = await docDauSaoLuu(f);
    if (!o) return baoTin('Không đúng file', `${f.name} không phải file sao lưu của phần mềm. File sao lưu có tên dạng SaoLuu_NamHong_….nhsl.`);
    if (soBan(o.phien_ban) > soBan(PHIEN_BAN)) return baoTin('Cần cập nhật', `File này tạo từ phiên bản ${o.phien_ban}, mới hơn bản đang mở (${PHIEN_BAN}). Bấm “Kiểm tra bản mới” trước.`);
    const d = await hoiMatKhau('Tải sao lưu lên', `File sao lưu lúc ${o.luc.slice(11)} ngày ${hienNgay(o.luc.slice(0, 10))}, phiên bản ${o.phien_ban}.\nGõ mật khẩu đã đặt khi sao lưu.`, false, mk => giaiMa(o, mk));
    if (!d) return;
    const cu = await gomDuLieu();
    if (await this.hoiThay(d, cu, o, '')) await this.thay(d, cu, 'xong');
  }
  /** Bảng so sánh máy này với file, hỏi trước khi thay. */
  async hoiThay(d, cu, o, ly_do) {
    const dem_cu = this.dem(cu);
    const bang = el('table', { class: 'so-sanh' }, el('thead', {}, el('tr', {}, el('th'), el('th', {}, 'Máy này'), el('th', {}, 'File sao lưu'))), el('tbody', {}, this.dem(d).map(([t, n], i) => el('tr', {}, el('td', {}, t), el('td', {}, String(dem_cu[i][1])), el('td', {}, String(n))))));
    return hop('Thay dữ liệu máy này?', [ly_do && doanChu(ly_do), doanChu(`Bản sao lưu lúc ${o.luc.slice(11)} ngày ${hienNgay(o.luc.slice(0, 10))} sẽ thay toàn bộ dữ liệu phần mềm trên máy này. Ảnh, video trong thư mục không bị đụng tới.`), bang, doanChu('Nếu thay nhầm, vào thẻ Hệ thống bấm “Quay lại dữ liệu trước khi khôi phục”.')], [['Thay bằng bản sao lưu', true, 'chinh'], ['Hủy', null]]);
  }
  async hoanTac() {
    if (this.dangBan()) return baoTin('Đang bận', 'Chờ phần mềm chạy xong đã.');
    const cu = await kv.doc('truoc_khoi_phuc');
    if (!cu || !await hoiCo('Quay lại dữ liệu cũ', 'Bỏ bản vừa khôi phục, lấy lại dữ liệu có trên máy này trước lúc khôi phục?')) return;
    await this.thay(cu, null, 'lui', cu.dl_drive, true);
  }
  /** dl: dấu của bản trên Drive ứng với d; có dl nghĩa là d nối tiếp từ Drive. */
  async thay(d, cu, kq, dl, noi_tiep = !!dl) {
    const dong_bo = this.ud.noi_dung.dong_bo;
    clearTimeout(dong_bo.cho); await dong_bo.dang; dong_bo.chay = async () => {};     // không đồng bộ giữa chừng
    dong_bo.dongKhung(null); for (const id of Object.keys(this.ud.noi_dung.kv)) dong_bo.dongKhung(id);
    const dl_cu = await kv.doc('dl_drive');
    if (cu) await kv.ghi('truoc_khoi_phuc', { ...cu, dl_drive: dl_cu });
    try { await thayDuLieu(d, noi_tiep); if (dl) await kv.ghi('dl_drive', dl); else if (!cu) await kv.xoa('dl_drive'); }
    catch (e) {
      console.error(e);
      if (cu) await thayDuLieu(cu, true);
      await baoTin('Chưa khôi phục được', `${e.message || e}\nDữ liệu cũ trên máy này vẫn còn.`);
      return location.reload();
    }
    if (!cu) await kv.xoa('truoc_khoi_phuc');
    kenh?.postMessage('tai_lai');
    sessionStorage.setItem('vua_khoi_phuc', kq);
    location.reload();
  }
  /** Gọi sau khi mở lại trang. */
  async baoSauKhiThay() {
    const kq = sessionStorage.getItem('vua_khoi_phuc');
    if (!kq) return;
    sessionStorage.removeItem('vua_khoi_phuc');
    if (kq === 'drive') return baoTin('Đã lấy dữ liệu mới', await kv.doc('goc') ? 'Máy này đã có dữ liệu mới nhất từ Drive.' : 'Máy này đã có dữ liệu mới nhất từ Drive. Còn 1 việc: vào thẻ Cài đặt, chọn Thư mục gốc trên máy này để phần mềm mở được ảnh, video.');
    if (kq === 'lui') return baoTin('Xong', 'Đã lấy lại dữ liệu trước khi khôi phục.');
    await baoTin('Đã khôi phục xong', await kv.doc('goc') || !CO_THU_MUC ? 'Dữ liệu trong bản sao lưu đã có đủ trên máy này.' : 'Dữ liệu đã có đủ. Còn 1 việc: vào thẻ Cài đặt, chọn Thư mục gốc trên máy này để phần mềm mở được ảnh, video.');
  }
}
