/* Cửa sổ chính – các thẻ như bản cài máy (giao_dien.py 2.2.1). */
const URL_GRAPH = 'https://developers.facebook.com/tools/explorer/', URL_APP = 'https://developers.facebook.com/apps/';
const tachGio = s => s.replace(/;/g, ',').split(',').map(g => g.trim()).filter(Boolean);
const gioDung = g => { try { docGio(g); return true; } catch (e) { return false; } };

const UD = {
  dang_chay: false,

  /* ------------------------------------------------ Trang chính */
  theChinh() {
    this.tom_tat = el('p', { class: 'nho' });
    this.ds_nv = el('div');
    this.bo_chon = new Set();
    const cfg = docConfig(), radio = (ten, gt, chu, cu) => el('label', {}, el('input', { type: 'radio', name: ten, value: gt, checked: gt === cu }), chu);
    this.nhan_lich = el('span');
    const lich = radio('che_do', 'lich', '', 'lich');
    lich.append(this.nhan_lich);
    const hen = () => { this.e_chinh.querySelector('[name=che_do][value=hen]').checked = true; };
    this.gio_hen = el('input', { onfocus: hen, 'aria-label': 'Giờ hẹn', class: 'ngan2' });
    this.ngay_hen = el('input', { onfocus: hen, 'aria-label': 'Ngày hẹn', class: 'ngan', value: hienNgay(homNay()) });
    this.o_kq = el('div', { class: 'ket-qua', role: 'log', tabindex: '0' });
    this.trang_thai = nho('Sẵn sàng');
    const loai = LOAI_DANG[cfg.loai_dang] ? cfg.loai_dang : 'ca';
    this.e_chinh = el('section', {}, this.tom_tat,
      el('fieldset', {}, el('legend', {}, 'Đăng cho nhân viên'), this.ds_nv),
      el('fieldset', {}, el('legend', {}, 'Đăng gì'), hangNut(radio('loai_dang', 'ca', 'Bài viết + video', loai), radio('loai_dang', 'bai', 'Chỉ bài viết (ảnh + nội dung)', loai), radio('loai_dang', 'video', 'Chỉ video (thước phim)', loai), nho('Phần không đăng để nguyên cho lần sau. Video lấy từ thư mục của từng người, làm ở thẻ Nội dung → Làm video.'))),
      el('fieldset', {}, el('legend', {}, 'Thời gian đăng'), hangNut(lich), hangNut(radio('che_do', 'ngay', 'Đăng ngay tất cả bài', '')),
        hangNut(radio('che_do', 'hen', 'Hẹn giờ:', ''), this.gio_hen, 'ngày', this.ngay_hen, nho('ví dụ 15:30 hoặc nhiều giờ: 15:30, 20:00 (mỗi page một giờ)'))),
      hangNut(nut('Chạy thử (không đăng)', () => this.chayDang(true)), nut('Đăng thật', () => this.chayDang(false), 'chinh'), nut('Mở thư mục kết quả', () => this.moKetQua()), nut('Mở thư mục ảnh', () => this.moThuMucAnh()), day(), this.trang_thai),
      this.o_kq);
    return this.e_chinh;
  },
  ghi(s) {
    const cuoi = this.o_kq.scrollHeight - this.o_kq.scrollTop - this.o_kq.clientHeight < 60;
    for (const [i, x] of (s + '\n').split(/(https?:\/\/\S+)/).entries()) this.o_kq.append(i % 2 ? el('a', { href: x, target: '_blank', rel: 'noopener' }, x) : x);
    if (cuoi) this.o_kq.scrollTop = this.o_kq.scrollHeight;
  },
  taiNvChinh() {
    const cfg = docConfig(), ds = cfg.nhan_vien || [], da_nhap = cfg.noi_dung_lan_toi || {};
    const nutNd = (khoa, ten) => { const co = coNhapNoiDung(da_nhap[khoa]), r = cfg.nguon_lan_toi?.[khoa]; return nut((co ? '✎ Nội dung: ĐÃ NHẬP' : '✎ Nội dung: tự viết') + (r ? ' · ảnh/video: chọn riêng' : ''), () => this.hopNoiDung(khoa, ten), co || r ? 'chinh' : ''); };
    const het = co => { this.bo_chon = new Set(co ? [] : ds.map(n => n.ten)); this.taiNvChinh(); };
    this.ds_nv.replaceChildren(nho('Bấm "Nội dung" để gõ tiêu đề, nội dung, thông tin xưởng; bỏ trống thì phần mềm tự viết. Đăng xong tự xóa tiêu đề và nội dung.'),
      ...(ds.length ? [el('div', { class: 'luoi-nv' }, ds.map(n => el('div', { class: 'hang' }, el('label', {}, el('input', { type: 'checkbox', checked: !this.bo_chon.has(n.ten),
        onchange: e => e.target.checked ? this.bo_chon.delete(n.ten) : this.bo_chon.add(n.ten) }), `${n.ten} (${(n.pages || []).length} page)`), nutNd(n.ten, n.ten)))),
      hangNut(nut('Chọn hết', () => het(true)), nut('Bỏ hết', () => het(false)))]
        : [hangNut('Chưa chia nhân viên: đăng ảnh thư mục chung lên các fanpage đăng chung.', nutNd(KHOA_CHUNG, 'các fanpage đăng chung'))]));
    this.nhan_lich.textContent = `Theo giờ đã cài (${(cfg.khung_gio || []).join(', ')}; nhân viên có giờ riêng thì theo giờ riêng). Giờ đã qua thì đăng ngay`;
    this.tom_tat.textContent = [`Fanpage đã kết nối: ${tatCaPage(cfg).length}`, ds.length ? `Nhân viên: ${ds.length}` : `Chưa chia nhân viên (ảnh chung: ${cfg.thu_muc_anh})`, `Viết bài: ${cfg.dung_claude ? 'AI (Claude)' : 'bài mẫu'}`].join('   ·   ');
  },
  async hopNoiDung(khoa, ten) {
    const cfg = docConfig(), cu = chuanHoaNoiDung(cfg.noi_dung_lan_toi?.[khoa]);
    const td = el('input', { value: cu.tieu_de, autofocus: true }), bai = el('textarea', { rows: '6' }, cu.noi_dung_bai), vid = el('textarea', { rows: '3' }, cu.noi_dung_video), chan = el('textarea', { rows: '4' }, cfg.chan_bai_rieng?.[khoa] || '');
    const dem = nho(), lay = () => ({ tieu_de: td.value, noi_dung_bai: bai.value, noi_dung_video: vid.value });
    const tinh = () => { const [b, v] = ghepNoiDungNhap(chuanHoaNoiDung(lay())).map(x => ganChanBai(cfg, x, chan.value)); dem.textContent = `Bài viết: ${b.length} ký tự · Video: ${v.length} ký tự`; };
    for (const o of [td, bai, vid, chan]) o.addEventListener('input', tinh);
    tinh();
    // nơi lấy ảnh, video: bỏ trống = thư mục mặc định đã khai ở thẻ Nhân viên (hoặc Thư mục ảnh chung)
    const mac_dinh = khoa === KHOA_CHUNG ? cfg.thu_muc_anh : cfg.nhan_vien.find(n => n.ten === khoa)?.thu_muc_anh, nguon = { ...cfg.nguon_lan_toi?.[khoa] };
    const dongNguon = (loai, chu) => {
      const ten_tm = el('b', { class: 'ten-nguon' }), dem_tm = nho(), bo = nut('Mặc định', () => { nguon[loai] = ''; return ve(); });
      const ve = async () => {
        bo.hidden = !nguon[loai];
        ten_tm.textContent = nguon[loai] || `${mac_dinh} (mặc định)`;
        dem_tm.textContent = '';
        const t = await timThuMuc(nguon[loai] || mac_dinh);
        if (!t) { dem_tm.textContent = 'Chưa mở được thư mục này trên máy này.'; return; }
        const { anh, video } = await timFileMoi(t);
        dem_tm.textContent = loai === 'anh' ? `Đang có ${anh.length} ảnh.` : video.length ? `Đang có ${video.length} video, sẽ đăng: ${video[0].name}` : 'Chưa có video: làm ở thẻ Nội dung → Làm video.';
      };
      const o = el('div', { class: 'nguon' }, hangNut(chu, ten_tm, day(), nut('Chọn…', async () => {
        const p = await chonThuMucLayDuongDan(nguon[loai] || mac_dinh);
        if (!p) return;
        const [a, b] = [await timThuMuc(p), await timThuMuc(mac_dinh)];
        nguon[loai] = a && b && await a.isSameEntry(b) ? '' : p;   // chọn đúng thư mục mặc định thì coi như không chọn
        await ve();
      }), bo), dem_tm);
      return { o, ve };
    };
    const ng_anh = dongNguon('anh', 'Ảnh:'), ng_video = dongNguon('video', 'Video:');
    ng_anh.ve().then(ng_video.ve).catch(() => {});             // lần lượt, để chỉ hỏi quyền mở thư mục một lần
    const luu = async nd => { await datNoiDung(khoa, nd, chan.value); await datNguon(khoa, nguon.anh || '', nguon.video || ''); return true; };
    const o = (t, e) => el('label', { class: 'o' }, t, e);
    if (await hop(`Nội dung đăng lần tới – ${ten}`, [
      el('p', { class: 'nho' }, `Đăng lên các fanpage của ${ten}. Đã nhập tiêu đề / nội dung thì đăng đúng như gõ, KHÔNG dùng chân bài mặc định của Cài đặt. Bỏ trống mục 1 và 2 = phần mềm tự viết như cũ.`),
      el('fieldset', {}, el('legend', {}, 'Ảnh và video lấy từ đâu'), ng_anh.o, ng_video.o, nho('Không chọn → lấy thư mục mặc định. Thư mục chọn riêng chỉ dùng cho lần đăng tới, đăng xong ảnh, video trong đó để nguyên.')),
      el('fieldset', {}, el('legend', {}, '1. Tiêu đề (dùng chung cho bài viết và video)'), td, nho('Bỏ trống → video lấy dòng đầu của nội dung bài viết làm tiêu đề.')),
      el('fieldset', {}, el('legend', {}, '2. Nội dung'), o('Nội dung bài viết (đăng kèm ảnh):', bai), o('Nội dung video (chú thích thước phim):', vid), nho('Bỏ trống → video chỉ đăng tiêu đề + thông tin xưởng, phần mềm không tự viết thêm.')),
      el('fieldset', {}, el('legend', {}, '3. Thông tin xưởng gắn cuối bài (dùng chung cho bài viết và video)'), chan, hangNut(nho('Giữ lại cho các lần sau. Bỏ trống = không gắn gì.'), day(), nut('Chép từ Cài đặt', () => { chan.value = chanMacDinh(cfg); tinh(); }))), dem],
      [['Lưu', () => luu(lay()), 'chinh'], ['Xóa mục 1, 2 – để phần mềm tự viết', () => luu('')], ['Hủy', null]], 820)) this.taiNvChinh();
  },
  async chayDang(thu) {
    if (this.dang_chay) return baoTin('Đang bận', 'Phần mềm đang chạy một việc khác, chờ xong đã.');
    const cfg = docConfig(), chon = t => this.e_chinh.querySelector(`[name=${t}]:checked`).value, tat_ca = cfg.nhan_vien || [];
    const args = { thu, che_do: chon('che_do'), loai_dang: chon('loai_dang'), ds_nv: tat_ca.filter(n => !this.bo_chon.has(n.ten)) };
    if (tat_ca.length && !args.ds_nv.length) return baoTin('Chưa chọn nhân viên', 'Tick ít nhất một nhân viên để đăng.');
    if (args.che_do === 'hen') {
      try {
        const ngay = docNgay(this.ngay_hen.value);
        if (!ngay) throw new Error('Ngày hẹn không đúng.');
        args.gio_hen_unix = kiemTraGioHen(tachGio(this.gio_hen.value), ngay);
      } catch (e) { return baoTin('Giờ hẹn chưa đúng', `${e.message}\n\nNgày ghi dạng 25/12/2026, giờ ghi dạng 15:30.`); }
    }
    if (!thu && LA_DEMO) return baoTin('Bản demo không đăng thật', 'Đây là bản xem thử nên chỉ “Chạy thử” được. Ảnh, video anh vừa lưu vào AnhMoi vẫn nằm trong thư mục; muốn đăng thì mở bản đang dùng.');
    args.thu_muc = await moThuMucCanDung(cfg, args.ds_nv);
    if (!thu) {
      const thieu = args.loai_dang === 'bai' ? [] : await chuaCoVideo(cfg, args.ds_nv, args.thu_muc);
      const khi = { lich: 'theo giờ đã cài (giờ đã qua thì đăng ngay)', ngay: 'ĐĂNG NGAY tất cả', hen: `hẹn ${this.gio_hen.value} ngày ${this.ngay_hen.value}` }[args.che_do];
      const rieng = (args.ds_nv.length ? args.ds_nv.map(n => n.ten) : [KHOA_CHUNG]).flatMap(k => { const r = cfg.nguon_lan_toi?.[k] || {}, t = k === KHOA_CHUNG ? '' : k + ' · '; return [r.anh && `  ${t}Ảnh: ${r.anh}`, r.video && `  ${t}Video: ${r.video}`].filter(Boolean); });
      if (!await hoiCo('Đăng thật', `Đăng thật lên Facebook?\n\nNhân viên: ${args.ds_nv.map(n => n.ten).join(', ') || 'các fanpage đăng chung'}\nĐăng: ${LOAI_DANG[args.loai_dang]}\nThời gian: ${khi}\n\n${thieu.length ? `CHƯA CÓ VIDEO: ${thieu.join(', ')}. ${args.loai_dang === 'video' ? 'Những người này sẽ không đăng gì.' : 'Những người này chỉ đăng bài viết, ảnh đăng xong sẽ chuyển vào da_dang. Muốn có video thì bấm Không, sang thẻ Nội dung → Làm video trước.'}\n\n` : ''}${rieng.length ? `Thư mục chọn riêng (đăng xong để nguyên):\n${rieng.join('\n')}\n\n` : ''}Ảnh, video đã đăng ở thư mục mặc định sẽ chuyển vào thư mục da_dang.\nGiữ trang này mở tới khi hiện “Xong”.`)) return;
      if (cfg.loai_dang !== args.loai_dang) { cfg.loai_dang = args.loai_dang; await luuConfig(cfg); }
    }
    await this.chayViec(thu ? 'CHẠY THỬ' : 'ĐĂNG THẬT', () => lenhChay(args));
  },
  /** Chạy việc lâu, chữ hiện ở ô kết quả. Khóa chung để hai tab không cùng đăng một lúc. */
  async chayViec(ten, viec) {
    if (this.dang_chay) { await baoTin('Đang bận', 'Phần mềm đang chạy một việc khác, chờ xong đã.'); return; }
    this.dang_chay = true;
    this.tab.mo(0);
    this.trang_thai.textContent = 'Đang chạy… (đừng đóng trang này)';
    this.ghi(`\n===== ${ten} =====`);
    const thuc = await navigator.wakeLock?.request('screen').catch(() => null);
    try {
      return await navigator.locks.request(KHO + '-chay', { ifAvailable: true }, async khoa => {
        if (!khoa) throw new Error('Phần mềm đang chạy ở một tab khác. Chờ tab đó xong đã.');
        return viec();
      });
    } catch (e) { console.error(e); this.ghi(`LỖI: ${e.message || e}`); return undefined; }
    finally {
      this.dang_chay = false;
      thuc?.release().catch(() => {});
      this.trang_thai.textContent = 'Sẵn sàng';
      this.taiNvChinh();
    }
  },
  async moKetQua() {
    const ds = (await kv.khoa('kq:')).sort().reverse();
    await hop('Kết quả', [doanChu('Gói đăng nhóm và bài viết của các lần chạy (giữ 14 ngày trong trình duyệt máy này).'), ds.length ? ds.map(k => hangNut(el('span', {}, k.slice(3)),
      day(), /\.(html|mp4)$/.test(k) && nut('Mở', async () => mo(URL.createObjectURL(await kv.doc(k)))), nut('Tải về', async () => taiXuong(k.split('/').pop(), await kv.doc(k))))) : nho('Chưa có. Bấm “Chạy thử” để tạo.')], [['Đóng', true]], 720);
  },
  async moThuMucAnh(duong_dan) {
    const cfg = docConfig(), ds = duong_dan ? [duong_dan] : [...new Set((cfg.nhan_vien?.length ? cfg.nhan_vien.map(n => nguonCua(cfg, n.ten, n.thu_muc_anh)) : [nguonCua(cfg, KHOA_CHUNG, cfg.thu_muc_anh)]).flatMap(n => [n.anh, n.video]))], than = [], url = [];
    for (const p of ds) {
      const tm = await timThuMuc(p);
      than.push(el('h4', {}, p));
      if (!tm) { than.push(nho('Chưa mở được thư mục này trên máy này. Chọn “Thư mục gốc trên máy này” ở thẻ Cài đặt.')); continue; }
      const { anh, video } = await timFileMoi(tm);
      than.push(nho(`${anh.length} ảnh, ${video.length} video chờ đăng`), el('div', { class: 'xem-anh' }, await Promise.all(anh.slice(0, 40).map(async h => { const u = URL.createObjectURL(await h.getFile()); url.push(u); return el('img', { src: u, alt: h.name, title: h.name, loading: 'lazy' }); })), video.map(h => el('span', {}, '🎬 ' + h.name))));
    }
    await hop('Ảnh đang chờ đăng', than, [['Đóng', true]], 860);
    url.forEach(u => URL.revokeObjectURL(u));
  },

  /* ------------------------------------------------ Cài đặt */
  theCaiDat() { this.e_cai_dat = el('section'); return this.e_cai_dat; },
  async taiCaiDat() {
    const cfg = docConfig(), tt = cfg.thong_tin || {}, o = this.o_cd = {};
    const muc = (ten, khoa, v, { chon, an, goi_y } = {}) => {
      o[khoa] = el('input', { id: 'cd_' + khoa, value: String(v ?? ''), type: an ? 'password' : 'text', autocomplete: 'off' });
      return [el('label', { for: 'cd_' + khoa }, ten), el('div', {}, el('div', { class: 'hang sat' }, o[khoa], chon && nut('Chọn…', () => chon(o[khoa]))), goi_y && nho(goi_y))];
    };
    const tm = async e => { const p = await chonThuMucLayDuongDan(e.value); if (p) e.value = p; };
    const goc = await kv.doc('goc'), ten_goc = el('b', {}, goc ? goc.name : 'chưa chọn'), pm = await kv.doc('tm_phan_mem'), ten_pm = el('b', {}, pm ? pm.name : goc ? `${goc.name} (đang dùng chung Thư mục gốc)` : 'chưa chọn');
    addEventListener('doi-tm-phan-mem', async () => { ten_pm.textContent = (await kv.doc('tm_phan_mem')).name; });
    this.o_ai = el('input', { type: 'checkbox', checked: !!cfg.dung_claude });
    this.o_nhom = el('textarea', { rows: '6', wrap: 'off', 'aria-label': 'Hội nhóm Facebook' }, (cfg.nhom || []).map(n => `${n.ten || ''} | ${n.link || ''}`).join('\n'));
    this.e_cai_dat.replaceChildren(
      el('fieldset', {}, el('legend', {}, 'Thư mục gốc trên máy này'), hangNut(ten_goc, nut('Chọn…', async () => { const h = await chonThuMuc('nh-goc'); if (h) { await kv.ghi('goc', h); ten_goc.textContent = h.name; } }, goc ? '' : 'chinh'),
        nho('Mỗi máy chọn 1 lần: chọn thư mục đang chứa các thư mục ảnh AnhMoi…, ví dụ “My Drive” trong ổ Google Drive (G:).'))),
      el('fieldset', {}, el('legend', {}, 'Thư mục phần mềm trên máy này'), hangNut(ten_pm, nut('Chọn…', chonTmPhanMem, pm ? '' : 'chinh'),
        nho('Chỉ để file của phần mềm: kết quả đăng nhóm và cài đặt logo, video. Mỗi máy chọn 1 lần, ví dụ HE_THONG. Ảnh vẫn ở Thư mục gốc, file cũ không bị xóa.'))),
      el('div', { class: 'luoi' },
        el('h2', {}, 'Thông tin xưởng (gắn cuối mỗi bài)'), muc('Tên xưởng', 'ten_xuong', tt.ten_xuong), muc('SĐT / Zalo', 'sdt', tt.sdt), muc('Địa chỉ', 'dia_chi', tt.dia_chi), muc('Hashtag', 'hashtag', (tt.hashtag || []).join(' '), { goi_y: 'cách nhau dấu cách' }),
        el('h2', {}, 'Ảnh và giờ đăng'), muc('Thư mục ảnh chung', 'thu_muc_anh', cfg.thu_muc_anh, { chon: tm, goi_y: 'dùng khi chưa chia nhân viên' }), muc('Thư mục kết quả', 'thu_muc_xuat', cfg.thu_muc_xuat, { chon: tm, goi_y: 'để trống = giữ trong trình duyệt, xem ở nút “Mở thư mục kết quả”' }),
        muc('Giờ đăng trong ngày', 'khung_gio', (cfg.khung_gio || []).join(', '), { goi_y: 'ví dụ 08:45, 11:15, 19:45' }), muc('Số ảnh mỗi bài', 'so_anh_moi_bai', cfg.so_anh_moi_bai ?? 4, { goi_y: '0 = đăng tất cả ảnh' }),
        muc('Mỗi page lùi bao nhiêu ảnh', 'so_anh_xoay_moi_page', cfg.so_anh_xoay_moi_page ?? 3, { goi_y: 'page 2 bắt đầu từ ảnh 4, page 3 từ ảnh 7…' }),
        el('h2', {}, 'Viết bài bằng AI (không bắt buộc)'), el('span'), el('label', {}, this.o_ai, 'Dùng Claude viết bài (cần khóa Claude)'), muc('Khóa Claude', 'anthropic_api_key', cfg.anthropic_api_key, { an: true })),
      el('h2', {}, 'Hội nhóm Facebook (mỗi dòng:  Tên nhóm | link nhóm)'), this.o_nhom,
      hangNut(nut('Lưu cài đặt', () => this.luuCaiDat(), 'chinh'), nut('Nhập cài đặt từ máy khác (config.json)…', () => this.nhapConfig())));
  },
  async luuCaiDat() {
    const b = Object.fromEntries(Object.entries(this.o_cd).map(([k, e]) => [k, e.value.trim()]));
    const nguyen = ['so_anh_moi_bai', 'so_anh_xoay_moi_page'];
    if (nguyen.some(k => !/^\d+$/.test(b[k]))) return baoTin('Sai số', 'Số ảnh phải là số nguyên.');
    const gio = tachGio(b.khung_gio);
    if (!gio.length || !gio.every(gioDung)) return baoTin('Sai giờ', 'Giờ đăng phải có dạng 08:45, cách nhau dấu phẩy.');
    const cfg = docConfig();
    cfg.thong_tin = { ...cfg.thong_tin, ten_xuong: b.ten_xuong, sdt: b.sdt, dia_chi: b.dia_chi, hashtag: b.hashtag.split(/\s+/).filter(h => h.replace(/#/g, '')).map(h => h.startsWith('#') ? h : '#' + h) };
    Object.assign(cfg, { thu_muc_anh: b.thu_muc_anh.replace(/\\/g, '/'), thu_muc_xuat: b.thu_muc_xuat.replace(/\\/g, '/'), khung_gio: gio, anthropic_api_key: b.anthropic_api_key, dung_claude: this.o_ai.checked,
      nhom: this.o_nhom.value.split('\n').filter(d => d.includes('|')).map(d => { const i = d.indexOf('|'); return { ten: d.slice(0, i).trim(), link: d.slice(i + 1).trim() }; }).filter(n => n.ten || n.link) });
    for (const k of nguyen) cfg[k] = +b[k];
    await luuConfig(cfg);
    this.taiNvChinh();
    await baoTin('Đã lưu', 'Đã lưu cài đặt.');
  },
  async docJson() {
    const f = await chonFile('.json');
    if (!f) return null;
    try { const d = JSON.parse((await f.text()).replace(/^\ufeff/, '')); if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('không phải file dữ liệu của phần mềm'); return d; }
    catch (e) { await baoTin('Không đọc được', `File không đúng định dạng:\n${e.message}`); return null; }
  },
  async nhapConfig() {
    const cu = await this.docJson();
    if (!cu) return;
    if (!['pages', 'thong_tin', 'nhan_vien', 'facebook_app'].some(k => k in cu)) return baoTin('Không đúng file', 'Đây không phải file config.json của phần mềm đăng bài.');
    const cfg = { ...docConfig(), ...cu };
    if (cu.pages?.length && !cu.pages_tat_ca) cfg.pages_tat_ca = cu.pages;
    await luuConfig(cfg);
    this.taiNvChinh();
    await this.taiCaiDat();
    await baoTin('Xong', 'Đã nhập toàn bộ cài đặt, quyền fanpage và nhân viên.\n\nViệc còn lại trên máy này: bấm “Chọn…” ở mục Thư mục gốc.');
  },

  /* ------------------------------------------------ Fanpage */
  theFanpage() {
    const app = docConfig().facebook_app || {}, sach = s => (s || '').includes('ĐIỀN') ? '' : s || '';
    this.app_id = el('input', { id: 'app_id', value: sach(app.app_id), autocomplete: 'off' });
    this.app_secret = el('input', { id: 'app_secret', type: 'password', value: sach(app.app_secret), autocomplete: 'off' });
    this.token = el('input', { type: 'password', 'aria-label': 'Mã EAA…', autocomplete: 'off', placeholder: 'Dán mã EAA… vào đây' });
    this.khung_page = el('div');
    return el('section', {}, el('h2', {}, 'Bước 1 · Ứng dụng Facebook (làm 1 lần)'),
      el('div', { class: 'luoi' }, el('label', { for: 'app_id' }, 'ID ứng dụng'), this.app_id, el('label', { for: 'app_secret' }, 'Khóa bí mật'), this.app_secret),
      hangNut(nut('Lưu', async () => { await this.luuApp(); await baoTin('Đã lưu', 'Đã lưu ID và khóa bí mật.'); }), nut('Mở trang ứng dụng Facebook', () => mo(URL_APP))),
      el('h2', {}, 'Bước 2 · Kết nối fanpage'),
      el('p', { class: 'nho' }, 'Bấm "Mở trang lấy mã" → chọn ứng dụng → thêm quyền pages_show_list, pages_read_engagement, pages_manage_posts, business_management → Generate Access Token → chọn TẤT CẢ các Trang → sao chép mã EAA… và dán vào ô dưới → bấm Kết nối.'),
      hangNut(nut('Mở trang lấy mã', () => mo(URL_GRAPH)), this.token, nut('Kết nối', () => this.ketNoi(), 'chinh')),
      nho('Mã chỉ lưu trong trình duyệt của máy này và chỉ gửi tới Facebook. Đừng dùng trên máy lạ.'),
      el('h2', {}, 'Bước 3 · Fanpage đăng chung (dùng khi CHƯA chia nhân viên)'), nho('Đã chia nhân viên thì fanpage của từng người chọn ở thẻ Nhân viên.'), this.khung_page,
      hangNut(nut('Lưu lựa chọn fanpage', async () => { if (!this.chon_page) return; const c = await chonPageDangChung(docConfig(), this.chon_page.lay()); this.taiNvChinh(); await baoTin('Đã lưu', `Đăng chung lên ${c.pages.length} fanpage.`); }, 'chinh')));
  },
  async luuApp() { const cfg = docConfig(); cfg.facebook_app = { app_id: this.app_id.value.trim(), app_secret: this.app_secret.value.trim() }; await luuConfig(cfg); },
  taiFanpage() {
    const cfg = docConfig(), tat_ca = tatCaPage(cfg).map(p => p.ten), app = cfg.facebook_app || {};
    if (app.app_id && !app.app_id.includes('ĐIỀN')) { this.app_id.value ||= app.app_id; this.app_secret.value ||= app.app_secret || ''; }
    this.chon_page = tat_ca.length ? new DanhSachChonPage(tat_ca, new Set((cfg.pages || []).map(p => chuanTen(p.ten)))) : null;
    this.khung_page.replaceChildren(this.chon_page?.e || nho('Chưa kết nối fanpage nào.'));
  },
  async ketNoi() {
    const token = this.token.value.trim();
    if (!token.startsWith('EAA')) return baoTin('Chưa có mã', 'Dán mã bắt đầu bằng EAA… lấy từ trang Graph API Explorer.');
    if (this.app_id.value.trim()) await this.luuApp();
    const kq = await this.chayViec('KẾT NỐI FACEBOOK', async () => {
      try {
        const kq = await ketNoiFacebook(docConfig(), token);
        inRa(`Đã kết nối ${kq[0].pages_tat_ca.length} fanpage:\n` + kq[0].pages_tat_ca.map(p => `  - ${p.ten}`).join('\n'));
        return kq;
      } catch (e) { inRa(`LỖI: ${e.message}`); return e; }
    });
    if (!kq || kq instanceof Error) return baoTin('Kết nối không được', kq?.message || 'Xem ô kết quả ở Trang chính.');
    this.token.value = '';
    this.taiFanpage();
    await baoTin('Đã kết nối', `Đã kết nối ${kq[0].pages_tat_ca.length} fanpage.` + (kq[1] ? '' : '\n\nCHÚ Ý: chưa có ID / khóa bí mật ứng dụng nên quyền chỉ dùng được khoảng 1 giờ. Điền Bước 1 rồi kết nối lại.'));
  },

  /* ------------------------------------------------ Nhân viên */
  theNhanVien() {
    this.bang_nv = new Bang([['Tên', 120], ['Fanpage', 330], ['Thư mục ảnh', 300], ['Giờ đăng', 120]], { bam_dup: () => this.suaNv() });
    return el('section', {}, el('p', { class: 'nho' }, 'Mỗi nhân viên có thư mục ảnh riêng và fanpage riêng: ảnh, video của ai chỉ đăng lên page của người đó. Chia sẻ thư mục Google Drive của từng người cho họ để tải ảnh từ điện thoại. Muốn tự viết bài: bỏ file noi_dung.txt vào thư mục.'),
      this.bang_nv.e, hangNut(nut('Thêm nhân viên', () => this.hopNv(null), 'chinh'), nut('Sửa', () => this.suaNv()), nut('Xóa', () => this.xoaNv()), nut('Mở thư mục ảnh', async () => { const i = await this.nvChon(); if (i !== null) await this.moThuMucAnh(docConfig().nhan_vien[i].thu_muc_anh); })));
  },
  taiNhanVien() { this.bang_nv.ve((docConfig().nhan_vien || []).map((n, i) => ({ id: String(i), o: [n.ten, (n.pages || []).join(', '), n.thu_muc_anh, (n.khung_gio || []).join(', ') || 'giờ chung'] }))); },
  async nvChon() { if (this.bang_nv.id === null) { await baoTin('Chọn nhân viên', 'Bấm chọn một nhân viên trong bảng trước.'); return null; } return +this.bang_nv.id; },
  async suaNv() { const i = await this.nvChon(); if (i !== null) await this.hopNv(i); },
  async xoaNv() {
    const i = await this.nvChon();
    if (i === null) return;
    const cfg = docConfig(), nv = cfg.nhan_vien[i];
    if (!await hoiCo('Xóa nhân viên', `Xóa ${nv.ten}?\n(Thư mục ảnh của người này vẫn giữ nguyên.)`)) return;
    cfg.nhan_vien.splice(i, 1);
    for (const k of ['noi_dung_lan_toi', 'chan_bai_rieng', 'nguon_lan_toi']) if (cfg[k]) delete cfg[k][nv.ten];
    await luuConfig(cfg);
    this.bang_nv.id = null; this.taiNhanVien(); this.taiNvChinh();
  },
  async hopNv(i) {
    const cfg = docConfig(), tat_ca = tatCaPage(cfg).map(p => p.ten), nv = i === null ? {} : cfg.nhan_vien[i];
    if (!tat_ca.length) return baoTin('Chưa có fanpage', 'Kết nối fanpage ở thẻ Fanpage trước, rồi mới giao cho nhân viên.');
    const goc = cacDoan(cfg.thu_muc_anh || 'G:/My Drive/AnhMoi').slice(0, -1).join('/');
    const ten = el('input', { value: nv.ten || '', autofocus: true, oninput: () => { if (i === null && ten.value.trim() && !tu_chon) tm.value = `${goc ? goc + '/' : ''}AnhMoi_${khongDau(ten.value.trim())}`; } });
    let tu_chon = false;
    const tm = el('input', { value: nv.thu_muc_anh || '' }), gio = el('input', { value: (nv.khung_gio || []).join(', ') }), pc = el('input', { value: nv.ghi_chu_noi_dung || '' });
    const pg = new DanhSachChonPage(tat_ca, new Set((nv.pages || []).map(chuanTen)), 1);
    const o = (t, e, g) => el('label', { class: 'o' }, t, e, g && nho(g));
    const xong = await hop(i === null ? 'Thêm nhân viên' : 'Sửa nhân viên', [o('Tên nhân viên', ten),
      hangNut(o('Thư mục ảnh', tm), nut('Chọn…', async () => { const p = await chonThuMucLayDuongDan(tm.value); if (p) { tm.value = p; tu_chon = true; } })),
      el('p', {}, 'Fanpage giao cho người này'), pg.e, o('Giờ đăng riêng', gio, 'để trống = giờ chung; ví dụ 09:00, 20:00'), o('Phong cách viết', pc, 'khi dùng AI; ví dụ nhắm cửa hàng xe điện')],
    [['Lưu', async () => {
      const t = ten.value.trim(), g = tachGio(gio.value);
      if (!t || !pg.lay().length || !tm.value.trim()) { await baoTin('Thiếu thông tin', 'Cần tên, thư mục ảnh và ít nhất 1 fanpage.'); return undefined; }
      if (!g.every(gioDung)) { await baoTin('Sai giờ', 'Giờ đăng phải có dạng 09:00, cách nhau dấu phẩy.'); return undefined; }
      const c = docConfig(), ds = c.nhan_vien ||= [];
      if (ds.some((n, j) => j !== i && n.ten === t)) { await baoTin('Trùng tên', `Đã có nhân viên tên ${t}.`); return undefined; }
      const moi = { ...nv, ten: t, pages: pg.lay(), thu_muc_anh: tm.value.trim().replace(/\\/g, '/') };
      if (g.length) moi.khung_gio = g; else delete moi.khung_gio;
      if (pc.value.trim()) moi.ghi_chu_noi_dung = pc.value.trim(); else delete moi.ghi_chu_noi_dung;
      for (const k of c.khung_video?.ds || []) if (nv.ten && k.nv === nv.ten) { if (k.ten === nv.ten) k.ten = t; k.nv = t; }
      for (const k of ['noi_dung_lan_toi', 'chan_bai_rieng', 'nguon_lan_toi']) if (nv.ten && nv.ten !== t && c[k]?.[nv.ten]) { c[k][t] = c[k][nv.ten]; delete c[k][nv.ten]; }
      if (i === null) ds.push(moi); else ds[i] = moi;
      await luuConfig(c);
      if (!await timThuMuc(moi.thu_muc_anh, true)) await baoTin('Chưa nối thư mục', `Đã lưu nhân viên, nhưng chưa mở được ${moi.thu_muc_anh} trên máy này.\nVào thẻ Cài đặt chọn “Thư mục gốc trên máy này”, hoặc bấm Chọn… ở đây.`);
      return true;
    }, 'chinh'], ['Hủy', null]], 820);
    if (xong) { this.taiNhanVien(); this.taiNvChinh(); }
  },

  /* ------------------------------------------------ Nhật ký */
  theNhatKy() {
    this.chi_loi = el('input', { type: 'checkbox', onchange: () => this.taiNhatKy() });
    this.bang_nk = new Bang([['Thời gian', 130], ['Nhân viên', 100], ['Việc', 120], ['Fanpage', 230], ['Kết quả', 420]], { bam_dup: async id => {
      const l = /https?:\/\/\S+/.exec(this.dong_nk[+id][4]);
      l ? await mo(l[0]) : await baoTin('Không có link', this.dong_nk[+id][4] + '\n\nDòng này không có link bài (bài lỗi hoặc chạy thử).');
    } });
    return el('section', {}, hangNut(nut('Làm mới', () => this.taiNhatKy()), el('label', {}, this.chi_loi, 'Chỉ hiện dòng LỖI'), day(), nho('Bấm đúp một dòng để mở bài trên Facebook'), nut('Mở bằng Excel', async () => {
      const ds = await db('nhat_ky', 'readonly', s => s.getAll());
      if (!ds.length) return baoTin('Chưa có', 'Chưa có nhật ký. Nhật ký có sau lần chạy đầu tiên.');
      taiXuong('nhat_ky.csv', new Blob([csvChu([['thoi_gian', 'nhan_vien', 'viec', 'page', 'ket_qua'], ...ds])], { type: 'text/csv;charset=utf-8' }));
    })), this.bang_nk.e);
  },
  async taiNhatKy() {
    this.dong_nk = (await db('nhat_ky', 'readonly', s => s.getAll())).slice(-2000).reverse();
    this.bang_nk.ve(this.dong_nk.map((d, i) => ({ id: String(i), mau: d[4].includes('LỖI') ? 'do' : '', o: d })).filter(r => !this.chi_loi.checked || r.mau));
  },

  /* ------------------------------------------------ Hệ thống */
  theHeThong() {
    const taiJson = (ten, d) => taiXuong(ten, new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    this.sao_luu = new SaoLuu(this);
    this.drive = new DuLieuDrive(this.sao_luu);
    return el('section', {}, this.drive.e, this.sao_luu.e, el('h2', {}, 'Cách chạy'), el('p', { class: 'nho' }, 'Phần mềm không tự chạy hằng ngày: mỗi lần đăng anh bấm “Đăng thật” ở Trang chính và giữ trang mở tới khi xong. Bài đã hẹn giờ thì Facebook giữ và tự đăng, tắt máy vẫn lên.'),
      el('h2', {}, 'Cập nhật phần mềm'), hangNut(`Phiên bản đang dùng: ${PHIEN_BAN}`, nut('Kiểm tra bản mới', async () => { if (!await this.kiemTraBanMoi()) await baoTin('Đã mới nhất', `Anh đang dùng bản mới nhất (${PHIEN_BAN}).`); })),
      el('h2', {}, 'Dữ liệu'), el('p', { class: 'nho' }, 'Dữ liệu lưu trong trình duyệt của máy này; cập nhật phần mềm không làm mất. Xóa dữ liệu duyệt web của Chrome thì mất, nên thỉnh thoảng tải bản sao lưu về.'),
      el('p', { class: 'nho' }, 'File riêng từng phần (dùng với bản cài máy). Các file này không có mật khẩu: không gửi config.json qua chat vì có mã bí mật.'),
      hangNut(nut('Tải cài đặt (config.json)', () => taiJson('config.json', docConfig())), nut('Nhập cài đặt từ máy khác (config.json)…', () => this.nhapConfig())),
      hangNut(nut('Tải Hội nhóm (hoi_nhom.json)', () => taiJson('hoi_nhom.json', DEM.hoi_nhom)), nut('Nhập Hội nhóm (hoi_nhom.json)…', async () => {
        const d = await this.docJson();
        if (!d) return;
        if (!Array.isArray(d.nhom) || !Array.isArray(d.khach)) return baoTin('Không đúng file', 'Đây không phải file hoi_nhom.json.');
        const c = DEM.hoi_nhom;
        if (c.nhom.length + c.khach.length + c.doi_tac.length && !await hoiCo('Thay dữ liệu', `Máy này đang có ${c.nhom.length} nhóm, ${c.khach.length} khách, ${c.doi_tac.length} đối tác.\nThay bằng file: ${d.nhom.length} nhóm, ${d.khach.length} khách?`)) return;
        DEM.hoi_nhom = chuanHoaHoiNhom(d);
        await luuHoiNhom(); this.hoi_nhom.lamMoi();
        await baoTin('Xong', `Đã nhập ${d.nhom.length} nhóm, ${d.khach.length} khách.`);
      })));
  },
  async kiemTraBanMoi() {
    const r = await fetch('phien-ban.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('Không kiểm tra được bản mới.');
    const b = await r.json();
    const so = v => String(v).split('.').reduce((t, x) => t * 1000 + +x, 0);
    if (LA_DEMO ? b.ma === MA_DUNG : so(b.phien_ban) <= so(PHIEN_BAN)) return false;
    this.thanh_moi.replaceChildren(el('b', {}, LA_DEMO ? 'Bản demo vừa được sửa.' : `Có phiên bản mới ${b.phien_ban}.`), day(), nut('Cập nhật ngay', () => {
      if (this.dang_chay) return baoTin('Đang bận', 'Chờ phần mềm chạy xong rồi cập nhật.');
      location.replace(`${location.pathname}?ban=${b.ma || b.phien_ban}`);
    }, 'chinh'));
    this.thanh_moi.hidden = false;
    return true;
  },

  async moMay() {
    if (LA_DEMO && await kv.doc('ban_demo') !== MA_DUNG) { await chepTuBanDangDung(); await kv.ghi('ban_demo', MA_DUNG); }
    DEM.config = await kv.doc('config') || JSON.parse(document.getElementById('config-mau').textContent);
    DEM.hoi_nhom = chuanHoaHoiNhom(await kv.doc('hoi_nhom'));
    inRa = s => this.ghi(s);
    this.thanh_moi = el('div', { class: 'ban-moi', hidden: true });
    const chinh = this.theChinh();
    this.hoi_nhom = new TheHoiNhom();
    this.noi_dung = new TheNoiDung();
    this.tab = theTab([['Trang chính', chinh, () => this.taiNvChinh()], ['Nội dung', this.noi_dung.e, () => this.noi_dung.lamMoi()], ['Hội nhóm', this.hoi_nhom.e, () => this.hoi_nhom.lamMoi()], ['Cài đặt', this.theCaiDat(), () => this.taiCaiDat()], ['Fanpage', this.theFanpage(), () => this.taiFanpage()],
      ['Nhân viên', this.theNhanVien(), () => this.taiNhanVien()], ['Nhật ký', this.theNhatKy(), () => this.taiNhatKy()], ['Hệ thống', this.theHeThong()]], 'chinh');
    this.dong_nho = el('p');
    const ghiNgay = () => { this.dong_nho.textContent = `Phiên bản ${PHIEN_BAN}${LA_DEMO ? ' (bản thử)' : ''} · Hôm nay ${bayGioChu().slice(0, 10).split('-').reverse().join('/')}`; };
    ghiNgay(); setInterval(ghiNgay, 60000);
    document.getElementById('dau').replaceChildren(el('h1', {}, 'Nam Hồng Đăng Bài'), this.dong_nho, this.tab.thanh);
    document.getElementById('app').replaceChildren(LA_DEMO ? el('div', { class: 'ban-moi' }, el('b', {}, 'BẢN DEMO'), el('span', {}, 'Để anh xem thử trước khi đưa lên phần mềm. Bản này không đăng thật lên Facebook, bản đang dùng vẫn giữ nguyên.'), day(), el('a', { href: '../online/' }, 'Mở bản đang dùng')) : '', this.thanh_moi, this.tab.e);
    this.hoi_nhom.tab.dau();
    this.tab.dau();
    nhanTuDemo().then(co => { if (co) { this.hoi_nhom.lamMoi(); baoTin('Hội nhóm', 'Đã chép phần nhập ở demo sang phần mềm.'); } }).catch(e => console.error(e));
    this.ghi('Chào anh! Lần đầu dùng trên máy này, làm lần lượt:\n  0. Đang dùng bản cài máy: thẻ Cài đặt → "Nhập cài đặt từ máy khác (config.json)…" là có đủ, bỏ qua bước 2, 3.\n  1. Thẻ Cài đặt: chọn Thư mục gốc trên máy này; điền SĐT, địa chỉ → Lưu.\n  2. Thẻ Fanpage: điền ID + khóa bí mật ứng dụng, dán mã EAA… → Kết nối.\n  3. Thẻ Nhân viên: thêm nhân viên, tick fanpage giao cho từng người.\n  4. Tick nhân viên, chọn thời gian đăng, bấm "Chạy thử" để xem trước, "Đăng thật" để đăng.\nKết quả có link từng bài, bấm vào link để mở.');
    if (!CO_THU_MUC) this.ghi('CHÚ Ý: trình duyệt này không mở được thư mục ảnh nên không đăng bài được. Mở link bằng Chrome hoặc Edge trên máy tính.');
    kenh?.addEventListener('message', async e => {           // tab khác vừa lưu: lấy bản mới, tránh ghi đè nhau
      if (e.data === 'tai_lai') return location.reload();      // tab khác vừa khôi phục bản sao lưu
      if (e.data === 'config') { DEM.config = await kv.doc('config'); this.taiNvChinh(); }
      if (e.data === 'hoi_nhom') { DEM.hoi_nhom = chuanHoaHoiNhom(await kv.doc('hoi_nhom')); this.hoi_nhom.lamMoi(); }
    });
    window.addEventListener('beforeunload', e => { if (this.dang_chay || this.noi_dung.dangLamVideo()) e.preventDefault(); });
    navigator.storage?.persist?.().catch(() => {});
    const han = congNgay(homNay(), -14);
    for (const k of await kv.khoa('kq:')) if (k.slice(3, 13) < han) await kv.xoa(k);
    this.sao_luu.baoSauKhiThay();
    setInterval(() => { if (!document.hidden) this.kiemTraBanMoi().catch(() => {}); }, 600000);   // trang để mở lâu ngày vẫn biết có bản mới
    this.kiemTraBanMoi().catch(() => {});                    // mất mạng thì thôi, không làm phiền
  },
};
UD.moMay().catch(e => { console.error(e); document.getElementById('app').textContent = `Không mở được phần mềm: ${e.message || e}. Mở bằng Chrome hoặc Edge, không dùng cửa sổ ẩn danh.`; });
