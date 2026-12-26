/* Hai việc trên Google Drive, mỗi việc một thư mục riêng do anh Nam chọn một lần ở mỗi máy, file lưu thẳng vào đó:
   1. Cập nhật dữ liệu: MỘT file mới nhất, máy này lưu lên, máy kia lấy về.
   2. Backup: mỗi lần một thư mục riêng theo ngày giờ, gồm dữ liệu (có mật khẩu) và code của phiên bản đang dùng.
   Mỗi lần lưu có mã riêng (ma) và danh sách mã các bản trước nó (cha), nên biết bản nào nối tiếp bản nào, không đoán theo giờ.
   kv: tm_du_lieu, tm_backup = thư mục (he_thong: thư mục chung của bản 2.2.9); khoa_drive = mật khẩu đã nhớ (CryptoKey không đọc ngược ra chữ được); dl_drive = {ma, cha, luc, dau}: bản trên Drive mà máy này đã lưu hoặc đã lấy. */
const DUOI_DEMO = LA_DEMO ? '_demo' : '', TEN_DL = `DuLieu_NamHong${DUOI_DEMO}.nhsl`;
const MAU_DL = LA_DEMO ? /^DuLieu_NamHong_demo( ?\(\d+\))?\.nhsl$/ : /^DuLieu_NamHong( ?\(\d+\))?\.nhsl$/;   // Drive có thể tạo bản "(1)" khi hai máy cùng lưu
const tenGon = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
const gioNgay = luc => `${luc.slice(11)} ngày ${hienNgay(luc.slice(0, 10))}`;

/** Dấu của dữ liệu để biết máy này có sửa gì chưa lưu; bỏ các phần phần mềm tự ghi (thẻ đang mở, bản lưu hằng ngày…). */
function dauDuLieu(d) {
  const c = JSON.parse(JSON.stringify(d.kv.config)), ls = {}, tep = (k, v) => v instanceof Blob ? [v.size, v.type] : laThuMuc(v) ? null : v;
  const tm_khung = (c.khung_video?.ds || []).filter(k => k.thu_muc).map(k => [k.ten, k.thu_muc]);
  if (tm_khung.length) c.tm_khung = tm_khung;
  c.khung_video = (c.khung_video?.ds || []).filter(k => !k.nv && !/^Nhân viên \d+$/.test(k.ten)).map(k => k.ten);   // khung của nhân viên tự sinh ra
  for (const [k, v] of Object.entries(d.ls)) { const x = k.split(':').at(-1); if (v && [...MUC_LOGO, ...MUC_VIDEO].includes(x) && !x.startsWith('vd-emp')) ls[k] = chuanMuc(x, v); }
  const kv_ = Object.fromEntries(Object.entries(d.kv).filter(([k]) => !/^(config|hoi_nhom|kq:|sl:)/.test(k)));
  const video = Object.fromEntries(Object.entries(d.video).filter(([, o]) => Object.keys(o).length));
  return dauVan(JSON.stringify(xepKhoa(JSON.parse(JSON.stringify([c, chuanHoaHoiNhom(d.kv.hoi_nhom), kv_, d.nhat_ky.filter(r => r[2] !== 'đồng bộ cài đặt'), ls, d.logo, video], tep)))));
}
const coDuLieu = d => (d.kv.config.pages_tat_ca || d.kv.config.pages || []).length + (d.kv.config.nhan_vien || []).length + d.nhat_ky.length + chuanHoaHoiNhom(d.kv.hoi_nhom).khach.length > 0;

const LOAI_TM = {
  du_lieu: { khoa: 'tm_du_lieu', ten: 'Cập nhật dữ liệu giữa hai máy', mau: /^capnhatdulieu/ },
  backup: { khoa: 'tm_backup', ten: 'Backup toàn bộ', mau: /^(backup|saoluu)/ },
};

class DuLieuDrive {
  constructor(sl) {
    this.sl = sl; this.ten_tm = { du_lieu: el('b'), backup: el('b') }; this.tt = nho(); this.tt_bk = nho();
    const chon = loai => ['Thư mục lưu:', this.ten_tm[loai], nut('Chọn thư mục…', () => this.chonThuMuc(loai))];
    this.e = !CO_THU_MUC ? el('div', {}, el('h2', {}, 'Cập nhật dữ liệu và Backup qua Google Drive'), el('p', { class: 'nho' }, 'Trình duyệt này không mở được thư mục Google Drive. Dùng Chrome hoặc Edge trên máy tính, hoặc chọn file bằng tay ở mục dưới.'))
      : el('div', {}, el('h2', {}, 'Cập nhật dữ liệu giữa hai máy'),
        el('p', { class: 'nho' }, 'Trước khi tắt máy: bấm Lưu dữ liệu lên Drive, đợi Google Drive báo đồng bộ xong. Sang máy kia: bấm Lấy dữ liệu mới từ Drive.'),
        hangNut(...chon('du_lieu'), nut('Đổi mật khẩu…', () => this.doiMatKhau())),
        hangNut(nut('⬆ Lưu dữ liệu lên Drive', () => this.motViec(() => this.luu()), 'chinh'), nut('⬇ Lấy dữ liệu mới từ Drive', () => this.motViec(() => this.lay()), 'chinh'), sl.nut_lui), el('p', {}, this.tt),
        el('h2', {}, 'Backup toàn bộ'), el('p', { class: 'nho' }, 'Lưu cả dữ liệu lẫn code của phiên bản đang dùng vào thư mục anh chọn, mỗi lần một bản riêng, không đè bản cũ. Dùng chung mật khẩu với phần trên. Dùng khi hỏng máy hoặc mất tài khoản. Nên chép thêm một bản ra USB.'),
        hangNut(...chon('backup')), hangNut(nut('Backup toàn bộ', () => this.motViec(() => this.backup()), 'chinh')), el('p', {}, this.tt_bk));
    if (!CO_THU_MUC) this.e.append(hangNut(sl.nut_lui));
    this.ve();
  }
  async ve() {
    const cu = await kv.doc('he_thong'), dl = await kv.doc('dl_drive'), bk = await kv.doc('lan_backup');
    for (const [loai, o] of Object.entries(this.ten_tm)) { const h = await kv.doc(LOAI_TM[loai].khoa); o.textContent = h ? h.name : cu ? `trong ${cu.name} (đã chọn từ bản trước)` : 'chưa chọn'; }
    this.tt.textContent = dl ? `Máy này đang theo bản lưu lúc ${gioNgay(dl.luc)}.` : 'Máy này chưa lưu hoặc lấy dữ liệu lần nào.';
    this.tt_bk.textContent = bk ? `Backup gần nhất từ máy này: ${gioNgay(bk)}.` : 'Máy này chưa backup lần nào.';
  }
  /** Bấm liên tiếp thì chỉ chạy một việc. */
  async motViec(viec) {
    if (this.dang) return;
    if (this.sl.dangBan()) return baoTin('Đang bận', 'Chờ phần mềm chạy xong đã.');
    this.dang = true;
    try { await viec(); } finally { this.dang = false; await this.ve(); }
  }

  /* ---------- thư mục: mỗi phần một thư mục riêng ---------- */
  async chonThuMuc(loai) {
    const kia = LOAI_TM[loai === 'du_lieu' ? 'backup' : 'du_lieu'];
    let h = await chonThuMuc('nh-' + loai.replace('_', '-'));
    if (!h) return null;
    const da_chon = await kv.doc(kia.khoa);
    if (da_chon && await h.isSameEntry(da_chon)) { await baoTin('Chọn thư mục khác', `Thư mục “${h.name}” đang dùng cho phần ${kia.ten}. Mỗi phần cần một thư mục riêng.`); return null; }
    if (loai === 'du_lieu' && !await this.coFileDuLieu(h)) for await (const c of h.values()) {      // chọn thư mục cha của nơi bản 2.2.9 đã lưu
      if (c.kind !== 'directory' || !await this.coFileDuLieu(c)) continue;
      if (await hoiCo('Đã có dữ liệu', `Thư mục con “${c.name}” đang có dữ liệu đã lưu trước đây. Dùng thư mục con này?`, 'Dùng thư mục con', 'Không, dùng thư mục vừa chọn')) h = c;
      break;
    }
    await kv.ghi(LOAI_TM[loai].khoa, h); await this.ve();
    return h;
  }
  async coFileDuLieu(tm) { for await (const k of tm.keys()) if (MAU_DL.test(k)) return true; return false; }
  /** Bản 2.2.9 chọn chung một thư mục Hệ thống: nhận lại thư mục con đã dùng. */
  async tuBanCu(loai) {
    const h = await kv.doc('he_thong');
    if (!h || !await xinQuyen(h)) return null;
    try { for await (const c of h.values()) if (c.kind === 'directory' && LOAI_TM[loai].mau.test(tenGon(c.name))) { await kv.ghi(LOAI_TM[loai].khoa, c); return c; } } catch (e) { /* đã đổi tên hoặc xóa */ }
    return null;
  }
  async thuMuc(loai) {
    const t = LOAI_TM[loai];
    let h = await kv.doc(t.khoa) || await this.tuBanCu(loai);
    if (h) {
      if (!await xinQuyen(h)) return null;
      try { for await (const _ of h.keys()) break; return h; } catch (e) { /* đã đổi tên hoặc xóa: chọn lại */ }
    }
    if (!await hop('Chọn thư mục', doanChu(`Chọn thư mục trên Google Drive cho phần ${t.ten}. File sẽ lưu thẳng vào thư mục anh chọn.\nMỗi máy chỉ làm một lần.`), [['Chọn', true, 'chinh'], ['Hủy', null]])) return null;
    return this.chonThuMuc(loai);
  }

  /* ---------- mật khẩu: mỗi máy nhập một lần ---------- */
  async datMatKhau(tieu_de = 'Đặt mật khẩu cho dữ liệu trên Drive') {
    const k = await hoiMatKhau(tieu_de, 'File trên Drive có mã Facebook nên phải khóa. Mật khẩu ít nhất 8 ký tự, máy này nhớ sẵn, máy kia nhập một lần.\nMáy đã nhớ thì ai mở được Chrome trên máy đó cũng lấy được dữ liệu.\nQuên mật khẩu thì không ai mở được file. Anh ghi lại ở chỗ riêng.', true, khoaGoc);
    if (k) await kv.ghi('khoa_drive', k);
    return k;
  }
  async doiMatKhau() {
    if (await this.datMatKhau('Đổi mật khẩu')) await baoTin('Đã đổi mật khẩu', 'Từ lần lưu tới, file dùng mật khẩu mới. Máy kia sẽ hỏi mật khẩu mới một lần. Các bản backup cũ vẫn dùng mật khẩu cũ.');
  }
  /** Mở file trên Drive bằng mật khẩu đã nhớ; không đúng thì hỏi. */
  async moFile(o) {
    const nho_ = await kv.doc('khoa_drive'), d = nho_ && await giaiMa(o, nho_);
    if (d) return d;
    return hoiMatKhau('Nhập mật khẩu', `Dữ liệu trên Drive lưu lúc ${gioNgay(o.luc)}. Gõ mật khẩu đã đặt ở máy kia, máy này sẽ nhớ cho lần sau.`, false, async mk => {
      const r = await giaiMa(o, mk);
      if (r) await kv.ghi('khoa_drive', await khoaGoc(mk));
      return r;
    });
  }

  /* ---------- cập nhật dữ liệu ---------- */
  async docDrive(tm) {
    const ds = [];
    for await (const h of tm.values()) if (h.kind === 'file' && MAU_DL.test(h.name)) {
      const f = await h.getFile(), o = await docDauSaoLuu(f);
      if (!o?.ma) throw new Error(`File ${h.name} trên Drive chưa đọc được. Có thể Google Drive đang chép dở, đợi vài phút rồi bấm lại.`);
      ds.push({ ...o, ten: h.name });
    }
    ds.sort((a, b) => (b.cha.includes(a.ma) - a.cha.includes(b.ma)) || (b.luc > a.luc ? 1 : -1));      // bản nối tiếp đứng trước
    return ds;
  }
  async luu() {
    const tm = await this.thuMuc('du_lieu');
    if (!tm) return;
    const dl = await kv.doc('dl_drive'), ds = await this.docDrive(tm), la = ds.filter(o => o.ma !== dl?.ma && !dl?.cha.includes(o.ma));
    if (la.length && !await hop('Drive có bản máy này chưa lấy', doanChu(`Trên Drive có dữ liệu máy khác lưu lúc ${gioNgay(la[0].luc)} mà máy này chưa lấy về. Lưu bây giờ thì bản đó không còn là bản mới nhất.\n\nNên bấm Dừng lại, rồi bấm “Lấy dữ liệu mới từ Drive” trước. Nếu vẫn lưu, bản kia vẫn được cất lại trong cùng thư mục, tên DuLieu_bi_thay….`), [['Dừng lại', null, 'chinh'], ['Vẫn lưu bản của máy này', true]])) return;
    // đã nhập mật khẩu ở máy kia thì phải dùng đúng mật khẩu đó
    const khoa = await kv.doc('khoa_drive') || (ds.length ? await this.moFile(ds[0]) && await kv.doc('khoa_drive') : await this.datMatKhau());
    if (!khoa) return;
    this.tt.textContent = 'Đang lưu…';
    await this.sl.ud.noi_dung.dong_bo.dang;
    const d = await gomDuLieu(), dau = dauDuLieu(d);
    if (ds.length === 1 && ds[0].ma === dl?.ma && dl.dau === dau) return baoTin('Đã lưu rồi', `Dữ liệu không thay đổi từ bản lưu lúc ${gioNgay(dl.luc)}, không cần lưu lại.`);
    const ma = crypto.randomUUID().slice(0, 8), cha = [...new Set([dl?.ma, ...(dl?.cha || []), ...la.map(o => o.ma)].filter(Boolean))].slice(0, 300);
    if (la.length) for (const o of la) await chepFile(tm, o.ten, tm, `DuLieu_bi_thay${DUOI_DEMO}_${o.luc.replace(' ', '_').replace(':', '')}_${o.ma}.nhsl`);
    const blob = await maHoa(d, khoa, { ma, cha }), luc = (await docDauSaoLuu(blob)).luc;
    await ghiFile(tm, TEN_DL, blob);
    const xem = await docDauSaoLuu(await (await tm.getFileHandle(TEN_DL)).getFile());
    if (xem?.ma !== ma) throw new Error('Ghi file lên thư mục Drive chưa đúng. Bấm lưu lại.');
    for (const o of ds) if (o.ten !== TEN_DL) await tm.removeEntry(o.ten);                      // bản "(1)" đã cất lại hoặc đã nằm trong bản mới
    await kv.ghi('dl_drive', { ma, cha, luc, dau });
    await baoTin('Đã lưu dữ liệu', `Đã lưu vào thư mục ${tm.name} lúc ${luc.slice(11)}.\n\nĐợi Google Drive báo đồng bộ xong (biểu tượng Drive ở góc dưới màn hình) rồi mới tắt máy.`);
  }
  async lay() {
    const tm = await this.thuMuc('du_lieu');
    if (!tm) return;
    const dl = await kv.doc('dl_drive'), [o] = await this.docDrive(tm);
    if (!o) return baoTin('Drive chưa có dữ liệu', `Thư mục ${tm.name} chưa có bản lưu nào. Ở máy kia bấm “Lưu dữ liệu lên Drive”, đợi Google Drive đồng bộ xong rồi quay lại đây.`);
    this.tt.textContent = 'Đang lấy…';
    await this.sl.ud.noi_dung.dong_bo.dang;
    const cu = await gomDuLieu(), da_sua = dl ? dl.dau !== dauDuLieu(cu) : coDuLieu(cu);
    if (o.ma === dl?.ma || dl?.cha.includes(o.ma)) return baoTin('Chưa có bản mới', `Bản trên Drive (lưu lúc ${gioNgay(o.luc)}) máy này đã có rồi.${da_sua ? '\nMáy này còn có thay đổi chưa lưu lên Drive.' : ''}\n\nNếu máy kia vừa lưu, đợi Google Drive đồng bộ xong rồi bấm lại.`);
    if (soBan(o.phien_ban) > soBan(PHIEN_BAN)) return baoTin('Cần cập nhật', `Dữ liệu này lưu từ phiên bản ${o.phien_ban}, mới hơn bản đang mở (${PHIEN_BAN}). Bấm “Kiểm tra bản mới” trước.`);
    const d = await this.moFile(o);
    if (!d) return;
    const nhanh = dl && !o.cha.includes(dl.ma);        // hai máy lưu tách nhau, không nối tiếp
    if ((da_sua || nhanh) && !await this.sl.hoiThay(d, cu, o, da_sua ? 'Máy này có dữ liệu chưa lưu lên Drive. Lấy bản trên Drive thì phần chưa lưu đó sẽ bị thay.' : 'Bản trên Drive không nối tiếp từ dữ liệu của máy này.')) return;
    await this.sl.thay(d, cu, 'drive', { ma: o.ma, cha: o.cha, luc: o.luc, dau: dauDuLieu(d) });
  }

  /* ---------- backup ---------- */
  async backup() {
    const tm = await this.thuMuc('backup');
    if (!tm) return;
    const khoa = await kv.doc('khoa_drive') || await this.datMatKhau();
    if (!khoa) return;
    this.tt_bk.textContent = 'Đang backup…';
    const r = await fetch('ma-nguon.zip?ban=' + PHIEN_BAN);
    if (!r.ok) throw new Error('Chưa tải được code của phần mềm. Kiểm tra mạng rồi bấm lại.');
    const code = await r.blob(), dl = await maHoa(await gomDuLieu(), khoa), luc = bayGioChu();
    let ten = `${luc.replace(' ', '_').replace(':', '')}${DUOI_DEMO}`;
    for await (const k of tm.keys()) if (k === ten) ten += '_' + crypto.randomUUID().slice(0, 4);
    const moi = await tm.getDirectoryHandle(ten, { create: true }), ds = [[`DuLieu_NamHong.nhsl`, dl], [`Code_NamHong_${PHIEN_BAN}.zip`, code], ['DOC_TRUOC.txt', new Blob([HUONG_DAN_BK(luc)])]];
    for (const [t, b] of ds) {
      await ghiFile(moi, t, b);
      if ((await (await moi.getFileHandle(t)).getFile()).size !== b.size) throw new Error(`Ghi ${t} chưa đủ. Bấm backup lại.`);
    }
    await kv.ghi('lan_backup', luc);
    await baoTin('Đã backup xong', `Đã lưu vào ${tm.name} › ${ten}:\n• Dữ liệu (${(dl.size / 1048576).toFixed(1)} MB, có mật khẩu)\n• Code phiên bản ${PHIEN_BAN}\n\nĐợi Google Drive đồng bộ xong rồi mới tắt máy.`);
  }
}
async function chepFile(tu, ten, den, ten_moi) { await ghiFile(den, ten_moi, await (await tu.getFileHandle(ten)).getFile()); }
const HUONG_DAN_BK = luc => `\ufeffBACKUP PHẦN MỀM NAM HỒNG ĐĂNG BÀI
Lưu lúc ${gioNgay(luc)}, phiên bản ${PHIEN_BAN}.

LẤY LẠI DỮ LIỆU
1. Mở phần mềm, vào thẻ Hệ thống, mục "Sao lưu bằng file".
2. Bấm "Tải sao lưu lên…", chọn file DuLieu_NamHong.nhsl, gõ mật khẩu đã đặt lúc backup.
3. Vào thẻ Cài đặt chọn lại Thư mục gốc.

DỰNG LẠI PHẦN MỀM (khi link cũ không còn)
1. Giải nén Code_NamHong_${PHIEN_BAN}.zip. Thư mục ${LA_DEMO ? 'online-demo' : 'online'} có sẵn 5 file chạy được ngay: index.html, chen-logo.html, lam-video.html, dang-nhom.html, phien-ban.json.
2. Đưa 5 file đó lên một trang web có https (ví dụ GitHub Pages). Mở thẳng từ máy bằng file:// thì không chạy đủ.
   Để nút Backup chạy được ở đó, chép thêm file zip này vào cùng chỗ, đổi tên thành ma-nguon.zip.
3. Mã nguồn để sửa nằm trong online/nguon, cách đóng gói ghi ở online/README.md.

Trong file code không có mã Facebook. File dữ liệu có mã Facebook, đã khóa bằng mật khẩu.
`.replace(/\n/g, '\r\n');
