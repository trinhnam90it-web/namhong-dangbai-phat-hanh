/* Phần lõi đăng bài – chuyển nguyên quy tắc từ tu_dong.py 2.2.1. */
const DUOI_ANH = /\.(jpe?g|png|webp)$/i, DUOI_VIDEO = /\.(mp4|mov|m4v)$/i;
const THU_MUC_CON_BO_QUA = new Set(['da_dang', 'clip', 'video_cu']);
const LECH = 7 * 3600e3;                            // giờ Việt Nam, không phụ thuộc đồng hồ múi giờ của máy
const hai = n => String(n).padStart(2, '0');
const ngu = ms => new Promise(r => setTimeout(r, ms));
const ngauNhien = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const chuanTen = s => String(s).normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
const boDau = s => String(s || '').normalize('NFD').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/\p{Mn}/gu, '').toLowerCase();
const khongDau = s => String(s).normalize('NFD').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/\p{Mn}/gu, '')
  .replace(/[^0-9A-Za-z]+/g, '_').replace(/^_+|_+$/g, '') || 'NV';
const homNay = () => new Date(Date.now() + LECH).toISOString().slice(0, 10);
const bayGioChu = () => new Date(Date.now() + LECH).toISOString().slice(0, 16).replace('T', ' ');
const gioVN = (ngay, h, m) => Date.parse(`${ngay}T00:00:00Z`) - LECH + (h * 60 + m) * 60e3;
function hienGio(unix) {
  const d = new Date(unix * 1000 + LECH).toISOString();
  return `${d.slice(11, 16)} ${d.slice(8, 10)}/${d.slice(5, 7)}`;
}
const lichChu = t => t == null ? 'đăng ngay' : 'hẹn ' + hienGio(t);

let inRa = s => console.log(s);

async function ghiLog(cfg, viec, page, ket_qua) {
  await db('nhat_ky', 'readwrite', s => s.add([bayGioChu(), cfg._ten_nv || '', viec, page, ket_qua]));
  inRa(`  [${viec}] ${page}: ${ket_qua}`);
}

/* ---------------------------------------------------------------- Facebook Graph API */
class LoiMang extends Error {}

class Facebook {
  constructor(phien_ban) {
    this.phien_ban = phien_ban;
    this.goc = `https://graph.facebook.com/${phien_ban}`;
  }
  static chan_rupload = false;                      // trình duyệt không gửi thẳng được lên kho Reels -> gửi đường video
  async goi(url, tuy_chon = {}) {
    let r;
    try { r = await fetch(url, { referrerPolicy: 'no-referrer', ...tuy_chon }); }
    catch (e) { throw new LoiMang('Không nối được Facebook (mất mạng, hoặc trình duyệt / phần chặn quảng cáo đang chặn)'); }
    const chu = await r.text().catch(() => { throw new LoiMang('Mất kết nối khi đang chờ Facebook trả lời'); });
    let data;
    try { data = JSON.parse(chu); } catch (e) { throw new Error(`Facebook trả lời lạ (mã ${r.status})`); }
    if (!r.ok || data.error) {
      const l = data.error || {};
      throw new Error(`Facebook báo lỗi ${l.code ?? r.status}: ${l.message || data.debug_info?.message || chu.slice(0, 200)}`);
    }
    return data;
  }
  gui(duong, o) {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) if (Array.isArray(v)) f.append(k, v[0], v[1]); else f.append(k, v);
    return this.goi(duong.startsWith('http') ? duong : `${this.goc}/${duong}`, { method: 'POST', body: f });
  }
  /** Bước cuối (bài hiện ra trên page): mất mạng lúc này thì không biết Facebook đã nhận chưa. */
  async guiChot(duong, o) {
    try { return await this.gui(duong, o); }
    catch (e) {
      if (e instanceof LoiMang) throw new Error('CHƯA RÕ đã đăng hay chưa: mất kết nối đúng lúc đăng. Mở page kiểm tra trước khi đăng lại');
      throw e;
    }
  }
  async layDanhSachPage(token) {
    const pages = [];
    let url = `${this.goc}/me/accounts?` + new URLSearchParams({ access_token: token, fields: 'id,name,access_token', limit: 100 });
    while (url && url.startsWith('https://graph.facebook.com/')) {
      const d = await this.goi(url);
      pages.push(...(d.data || []));
      url = d.paging?.next;
    }
    return pages;
  }
  async doiTokenDaiHan(app_id, app_secret, token) {
    return (await this.goi(`${this.goc}/oauth/access_token?` + new URLSearchParams({
      grant_type: 'fb_exchange_token', client_id: app_id, client_secret: app_secret, fb_exchange_token: token }))).access_token;
  }
  async dangBaiChu(page, noi_dung, gio) {
    const b = { message: noi_dung, access_token: page.access_token };
    if (gio != null) Object.assign(b, { published: 'false', scheduled_publish_time: gio });
    return (await this.guiChot(`${page.page_id}/feed`, b)).id;
  }
  async dangBaiAnh(page, anh, noi_dung, gio) {
    const b = { message: noi_dung, access_token: page.access_token };
    for (const [i, a] of anh.entries()) {
      const d = await this.gui(`${page.page_id}/photos`, {
        published: 'false', temporary: gio != null ? 'true' : 'false', access_token: page.access_token, source: [a.blob, a.ten] });
      b[`attached_media[${i}]`] = JSON.stringify({ media_fbid: d.id });
    }
    if (gio != null) Object.assign(b, { published: 'false', scheduled_publish_time: gio });
    return (await this.guiChot(`${page.page_id}/feed`, b)).id;
  }
  /** Trả về {id, link}. */
  async dangReel(page, video, mo_ta, gio) {
    const token = page.access_token, reels = `${page.page_id}/video_reels`;
    if (!Facebook.chan_rupload) {
      const bd = await this.gui(reels, { upload_phase: 'start', access_token: token });
      let url = bd.upload_url || '';
      if (!/^https:\/\/rupload\.facebook\.com\//.test(url)) url = `https://rupload.facebook.com/video-upload/${this.phien_ban}/${bd.video_id}`;
      try {
        await this.goi(url, { method: 'POST', body: new Blob([video.blob]), headers: {
          Authorization: `OAuth ${token}`, offset: '0', file_size: String(video.blob.size) } });
      } catch (e) {
        if (!(e instanceof LoiMang)) throw e;
        Facebook.chan_rupload = true;               // chưa "finish" nên chưa có gì hiện trên page, đi đường khác an toàn
        inRa('  Trình duyệt không gửi được video qua đường Reels, chuyển sang đường đăng video của page.');
      }
      if (!Facebook.chan_rupload) {
        const p = { upload_phase: 'finish', video_id: bd.video_id, description: mo_ta, access_token: token, video_state: 'PUBLISHED' };
        if (gio != null) Object.assign(p, { video_state: 'SCHEDULED', scheduled_publish_time: gio });
        await this.guiChot(reels, p);
        return { link: `https://www.facebook.com/reel/${bd.video_id}`, kieu: 'thước phim' };
      }
    }
    return this.dangVideo(page, video, mo_ta, gio);
  }
  async dangVideo(page, video, mo_ta, gio) {
    const token = page.access_token, b = video.blob;
    const bat_dau = { upload_phase: 'start', file_size: b.size, access_token: token };
    let url = `https://graph-video.facebook.com/${this.phien_ban}/${page.page_id}/videos`, d;
    try { d = await this.gui(url, bat_dau); }
    catch (e) {
      if (!(e instanceof LoiMang)) throw e;
      url = `${this.goc}/${page.page_id}/videos`;
      d = await this.gui(url, bat_dau);
    }
    const { upload_session_id, video_id } = d;
    let tu = +d.start_offset, den = +d.end_offset;
    while (tu < den) {
      const t = await this.gui(url, { upload_phase: 'transfer', upload_session_id, start_offset: tu, access_token: token,
        video_file_chunk: [b.slice(tu, den), video.ten] });
      if (+t.start_offset <= tu) throw new Error('Facebook không nhận tiếp video');
      tu = +t.start_offset; den = +t.end_offset;
    }
    const p = { upload_phase: 'finish', upload_session_id, access_token: token, description: mo_ta };
    if (gio != null) Object.assign(p, { published: 'false', scheduled_publish_time: gio });
    await this.guiChot(url, p);
    return { link: `https://www.facebook.com/${video_id}`, kieu: 'video' };
  }
}

async function ketNoiFacebook(cfg, user_token) {
  const fb = new Facebook(cfg.graph_version || 'v27.0'), app = cfg.facebook_app || {};
  let token = user_token.trim(), dai_han = false;
  if (app.app_id && app.app_secret && !app.app_id.includes('ĐIỀN')) {
    token = await fb.doiTokenDaiHan(app.app_id, app.app_secret, token); dai_han = true;
  }
  const pages = await fb.layDanhSachPage(token);
  cfg.pages_tat_ca = pages.map(p => ({ ten: p.name, page_id: p.id, access_token: p.access_token }));
  const chon = new Set((cfg.chi_dang_cac_page || []).map(chuanTen));
  cfg.pages = cfg.pages_tat_ca.filter(p => !chon.size || chon.has(chuanTen(p.ten)));
  cfg.chi_dang_cac_page = cfg.pages.map(p => p.ten);
  await luuConfig(cfg);
  return [cfg, dai_han];
}
async function chonPageDangChung(cfg, ten) {
  const tat_ca = tatCaPage(cfg), chon = new Set(ten.map(chuanTen));
  cfg.pages_tat_ca = tat_ca;
  cfg.pages = tat_ca.filter(p => chon.has(chuanTen(p.ten)));
  cfg.chi_dang_cac_page = cfg.pages.map(p => p.ten);
  await luuConfig(cfg);
  return cfg;
}
const tatCaPage = cfg => cfg.pages_tat_ca?.length ? cfg.pages_tat_ca : (cfg.pages || []);

/* ---------------------------------------------------------------- nội dung */
const TRUONG_NOI_DUNG = ['tieu_de', 'noi_dung_bai', 'noi_dung_video'];
function chuanHoaNoiDung(v) {
  if (typeof v === 'string') v = { noi_dung_bai: v };
  v = { ...(v || {}) };
  v.tieu_de = v.tieu_de || v.tieu_de_bai || v.tieu_de_video || '';
  return Object.fromEntries(TRUONG_NOI_DUNG.map(k => [k, String(v[k] || '').trim()]));
}
const coNhapNoiDung = v => { const d = chuanHoaNoiDung(v); return TRUONG_NOI_DUNG.some(k => d[k]); };
function ghepNoiDungNhap(d) {
  const noi = ds => ds.filter(Boolean).join('\n\n');
  const dau = d.noi_dung_bai.split('\n').map(l => l.trim()).find(Boolean) || '';
  return [noi([d.tieu_de, d.noi_dung_bai]), noi([d.tieu_de || dau, d.noi_dung_video])];
}
const chiSo = s => String(s || '').replace(/\D/g, '');
function xao(ds) {
  ds = [...ds];
  for (let i = ds.length - 1; i > 0; i--) { const j = ngauNhien(0, i); [ds[i], ds[j]] = [ds[j], ds[i]]; }
  return ds;
}
function chanMacDinh(cfg) {
  const tt = cfg.thong_tin || {};
  return `📞 Hotline/Zalo: ${tt.sdt}\n📍 ${tt.dia_chi}\n${xao(tt.hashtag || []).slice(0, 5).join(' ')}`;
}
/** chan=null -> chân bài mặc định; chan='' -> không gắn. Bài đã có số điện thoại của chân bài thì không gắn lần 2. */
function ganChanBai(cfg, bai, chan = null) {
  chan = (chan === null ? chanMacDinh(cfg) : chan).trim();
  bai = (bai || '').trim();
  if (!chan) return bai;
  if (!bai) return chan;
  const so_bai = chiSo(bai), so_dt = (chan.match(/\d[\d .-]{7,}\d/g) || []).map(chiSo);
  if (bai.includes(chan) || so_dt.some(x => x.length >= 9 && so_bai.includes(x))) return bai;
  return `${bai}\n\n${chan}`;
}
/** Nơi lấy ảnh, video cho lần đăng tới: thư mục chọn riêng ở hộp Nội dung, bỏ trống thì thư mục mặc định của nhân viên. */
function nguonCua(cfg, khoa, mac_dinh) {
  const r = cfg.nguon_lan_toi?.[khoa] || {};
  return { anh: r.anh || mac_dinh, video: r.video || mac_dinh, rieng_anh: !!r.anh, rieng_video: !!r.video };
}
async function datNguon(khoa, anh, video) {
  const cfg = docConfig(), ng = cfg.nguon_lan_toi ||= {};
  if (anh || video) ng[khoa] = { anh, video }; else delete ng[khoa];
  await luuConfig(cfg);
}

async function datNoiDung(khoa, noi_dung, chan) {
  const cfg = docConfig();
  const nd = cfg.noi_dung_lan_toi ||= {}, cb = cfg.chan_bai_rieng ||= {};
  if (coNhapNoiDung(noi_dung)) nd[khoa] = chuanHoaNoiDung(noi_dung); else delete nd[khoa];
  if (chan !== undefined) { if (chan.trim()) cb[khoa] = chan.trim(); else delete cb[khoa]; }
  await luuConfig(cfg);
}

/* ---------------------------------------------------------------- viết bài */
function baiVietMau(cfg, so_page) {
  const m = cfg.bai_mau, lay = (ds, n) => { ds = xao(ds); return Array.from({ length: n }, (_, i) => ds[i % ds.length]); };
  return { mo_ta_anh: '', bai_page: lay(m.page, so_page), caption_reel: lay(m.reel, so_page), bai_nhom: lay(m.nhom, 3), tin_nhan_chao_hang: m.tin_nhan };
}
async function goiClaude(cfg, { he_thong, noi_dung, max_tokens, effort, schema }) {
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages?beta=true', { method: 'POST', headers: {
      'content-type': 'application/json', 'x-api-key': cfg.anthropic_api_key, 'anthropic-version': '2023-06-01',
      'anthropic-beta': 'server-side-fallback-2026-07-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: cfg.claude_model || 'claude-opus-5-5', max_tokens, system: he_thong,
        messages: [{ role: 'user', content: noi_dung }], output_config: { effort, format: { type: 'json_schema', schema } }, fallbacks: 'default' }) });
  } catch (e) { throw new Error('không nối được máy chủ Claude'); }
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || `mã ${r.status}`);
  if (d.stop_reason === 'refusal') throw new Error('Claude từ chối viết');
  return JSON.parse(d.content.find(b => b.type === 'text').text);
}
const doiTuong = o => ({ type: 'object', properties: o, required: Object.keys(o), additionalProperties: false });
async function vietBaiBangClaude(cfg, anh, so_page) {
  const tt = cfg.thong_tin, chu = { type: 'string' }, ds = { type: 'array', items: chu };
  let he_thong = `Bạn viết bài bán hàng Facebook cho ${tt.ten_xuong}, xưởng sản xuất nón bảo hiểm in logo theo yêu cầu, chỉ bán sỉ theo đơn đặt hàng.
Khách hàng: chủ cửa hàng / đại lý xe máy xăng, xe máy điện; cửa hàng khai trương, làm sự kiện; doanh nghiệp mua quà tặng. Họ mua nón in logo của họ để tặng khách, quảng bá thương hiệu.
Lợi thế cần nhắc (chọn 2-3 điều mỗi bài, đừng nhồi hết): ${(tt.loi_the || []).join('; ')}.
Quy tắc:
- Viết tiếng Việt tự nhiên như chủ xưởng nói chuyện, không sáo rỗng, không thổi phồng.
- Mô tả đúng những gì thấy trong ảnh (màu nón, kiểu nón, logo, số lượng nếu thấy). Không bịa tên khách.
- Mỗi bài phải KHÁC NHAU rõ rệt về câu mở đầu và góc nhìn (đại lý xe, khai trương, quà tặng doanh nghiệp, quy trình xưởng, giá xưởng...), vì Facebook hạ tương tác các bài trùng nhau.
- Câu đầu tiên phải gọi đúng người đọc hoặc nêu con số cụ thể.
- Kết bài bằng lời kêu gọi nhắn tin gửi logo để nhận mẫu thiết kế.
- KHÔNG ghi số điện thoại, Zalo, địa chỉ, hashtag (chương trình tự gắn sau).
- Dùng tối đa 3 biểu tượng cảm xúc mỗi bài.`;
  if (cfg.ghi_chu_noi_dung) he_thong += `\nYêu cầu riêng của người phụ trách các trang này: ${cfg.ghi_chu_noi_dung}`;
  const noi_dung = [];
  for (const a of anh) noi_dung.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: (await blobDataUrl(await thuNho(a.blob, 1024, .85))).split(',')[1] } });
  noi_dung.push({ type: 'text', text: `Đây là ${anh.length} ảnh sản phẩm mới chụp hôm nay. Hãy trả về:
- mo_ta_anh: 1-2 câu mô tả ảnh.
- bai_page: đúng ${so_page} bài đăng fanpage (mỗi bài 60-120 chữ), mỗi bài một góc nhìn khác.
- caption_reel: đúng ${so_page} chú thích thước phim (mỗi cái 1-2 câu ngắn, có câu móc ở đầu).
- bai_nhom: đúng 3 bài để đăng hội nhóm (giọng chia sẻ, ít quảng cáo, 50-90 chữ).
- tin_nhan_chao_hang: đúng 3 mẫu tin nhắn chào hàng ngắn (2-3 câu) gửi chủ cửa hàng xe, có chỗ [Tên cửa hàng] để người gửi tự điền.` });
  const kq = await goiClaude(cfg, { he_thong, noi_dung, max_tokens: 16000, effort: 'medium',
    schema: doiTuong({ mo_ta_anh: chu, bai_page: ds, caption_reel: ds, bai_nhom: ds, tin_nhan_chao_hang: ds }) });
  if (!kq.bai_page?.length || !kq.caption_reel?.length || !kq.bai_nhom?.length) throw new Error('Claude trả về thiếu bài');
  return kq;
}

/* ---------------------------------------------------------------- lịch đăng */
function docGio(g) {
  const m = /^\s*(\d{1,2}):(\d{1,2})\s*$/.exec(g);
  if (!m || +m[1] > 23 || +m[2] > 59) throw new Error(`Giờ hẹn '${g}' không đúng, phải có dạng 15:30.`);
  return [+m[1], +m[2]];
}
function tinhGioDang(gio, ngay) {
  const moc = gioVN(ngay, ...docGio(gio)) + ngauNhien(0, 12) * 60e3;
  return moc - Date.now() < 15 * 60e3 ? null : Math.floor(moc / 1000);
}
function kiemTraGioHen(ds, ngay) {
  const kq = ds.map(g => {
    const moc = gioVN(ngay, ...docGio(g));
    if (moc - Date.now() < 15 * 60e3) throw new Error(`Giờ hẹn ${hienGio(moc / 1000)} phải sau bây giờ ít nhất 15 phút.`);
    if (moc - Date.now() > 29 * 86400e3) throw new Error('Facebook chỉ cho hẹn giờ trong vòng 29 ngày tới.');
    return Math.floor(moc / 1000);
  });
  if (!kq.length) throw new Error('Chưa nhập giờ hẹn.');
  return kq;
}
function tinhGioBai(args, khung_gio, ngay, thu_tu) {
  if (args.che_do === 'ngay') return null;
  if (args.che_do === 'hen') return args.gio_hen_unix[thu_tu % args.gio_hen_unix.length] + ngauNhien(0, 4) * 60;
  return tinhGioDang(khung_gio[thu_tu % khung_gio.length], ngay);
}
const KHOA_CHUNG = '_chung', SO_ANH_TOI_DA = 30;
const LOAI_DANG = { ca: 'bài viết + video', bai: 'chỉ bài viết (ảnh + nội dung)', video: 'chỉ video (thước phim)' };
function xoayAnh(anh, thu_tu, buoc, so_anh_bai) {
  if (!anh.length) return [[], 0];
  const bd = (thu_tu * Math.max(buoc, 0)) % anh.length, xoay = [...anh.slice(bd), ...anh.slice(0, bd)];
  const so = so_anh_bai <= 0 ? anh.length : Math.min(so_anh_bai, anh.length);
  return [xoay.slice(0, Math.min(so, SO_ANH_TOI_DA)), bd + 1];
}

/* ---------------------------------------------------------------- ảnh */
async function thuNho(blob, canh_dai, chat_luong) {
  const im = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const tl = Math.min(1, canh_dai / Math.max(im.width, im.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.width * tl)); c.height = Math.max(1, Math.round(im.height * tl));
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, c.width, c.height); im.close();
  return new Promise((ok, hong) => c.toBlob(b => b ? ok(b) : hong(new Error('không xử lý được ảnh')), 'image/jpeg', chat_luong));
}
const blobDataUrl = b => new Promise((ok, hong) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => hong(r.error); r.readAsDataURL(b); });

/* ---------------------------------------------------------------- gói đăng nhóm */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
async function taoGoiDangNhom(cfg, ngay, bai, anh, video_ten, noi_anh) {
  const the = (cfg.nhom || []).map((n, i) => `
<div class="the"><h3>${i + 1}. ${esc(n.ten)}</h3>
<a href="${/^https?:/.test(n.link) ? esc(n.link) : '#'}" target="_blank" rel="noopener">Mở nhóm ↗</a>
<textarea readonly>${esc(ganChanBai(cfg, bai.bai_nhom[i % bai.bai_nhom.length]))}</textarea>
<button onclick="chep(this)">Sao chép bài</button><label><input type="checkbox"> Đã đăng</label></div>`).join('');
  const tin = bai.tin_nhan_chao_hang.map(t => `<div class="the"><textarea readonly>${esc(t)}</textarea>
<button onclick="chep(this)">Sao chép</button></div>`).join('');
  let hinh = '';
  for (const a of anh) hinh += `<img alt="" src="${await blobDataUrl(await thuNho(a.blob, 800, .8))}">`;
  return new Blob([`<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Đăng nhóm ${ngay}</title>
<style>body{font-family:system-ui,sans-serif;max-width:820px;margin:auto;padding:16px;background:#f6f6f4;color:#222}
.the{background:#fff;border:1px solid #ddd;border-radius:8px;padding:12px;margin:12px 0}
textarea{width:100%;box-sizing:border-box;height:150px;font:inherit;margin:8px 0}button{padding:6px 14px;margin-right:12px}
img{width:120px;height:120px;object-fit:cover;margin:4px;border-radius:6px}h3{margin:0 0 6px}</style>
<h1>Gói đăng nhóm – ${ngay}</h1>
<p>Ảnh dùng hôm nay (nằm trong thư mục <b>${esc(anh.length ? noi_anh : '(hôm nay không có ảnh, chỉ có video)')}</b>):</p>${hinh}${video_ten ? `<p>Video: ${esc(video_ten)}</p>` : ''}
<p><b>Cách làm:</b> mở nhóm → tạo bài → dán nội dung → thêm 3–4 ảnh trên → đăng. Đăng cách nhau ít nhất
10–15 phút, tối đa ${esc(cfg.so_nhom_moi_ngay ?? 5)} nhóm/ngày/tài khoản để tránh bị Facebook chặn.</p>
<h2>Bài cho từng nhóm</h2>${the || '<p>Chưa có nhóm nào trong thẻ Cài đặt.</p>'}
<h2>Mẫu tin nhắn chào hàng (gửi thủ công, sửa tên cửa hàng)</h2>${tin}
<p>SĐT/Zalo: ${esc(cfg.thong_tin?.sdt)}</p>
<script>function chep(b){const t=b.parentElement.querySelector('textarea'),c=b.textContent;navigator.clipboard.writeText(t.value);
b.textContent='Đã chép ✓';setTimeout(()=>b.textContent=c,1500)}<\/script></html>`], { type: 'text/html;charset=utf-8' });
}

/* ---------------------------------------------------------------- chạy */
async function timFileMoi(tm) {
  const anh = [], video = [], con = [], khac = {};
  for await (const h of tm.values()) {
    if (h.kind === 'directory') con.push(h);
    else if (DUOI_ANH.test(h.name)) anh.push(h);
    else if (DUOI_VIDEO.test(h.name)) video.push(h);
    else khac[h.name.toLowerCase()] = h;
  }
  const xep = (a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
  return { anh: anh.sort(xep), video: video.sort(xep), con: con.sort(xep), khac };
}
async function docNoiDungTuViet(khac) {
  const h = khac['noi_dung.txt'] || khac['noidung.txt'];
  if (!h) return [null, ''];
  const b = new Uint8Array(await (await h.getFile()).arrayBuffer());
  const ma = b[0] === 0xFF && b[1] === 0xFE ? 'utf-16le' : b[0] === 0xFE && b[1] === 0xFF ? 'utf-16be' : 'utf-8';
  let chu;
  try { chu = new TextDecoder(ma, { fatal: true }).decode(b); } catch (e) { chu = new TextDecoder('windows-1258').decode(b).normalize('NFC'); }
  return [h, chu.trim()];
}
async function canhBaoThuMucCon(tm, con) {
  for (const c of con) {
    if (THU_MUC_CON_BO_QUA.has(c.name.toLowerCase())) continue;
    let so = 0;
    for await (const h of c.values()) if (h.kind === 'file' && DUOI_ANH.test(h.name)) so++;
    if (so) inRa(`  CHÚ Ý: có ${so} ảnh nằm trong thư mục con "${c.name}" nên KHÔNG được lấy.\n  Ảnh phải để thẳng trong ${tm.name} (không để trong thư mục con).`);
  }
}

/** Mở (và xin quyền) các thư mục cần dùng ngay lúc vừa bấm nút, trước khi chạy việc lâu. */
async function moThuMucCanDung(cfg, ds_nv) {
  const kq = new Map();
  const nguon = ds_nv.length ? ds_nv.map(n => nguonCua(cfg, n.ten, n.thu_muc_anh)) : [nguonCua(cfg, KHOA_CHUNG, cfg.thu_muc_anh)];
  for (const p of new Set(nguon.flatMap(n => [n.anh, n.video]))) kq.set(p, await timThuMuc(p));
  const xuat = await kv.doc('tm:' + (cfg.thu_muc_xuat || '')) ? await timThuMuc(cfg.thu_muc_xuat) : null;
  return { anh: kq, xuat };
}

/** Tên những người chưa có video trong thư mục, để báo trước khi đăng. */
async function chuaCoVideo(cfg, ds_nv, thu_muc) {
  const kq = [];
  for (const [ten, tm_anh] of ds_nv.length ? ds_nv.map(n => [n.ten, n.thu_muc_anh]) : [[KHOA_CHUNG, cfg.thu_muc_anh]]) {
    const tm = thu_muc.anh.get(nguonCua(cfg, ten, tm_anh).video);
    if (tm && !(await timFileMoi(tm)).video.length) kq.push(ten === KHOA_CHUNG ? 'thư mục ảnh chung' : ten);
  }
  return kq;
}

async function lenhChay(args) {
  const cfg = docConfig();
  inRa(`Phần mềm đăng bài Nam Hồng - phiên bản ${PHIEN_BAN}`);
  if (args.thu) inRa('CHẠY THỬ: viết bài, tạo gói đăng nhóm. KHÔNG đăng lên Facebook.');
  if (!tatCaPage(cfg).length) inRa('Chưa kết nối fanpage nào. Vào thẻ Fanpage để kết nối Facebook.');
  if (args.che_do === 'hen') inRa('Hẹn giờ: ' + args.gio_hen_unix.map(hienGio).join(', '));
  else if (args.che_do === 'ngay') inRa('Đăng ngay tất cả bài.');
  inRa(`Loại bài: ${LOAI_DANG[args.loai_dang]}.`);
  args.ket_qua = [];
  const ds_nv = args.ds_nv;
  if (!ds_nv.length) { await chayMotNhom(cfg, args); inTongKet(args); return; }
  for (const nv of ds_nv) {
    inRa(`\n===== ${nv.ten} =====`);
    const { ten, pages, ...rieng } = nv, chon = new Set((pages || []).map(chuanTen));
    const c = { ...cfg, ...rieng, _ten_nv: ten, pages: tatCaPage(cfg).filter(p => chon.has(chuanTen(p.ten)) || chon.has(p.page_id)) };
    if (!c.pages.length) { inRa(`  ${ten}: không khớp fanpage nào (kiểm tra lại tên page). Bỏ qua.`); continue; }
    try { await chayMotNhom(c, args); }
    catch (e) { await ghiLog(c, 'lỗi chung', ten, `LỖI ${e.message || e}`); }
  }
  inTongKet(args);
}
function inTongKet(args) {
  if (!args.ket_qua.length) return;
  inRa('\n========== KẾT QUẢ: LINK CÁC BÀI ==========');
  for (const k of args.ket_qua) inRa(`  ${k.nv ? k.nv + ' · ' : ''}${k.page} · ${k.loai} · ${k.luc}\n    ${k.link}`);
  if (args.ket_qua.some(k => k.luc.startsWith('hẹn'))) inRa('\nLƯU Ý: bài HẸN GIỜ chưa hiện trên page cho tới đúng giờ hẹn, nên bấm link lúc này có thể báo\nkhông tìm thấy. Xem trước bài hẹn giờ trong Meta Business Suite → Lịch (Planner) của từng page.');
}

async function chayMotNhom(cfg, args) {
  const ngay = homNay(), khoa_nd = cfg._ten_nv || KHOA_CHUNG, nguon = nguonCua(cfg, khoa_nd, cfg.thu_muc_anh);
  const tm = args.thu_muc.anh.get(nguon.anh), tm_video = args.thu_muc.anh.get(nguon.video);
  for (const [co, t, p] of [[nguon.rieng_anh, tm, nguon.anh], [nguon.rieng_video, tm_video, nguon.video]]) {
    if (co && !t) return inRa(`Không mở được thư mục anh chọn riêng: ${p}.\nBấm nút “Nội dung” ở Trang chính, bấm Chọn… để chọn lại, hoặc bấm “Mặc định”.`);
  }
  if (!tm) {
    inRa(`Không mở được thư mục ảnh ${cfg.thu_muc_anh} trên máy này.\nVào thẻ Cài đặt → “Thư mục gốc trên máy này” → Chọn…, chọn thư mục đang chứa thư mục ảnh đó (ví dụ My Drive).`);
    return;
  }
  const loai = args.loai_dang, dang_bai = loai !== 'video', dang_video = loai !== 'bai';
  let { anh: anh_goc, video: video_goc, con, khac } = await timFileMoi(tm);
  if (nguon.video !== nguon.anh) {
    if (!tm_video) inRa(`  Không mở được thư mục mặc định ${nguon.video} nên không tìm video có sẵn ở đó.`);
    video_goc = tm_video ? (await timFileMoi(tm_video)).video : [];
  }
  if (nguon.rieng_anh) inRa(`Ảnh lấy từ thư mục chọn riêng: ${nguon.anh}`);
  if (nguon.rieng_video) inRa(`Video lấy từ thư mục chọn riêng: ${nguon.video}`);
  if (!anh_goc.length) await canhBaoThuMucCon(tm, con);
  const nd_luu = cfg.noi_dung_lan_toi?.[khoa_nd];
  const nd_phan_mem = coNhapNoiDung(nd_luu) ? chuanHoaNoiDung(nd_luu) : null;
  let [file_tu_viet, tu_viet] = await docNoiDungTuViet(khac);
  const co_noi_dung = !!(nd_phan_mem || tu_viet);
  inRa(`Có ${anh_goc.length} ảnh, ${video_goc.length} video mới.`);
  if (dang_video && !video_goc.length && (nguon.video === nguon.anh || tm_video)) inRa(`  CHƯA CÓ VIDEO trong ${nguon.video}: ${loai === 'video' ? 'không có gì để đăng' : 'lần này chỉ đăng bài viết'}. Muốn đăng video thì làm ở thẻ Nội dung → Làm video.`);
  if (loai === 'bai') {
    if (!anh_goc.length && !co_noi_dung) return inRa('Chỉ đăng bài viết nhưng chưa có ảnh và chưa có nội dung (nhập ở nút “Nội dung” hoặc noi_dung.txt). Bỏ qua.');
    if (video_goc.length) inRa(`  Chỉ đăng bài viết: ${video_goc.length} video để nguyên trong thư mục cho lần sau.`);
    video_goc = [];
  } else if (loai === 'video') {
    if (!video_goc.length) return inRa('Bỏ qua.');
    if (anh_goc.length) inRa(`  Chỉ đăng video: ${anh_goc.length} ảnh để nguyên trong thư mục cho lần sau.`);
  } else if (!anh_goc.length && !video_goc.length) return inRa(`Không có ảnh mới trong ${nguon.anh}. Hôm nay chưa chụp ảnh?`);

  const ra = [], xuat = async (ten, blob, giu) => {   // kết quả: ghi vào thư mục kết quả nếu có chọn; bản gọn giữ trong trình duyệt
    ra.push(ten);
    if (giu) await kv.ghi(`kq:${ngay}/${khongDau(cfg._ten_nv || 'chung')}/${ten}`, blob);
    if (!args.thu_muc.xuat) return;
    try {
      let d = args.thu_muc.xuat;
      if (cfg._ten_nv) d = await d.getDirectoryHandle(khongDau(cfg._ten_nv), { create: true });
      await ghiFile(await d.getDirectoryHandle(ngay, { create: true }), ten, blob);
    } catch (e) { inRa(`  Không ghi được ${ten} vào thư mục kết quả (${e.message}).`); }
  };

  // 1. chuẩn hóa ảnh
  const anh = [];
  for (const [i, h] of anh_goc.entries()) {
    const ten = `anh_${hai(i)}.jpg`;
    let blob;
    try { blob = await thuNho(await h.getFile(), 2048, .88); }
    catch (e) { throw new Error(`không đọc được ảnh ${h.name} (${e.message}). Chưa đăng gì, bỏ ảnh này ra rồi chạy lại.`); }
    anh.push({ ten, blob });
    await xuat(ten, blob, false);
  }

  // 2. video thước phim: chỉ dùng video có sẵn trong thư mục (làm ở thẻ Làm video), không tự ghép từ ảnh
  let reel = null;
  if (dang_video && video_goc.length) {
    if (video_goc.length > 1) inRa(`  Có ${video_goc.length} video, mỗi lần đăng 1 video: ${video_goc[0].name}`);
    reel = { ten: video_goc[0].name, blob: await video_goc[0].getFile() };
  }

  // 3. viết bài
  const pages = cfg.pages || [], so_page = Math.max(1, pages.length);
  const chan_rieng = String(cfg.chan_bai_rieng?.[khoa_nd] || '').trim();
  let chan = chan_rieng || null, bai, nd_bai, nd_video;
  if (nd_phan_mem) {
    file_tu_viet = null;
    inRa('Dùng nội dung đã nhập trong phần mềm.');
    [nd_bai, nd_video] = ghepNoiDungNhap(nd_phan_mem);
  } else if (tu_viet) {
    inRa('Dùng bài nhân viên tự viết trong noi_dung.txt.');
    [nd_bai, nd_video] = [tu_viet, tu_viet.split('\n')[0].trim()];
  }
  if (co_noi_dung) {
    chan = chan_rieng;
    if (!nd_bai && dang_bai) inRa('  Chưa nhập nội dung bài viết: bài viết dùng tiêu đề.');
    bai = baiVietMau(cfg, so_page);
    bai.bai_page = Array(so_page).fill(nd_bai || nd_video);
    bai.caption_reel = Array(so_page).fill(nd_video || nd_bai);
  } else if (anh.length && cfg.dung_claude) {
    inRa('Claude đang xem ảnh và viết bài...');
    try { bai = await vietBaiBangClaude(cfg, anh.slice(0, 4), so_page); }
    catch (e) { inRa(`  Không viết được bằng Claude (${e.message}). Dùng bài mẫu.`); bai = baiVietMau(cfg, so_page); }
  } else bai = baiVietMau(cfg, so_page);
  await xuat('bai_viet.json', new Blob([JSON.stringify(bai, null, 2)], { type: 'application/json' }), true);
  inRa('  Chân bài: ' + (chan_rieng ? 'thông tin xưởng đã nhập (mục 3).' : chan === null ? 'mặc định của Cài đặt.' : 'không gắn (đang dùng nội dung tự nhập).'));

  // 4. đăng / hẹn giờ lên fanpage
  const fb = new Facebook(cfg.graph_version || 'v27.0'), khung_gio = cfg.khung_gio?.length ? cfg.khung_gio : ['09:00', '11:30', '15:00', '20:00'];
  let so_ok = 0;
  for (const [i, page] of pages.entries()) {
    const noi_dung = ganChanBai(cfg, bai.bai_page[i % bai.bai_page.length], chan);
    const mo_ta = ganChanBai(cfg, bai.caption_reel[i % bai.caption_reel.length], chan);
    const [anh_page, bat_dau] = dang_bai ? xoayAnh(anh, i, +(cfg.so_anh_xoay_moi_page ?? 3), +(cfg.so_anh_moi_bai ?? 4)) : [[], 0];
    const bai_chu = loai === 'bai' && !anh_page.length && co_noi_dung;
    const so_moc = (args.gio_hen_unix || khung_gio).length;
    const gio_anh = tinhGioBai(args, khung_gio, ngay, i);
    const gio_reel = tinhGioBai(args, khung_gio, ngay, i + (dang_bai ? Math.floor(so_moc / 2) : 0));
    const ghiKq = (l, link, t) => { so_ok++; args.ket_qua.push({ nv: cfg._ten_nv || '', page: page.ten, loai: l, luc: lichChu(t), link }); };
    if (args.thu) {
      if (anh_page.length) await ghiLog(cfg, 'THỬ bài ảnh', page.ten, `${anh_page.length} ảnh, bắt đầu từ ảnh số ${bat_dau}, ${lichChu(gio_anh)}`);
      else if (bai_chu) await ghiLog(cfg, 'THỬ bài chữ', page.ten, lichChu(gio_anh));
      if (reel) await ghiLog(cfg, 'THỬ thước phim', page.ten, lichChu(gio_reel));
      continue;
    }
    if (anh_page.length || bai_chu) {
      const l = bai_chu ? 'bài chữ' : 'bài ảnh';
      try {
        const id = bai_chu ? await fb.dangBaiChu(page, noi_dung, gio_anh) : await fb.dangBaiAnh(page, anh_page, noi_dung, gio_anh);
        const link = `https://www.facebook.com/${id}`;
        await ghiLog(cfg, l, page.ten, `OK (${lichChu(gio_anh)}) ${link}`);
        ghiKq(l, link, gio_anh);
      } catch (e) { await ghiLog(cfg, l, page.ten, `LỖI ${e.message}`); }
    }
    if (reel) {
      try {
        const { link, kieu } = await fb.dangReel(page, reel, mo_ta, gio_reel);
        await ghiLog(cfg, kieu, page.ten, `OK (${lichChu(gio_reel)}) ${link}`);
        ghiKq(kieu, link, gio_reel);
      } catch (e) { await ghiLog(cfg, 'thước phim', page.ten, `LỖI ${e.message}`); }
    }
    await ngu((cfg.nghi_giua_cac_page_giay ?? 20) * 1000);
  }

  // 5. gói đăng nhóm + tin nhắn (lỗi ở bước phụ này không chặn bước dọn file)
  try {
    const noi = args.thu || nguon.rieng_anh ? nguon.anh : `${cfg.thu_muc_anh}/da_dang/${ngay}`;
    await xuat(`goi_dang_nhom_${ngay}.html`, await taoGoiDangNhom(cfg, ngay, bai, anh, reel?.ten, noi), true);
    inRa('Đã tạo gói đăng nhóm: bấm “Mở thư mục kết quả” để xem.');
  } catch (e) { inRa(`  Không tạo được gói đăng nhóm (${e.message}); bài trên page vẫn đã đăng.`); }

  if (args.thu) return inRa('Xong.');
  if (nd_phan_mem && so_ok) {
    await datNoiDung(khoa_nd, '');
    inRa('Đã dùng xong nội dung nhập tay, lần sau phần mềm tự viết (trừ khi nhập nội dung mới).');
  }

  if ((nguon.rieng_anh || nguon.rieng_video) && so_ok) {
    await datNguon(khoa_nd, '', '');
    inRa('Ảnh, video trong thư mục chọn riêng để nguyên, không chuyển đi. Lần sau phần mềm lấy lại từ thư mục mặc định.');
  }

  // 6. dọn ảnh gốc ở thư mục mặc định; thư mục chọn riêng không đụng tới
  const da_dung = [...(!nguon.rieng_anh && dang_bai ? anh_goc : []), ...(!nguon.rieng_video && dang_video ? video_goc : [])];
  const tm_don = nguon.rieng_anh ? tm_video : tm;
  if (!nguon.rieng_anh && file_tu_viet && so_ok) da_dung.push(file_tu_viet);
  let luu_tru = null;
  for (const h of da_dung) {
    try {
      luu_tru ||= await (await tm_don.getDirectoryHandle('da_dang', { create: true })).getDirectoryHandle(ngay, { create: true });
      await chuyenFile(tm_don, h, luu_tru);
    } catch (e) { inRa(`  Không chuyển được ${h.name} vào da_dang (${e.message}). Hãy tự chuyển, nếu không lần sau sẽ đăng lại.`); }
  }
  if (!so_ok) inRa(!da_dung.length ? 'Chưa đăng được bài nào. Ảnh, video vẫn để nguyên.' : `Chưa đăng được bài nào. Ảnh, video đã chuyển vào ${tm_don.name}/da_dang/${ngay}; muốn đăng lại thì chép trở ra.`);
  inRa('Xong.');
}
