/* Kho lưu trong trình duyệt của từng máy (IndexedDB) + quyền mở thư mục trên máy. */
const PHIEN_BAN = '2.4.0';                        // chỉ tăng khi đưa lên bản chính, số cuối tới 9 thì sang 2.4.0; bản demo giữ số của bản chính
const MA_DUNG = '';                               // dong_goi.py demo điền mã theo nội dung, để demo nhận ra bản sửa mới dù không đổi số
const LA_DEMO = false;                            // dong_goi.py demo đổi thành true
const KHO = LA_DEMO ? 'nam-hong-dang-bai-demo' : 'nam-hong-dang-bai';   // bản demo có kho riêng, không đụng dữ liệu bản đang dùng
const DEM = {};                                   // bản đang dùng trong bộ nhớ: config, hoi_nhom
const kenh = 'BroadcastChannel' in window ? new BroadcastChannel(KHO) : null;

const moDB = new Promise((ok, hong) => {
  const r = indexedDB.open(KHO, 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('kv');
    r.result.createObjectStore('nhat_ky', { autoIncrement: true });
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => hong(r.error);
});
async function db(kho, che_do, viec) {
  const d = await moDB;
  return new Promise((ok, hong) => {
    const t = d.transaction(kho, che_do), kq = viec(t.objectStore(kho));
    t.oncomplete = () => ok(kq && kq.result);
    t.onerror = t.onabort = () => hong(t.error);
  });
}
const kv = {
  doc: k => db('kv', 'readonly', s => s.get(k)),
  ghi: (k, v) => db('kv', 'readwrite', s => s.put(v, k)),
  xoa: k => db('kv', 'readwrite', s => s.delete(k)),
  khoa: async dau => (await db('kv', 'readonly', s => s.getAllKeys(IDBKeyRange.bound(dau, dau + '\uffff')))),
};
/** Mở kho của bản kia (chính hoặc demo) để đọc; máy này chưa dùng bản kia thì null, không tạo kho rỗng. */
const moKhoKia = ten => new Promise(ok => {
  const r = indexedDB.open(ten);
  r.onupgradeneeded = () => r.transaction.abort();
  r.onsuccess = () => ok(r.result);
  r.onerror = e => { e.preventDefault(); ok(null); };
});
/** Bản demo mở lần đầu ở mỗi phiên bản: chép cài đặt, thư mục đã chọn, Hội nhóm từ bản đang dùng. Chỉ đọc, không sửa gì ở kho kia. */
async function chepTuBanDangDung() {
  const d = await moKhoKia('nam-hong-dang-bai');
  if (!d) return;
  try {
    const s = d.transaction('kv', 'readonly').objectStore('kv'), doc = y => new Promise((ok, hong) => { y.onsuccess = () => ok(y.result); y.onerror = () => hong(y.error); });
    const [khoa, gt] = await Promise.all([doc(s.getAllKeys()), doc(s.getAll())]);
    for (const [i, k] of khoa.entries()) if (/^(config|hoi_nhom|goc)$|^(tm|nhac):/.test(k)) {
      if (k === 'hoi_nhom' && gt[khoa.indexOf('nhan_demo')] !== PHIEN_BAN) {   // bản chính chưa kịp mời nhận phần đã nhập ở demo: giữ nguyên ở demo
        const cu = await kv.doc(k);
        if (cu?.tim_nhom?.length || cu?.the_nhom?.length) continue;
      }
      if (k === 'hoi_nhom') {   // via đã thêm ở demo mà bản chính chưa có kiểu via: giữ phần ở demo
        const co_via = x => x?.the_nhom?.some(t => Array.isArray(t.dang?.via) && t.dang.via.length);
        if (!co_via(gt[i]) && co_via(await kv.doc(k))) continue;
      }
      await kv.ghi(k, gt[i]);
    }
  } finally { d.close(); }
}
const sao = o => JSON.parse(JSON.stringify(o));

function docConfig() { return sao(DEM.config); }
async function luuConfig(cfg) {
  DEM.config = sao(cfg);
  await kv.ghi('config', DEM.config);
  kenh?.postMessage('config');
}

/* ---------- thư mục trên máy ----------
   Cài đặt giữ đường dẫn dạng chữ như bản cài máy (G:/My Drive/AnhMoi_Lan). Trình duyệt chỉ mở được thư mục
   người dùng đã chọn, nên mỗi máy chọn "thư mục gốc" 1 lần; thư mục con tìm theo tên trong đường dẫn. */
const CO_THU_MUC = 'showDirectoryPicker' in window;
/** Nơi để file của riêng phần mềm (NamHong_DangNhom, NamHong_CaiDat), tách khỏi thư mục ảnh. Máy chưa chọn thì dùng Thư mục gốc như trước. */
const thuMucPhanMem = async () => await kv.doc('tm_phan_mem') || await kv.doc('goc');
const cacDoan = p => String(p || '').replace(/\\/g, '/').split('/').filter(Boolean);

async function xinQuyen(h, mode = 'readwrite') {
  const q = { mode };
  if (!h.queryPermission) return true;
  try {
    if (await h.queryPermission(q) === 'granted') return true;
    if (await h.requestPermission(q) === 'granted') return true;
  } catch (e) { /* trình duyệt đòi một cú bấm mới: hỏi lại bên dưới */ }
  const dong_y = await hoiCo('Cho phép mở thư mục', `Trình duyệt cần anh cho phép mở thư mục “${h.name}” trên máy này.\nBấm Tiếp tục, rồi chọn “Cho phép” (Allow).`, 'Tiếp tục', 'Bỏ qua');
  if (!dong_y) return false;
  try { return await h.requestPermission(q) === 'granted'; } catch (e) { return false; }
}

async function chonThuMuc(id, mode = 'readwrite') {
  if (!CO_THU_MUC) {
    await baoTin('Trình duyệt chưa hỗ trợ', 'Mở link này bằng Chrome hoặc Edge trên máy tính để chọn thư mục ảnh.');
    return null;
  }
  try { return await window.showDirectoryPicker({ id, mode }); }
  catch (e) {
    if (e.name !== 'AbortError') await baoTin('Không mở được thư mục', String(e.message || e));
    return null;
  }
}

/** Chọn một thư mục, trả về đường dẫn dạng chữ để ghi vào cài đặt. */
async function chonThuMucLayDuongDan(cu) {
  const h = await chonThuMuc('nh-thu-muc');
  if (!h) return null;
  const goc = await kv.doc('goc');
  const di = goc && await goc.resolve(h).catch(() => null), doan = cacDoan(cu);
  let ten = di ? [goc.name, ...di].join('/') : h.name;
  if (doan.at(-1) === h.name) {                       // đúng là thư mục cũ thì giữ nguyên chữ; chỉ trùng tên mà nằm chỗ khác thì ghi đường dẫn mới
    const h_cu = await timThuMuc(cu), giong = !h_cu || await h_cu.isSameEntry(h);
    if (di ? doan.slice(-1 - di.length).join('/') === ten || (giong && doan.length > 1 && !doan.includes(goc.name)) : giong) ten = cu;
  }
  for (let i = 2; !di; i++) {                            // hai thư mục khác nhau trùng tên thì không ghi đè nhau
    const co = await kv.doc('tm:' + ten);
    if (!co || ten === cu || await co.isSameEntry(h)) break;
    ten = `${h.name} (${i})`;
  }
  await kv.ghi('tm:' + ten, h);
  return ten;
}

async function timThuMuc(duong_dan, tao = false) {
  if (!String(duong_dan || '').trim()) return null;
  const rieng = await kv.doc('tm:' + duong_dan);
  if (rieng) {
    if (!await xinQuyen(rieng)) return null;
    try { for await (const _ of rieng.keys()) break; return rieng; } catch (e) { /* đã xóa / đổi tên: thử thư mục gốc */ }
  }
  const goc = await kv.doc('goc');
  if (!goc || !await xinQuyen(goc)) return null;
  const doan = cacDoan(duong_dan), i = doan.lastIndexOf(goc.name);
  if (i === doan.length - 1) return goc;
  const thu = i >= 0 ? [doan.slice(i + 1)] : [doan.slice(-1)];
  for (const ds of thu) {
    try {
      let h = goc;
      for (const t of ds) h = await h.getDirectoryHandle(t, { create: tao });
      return h;
    } catch (e) { /* không có */ }
  }
  return null;
}

async function ghiFile(thu_muc, ten, blob) {
  const h = await thu_muc.getFileHandle(ten, { create: true });
  const w = await h.createWritable();
  await w.write(blob);
  await w.close();
}
async function coFile(tm, ten) { try { await tm.getFileHandle(ten); return true; } catch (e) { return false; } }

/** Chuyển file sang thư mục khác. Chép xong, đủ dung lượng rồi mới xóa bản gốc; không bao giờ ghi đè file có sẵn. */
async function chuyenFile(tu, h, den) {
  let ten = h.name;
  const cham = ten.lastIndexOf('.'), dau = cham > 0 ? ten.slice(0, cham) : ten, duoi = cham > 0 ? ten.slice(cham) : '';
  for (let i = 2; await coFile(den, ten); i++) ten = `${dau} (${i})${duoi}`;
  const f = await h.getFile();
  await ghiFile(den, ten, f);
  const moi = await (await den.getFileHandle(ten)).getFile();
  if (moi.size !== f.size) throw new Error('chép chưa đủ file');
  await tu.removeEntry(h.name);
}

function taiXuong(ten, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = ten;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function chonFile(accept) {
  return new Promise(ok => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept; i.className = 'an-file';
    i.onchange = () => { ok(i.files[0] || null); i.remove(); };
    i.oncancel = () => { ok(null); i.remove(); };
    document.body.append(i); i.click();
  });
}
function csvChu(dong) {
  const o = v => { v = String(v ?? ''); return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  return '\ufeff' + dong.map(r => r.map(o).join(',')).join('\r\n') + '\r\n';
}
