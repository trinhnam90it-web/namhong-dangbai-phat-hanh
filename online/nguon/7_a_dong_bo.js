/* Dùng chung cài đặt Chèn logo, Làm video giữa các máy, qua một thư mục nằm trong Thư mục phần mềm (Google Drive, xem thuMucPhanMem).
   Mỗi máy chỉ ghi file của chính nó (<mã máy>.json) và đọc file của mọi máy, nên Drive chép chậm cũng không ghi đè nhau.
   Mỗi mục kèm số lần sửa của từng máy (vv). Bản nào đã biết hết các lần sửa của bản kia thì dùng bản đó;
   hai máy cùng sửa mà chưa thấy bản của nhau thì hỏi, không tự chọn theo giờ.
   Chỉ các mục liệt kê trong gomMay() được ghi ra file. KHÔNG BAO GIỜ đưa config (mã Facebook, khóa bí mật, khóa Claude) vào đây. */
const TM_CAI_DAT = LA_DEMO ? 'NamHong_CaiDat_demo' : 'NamHong_CaiDat';   // bản demo dùng thư mục riêng
const DAU_LS = LA_DEMO ? 'demo:' : '';            // demo ghi cài đặt công cụ vào chỗ riêng, chưa có thì đọc của bản chính
const docLS = k => localStorage.getItem(DAU_LS + k) ?? (DAU_LS ? localStorage.getItem(k) : null);
const MUC_LOGO = ['wm-settings', 'wm-logo', 'wm-logo-id'], MUC_VIDEO = ['vd-settings', 'vd-logo', 'vd-nv', 'vd-mau', 'vd-emp', 'vd-emp-cu'];
const MUC_JSON = /(^|\|)(wm-settings|vd-settings|vd-nv|vd-mau)$/;

const xepKhoa = v => Array.isArray(v) ? v.map(xepKhoa) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, xepKhoa(v[k])])) : v;
/** Đưa giá trị về một dạng để so sánh; bỏ phần tự đổi mỗi ngày hoặc theo bài nhạc, vì đó không phải anh sửa. */
function chuanMuc(k, v) {
  if (!v || !MUC_JSON.test(k)) return v;
  try {
    const o = JSON.parse(v);
    if (k.endsWith('vd-settings')) { delete o.mStart; if (o.autoKieu !== false) { delete o.secPer; delete o.trans; } }
    return JSON.stringify(xepKhoa(o));
  } catch (e) { return v; }
}
function dauVan(v) {
  if (v === undefined) return 'chua co';
  let a = 5381, b = 52711;
  for (let i = 0; i < (v || '').length; i++) { const c = v.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; }
  return v === null ? 'xoa' : `${v.length}.${a >>> 0}.${b >>> 0}`;
}

const troiHon = (a, b) => Object.keys(b || {}).every(m => (a?.[m] || 0) >= b[m]);   // a đã gồm mọi lần sửa của b
const gopVv = (a, b) => { const c = { ...a }; for (const m in b) c[m] = Math.max(c[m] || 0, b[m]); return c; };

/** Hai kho nhỏ của công cụ: thư viện logo và logo riêng từng người. */
function moKho(ten, bang, khoa) {
  return new Promise((ok, hong) => {
    const r = indexedDB.open(ten, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(bang, khoa);
    r.onsuccess = () => ok(r.result); r.onerror = () => hong(r.error);
  });
}
async function trongKho([ten, bang, khoa], che_do, viec) {
  const d = await moKho(ten, bang, khoa);
  try {
    return await new Promise((ok, hong) => { const t = d.transaction(bang, che_do), r = viec(t.objectStore(bang)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => hong(t.error); });
  } finally { d.close(); }
}
const KHO_LOGO = ['namhong-icons', 'icons', { keyPath: 'id' }], khoKhung = id => ['namhong-video' + (id ? '-' + (LA_DEMO ? 'demo-' : '') + id : ''), 'kv', undefined];

class DongBo {
  constructor(nd) {
    this.nd = nd;                                     // TheNoiDung
    this.chu = nho(); this.nut = nut('Đồng bộ ngay', () => this.chay(true));
    this.e = el('div', { class: 'hang dong-bo' }, this.chu, this.nut);
    addEventListener('storage', e => { if (e.key?.startsWith(DAU_LS) && /^(wm|vd|e:)/.test(e.key.slice(DAU_LS.length))) this.hen(); });   // công cụ vừa lưu cài đặt
    addEventListener('doi-tm-phan-mem', () => { if (this.da_chay) this.hen(); });
    document.addEventListener('visibilitychange', () => { if (this.da_chay) this.chay(false); });
  }
  hen() { clearTimeout(this.cho); this.cho = setTimeout(() => this.chay(false), 2500); }
  bao(s) { this.chu.textContent = s; }

  /** hoi = true khi anh vừa bấm: được phép hiện hộp hỏi. Chạy ngầm thì chỉ báo chữ. */
  async chay(hoi) {
    if (this.dang) { this.lai = true; return this.dang; }
    clearTimeout(this.cho);
    this.dang = this.lam(hoi).catch(e => { console.warn(e); this.bao('Chưa đồng bộ được: ' + (e.message || e)); });
    await this.dang;
    this.dang = null;
    if (this.lai) { this.lai = false; this.hen(); }
  }
  async lam(hoi) {
    const goc = await thuMucPhanMem();
    if (!goc) return this.bao('Chọn Thư mục phần mềm ở thẻ Cài đặt để dùng chung cài đặt hai máy');
    if (goc.queryPermission && await goc.queryPermission({ mode: 'readwrite' }) !== 'granted' && !(hoi && await xinQuyen(goc))) return this.bao('Bấm “Đồng bộ ngay” để cho phép mở thư mục');
    this.da_chay = true;
    for (let i = 0; i < 3; i++) if (!await this.motLuot(await goc.getDirectoryHandle(TM_CAI_DAT, { create: true }), hoi)) break;   // vừa nhận thêm khung thì chạy lại để nhận cài đặt của khung đó
  }

  khoaKhung(k) { return k.nv ? 'nv:' + k.nv : 'ten:' + k.ten; }
  async gomMay(cu) {
    const m = new Map(), kh = this.nd.dsKhung();
    if (JSON.stringify(kh) !== JSON.stringify(docConfig().khung_video)) await this.nd.luuKhung(kh);
    const them = (k, v) => { if (v !== null && v !== undefined) m.set(k, chuanMuc(k, v)); };
    for (const k of MUC_LOGO) them(k, docLS(k));
    this.blob = new Map();
    for (const { blob, ...con } of await trongKho(KHO_LOGO, 'readonly', s => s.getAll())) { them('bt:' + con.id, JSON.stringify(xepKhoa(con))); this.blob.set(String(con.id), blob); }
    for (const k of kh.ds) {
      const dau = this.khoaKhung(k);
      if (!k.nv && !/^Nhân viên \d+$/.test(k.ten)) them('khung:' + k.ten, k.ten);
      for (const x of MUC_VIDEO) them(`${dau}|${x}`, docLS(`e:${k.id}:${x}`));
      for (const kho of [khoKhung(''), khoKhung(k.id)]) {      // logo riêng: kho của khung, chưa có thì của kho chung cũ
        const khoa = await trongKho(kho, 'readonly', s => s.getAllKeys(IDBKeyRange.bound('logo:', 'logo:\uffff')));
        for (const x of khoa) {
          if (kho[0] === 'namhong-video' && k.nv && x !== 'logo:' + cacDoan(this.nd.duongDanKhung(k.id)).at(-1)) continue;
          const v = await trongKho(kho, 'readonly', s => s.get(x));
          if (typeof v === 'string') them(`${dau}|${x}`, v);
        }
      }
    }
    for (const [k, b] of Object.entries(cu)) if (/^(khung|bt):/.test(k) && b.h !== 'xoa' && !m.has(k)) m.set(k, null);   // trước có, nay không còn: đã xóa ở máy này
    for (const [k, b] of Object.entries(cu)) if (/^(khung|bt):/.test(k) && b.h === 'xoa' && !m.has(k)) m.set(k, null);
    return m;
  }
  tenMuc(k) {
    if (k.startsWith('wm-')) return 'Chèn logo';
    if (k.startsWith('bt:')) return 'Thư viện logo';
    if (k.startsWith('khung:')) return 'Khung làm video ' + k.slice(6);
    return 'Làm video của ' + k.split('|')[0].replace(/^(nv|ten):/, '');
  }
  cacTen(ds) { return [...new Set(ds.map(k => this.tenMuc(k)))]; }
  khungCua(k) { const dau = k.split('|')[0]; return this.nd.dsKhung().ds.find(x => k.startsWith('khung:') ? !x.nv && x.ten === k.slice(6) : this.khoaKhung(x) === dau); }
  /** Công cụ đang có ảnh hoặc đang xuất thì chưa đổi cài đặt dưới tay anh. */
  dangDung(k) {
    const f = /^(wm-|bt:)/.test(k) ? this.nd.khung.logo : this.nd.kv[this.khungCua(k)?.id];
    return !!f && !!f.contentWindow?.NH?.dangDung?.();
  }

  async motLuot(tm, hoi) {
    const nho_ = await kv.doc('dong_bo') || { may: crypto.randomUUID().slice(0, 8), muc: {} }, cu = nho_.muc, may = nho_.may;
    const day_ = await this.gomMay(cu), xa = new Map(), file_minh = may + '.json';
    let chu_minh = '';
    for await (const h of tm.values()) {
      if (h.kind !== 'file' || !h.name.endsWith('.json')) continue;
      try {
        const chu = await (await h.getFile()).text(), o = JSON.parse(chu), minh = h.name === file_minh;
        if (minh) chu_minh = chu;
        for (const [k, x] of Object.entries(o.muc)) {
          if (minh && day_.has(k)) continue;           // của chính máy này: bản trong trình duyệt mới là bản đúng
          const c = xa.get(k);
          if (!c || (!troiHon(c.vv, x.vv) && (troiHon(x.vv, c.vv) || x.luc > c.luc))) xa.set(k, x);
        }
      } catch (e) { console.warn('bỏ qua file cài đặt chưa đọc được', h.name, e); }     // Drive chưa chép xong: lần sau đọc lại
    }
    const ra = {}, moi = { ...cu }, nhan = [], trung = [];
    const giu = (k, v, luc, vv) => { ra[k] = { v, luc, vv }; moi[k] = { luc, vv, h: dauVan(v) }; };
    for (const k of new Set([...day_.keys(), ...xa.keys()])) {
      const L = day_.get(k), B = cu[k], X = xa.get(k);
      if (L === undefined) { ra[k] = X; nhan.push(k); continue; }
      const da_sua = !B || dauVan(L) !== B.h, vv = da_sua ? { ...B?.vv, [may]: Math.max(B?.vv[may] || 0, X?.vv[may] || 0) + 1 } : B.vv, luc = da_sua ? Date.now() : B.luc;
      if (X && L === X.v) { giu(k, L, Math.max(X.luc, B?.luc || 0), gopVv(da_sua ? B?.vv : vv, X.vv)); continue; }
      giu(k, L, luc, vv);
      if (X && !troiHon(vv, X.vv)) (troiHon(X.vv, vv) ? nhan : trung).push(k);
    }
    let bo_ngo = 0;
    if (trung.length) {
      const luc = new Date(Math.max(...trung.map(k => xa.get(k).luc)) + LECH).toISOString();
      const chon = hoi ? await hop('Cài đặt hai máy khác nhau', doanChu(`Các phần này trên máy khác không giống máy này:\n${this.cacTen(trung).map(t => '• ' + t).join('\n')}\n\nMáy kia sửa lúc ${luc.slice(11, 16)} ngày ${luc.slice(8, 10)}/${luc.slice(5, 7)}. Anh muốn dùng bản nào cho cả hai máy?`),
        [['Lấy bản của máy kia', 'xa', 'chinh'], ['Giữ bản của máy này', 'day'], ['Để sau', null]]) : null;
      for (const k of trung) if (chon === 'xa') nhan.push(k); else if (chon === 'day') { const vv = gopVv(moi[k].vv, xa.get(k).vv); giu(k, day_.get(k), Date.now(), { ...vv, [may]: (vv[may] || 0) + 1 }); } else bo_ngo++;
    }
    const kq = nhan.length ? await this.nhanVe(tm, nhan, xa, day_) : { xong: [], cho: [], them_khung: false };
    for (const k of kq.xong) giu(k, xa.get(k).v, xa.get(k).luc, gopVv(moi[k]?.vv, xa.get(k).vv));

    for (const [k, x] of Object.entries(ra)) {        // ảnh logo trong thư viện: mỗi ảnh một file, chép một lần
      const id = k.startsWith('bt:') && x.v !== null && k.slice(3), b = id && this.blob.get(id);
      if (b && !await coFile(tm, 'logo_' + id)) await ghiFile(tm, 'logo_' + id, b);
    }
    const chu = JSON.stringify({ ghi_chu: 'Cài đặt Chèn logo, Làm video của phần mềm Nam Hồng Đăng Bài. Đừng xóa thư mục này.', may, muc: xepKhoa(ra) });
    if (chu !== chu_minh) await ghiFile(tm, file_minh, chu);
    await kv.ghi('dong_bo', { may, muc: moi });

    const ten = this.cacTen(kq.xong);
    if (ten.length) await db('nhat_ky', 'readwrite', s => s.add([bayGioChu(), '', 'đồng bộ cài đặt', '', 'Nhận từ máy khác: ' + ten.join(', ')]));
    this.bao(bo_ngo ? 'Cài đặt hai máy khác nhau, bấm “Đồng bộ ngay” để chọn bản dùng'
      : kq.cho.length ? `Có cài đặt mới từ máy khác (${this.cacTen(kq.cho).join(', ')}): làm xong ảnh đang mở, bấm “Đồng bộ ngay”`
        : `Dùng chung hai máy: xong lúc ${bayGioChu().slice(11)}${ten.length ? ', vừa nhận ' + ten.join(', ') : ''}`);
    return kq.them_khung;
  }

  /** Ghi các mục nhận từ máy khác vào máy này. Trả về mục đã ghi và mục phải chờ. */
  async nhanVe(tm, ds, xa, day_) {
    const kq = { xong: [], cho: [], them_khung: false };
    for (const k of ds) {
      const v = xa.get(k).v, kh = /^(wm-|bt:)/.test(k) ? null : this.khungCua(k);
      if (k.startsWith('khung:')) {
        const c = this.nd.dsKhung();
        if (v === null && !kh) { kq.xong.push(k); continue; }
        if (this.dangDung(k) || (v === null && c.ds.length < 2)) { kq.cho.push(k); continue; }
        if (v === null) c.ds = c.ds.filter(x => x.id !== kh.id); else if (!kh) { c.so++; c.ds.push({ id: 'e' + c.so, ten: v, nv: '' }); kq.them_khung = true; }
        await this.nd.luuKhung(c); kq.xong.push(k); kq.ve = true;
        continue;
      }
      if (kh === undefined) continue;                  // khung của nhân viên máy này chưa khai: để đó
      if (this.dangDung(k)) { kq.cho.push(k); continue; }
      if (k.startsWith('bt:')) {
        const id = k.slice(3);
        if (v === null) { if (LA_DEMO) continue; const con = day_.get(k) && JSON.parse(day_.get(k)).id; if (con) await trongKho(KHO_LOGO, 'readwrite', s => s.delete(con)); }   // demo không xóa logo của bản chính
        else {
          let f; try { f = await (await tm.getFileHandle('logo_' + id)).getFile(); } catch (e) { kq.cho.push(k); continue; }   // Drive chưa chép ảnh tới
          const blob = new Blob([await f.arrayBuffer()], { type: 'image/png' });
          await trongKho(KHO_LOGO, 'readwrite', s => s.put({ ...JSON.parse(v), blob }));
          this.blob.set(id, blob);
        }
        this.dongKhung(null); kq.xong.push(k);
        continue;
      }
      const x = k.includes('|') ? k.slice(k.indexOf('|') + 1) : k, ls = kh ? `e:${kh.id}:${x}` : x;
      this.dongKhung(kh?.id ?? null);                  // đóng khung trước rồi mới ghi, để khung cũ không lưu đè
      if (x.startsWith('logo:')) await trongKho(khoKhung(kh.id), 'readwrite', s => s.put(v, x));
      else if (dauVan(chuanMuc(k, docLS(ls)) ?? undefined) !== dauVan(day_.get(k))) { kq.cho.push(k); continue; }   // vừa sửa trong lúc đang đồng bộ
      else {
        let ghi = v;
        if (MUC_JSON.test(k) && k.endsWith('settings')) try { ghi = JSON.stringify({ ...JSON.parse(docLS(ls) || '{}'), ...JSON.parse(v) }); } catch (e) { /* giữ nguyên v */ }
        localStorage.setItem(DAU_LS + ls, ghi);
      }
      kq.xong.push(k);
    }
    if (this.da_dong || kq.ve) { this.da_dong = false; if (this.nd.san_sang && !this.nd.e.hidden) this.nd.tab.mo(this.nd.dang_mo); }
    return kq;
  }
  /** Bỏ khung công cụ đang mở để lần mở tới đọc cài đặt mới. id = null là Chèn logo. */
  dongKhung(id) {
    const nd = this.nd, f = id === null ? nd.khung.logo : nd.kv[id];
    if (!f) return;
    f.remove(); this.da_dong = true;
    if (id === null) delete nd.khung.logo; else { delete nd.kv[id]; delete nd.tien_do[id]; }
  }
}
