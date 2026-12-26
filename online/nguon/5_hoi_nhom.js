/* Sổ Săn Khách Hội Nhóm – dữ liệu và tính toán, chuyển từ hoi_nhom.py 2.2.1.
   KHÔNG tự đăng bài / tự nhắn tin trên Facebook: người dùng tự bấm gửi, phần mềm lo phần còn lại. */
const TU_KHOA_MAC_DINH = ['cần đặt quà tặng khách hàng', 'tìm xưởng in logo', 'quà tặng khai trương', 'nón bảo hiểm in logo',
  'đặt nón bảo hiểm số lượng', 'quà tặng sự kiện', 'quà tặng tri ân khách hàng', 'quà tết doanh nghiệp', 'quà tặng đại lý xe máy'];
const TRANG_THAI_NHOM = [['chua_vao', 'Chưa vào'], ['lam_quen', 'Đang làm quen'], ['giu', 'Giữ lại'], ['bo', 'Đã xóa']];
const CHO_DANG_BAN = [['chua_ro', 'Chưa rõ'], ['co', 'Cho đăng'], ['ngay_rieng', 'Ngày quy định'], ['khong', 'Cấm đăng bán']];
const BUOC_KHACH = [['binh_luan', 'Đã bình luận'], ['nhan_tin', 'Đã nhắn tin'], ['zalo', 'Có Zalo / SĐT'], ['gui_mau', 'Đã gửi mẫu nón'],
  ['bao_gia', 'Đã báo giá'], ['chot', 'Chốt đơn'], ['mat', 'Không mua']];
const LOAI_KHACH = ['Đại lý / cửa hàng xe', 'Cửa hàng khai trương', 'Doanh nghiệp (quà tặng)', 'Công ty sự kiện', 'Khác'];
const BUOC_DOI_TAC = [['moi', 'Mới tìm thấy'], ['lien_he', 'Đã liên hệ'], ['bang_gia', 'Đã gửi giá sỉ'], ['hop_tac', 'Đang hợp tác'], ['ngung', 'Ngừng']];
const LOAI_DOI_TAC = [['agency', 'Agency (sự kiện, quảng cáo, quà tặng)'], ['admin', 'Admin nhóm'], ['khac', 'Khác']];
const LOAI_VIEC = [['binh_luan', 'Bình luận giúp'], ['dang_bai', 'Đăng bài'], ['san_bai', 'Săn được bài nhu cầu'], ['nhan_tin', 'Nhắn tin'], ['ghi_chu', 'Ghi chú']];
const tenCua = (ds, ma) => ds.find(x => x[0] === ma)?.[1] ?? (ma || '');
const maCua = (ds, ten) => ds.find(x => x[1] === ten)?.[0] ?? ten;
const cacTen = ds => ds.map(x => x[1]);
const tong = (ds, f) => ds.reduce((a, x) => a + (f(x) || 0), 0);

/* ---------- ngày (chuỗi yyyy-mm-dd, so sánh thẳng được), số, tiền ---------- */
function docNgay(s) {
  s = String(s || '').trim();
  let y, m, d;
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) [y, m, d] = s.split('-').map(Number);
  else {
    const p = s.split(/[/.\-]/);
    if (p.length === 2) p.push(homNay().slice(0, 4));
    if (p.length !== 3 || p.some(x => !/^\d+$/.test(x.trim()))) return '';
    [d, m, y] = p.map(Number);
    if (y < 100) y += 2000;
  }
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : '';
}
const congNgay = (iso, n) => new Date(Date.parse(iso) + n * 86400e3).toISOString().slice(0, 10);
const cachNgay = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400e3);
const hienNgay = s => { const d = docNgay(s); return d ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''; };
function docSo(s, mac_dinh = 0) {
  if (typeof s === 'number') return Math.trunc(s);
  s = String(s || '').trim().toLowerCase().replace(/ /g, '');
  const m = /^([\d.,]+)(tr|triệu|trieu|k|nghìn|nghin)?$/.exec(s);
  if (!m) return mac_dinh;
  if (m[2]) { const v = Number(m[1].replace(/,/g, '.')); return Number.isFinite(v) ? Math.round(v * (m[2].startsWith('tr') ? 1e6 : 1e3)) : mac_dinh; }
  const so = m[1].replace(/[.,]/g, '');
  return so ? parseInt(so, 10) : mac_dinh;
}
const hienSo = n => String(Math.trunc(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const hienTien = n => n ? hienSo(n) + ' đ' : '';

/* ---------- lưu / đọc ---------- */
const duLieuTrong = () => ({ phien_ban: 1, cai_dat: { nick: ['Nick cá nhân', 'Fanpage'], gioi_han_nhan_tin: 5, so_nhom_giu: 5, ngay_danh_gia: 7, cong_cu_logo: '', ngay_nhan_lai: 2 },
  tu_khoa: [...TU_KHOA_MAC_DINH], nhom: [], khach: [], doi_tac: [], nhat_ky: [], tim_nhom: [], tu_khoa_nhom: [], the_nhom: [] });
function chuanHoaHoiNhom(cu) {
  const d = duLieuTrong();
  if (!cu) return d;
  const kq = { ...d, ...cu, cai_dat: { ...d.cai_dat, ...(cu.cai_dat || {}) } };
  for (const k of ['nhom', 'khach', 'doi_tac', 'nhat_ky', 'tu_khoa', 'tim_nhom', 'tu_khoa_nhom', 'the_nhom']) if (!Array.isArray(kq[k])) kq[k] = d[k];
  kq.nhom = kq.nhom.map(n => ({ the: '', via: '', ...n }));
  for (const n of kq.nhom) if (n.trang_thai === 'bo' && n.the !== DA_XOA) { n.the = DA_XOA; n.trang_thai_cu = 'lam_quen'; }   // nhóm “Đã bỏ” của bản cũ
  doiDangCu(kq);
  return kq;
}
/** Ghi + mỗi ngày giữ 1 bản sao lưu, giữ 30 bản gần nhất. */
async function luuHoiNhom() {
  const ban = sao(DEM.hoi_nhom);
  await kv.ghi('hoi_nhom', ban);
  await kv.ghi('sl:' + homNay(), ban);
  for (const k of (await kv.khoa('sl:')).sort().slice(0, -30)) await kv.xoa(k);
  kenh?.postMessage('hoi_nhom');
  UD.hoi_nhom?.dang_nhom.gui(false);   // trang của các via tự nhận danh sách nhóm mới
}
const maMoi = () => crypto.randomUUID().replace(/-/g, '').slice(0, 10);
const tim = (ds, ma) => ds.find(x => x.id === ma);
const layTruong = (goc, f) => { for (const [k, v] of Object.entries(f)) if (k in goc && k !== 'id') goc[k] = v; return goc; };
function ghiViec(d, loai, { nhom_id = '', khach_id = '', doi_tac_id = '', nick = '', so = 0, ghi_chu = '' } = {}) {
  const v = { id: maMoi(), ngay: homNay(), luc: bayGioChu().slice(11), loai, nhom_id, khach_id, doi_tac_id, nick, so, ghi_chu: ghi_chu.trim() };
  d.nhat_ky.push(v);
  return v;
}

/* ---------- 1. nhóm ---------- */
function themNhom(d, f) {
  const n = layTruong({ id: maMoi(), ten: '', link: '', thanh_vien: 0, chu_de: '', cho_dang_ban: 'chua_ro', luat: '', admin: '', ngay_vao: homNay(),
    trang_thai: 'lam_quen', ghi_chu: '', quyen: '', bai_ngay: '', mo_ta: '', tu_khoa_tim: '', the: '', via: '' }, f);
  n.thanh_vien = docThanhVien(n.thanh_vien);
  n.ngay_vao = docNgay(n.ngay_vao) || homNay();
  d.nhom.push(n);
  return n;
}
function xoaNhom(d, ma) {
  d.nhom = d.nhom.filter(n => n.id !== ma);
  for (const k of d.khach) if (k.nguon_nhom_id === ma) k.nguon_nhom_id = '';
}
/** Thẻ phân loại nhóm: the_nhom = [{ id, ten }], mỗi nhóm thuộc nhiều nhất một thẻ (nhom.the = id). */
const DA_XOA = 'da_xoa';
const tenThe = (d, ma) => ma === DA_XOA ? 'Đã xóa' : tim(d.the_nhom, ma)?.ten || '';
/** Gắn thẻ cho nhóm. DA_XOA: cất đi (trạng thái “bo” nên mọi việc hôm nay, chấm điểm, săn bài đều bỏ qua), dữ liệu giữ nguyên; gắn thẻ khác thì trở lại như cũ. */
function ganThe(n, ma) {
  if (ma === DA_XOA && n.trang_thai !== 'bo') Object.assign(n, { trang_thai_cu: n.trang_thai, trang_thai: 'bo', ngay_xoa: homNay() });
  if (ma !== DA_XOA && n.trang_thai === 'bo') { n.trang_thai = n.trang_thai_cu || 'chua_vao'; delete n.trang_thai_cu; delete n.ngay_xoa; }
  if (n.the !== ma) n.via = '';   // via nằm trong từng thẻ
  n.the = ma;
}
function themThe(d, ten) {
  ten = ten.replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!ten) return null;
  let t = d.the_nhom.find(x => x.ten.toLowerCase() === ten.toLowerCase());
  if (!t) d.the_nhom.push(t = { id: maMoi(), ten });
  return t;
}
function xoaThe(d, ma) {
  d.the_nhom = d.the_nhom.filter(t => t.id !== ma);
  for (const n of d.nhom) if (n.the === ma) n.the = n.via = '';
}
const ngayThu = n => cachNgay(docNgay(n.ngay_vao) || homNay(), homNay()) + 1;
const viecCuaNhom = (d, ma, loai = null, tu = '', den = '') => d.nhat_ky.filter(v => v.nhom_id === ma && (!loai || v.loai === loai) && (!tu || v.ngay >= tu) && (!den || v.ngay <= den));
function soLieuNhom(d, n) {
  const kh = d.khach.filter(k => k.nguon_nhom_id === n.id), chot = kh.filter(k => k.buoc === 'chot'), bai = viecCuaNhom(d, n.id, 'dang_bai');
  const tuong_tac = tong(bai, v => v.so);
  return { khach: kh.length, chot: chot.length, doanh_so: tong(chot, k => k.gia_tri), binh_luan: viecCuaNhom(d, n.id, 'binh_luan').length,
    bai: bai.length, tuong_tac, diem: kh.length * 10 + chot.length * 30 + tuong_tac };
}
function viecHomNayNhom(d, n) {
  const ngay = homNay(), tt = n.trang_thai;
  if (tt === 'bo') return '';
  if (tt === 'chua_vao') return 'Chưa vào: mở xem nhóm, hợp thì xin vào rồi bấm “Đã vào nhóm”';
  const da_bl = viecCuaNhom(d, n.id, 'binh_luan', ngay, ngay).length > 0;
  if (tt === 'giu') {
    if (n.cho_dang_ban === 'khong') return da_bl ? '✓ Đã làm hôm nay' : 'Bình luận giúp, săn bài hỏi mua (nhóm cấm đăng bán)';
    if (!viecCuaNhom(d, n.id, 'dang_bai', congNgay(ngay, -3), ngay).length) return 'Đến lượt đăng bài (giữ 1–2 bài/tuần, đúng luật nhóm)';
    return da_bl ? '✓ Đã làm hôm nay' : 'Bình luận giúp 2–3 bài';
  }
  const t = ngayThu(n);
  if (t <= 3) return da_bl ? `Ngày ${t}/7: ✓ đã bình luận` : `Ngày ${t}/7: bình luận giúp 3–5 bài, CHƯA đăng bán`;
  if (t <= 5) return viecCuaNhom(d, n.id, 'dang_bai').length ? `Ngày ${t}/7: ✓ đã đăng bài, theo dõi bình luận` : `Ngày ${t}/7: đăng 1 bài giá trị, cuối bài: ai cần mẫu inbox mình gửi`;
  return t === 6 ? 'Ngày 6/7: trả lời bình luận, nhắn người đã hỏi' : 'Đủ 7 ngày: chấm điểm, quyết định giữ hay bỏ';
}
function deXuatGiuBo(d) {
  const cd = d.cai_dat, du = d.nhom.filter(n => n.trang_thai === 'lam_quen' && ngayThu(n) >= (cd.ngay_danh_gia ?? 7));
  const xep = [...du, ...d.nhom.filter(n => n.trang_thai === 'giu')].map(n => [n.id, soLieuNhom(d, n).diem]).sort((a, b) => b[1] - a[1]);
  const giu = new Set(xep.slice(0, cd.so_nhom_giu ?? 5).filter(x => x[1] > 0).map(x => x[0]));
  return Object.fromEntries(du.map(n => [n.id, giu.has(n.id) ? 'giu' : 'bo']));
}
const maNhomTuLink = l => /facebook\.com\/groups\/([^/?#]+)/.exec(l || '')?.[1] || '';
const linkTimNhom = t => `https://www.facebook.com/search/groups/?q=${encodeURIComponent(t.trim())}`;
function docThanhVien(s) {
  if (typeof s === 'number') return Math.trunc(s);
  const m = /(\d+(?:[.,]\d+)*)\s*(k|nghin|ngan|n|trieu|tr|m)?\b/.exec(boDau(s).replace(/thanh vien|members?/g, ''));
  if (!m) return 0;
  const [, so, dv] = m;
  if (!dv) return +so.replace(/\D/g, '') || 0;
  const v = Number(so.split(',').length === 2 && !so.includes('.') ? so.replace(',', '.') : so.replace(/,/g, ''));
  return Number.isFinite(v) ? Math.round(v * (['k', 'n', 'nghin', 'ngan'].includes(dv) ? 1e3 : 1e6)) : 0;
}
const COT_NHAP = { ten: ['ten nhom', 'ten', 'name', 'group', 'group name', 'nhom'], link: ['link', 'url', 'duong dan', 'link nhom', 'group url'],
  thanh_vien: ['thanh vien', 'so thanh vien', 'members', 'member count'], quyen: ['quyen rieng tu', 'quyen', 'loai nhom', 'privacy', 'cong khai/rieng tu'],
  bai_ngay: ['bai/ngay', 'bai ngay', 'hoat dong', 'posts', 'activity'], mo_ta: ['mo ta', 'gioi thieu', 'description', 'about'],
  tu_khoa_tim: ['tu khoa', 'keyword', 'tim theo'], chu_de: ['chu de'] };
function docCsv(chu, phan_cach) {
  const ra = []; let dong = [], o = '', trong = false;
  for (let i = 0; i < chu.length; i++) {
    const c = chu[i];
    if (trong) { if (c === '"') { if (chu[i + 1] === '"') { o += '"'; i++; } else trong = false; } else o += c; }
    else if (c === '"' && !o) trong = true;
    else if (c === phan_cach) { dong.push(o); o = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && chu[i + 1] === '\n') i++; dong.push(o); ra.push(dong); dong = []; o = ''; }
    else o += c;
  }
  if (o || dong.length) { dong.push(o); ra.push(dong); }
  return ra;
}
/** Giải nén .xlsx (zip): { tên file: chữ }, chỉ lấy các file .xml, .rels. */
async function moZipChu(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), ra = {};
  let c = b.length - 22;
  while (c >= 0 && v.getUint32(c, true) !== 0x06054b50) c--;
  if (c < 0) throw new Error('không phải file Excel .xlsx');
  for (let i = v.getUint16(c + 10, true), p = v.getUint32(c + 16, true); i > 0; i--) {
    const nen = v.getUint16(p + 10, true), dai = v.getUint32(p + 20, true), l_ten = v.getUint16(p + 28, true), cho = v.getUint32(p + 42, true), ten = new TextDecoder().decode(b.subarray(p + 46, p + 46 + l_ten));
    if (/\.(xml|rels)$/.test(ten)) {
      const dau = cho + 30 + v.getUint16(cho + 26, true) + v.getUint16(cho + 28, true), khoi = new Blob([b.subarray(dau, dau + dai)]);
      ra[ten] = await (nen ? new Response(khoi.stream().pipeThrough(new DecompressionStream('deflate-raw'))) : khoi).text();
    }
    p += 46 + l_ten + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return ra;
}
/** Trang tính đầu tiên của file .xlsx -> các dòng chữ. */
async function docExcel(b) {
  const f = await moZipChu(b), xml = s => new DOMParser().parseFromString(s || '<x/>', 'application/xml'), cac = (e, ten) => [...e.getElementsByTagNameNS('*', ten)];
  const chu = e => cac(e, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const id = cac(xml(f['xl/workbook.xml']), 'sheet')[0]?.getAttribute('r:id'), noi = cac(xml(f['xl/_rels/workbook.xml.rels']), 'Relationship').find(r => r.getAttribute('Id') === id)?.getAttribute('Target');
  const trang = f[noi?.startsWith('/') ? noi.slice(1) : 'xl/' + noi] ?? f['xl/worksheets/sheet1.xml'];
  if (!trang) throw new Error('không thấy trang tính nào trong file Excel');
  const chung = cac(xml(f['xl/sharedStrings.xml']), 'si').map(chu);
  return cac(xml(trang), 'row').map(r => {
    const dong = [];
    for (const c of cac(r, 'c')) {
      const cot = /^[A-Z]+/.exec(c.getAttribute('r') || ''), i = cot ? [...cot[0]].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : dong.length, kieu = c.getAttribute('t'), gt = cac(c, 'v')[0]?.textContent ?? '';
      dong[i] = kieu === 's' ? chung[+gt] ?? '' : kieu === 'inlineStr' ? chu(c) : gt;
    }
    return Array.from(dong, x => x ?? '');
  }).filter(r => r.some(c => c.trim()));
}
async function docBangTuFile(file) {
  if (/\.xls$/i.test(file.name)) throw new Error('File Excel kiểu cũ (.xls): mở bằng Excel, Lưu thành .xlsx hoặc CSV UTF-8 rồi tải lên lại.');
  const b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 0x50 && b[1] === 0x4B) return docExcel(b);   // đầu file "PK" = .xlsx, kể cả khi đuôi bị đổi
  const utf16 = b[0] === 0xFF && b[1] === 0xFE;
  let chu;
  try { chu = new TextDecoder(utf16 ? 'utf-16le' : 'utf-8', { fatal: true }).decode(b); } catch (e) { chu = new TextDecoder('windows-1258').decode(b); }
  const mau = chu.slice(0, 4000), so = c => mau.split(c).length;
  return docCsv(chu.replace(/^\ufeff/, ''), so('\t') > so(',') && so('\t') > so(';') ? '\t' : so(';') > so(',') ? ';' : ',').filter(r => r.some(c => c.trim()));
}
/** File Excel / CSV -> nhóm dạng thẻ Tìm nhóm FB. Nhận nhiều kiểu tên cột (COT_NHAP); không có tiêu đề thì hiểu là tên, link, thành viên. */
async function docFileNhom(file) {
  let dong = await docBangTuFile(file);
  if (!dong.length) return [];
  const td = dong[0].map(c => boDau(c).trim());
  let vt = {};
  for (const [k, ten] of Object.entries(COT_NHAP)) { const i = td.findIndex(c => ten.includes(c)); if (i >= 0) vt[k] = i; }
  if (!('ten' in vt) && !('link' in vt)) vt = { ten: 0, link: 1, thanh_vien: 2 }; else dong = dong.slice(1);
  const i_gop = td.findIndex(c => /^mo ta\s*·/.test(c));   // file xuất từ Công cụ Nam Hồng: cột “Mô tả · Từ khóa”
  return dong.map(r => {
    const g = Object.fromEntries(Object.entries(vt).map(([k, i]) => [k, (r[i] || '').trim()])), ma = maNhomTuLink(g.link);
    const gop = i_gop < 0 ? {} : tachMoTa(r[i_gop] || '');
    return { ...gonNhomFb({ name: g.ten || ma, link: g.link, mem: g.thanh_vien, priv: g.quyen, post: g.bai_ngay, desc: g.mo_ta ?? gop.desc, kw: g.tu_khoa_tim ?? gop.kw }), ...(g.chu_de && { chu_de: g.chu_de }) };
  }).filter(r => r.ten);
}
function nhapNhom(d, ds) {
  const khoa_ten = t => boDau(t).trim(), theo_ma = new Map(), theo_ten = new Map(d.nhom.map(n => [khoa_ten(n.ten), n]));
  for (const n of d.nhom) { const m = maNhomTuLink(n.link); if (m) theo_ma.set(m, n); }
  const kq = { them: 0, cap_nhat: 0, trung: 0 };
  for (const g of ds) {
    const ma = maNhomTuLink(g.link), cu = ma ? theo_ma.get(ma) : theo_ten.get(khoa_ten(g.ten));
    if (cu) {
      let doi = false;
      for (const k of ['thanh_vien', 'quyen', 'bai_ngay', 'mo_ta']) if (g[k] && g[k] !== cu[k]) { cu[k] = g[k]; doi = true; }
      if (!cu.link && g.link) { cu.link = g.link; doi = true; }
      kq[doi ? 'cap_nhat' : 'trung']++;
    } else {
      const n = themNhom(d, { ...g, trang_thai: 'chua_vao' });
      if (ma) theo_ma.set(ma, n);
      theo_ten.set(khoa_ten(n.ten), n);
      kq.them++;
    }
  }
  return kq;
}

/* ---------- 2. săn nhu cầu ---------- */
const LOC_MOI_NHAT = btoa(JSON.stringify({ 'recent_posts:0': JSON.stringify({ name: 'recent_posts', args: '' }) }));
function linkTim(tu_khoa, link_nhom = '') {
  const q = encodeURIComponent(tu_khoa.trim()), ma = maNhomTuLink(link_nhom);
  return ma ? `https://www.facebook.com/groups/${ma}/search/?q=${q}` : `https://www.facebook.com/search/posts/?q=${q}&filters=${encodeURIComponent(LOC_MOI_NHAT)}`;
}
function mauTraLoi(cfg, bai, ten) {
  ten = ten.trim();
  return { nhu_cau: bai.trim().split('\n')[0].slice(0, 120), muc_do: 'ấm', loai_khach: '',
    binh_luan: `${ten ? ten + ' ơi, ' : ''}bên em là xưởng làm nón bảo hiểm in logo theo đơn, hay làm quà tặng khai trương, tri ân khách. Anh/chị gửi em logo, em ghép thử lên nón gửi anh/chị xem mẫu trước, không mất phí ạ.`,
    tin_nhan: `Chào ${ten || 'anh/chị'}, em bên ${cfg.thong_tin?.ten_xuong || 'xưởng'}. Em thấy anh/chị đang tìm quà tặng nên em mạn phép ghép thử logo bên mình lên nón bảo hiểm, gửi anh/chị 2 mẫu xem cho vui. Anh/chị thích mẫu nào em làm bản đẹp hơn, chưa cần đặt đâu ạ.` };
}
async function vietTraLoi(cfg, bai, ten = '', ghi_chu = '') {
  if (!cfg.anthropic_api_key) return { ...mauTraLoi(cfg, bai, ten), _nguon: 'mẫu viết sẵn (chưa có khóa Claude)' };
  const tt = cfg.thong_tin || {}, chu = { type: 'string' };
  const he_thong = `Bạn giúp nhân viên ${tt.ten_xuong || 'xưởng'} – xưởng sản xuất nón bảo hiểm in logo theo đơn, bán sỉ – trả lời các bài đăng trong hội nhóm Facebook của người đang cần mua quà tặng, in logo, quà khai trương, sự kiện.
Lợi thế của xưởng (chọn 1–2 điều hợp ngữ cảnh, đừng nhồi): ${(tt.loi_the || []).join('; ') || 'giá tận xưởng, làm theo đơn'}.
Nguyên tắc "tặng trước, bán sau":
- Bình luận công khai: giúp thật sự (gợi ý, kinh nghiệm chọn quà), giới thiệu nhẹ mình là xưởng, đề nghị ghép thử logo của họ lên nón để xem mẫu miễn phí. 2–3 câu. KHÔNG báo giá, KHÔNG ghi số điện thoại, KHÔNG dán link.
- Tin nhắn riêng: nhắc lại bài họ đăng, tặng mẫu nón có logo của họ (ghép thử), hỏi số lượng / thời gian cần, mời kết bạn Zalo để gửi mẫu rõ hơn. 3–4 câu, viết riêng cho người này, không giống tin nhắn hàng loạt.
- Giọng tự nhiên như người thật, xưng em, gọi anh/chị (hoặc tên nếu có). Tối đa 1 biểu tượng cảm xúc.
- Nếu bài KHÔNG liên quan nhu cầu mua (ví dụ người khác chào bán), muc_do = "không liên quan" và vẫn viết bình luận ngắn lịch sự, tin nhắn để trống được.
- loai_khach: một trong ${JSON.stringify(LOAI_KHACH)} hoặc chuỗi rỗng.`;
  let yeu_cau = `Bài đăng trong nhóm:\n"""\n${bai.trim().slice(0, 4000)}\n"""`;
  if (ten.trim()) yeu_cau += `\nTên người đăng: ${ten.trim()}`;
  if (ghi_chu.trim()) yeu_cau += `\nGhi chú của nhân viên: ${ghi_chu.trim()}`;
  try {
    return { ...await goiClaude(cfg, { he_thong, noi_dung: yeu_cau, max_tokens: 4000, effort: 'low', schema: doiTuong({ nhu_cau: chu,
      muc_do: { type: 'string', enum: ['nóng', 'ấm', 'không liên quan'] }, binh_luan: chu, tin_nhan: chu, loai_khach: chu }) }), _nguon: 'Claude' };
  } catch (e) { return { ...mauTraLoi(cfg, bai, ten), _nguon: `mẫu viết sẵn (Claude lỗi: ${e.message})` }; }
}

/* ---------- 3. khách ---------- */
const henMacDinh = d => congNgay(homNay(), d.cai_dat.ngay_nhan_lai ?? 2);
const xongRoi = k => k.buoc === 'chot' || k.buoc === 'mat';
const ghiLichSu = (k, noi_dung) => k.lich_su.push({ ngay: homNay(), noi_dung });
function chuanHoaKhach(k) {
  k.so_luong = docSo(k.so_luong); k.gia_tri = docSo(k.gia_tri);
  for (const f of ['ngay_tao', 'ngay_nhan_lai', 'ngay_chot']) k[f] = docNgay(k[f]);
  if (k.buoc === 'chot' && !k.ngay_chot) k.ngay_chot = homNay();
}
function themKhach(d, f) {
  const k = layTruong({ id: maMoi(), ten: '', doanh_nghiep: '', loai_khach: '', link_fb: '', fanpage: '', sdt: '', nguon_nhom_id: '', nick: '', buoc: 'binh_luan',
    nhu_cau: '', so_luong: 0, gia_tri: 0, ngay_tao: homNay(), ngay_nhan_lai: '', ngay_chot: '', ghi_chu: '', lich_su: [] }, f);
  chuanHoaKhach(k);
  if (!k.ngay_nhan_lai && !xongRoi(k)) k.ngay_nhan_lai = henMacDinh(d);
  ghiLichSu(k, `Thêm khách – ${tenCua(BUOC_KHACH, k.buoc)}`);
  d.khach.push(k);
  return k;
}
function doiBuoc(d, k, buoc, ghi_chu = '') {
  if (buoc === k.buoc) return;
  k.buoc = buoc;
  if (buoc === 'chot') k.ngay_chot = homNay();
  if (xongRoi(k)) k.ngay_nhan_lai = '';
  else if (!k.ngay_nhan_lai || k.ngay_nhan_lai <= homNay()) k.ngay_nhan_lai = henMacDinh(d);
  ghiLichSu(k, `→ ${tenCua(BUOC_KHACH, buoc)}` + (ghi_chu.trim() ? `: ${ghi_chu.trim()}` : ''));
}
function buocTiep(ds, bo, buoc) {
  const ma = ds.map(x => x[0]).filter(m => m !== bo), i = ma.indexOf(buoc);
  return i < 0 ? buoc : ma[Math.min(i + 1, ma.length - 1)];
}
function ghiLienHe(d, k, noi_dung, hen) {
  ghiLichSu(k, noi_dung.trim() || 'Liên hệ');
  if (!xongRoi(k)) k.ngay_nhan_lai = docNgay(hen) || henMacDinh(d);
}
const canNhanLai = d => d.khach.filter(k => !xongRoi(k) && k.ngay_nhan_lai && k.ngay_nhan_lai <= homNay()).sort((a, b) => a.ngay_nhan_lai < b.ngay_nhan_lai ? -1 : 1);
const demNhanTin = (d, nick) => d.nhat_ky.filter(v => v.loai === 'nhan_tin' && v.ngay === homNay() && v.nick === nick).length;
function linkZalo(sdt) {
  let so = chiSo(sdt);
  if (so.startsWith('84')) so = '0' + so.slice(2);
  return so.length >= 9 ? `https://zalo.me/${so}` : '';
}

/* ---------- 4. đối tác ---------- */
function chuanHoaDoiTac(p) {
  for (const f of ['chiet_khau', 'hoa_hong']) { const v = Number(String(p[f] || 0).replace(',', '.').replace(/%+$/, '')); p[f] = Number.isFinite(v) ? v : 0; }
  p.ngay_tao = docNgay(p.ngay_tao) || homNay();
  p.ngay_nhan_lai = docNgay(p.ngay_nhan_lai);
}
function themDoiTac(d, f) {
  const p = layTruong({ id: maMoi(), ten: '', loai: 'agency', lien_he: '', sdt: '', buoc: 'moi', chiet_khau: 0, hoa_hong: 0, ngay_tao: homNay(), ngay_nhan_lai: '', ghi_chu: '', don: [] }, f);
  chuanHoaDoiTac(p);
  d.doi_tac.push(p);
}
function themDon(p, { khach, so_luong, gia_tri, ngay, hoa_hong, ghi_chu }) {
  gia_tri = docSo(gia_tri);
  p.don.push({ id: maMoi(), ngay: docNgay(ngay) || homNay(), khach, so_luong: docSo(so_luong), gia_tri,
    hoa_hong: hoa_hong ? docSo(hoa_hong) : Math.round(gia_tri * (p.hoa_hong || 0) / 100), da_tra: false, ghi_chu });
  if (['moi', 'lien_he', 'bang_gia'].includes(p.buoc)) p.buoc = 'hop_tac';
}
const trongKhoang = (x, tu, den) => !!x && (!tu || x >= tu) && (!den || x <= den);
function soLieuDoiTac(p, tu = '', den = '') {
  const don = (p.don || []).filter(o => trongKhoang(o.ngay, tu, den));
  return { so_don: don.length, so_luong: tong(don, o => o.so_luong), gia_tri: tong(don, o => o.gia_tri), hoa_hong: tong(don, o => o.hoa_hong), chua_tra: tong(don.filter(o => !o.da_tra), o => o.hoa_hong) };
}

/* ---------- 5. báo cáo ---------- */
const CAC_KHOANG = ['Tuần này', 'Tuần trước', 'Tháng này', '30 ngày qua', 'Tất cả'];
function khoangNgay(ten) {
  const n = homNay(), dau = congNgay(n, -((new Date(n).getUTCDay() + 6) % 7));
  return { 'Tuần này': [dau, n], 'Tuần trước': [congNgay(dau, -7), congNgay(dau, -1)], 'Tháng này': [n.slice(0, 8) + '01', n], '30 ngày qua': [congNgay(n, -29), n], 'Tất cả': ['', ''] }[ten];
}
function baoCao(d, tu, den) {
  const viec = d.nhat_ky.filter(v => trongKhoang(v.ngay, tu, den)), dem = Object.fromEntries(LOAI_VIEC.map(([m]) => [m, viec.filter(v => v.loai === m).length]));
  const nick = {};
  for (const v of viec) if (v.loai === 'nhan_tin') { const k = v.nick || '(không rõ)'; nick[k] = (nick[k] || 0) + 1; }
  const kh_moi = d.khach.filter(k => trongKhoang(k.ngay_tao, tu, den)), kh_chot = d.khach.filter(k => k.buoc === 'chot' && trongKhoang(k.ngay_chot, tu, den));
  const nhom = d.nhom.filter(n => n.trang_thai !== 'chua_vao').map(n => {
    const c = kh_chot.filter(k => k.nguon_nhom_id === n.id);
    return { ten: n.ten, trang_thai: tenCua(TRANG_THAI_NHOM, n.trang_thai), binh_luan: viecCuaNhom(d, n.id, 'binh_luan', tu, den).length, bai: viecCuaNhom(d, n.id, 'dang_bai', tu, den).length,
      khach: kh_moi.filter(k => k.nguon_nhom_id === n.id).length, chot: c.length, doanh_so: tong(c, k => k.gia_tri) };
  }).sort((a, b) => b.chot - a.chot || b.khach - a.khach || b.bai - a.bai);
  const doi_tac = d.doi_tac.map(p => ({ ten: p.ten, ...soLieuDoiTac(p, tu, den) })).sort((a, b) => b.gia_tri - a.gia_tri);
  return { viec: dem, nick, khach_moi: kh_moi.length, khach_chot: kh_chot.length, doanh_so_khach: tong(kh_chot, k => k.gia_tri), doanh_so_doi_tac: tong(doi_tac, x => x.gia_tri),
    pheu: Object.fromEntries(BUOC_KHACH.map(([m]) => [m, kh_moi.filter(k => k.buoc === m).length])), nhom, doi_tac,
    doi_tac_hop_tac: d.doi_tac.filter(p => p.buoc === 'hop_tac').length, goi_y: goiY(d, viec, dem, kh_moi, kh_chot, nick) };
}
function goiY(d, viec, dem, kh_moi, kh_chot, nick) {
  const g = [], gh = d.cai_dat.gioi_han_nhan_tin ?? 5;
  for (const ten of Object.keys(nick)) {
    const theo = {};
    for (const v of viec) if (v.loai === 'nhan_tin' && (v.nick || '(không rõ)') === ten) theo[v.ngay] = (theo[v.ngay] || 0) + 1;
    const vuot = Object.values(theo).filter(s => s > gh).length;
    if (vuot) g.push(`⚠ ${ten} nhắn quá ${gh} tin/ngày trong ${vuot} ngày – dễ bị Facebook chặn nhắn tin.`);
  }
  if (!dem.san_bai) g.push('Chưa săn bài nhu cầu nào: mỗi sáng dành 15 phút ở mục Săn nhu cầu – đây là khách nóng nhất.');
  else if (kh_moi.length && dem.san_bai >= 5 && kh_moi.length / dem.san_bai < .2) g.push('Săn nhiều bài nhưng ít người thành khách: thử thêm từ khóa sát hơn hoặc gửi kèm ảnh mẫu nón có logo của họ.');
  if (kh_moi.length >= 5 && kh_moi.filter(k => ['gui_mau', 'bao_gia', 'chot'].includes(k.buoc)).length / kh_moi.length < .3) g.push("Ít khách được gửi mẫu nón có logo: đây là bước 'tặng trước' giúp khách trả lời nhiều nhất.");
  const tre = canNhanLai(d).length;
  if (tre >= 3) g.push(`${tre} khách đang đến/quá hạn nhắn lại – xử lý trước khi tìm khách mới.`);
  for (const n of d.nhom) if (n.trang_thai === 'lam_quen' && ngayThu(n) >= 14 && !soLieuNhom(d, n).khach) g.push(`Nhóm “${n.ten}” đã ${ngayThu(n)} ngày chưa ra khách nào – nên xóa (vẫn giữ ở ô Đã xóa).`);
  if (!d.doi_tac.length) g.push('Chưa có đối tác nào: tìm agency sự kiện / quà tặng trong các nhóm, mời làm đại lý bán lại.');
  else if (d.doi_tac.filter(p => p.buoc === 'hop_tac').length < 5) g.push("Mới có ít đối tác đang hợp tác: mục tiêu 5–10 agency, gửi bảng giá sỉ cho những người 'đã liên hệ'.");
  const no = tong(d.doi_tac, p => soLieuDoiTac(p).chua_tra);
  if (no) g.push(`Còn ${hienTien(no)} hoa hồng chưa trả đối tác – trả đúng hẹn để họ giới thiệu tiếp.`);
  if (kh_chot.length && !g.length) g.push('Tuần tốt! Giữ nhịp: săn bài mỗi sáng, nhắn lại khách đúng hẹn.');
  return g;
}
function viecHomNay(d) {
  const hom = homNay();
  return { nhom_can_lam: d.nhom.filter(n => !['bo', 'chua_vao'].includes(n.trang_thai)).map(n => viecHomNayNhom(d, n)).filter(v => v && !v.includes('✓')).length,
    khach_nhan_lai: canNhanLai(d).length, doi_tac_nhan_lai: d.doi_tac.filter(p => p.buoc !== 'ngung' && p.ngay_nhan_lai && p.ngay_nhan_lai <= hom).length,
    nhom_cham_diem: Object.keys(deXuatGiuBo(d)).length, san_hom_nay: d.nhat_ky.filter(v => v.loai === 'san_bai' && v.ngay === hom).length };
}
function xuatCsv(d) {
  const ten_nhom = Object.fromEntries(d.nhom.map(n => [n.id, n.ten])), ten_kh = Object.fromEntries(d.khach.map(k => [k.id, k.ten]));
  return {
    'nhom.csv': [['Tên nhóm', 'Link', 'Thành viên', 'Chủ đề', 'Đăng bán', 'Luật', 'Admin', 'Ngày vào', 'Trạng thái', 'Khách', 'Chốt', 'Doanh số', 'Bình luận', 'Bài đăng', 'Tương tác', 'Điểm', 'Ghi chú', 'Quyền riêng tư', 'Bài/ngày', 'Mô tả', 'Từ khóa', 'Thẻ'],
      ...d.nhom.map(n => { const s = soLieuNhom(d, n); return [n.ten, n.link, n.thanh_vien, n.chu_de, tenCua(CHO_DANG_BAN, n.cho_dang_ban), n.luat, n.admin, hienNgay(n.ngay_vao), tenCua(TRANG_THAI_NHOM, n.trang_thai),
        s.khach, s.chot, s.doanh_so, s.binh_luan, s.bai, s.tuong_tac, s.diem, n.ghi_chu, n.quyen, n.bai_ngay, n.mo_ta, n.tu_khoa_tim, tenThe(d, n.the)]; })],
    'khach.csv': [['Tên', 'Doanh nghiệp', 'Loại khách', 'Facebook', 'Fanpage', 'SĐT/Zalo', 'Từ nhóm', 'Nick', 'Bước', 'Nhu cầu', 'Số lượng', 'Giá trị', 'Ngày thêm', 'Nhắn lại', 'Ngày chốt', 'Ghi chú', 'Lịch sử'],
      ...d.khach.map(k => [k.ten, k.doanh_nghiep, k.loai_khach, k.link_fb, k.fanpage, k.sdt, ten_nhom[k.nguon_nhom_id], k.nick, tenCua(BUOC_KHACH, k.buoc), k.nhu_cau, k.so_luong, k.gia_tri,
        hienNgay(k.ngay_tao), hienNgay(k.ngay_nhan_lai), hienNgay(k.ngay_chot), k.ghi_chu, (k.lich_su || []).map(x => `${hienNgay(x.ngay)}: ${x.noi_dung}`).join(' | ')])],
    'doi_tac.csv': [['Tên', 'Loại', 'Liên hệ', 'SĐT', 'Bước', 'Chiết khấu %', 'Hoa hồng %', 'Số đơn', 'Giá trị đơn', 'Hoa hồng', 'Chưa trả', 'Nhắn lại', 'Ghi chú'],
      ...d.doi_tac.map(p => { const s = soLieuDoiTac(p); return [p.ten, tenCua(LOAI_DOI_TAC, p.loai), p.lien_he, p.sdt, tenCua(BUOC_DOI_TAC, p.buoc), p.chiet_khau, p.hoa_hong, s.so_don, s.gia_tri, s.hoa_hong, s.chua_tra, hienNgay(p.ngay_nhan_lai), p.ghi_chu]; })],
    'don_doi_tac.csv': [['Đối tác', 'Ngày', 'Khách', 'Số lượng', 'Giá trị', 'Hoa hồng', 'Đã trả', 'Ghi chú'],
      ...d.doi_tac.flatMap(p => (p.don || []).map(o => [p.ten, hienNgay(o.ngay), o.khach, o.so_luong, o.gia_tri, o.hoa_hong, o.da_tra ? 'Rồi' : 'Chưa', o.ghi_chu]))],
    'nhat_ky_hoi_nhom.csv': [['Ngày', 'Giờ', 'Việc', 'Nhóm', 'Khách', 'Nick', 'Số', 'Ghi chú'],
      ...d.nhat_ky.map(v => [hienNgay(v.ngay), v.luc, tenCua(LOAI_VIEC, v.loai), ten_nhom[v.nhom_id], ten_kh[v.khach_id], v.nick, v.so || 0, v.ghi_chu])],
  };
}
