/* Hội nhóm › Tìm nhóm FB – chuyển từ thẻ cùng tên của Công cụ Nam Hồng.
   Phần mềm không tự tìm trên Facebook: anh mở trang tìm nhóm, nút dấu trang đọc kết quả, dán về đây. Danh sách nằm trong hoi_nhom.tim_nhom. */

/* ---------- chạy TRÊN TRANG FACEBOOK (nút dấu trang / Console): chỉ đọc trang và sao chép, không gửi gì ra ngoài.
   Phải tự đứng một mình: không dùng hàm nào khác của phần mềm. ---------- */
function layNhomTrenFb(){
  var d=document;if(d.getElementById('nhfbBox'))return;
  if(!/facebook\.com$/.test(location.hostname)){alert('Mở trang tìm nhóm Facebook rồi bấm lại nút này.');return}
  var box=d.createElement('div');box.id='nhfbBox';
  box.style.cssText='position:fixed;z-index:2147483647;right:16px;bottom:16px;width:340px;background:#00463c;color:#fff;font:14px/1.4 system-ui,sans-serif;padding:12px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.35)';
  var bs='border:0;border-radius:8px;padding:7px 12px;font-weight:600;cursor:pointer;margin:6px 6px 0 0;';
  function el(tag,id,css,txt){var e=d.createElement(tag);if(id)e.id=id;if(css)e.style.cssText=css;if(txt)e.textContent=txt;box.appendChild(e);return e}
  el('b','',''," Nam Hồng · lấy nhóm Facebook");
  el('div','nhfbS','margin:6px 0;color:#e6f5c8','Đang cuộn trang để tải thêm nhóm…');
  var ta=el('textarea','nhfbT','display:none;width:100%;height:70px;font-size:11px;border-radius:6px;color:#000;background:#fff');ta.readOnly=true;
  el('button','nhfbStop',bs+'background:#e6f5c8;color:#00463c','Dừng và lấy luôn');
  el('button','nhfbC',bs+'background:#f5c518;color:#00463c;display:none','Sao chép');
  el('button','nhfbX',bs+'background:rgba(255,255,255,.15);color:#fff','Đóng');
  d.body.appendChild(box);
  var S=d.getElementById('nhfbS'),T=d.getElementById('nhfbT'),stop=false,n=0,same=0,last=0,MAX=40;
  var q='';try{q=new URLSearchParams(location.search).get('q')||''}catch(e){}
  function norm(h){try{var u=new URL(h,location.href);var m=u.pathname.match(/^\/groups\/([^\/?#]+)/);if(!m||/^(feed|discover|joins|create|search|notifications|you)$/i.test(m[1]))return null;return 'https://www.facebook.com/groups/'+m[1]+'/'}catch(e){return null}}
  var MEM=/thành viên|members?\b/i,PRIV=/^(nhóm\s+)?(công khai|riêng tư|public|private)(\s+group)?$/i,POST=/bài viết|posts?\b/i,BTN=/^(tham gia( nhóm)?|join( group)?|truy cập|visit|đã tham gia|joined|xem nhóm|view group|xem thêm|see more|·|\.\.\.|…)$/i;
  function grab(){
    var root=d.querySelector('[role="main"]')||d.body,map=new Map(),order=[],out=[];
    root.querySelectorAll('a[href*="/groups/"]').forEach(function(a){var u=norm(a.href);if(!u)return;if(!map.has(u)){map.set(u,[]);order.push(u)}map.get(u).push(a)});
    order.forEach(function(u){
      var links=map.get(u),name='',best=null;
      links.forEach(function(x){var t=(x.innerText||'').trim();if(t&&t.indexOf('\n')<0&&!BTN.test(t)&&t.length>name.length)name=t});
      var c=links[0];
      for(var i=0;i<14&&c&&c!==root;i++){c=c.parentElement;if(!c)break;
        var other=false,as=c.querySelectorAll('a[href*="/groups/"]');for(var j=0;j<as.length;j++){var v=norm(as[j].href);if(v&&v!==u){other=true;break}}
        if(other)break;if(MEM.test(c.innerText||''))best=c}
      if(!best)return;
      var lines=(best.innerText||'').split('\n').map(function(s){return s.trim()}).filter(Boolean);
      var parts=[];lines.forEach(function(s){if(s!==name&&(MEM.test(s)||POST.test(s)||PRIV.test(s.split(/\s*·\s*/)[0])))s.split(/\s*·\s*/).forEach(function(p){if(p)parts.push(p)})});
      var priv=parts.find(function(s){return /công khai|riêng tư|public|private/i.test(s)})||'',mem=parts.find(function(s){return MEM.test(s)})||'',post=parts.find(function(s){return POST.test(s)&&!MEM.test(s)})||'';
      var desc=lines.filter(function(s){return s!==name&&!BTN.test(s)&&!MEM.test(s)&&!(POST.test(s)&&/\d/.test(s))&&!PRIV.test(s.split(/\s*·\s*/)[0])}).join(' ');
      out.push({name:name||lines[0]||'',link:u,mem:mem,priv:priv,post:post,desc:desc.slice(0,500)});
    });
    return out;
  }
  function done(){
    stop=true;var L=grab(),txt='NHFB1\t'+JSON.stringify({q:q,items:L});
    d.getElementById('nhfbStop').style.display='none';T.style.display='block';T.value=txt;
    var C=d.getElementById('nhfbC');C.style.display='inline-block';
    function cp(){T.select();var ok=false;try{ok=d.execCommand('copy')}catch(e){}
      if(navigator.clipboard)navigator.clipboard.writeText(txt).then(function(){S.textContent='Đã sao chép '+L.length+' nhóm. Quay lại phần mềm đăng bài, dán vào ô số 2.'},function(){if(!ok)S.textContent='Bấm nút Sao chép bên dưới.'});
      else if(ok)S.textContent='Đã sao chép '+L.length+' nhóm. Quay lại phần mềm đăng bài, dán vào ô số 2.'}
    C.onclick=cp;S.textContent='Tìm thấy '+L.length+' nhóm.';cp();
  }
  d.getElementById('nhfbStop').onclick=function(){if(!stop)done()};
  d.getElementById('nhfbX').onclick=function(){stop=true;box.remove()};
  (function step(){
    if(stop)return;window.scrollTo(0,d.documentElement.scrollHeight);n++;
    setTimeout(function(){if(stop)return;var h=d.documentElement.scrollHeight;same=h===last?same+1:0;last=h;
      S.textContent='Đang cuộn lần '+n+'/'+MAX+', đã thấy '+grab().length+' nhóm… (bấm Dừng nếu đủ)';
      if(same>=4||n>=MAX)done();else step()},1700);
  })();
}
const MA_LAY_NHOM = '(' + layNhomTrenFb.toString() + ')()';

/* ---------- tách dữ liệu dán vào ---------- */
/** "7 bài viết/ngày", "20 bài viết/tuần" -> số bài mỗi ngày, để sắp xếp. */
const soBaiNgay = s => docThanhVien(s) / (/tuần|week/i.test(s) ? 7 : /tháng|month/i.test(s) ? 30 : /năm|year/i.test(s) ? 365 : 1);
const CO_THANH_VIEN = /thành viên|members?\b/i, CO_QUYEN = /công khai|riêng tư|public|private/i, CO_BAI = /bài viết|posts?\b/i;
const CHU_NUT_FB = /^(tham gia( nhóm)?|join( group)?|truy cập|visit|đã tham gia|joined|xem nhóm|view group|xem thêm|see more|·)$/i;
function gonNhomFb(o, tu_khoa) {
  const s = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const ma = maNhomTuLink(s(o.link, 300));
  return { ten: s(o.name, 200), link: ma ? `https://www.facebook.com/groups/${ma}/` : '', thanh_vien: s(o.mem, 60), quyen: s(o.priv, 40), bai: s(o.post, 60), mo_ta: s(o.desc, 500), tu_khoa: s(o.kw || tu_khoa, 120) };
}
const tachMoTa = s => { const p = s.split(' · '); return p.length > 1 ? { kw: p.pop(), desc: p.join(' · ') } : { desc: s }; };
/** Nhận: dữ liệu nút ⭐ (NHFB1), bảng có tiêu đề (Excel, CSV), từng khối "Tên nhóm<TAB>…", chữ bôi đen trên trang tìm nhóm. */
function docChuNhomFb(chu, tu_khoa) {
  chu = String(chu || '').replace(/\r/g, '');
  const nh = /NHFB1\t(\{[\s\S]*\})/.exec(chu);
  if (nh) try { const j = JSON.parse(nh[1]); return (j.items || []).map(o => gonNhomFb(o, tu_khoa || j.q)).filter(r => r.ten); } catch (e) { /* chép thiếu: thử các kiểu dưới */ }
  const dong = chu.split('\n'), bang = dong.filter(l => l.includes('\t'));
  if (bang.length > 1 && /tên nhóm/i.test(bang[0]) && /link/i.test(bang[0])) {
    const td = bang[0].split('\t').map(h => h.trim().toLowerCase()), vt = f => td.findIndex(f), i_kw = vt(h => h === 'từ khóa');
    const [ten, link, mem, priv, post, desc] = ['tên', 'link', 'thành', 'quyền', 'bài', 'mô tả'].map(t => vt(h => h.startsWith(t)));
    return bang.slice(1).map(l => { const c = l.split('\t'); return gonNhomFb({ name: c[ten], link: c[link], mem: c[mem], priv: c[priv], post: c[post], ...(i_kw < 0 ? tachMoTa(c[desc] || '') : { desc: c[desc], kw: c[i_kw] }) }, tu_khoa); }).filter(r => r.ten);
  }
  const ra = [];
  if (dong.some(l => /^tên nhóm\t/i.test(l.trim()))) {
    let g = null;
    for (const l of dong) {
      const [k, ...v] = l.split('\t'), gt = v.join(' ').trim(), khoa = k.trim().toLowerCase();
      if (khoa === 'tên nhóm') ra.push(g = { name: gt });
      else if (!g) continue;
      else if (khoa === 'link') g.link = gt; else if (khoa === 'thành viên') g.mem = gt; else if (khoa.startsWith('quyền')) g.priv = gt; else if (khoa.startsWith('bài')) g.post = gt;
      else if (khoa.startsWith('mô tả')) Object.assign(g, tachMoTa(gt));
    }
    return ra.map(g => gonNhomFb(g, tu_khoa)).filter(r => r.ten);
  }
  // chữ bôi đen: dòng có "thành viên" là dòng thông tin, dòng trên nó là tên nhóm
  const L = dong.map(l => l.trim()), len = j => { while (j >= 0 && (!L[j] || CHU_NUT_FB.test(L[j]))) j--; return j; };
  for (let i = 0; i < L.length; i++) {
    if (!CO_THANH_VIEN.test(L[i]) || L[i].length > 160) continue;
    let j = len(i - 1);
    const y = L[i].split(/\s*·\s*/);
    if (j > 0 && /^(công khai|riêng tư|public|private)/i.test(L[j])) { y.unshift(L[j]); j = len(j - 1); }
    const mo_ta = [];
    let k = i + 1;
    for (; k < L.length && mo_ta.length < 4; k++) {
      if (!L[k]) { if (mo_ta.length) break; continue; }
      if (CHU_NUT_FB.test(L[k]) || CO_THANH_VIEN.test(L[k]) || CO_THANH_VIEN.test(L[k + 1] || '')) break;
      mo_ta.push(L[k]);
    }
    ra.push(gonNhomFb({ name: L[j], link: /https?:\/\/(?:www\.|m\.)?facebook\.com\/groups\/[^\s/?#]+/i.exec(L.slice(Math.max(0, j), k).join(' '))?.[0], priv: y.find(p => CO_QUYEN.test(p)),
      mem: y.find(p => CO_THANH_VIEN.test(p)), post: y.find(p => CO_BAI.test(p) && !CO_THANH_VIEN.test(p)), desc: mo_ta.join(' ') }, tu_khoa));
  }
  return ra.filter(r => r.ten);
}
const khoaNhomFb = r => (r.link || r.ten).toLowerCase();
/** Nhóm cùng link (không có link thì cùng tên) bên thẻ Nhóm. */
const nhomCungFb = (d, r) => { const m = maNhomTuLink(r.link); return m ? d.nhom.find(n => maNhomTuLink(n.link) === m) : d.nhom.find(n => boDau(n.ten).trim() === boDau(r.ten).trim()); };
const sangNhom = r => ({ ten: r.ten, link: r.link, thanh_vien: docThanhVien(r.thanh_vien), quyen: r.quyen, bai_ngay: r.bai, mo_ta: r.mo_ta, tu_khoa_tim: r.tu_khoa, ...(r.chu_de && { chu_de: r.chu_de }) });
/** Thêm vào danh sách; nhóm đã có thì cập nhật số liệu, gộp từ khóa. Nhóm đã nằm bên thẻ Nhóm (kể cả ô Đã xóa) thì không hiện lại, chỉ cập nhật số liệu bên đó. */
function themNhomFb(d, ds) {
  const co = new Map(d.tim_nhom.map(r => [khoaNhomFb(r), r])), kq = { moi: 0, cap_nhat: 0, thieu_link: 0, co_the: 0, da_xoa: [] };
  for (const r of ds) {
    const n = nhomCungFb(d, r);
    if (n) { nhapNhom(d, [sangNhom(r)]); n.the === DA_XOA ? kq.da_xoa.push(n.ten) : kq.co_the++; continue; }
    if (!r.link) kq.thieu_link++;
    const cu = co.get(khoaNhomFb(r));
    if (!cu) { const m = { id: maMoi(), ...r, ngay: homNay() }; d.tim_nhom.push(m); co.set(khoaNhomFb(r), m); kq.moi++; continue; }
    for (const k of ['ten', 'thanh_vien', 'quyen', 'bai', 'mo_ta']) if (r[k]) cu[k] = r[k];
    if (r.tu_khoa) cu.tu_khoa = [...new Set([...cu.tu_khoa.split(', '), ...r.tu_khoa.split(', ')].filter(Boolean))].join(', ').slice(0, 300);
    kq.cap_nhat++;
  }
  return kq;
}

/** Chia thẻ: cap = [[nhóm tìm được, mã thẻ hoặc '' = chưa có thẻ]]. Nhóm sang thẻ Nhóm (mới thì “Chưa vào”, có sẵn thì giữ trạng thái, ghi chú) và rời danh sách tìm. */
function chiaThe(d, cap) {
  nhapNhom(d, cap.map(([r]) => sangNhom(r)));
  const xong = new Set();
  for (const [r, ma] of cap) { const n = nhomCungFb(d, r); if (n) { if (ma) ganThe(n, ma); xong.add(r); } }
  d.tim_nhom = d.tim_nhom.filter(r => !xong.has(r));
  return xong.size;
}

/* ---------- mỗi phiên bản mới, bản chính mở lần đầu: mời nhận phần anh Nam đã nhập ở demo trên cùng trình duyệt ---------- */
/** Thêm vào bản chính (a) những gì demo (b) có mà bản chính chưa có. Thẻ, nội dung, số liệu đã có ở bản chính giữ nguyên. */
function gopTuDemo(a, b) {
  const doi = { [DA_XOA]: DA_XOA }, kq = { the: [], noi_dung: [], nhom: 0, chia: 0, giao: 0, dang: 0, tim: 0 }, sang = {};
  for (const t of b.the_nhom) {
    let cu = tim(a.the_nhom, t.id);
    if (!cu) { const so = a.the_nhom.length; cu = themThe(a, t.ten); if (a.the_nhom.length > so) kq.the.push(cu.ten); }
    doi[t.id] = cu.id;
    for (const v of cacVia(t)) if (!tim(cacVia(cu), v.id) && (coMau(v) || nhomCuaVia(b, t, v).length)) { cu.dang = { via: [...cacVia(cu), { ...sao(v), co_link: false }] }; kq.noi_dung.push(`${cu.ten} · ${v.ten}`); }
  }
  for (const n of b.nhom) {
    const cu = tim(a.nhom, n.id) || nhomCungFb(a, n), ma = doi[n.the] || '';
    sang[n.id] = cu?.id || n.id;
    if (!cu) { a.nhom.push({ ...sao(n), the: ma }); kq.nhom++; } else if (ma && !cu.the) { ganThe(cu, ma); kq.chia++; }
    if (cu && n.via && !cu.via && cu.the === ma) { cu.via = n.via; kq.giao++; }
  }
  for (const v of b.nhat_ky) if (v.loai === 'dang_bai' && /^Mẫu \d/.test(v.ghi_chu) && sang[v.nhom_id] && !tim(a.nhat_ky, v.id)) { a.nhat_ky.push({ ...sao(v), nhom_id: sang[v.nhom_id] }); kq.dang++; }
  const co = new Set(a.tim_nhom.map(khoaNhomFb));
  for (const r of b.tim_nhom) if (!co.has(khoaNhomFb(r)) && !nhomCungFb(a, r)) { a.tim_nhom.push(sao(r)); kq.tim++; }
  a.tu_khoa_nhom = [...new Set([...a.tu_khoa_nhom, ...b.tu_khoa_nhom])].slice(0, 8);
  return kq;
}
/** Hỏi một lần mỗi phiên bản, mỗi trình duyệt. Trả về true nếu đã chép. */
async function nhanTuDemo() {
  if (LA_DEMO || await kv.doc('nhan_demo') === PHIEN_BAN) return false;
  const d = await moKhoKia('nam-hong-dang-bai-demo');
  let b = null;
  if (d) try { b = await new Promise((ok, hong) => { const r = d.transaction('kv', 'readonly').objectStore('kv').get('hoi_nhom'); r.onsuccess = () => ok(r.result); r.onerror = () => hong(r.error); }); } finally { d.close(); }
  let nhan = false;
  if (b) {
    const demo = chuanHoaHoiNhom(b), kq = gopTuDemo(sao(DEM.hoi_nhom), demo), ke = ds => ds.map(t => `“${t}”`).join(', ');
    const dong = [kq.the.length && `thẻ nhóm mới: ${ke(kq.the)}`, kq.noi_dung.length && `via và nội dung đăng nhóm: ${ke(kq.noi_dung)}`, kq.nhom && `${kq.nhom} nhóm chưa có ở đây`, kq.chia && `chia thẻ cho ${kq.chia} nhóm chưa có thẻ`, kq.giao && `giao via cho ${kq.giao} nhóm`,
      kq.dang && `${kq.dang} lượt đăng nhóm`, kq.tim && `${kq.tim} nhóm chờ chọn thẻ ở Tìm nhóm FB`].filter(Boolean);
    nhan = dong.length > 0 && await hoiCo('Nhận phần đã nhập ở demo', `Trên bản demo anh có nhập thêm:\n${dong.map(x => `• ${x}`).join('\n')}\n\nChép sang phần mềm? Chỉ thêm phần còn thiếu, những gì đang có ở đây giữ nguyên.`, 'Chép sang', 'Không cần');
    if (nhan) {
      await kv.ghi('truoc_nhan_demo', sao(DEM.hoi_nhom));   // phòng khi cần lấy lại
      gopTuDemo(DEM.hoi_nhom, demo);
      await luuHoiNhom();
    }
  }
  await kv.ghi('nhan_demo', PHIEN_BAN);
  return nhan;
}

/* ---------- xuất file ---------- */
const COT_NHOM_FB = ['Tên nhóm', 'Link', 'Thành viên', 'Quyền riêng tư', 'Bài/ngày', 'Mô tả', 'Từ khóa'];
const dongNhomFb = r => [r.ten, r.link, r.thanh_vien, r.quyen, r.bai, r.mo_ta, r.tu_khoa];
// .xlsx tự đóng gói (zip không nén), khỏi cần thư viện ngoài
const CRC_ZIP=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=~0;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return (~c)>>>0}})();
function goiZip(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  for(const [name,str] of files){
    const n=enc.encode(name),d=enc.encode(str),c=CRC_ZIP(d),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,n.length,true);
    parts.push(h,n,d);
    const e=new DataView(new ArrayBuffer(46));
    e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x0800,true);e.setUint32(16,c,true);e.setUint32(20,d.length,true);e.setUint32(24,d.length,true);e.setUint16(28,n.length,true);e.setUint32(42,off,true);
    cen.push(e,n);off+=30+n.length+d.length;
  }
  const cs=cen.reduce((s,x)=>s+(x.byteLength),0),end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cs,true);end.setUint32(16,off,true);
  return new Blob([...parts,...cen,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function taoExcelNhom(rows){
  const x=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const col=i=>String.fromCharCode(65+i);
  const sd=rows.map((r,ri)=>`<row r="${ri+1}">`+r.map((v,ci)=>`<c r="${col(ci)}${ri+1}" t="inlineStr"${ri===0?' s="1"':''}><is><t xml:space="preserve">${x(v)}</t></is></c>`).join('')+'</row>').join('');
  const W=[38,45,16,14,18,60,20];
  return goiZip([
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Nhóm Facebook" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF00463C"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ['xl/worksheets/sheet1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${sd}</sheetData><autoFilter ref="A1:${col(COT_NHOM_FB.length-1)}${rows.length}"/></worksheet>`]
  ]);
}

/* ---------- giao diện ---------- */
const BO_CHON = 'Bỏ chọn thẻ nhóm';
class TheTimNhom {
  /** cha: TheHoiNhom (dữ liệu, lưu). */
  constructor(cha) {
    this.cha = cha; this.sap = 'so_tv'; this.chieu = -1;
    this.da_chon = new Map();   // mã nhóm tìm được -> mã thẻ đã chọn, chưa bấm Lưu
    this.tick = new Set();      // mã các nhóm đang tick, để chọn thẻ một lượt
    this.o_tu = el('input', { maxlength: '120', placeholder: 'VD: đại lý xe máy miền nam', 'aria-label': 'Từ khóa tìm nhóm', onkeydown: e => { if (e.key === 'Enter') this.moTim(); } });
    this.tu_cu = hangNut();
    this.o_dan = el('textarea', { rows: '5', 'aria-label': 'Kết quả dán vào', placeholder: 'Dán vào đây (Ctrl+V). Nhận cả: dữ liệu từ nút ⭐, chữ bôi đen copy từ trang tìm nhóm, hoặc bảng copy từ Excel.', oninput: () => this.tuDienTu() });
    this.o_tu2 = el('input', { maxlength: '120', placeholder: 'Từ khóa đã tìm (tự điền)', 'aria-label': 'Từ khóa đã tìm' });
    this.bao = el('p', { class: 'nho', role: 'status' });
    const dau = el('a', { class: 'dau-trang', href: 'javascript:' + encodeURIComponent(MA_LAY_NHOM), title: 'Kéo nút này lên thanh dấu trang của trình duyệt',
      onclick: e => { e.preventDefault(); this.noi('Đừng bấm ở đây: kéo nút ⭐ lên thanh dấu trang, rồi bấm nó ở trang Facebook. (Không thấy thanh dấu trang: bấm Ctrl+Shift+B.)'); } }, '⭐ Lấy nhóm FB');
    const ve = () => this.ve(), chon = ds => el('select', { onchange: ve }, ds.map(([v, t]) => el('option', { value: v }, t))), o = (ten, e) => el('label', { class: 'o' }, ten, e);
    this.loc_chu = el('input', { type: 'search', placeholder: 'tên, mô tả…', oninput: ve });
    this.loc_tu = el('select', { onchange: ve });
    this.loc_quyen = chon([['', 'Tất cả'], ['cong_khai', 'Công khai'], ['rieng_tu', 'Riêng tư']]);
    this.loc_tv = chon([['0', 'Bất kỳ'], ['1000', '1K'], ['5000', '5K'], ['10000', '10K'], ['50000', '50K'], ['100000', '100K']]);
    this.dem = nho();
    // ô chọn thẻ nhóm đứng ngay sau tên để luôn nhìn thấy, không phải kéo ngang
    this.cot = [['tick', '', 4], ['ten', 'Tên nhóm', 22], ['', 'Chọn thẻ nhóm', 17], ['so_tv', 'Thành viên', 11], ['quyen', 'Quyền riêng tư', 11], ['so_bai', 'Bài/ngày', 11], ['tu_khoa', 'Mô tả · Từ khóa', 18], ['', '', 6]];
    this.tick_het = el('input', { type: 'checkbox', 'aria-label': 'Tick tất cả nhóm đang hiện', onchange: () => { for (const r of this.dangLoc()) this.datTick(r, this.tick_het.checked); this.ve(); } });
    this.dau_cot = this.cot.map(([k, t]) => el('th', {}, k === 'tick' ? this.tick_het : k ? el('button', { type: 'button', onclick: () => this.sapTheo(k) }, t) : t));
    this.than = el('tbody');
    this.the_het = el('select', { 'aria-label': 'Thẻ cho các nhóm đã tick', onchange: () => this.chonNhieu() });
    this.nut_luu = nut('Lưu', () => this.luuThe(), 'chinh');
    this.dem_tick = el('b'); this.nut_con = nut('', () => this.chuyenCon());
    this.e = el('div', {},
      el('div', { class: 'hai-cot' },
        el('fieldset', {}, el('legend', {}, 'Bước 1 · Tìm trên Facebook'), hangNut(this.o_tu, nut('Mở Facebook tìm nhóm', () => this.moTim(), 'chinh')), this.tu_cu,
          el('ol', { class: 'nho' }, el('li', {}, 'Bấm ', el('b', {}, 'Mở Facebook tìm nhóm'), ' (máy phải đang đăng nhập Facebook).'),
            el('li', {}, 'Ở trang Facebook vừa mở, bấm nút ', el('b', {}, '⭐ Lấy nhóm FB'), ' trên thanh dấu trang. Nó tự cuộn để tải thêm nhóm rồi sao chép danh sách.'),
            el('li', {}, 'Quay lại đây, dán vào ô Bước 2.'),
            el('li', {}, 'Nút ⭐ không chạy? Ở trang kết quả Facebook, cuộn xuống cho đủ nhóm, bấm Ctrl+A rồi Ctrl+C, quay lại dán vào ô Bước 2 (cách này không lấy được link).')),
          hangNut(dau, nho('← kéo nút này lên thanh dấu trang (làm 1 lần)'), nut('Không kéo được? Sao chép mã', () => this.chepMa()))),
        el('fieldset', {}, el('legend', {}, 'Bước 2 · Dán kết quả'), this.o_dan, hangNut(this.o_tu2, nut('Thêm vào danh sách', () => this.themDan(), 'chinh')))),
      this.bao,
      el('div', { class: 'hang loc-nhom' }, o('Tìm trong danh sách', this.loc_chu), o('Từ khóa', this.loc_tu), o('Quyền riêng tư', this.loc_quyen), o('Ít nhất (thành viên)', this.loc_tv), this.dem),
      hangNut('Danh sách nhóm:', nut('⬆ Tải lên…', () => this.taiLen(), 'chinh'), nut('⬇ Tải xuống…', () => this.taiXuongDs(), 'chinh'), nut('Sao chép bảng', () => this.chepBang()), day(), nut('Xóa các nhóm đang lọc', () => this.xoaLoc())),
      hangNut(this.dem_tick, this.the_het, day(), this.nut_con, this.nut_luu),
      el('div', { class: 'bang tim-nhom' }, el('table', {}, el('colgroup', {}, this.cot.map(c => el('col', { style: `width:${c[2]}%` }))), el('thead', {}, el('tr', {}, this.dau_cot)), this.than)),
      el('p', { class: 'nho' }, 'Facebook không cho phần mềm ngoài tự tìm nhóm, nên việc tìm chạy trên trình duyệt của anh, bằng tài khoản Facebook của anh. Nhóm đã chuyển thì nằm ở thẻ 1. Nhóm; tìm lại hay nhập lại cũng không hiện ở đây nữa. Số bài/ngày chỉ có khi Facebook hiện nó trong kết quả.'));
  }
  get d() { return this.cha.d; }
  noi(s, loi = false) { this.bao.textContent = s; this.bao.classList.toggle('canh-bao', loi); }
  nhoTu(t) { if (t) this.d.tu_khoa_nhom = [t, ...this.d.tu_khoa_nhom.filter(x => x !== t)].slice(0, 8); }

  async moTim(t = this.o_tu.value.trim()) {
    if (!t) { this.noi('Gõ từ khóa trước.', true); this.o_tu.focus(); return; }
    this.o_tu.value = this.o_tu2.value = t;
    this.nhoTu(t);
    navigator.clipboard?.writeText(linkTimNhom(t)).catch(() => {});
    await mo(linkTimNhom(t));
    this.noi('Đã mở Facebook. Bấm ⭐ Lấy nhóm FB ở trang đó. Nếu trang Facebook báo lỗi: mở tab mới, dán link (đã sao chép sẵn) vào thanh địa chỉ.');
    await this.cha.luu();
  }
  async chepMa() { if (await chep(MA_LAY_NHOM)) this.noi('Đã sao chép mã. Ở trang Facebook: F12 → Console → dán → Enter. Lần đầu Chrome bắt gõ chữ allow pasting rồi Enter trước.'); }
  tuDienTu() {
    const m = /NHFB1\t\{"q":("(?:[^"\\]|\\.)*")/.exec(this.o_dan.value);
    if (m) try { this.o_tu2.value = JSON.parse(m[1]) || this.o_tu2.value; } catch (e) { /* chép thiếu */ }
  }
  async themDs(ds) {
    const kq = themNhomFb(this.d, ds);
    await this.cha.luu();
    this.noi(`Đã thêm ${kq.moi} nhóm mới` + (kq.cap_nhat ? `, cập nhật ${kq.cap_nhat} nhóm đã có` : '') + '.' + (kq.co_the ? ` ${kq.co_the} nhóm đã có sẵn ở thẻ 1. Nhóm.` : '')
      + (kq.da_xoa.length ? ` ⚠ ${kq.da_xoa.length} nhóm anh đã xóa trước đây: ${kq.da_xoa.slice(0, 3).map(t => `“${t}”`).join(', ')}${kq.da_xoa.length > 3 ? '…' : ''} (xem ở 1. Nhóm › Đã xóa, số thành viên đã cập nhật).` : '') + (kq.thieu_link ? ` ${kq.thieu_link} nhóm chưa có link (chữ copy tay không chứa link; dùng nút ⭐ để có link).` : ''));
  }
  async themDan() {
    const t = this.o_tu2.value.trim(), ds = docChuNhomFb(this.o_dan.value, t);
    if (!ds.length) return this.noi('Không tìm thấy nhóm nào trong chữ đã dán. Dán dữ liệu từ nút ⭐, hoặc bôi đen kết quả tìm nhóm trên Facebook rồi copy.', true);
    this.nhoTu(t);
    this.o_dan.value = '';
    await this.themDs(ds);
  }
  hoiKieu(tieu_de, than) { return hop(tieu_de, than, [['Excel (.xlsx)', 'xlsx', 'chinh'], ['CSV (.csv)', 'csv', 'chinh'], ['Hủy', null]]); }
  async taiLen() {
    const o_it = el('input', { value: '0', inputmode: 'numeric', class: 'ngan', 'aria-label': 'Số thành viên ít nhất' });
    const kieu = await this.hoiKieu('Tải danh sách nhóm lên', [doanChu('File cần có cột Tên nhóm hoặc Link (như file tải xuống từ đây). Nhóm trùng thì chỉ cập nhật số liệu.'),
      hangNut('Bỏ qua nhóm có ít hơn', o_it, 'thành viên (0 = lấy hết)'), doanChu('Chọn loại file:')]);
    const f = kieu && await chonFile(kieu === 'xlsx' ? '.xlsx' : '.csv,.txt');
    if (!f) return;
    const it = docSo(o_it.value), tat_ca = await docFileNhom(f), ds = tat_ca.filter(r => !it || docThanhVien(r.thanh_vien) >= it);
    if (!tat_ca.length) return this.noi('Không thấy nhóm nào trong file (cần cột Tên nhóm hoặc Link).', true);
    await this.themDs(ds);
    if (ds.length < tat_ca.length) this.noi(`${this.bao.textContent} Bỏ qua ${tat_ca.length - ds.length} nhóm dưới ${hienSo(it)} thành viên.`);
  }

  sapTheo(k) { if (this.sap === k) this.chieu = -this.chieu; else { this.sap = k; this.chieu = k.startsWith('so_') ? -1 : 1; } this.ve(); }
  dangLoc() {
    const t = boDau(this.loc_chu.value.trim()), tu = this.loc_tu.value, q = this.loc_quyen.value, it = +this.loc_tv.value;
    const gt = { so_tv: r => docThanhVien(r.thanh_vien), so_bai: r => soBaiNgay(r.bai) }[this.sap] || (r => r[this.sap] || '');
    return this.d.tim_nhom.filter(r => (!t || boDau([r.ten, r.mo_ta, r.tu_khoa].join(' ')).includes(t)) && (!tu || r.tu_khoa.split(', ').includes(tu))
      && (!q || (q === 'cong_khai' ? /công khai|public/i : /riêng tư|private/i).test(r.quyen)) && (!it || docThanhVien(r.thanh_vien) >= it))
      .map(r => [gt(r), r]).sort(([a], [b]) => (typeof a === 'number' ? a - b : a.localeCompare(b, 'vi')) * this.chieu).map(x => x[1]);
  }
  ve() {
    const tat_ca = this.d.tim_nhom, cu = this.loc_tu.value, tu = [...new Set(tat_ca.flatMap(r => r.tu_khoa.split(', ')).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    this.loc_tu.replaceChildren(...[['', 'Tất cả'], ...tu.map(t => [t, t])].map(([v, t]) => el('option', { value: v }, t)));
    this.loc_tu.value = tu.includes(cu) ? cu : '';
    this.tu_cu.replaceChildren(...this.d.tu_khoa_nhom.map(t => nut(t, () => this.moTim(t), 'tu-cu')));
    this.tu_cu.hidden = !this.d.tu_khoa_nhom.length;
    this.cot.forEach(([k, t], i) => { if (k && k !== 'tick') { this.dau_cot[i].firstChild.textContent = t + (k === this.sap ? (this.chieu > 0 ? ' ▲' : ' ▼') : ''); this.dau_cot[i].setAttribute('aria-sort', k !== this.sap ? 'none' : this.chieu > 0 ? 'ascending' : 'descending'); } });
    const ds = this.dangLoc();
    this.veChonThe(ds);
    this.dem.textContent = ds.length === tat_ca.length ? `${ds.length} nhóm` : `${ds.length} / ${tat_ca.length} nhóm`;
    this.than.replaceChildren(...(ds.length ? ds.map(r => {
      return el('tr', { class: this.tick.has(r.id) ? 'dang-chon' : '' }, el('td', {}, el('input', { type: 'checkbox', 'aria-label': `Tick ${r.ten}`, checked: this.tick.has(r.id), onchange: e => { this.datTick(r, e.target.checked); e.target.closest('tr').classList.toggle('dang-chon', e.target.checked); this.veChonThe(ds); } })), el('td', {}, r.link ? el('a', { href: r.link, target: '_blank', rel: 'noopener' }, r.ten) : r.ten, el('small', {}, r.link ? r.link.replace('https://www.facebook.com', '') : 'chưa có link')),
        el('td', {}, this.oChonThe(r)), el('td', {}, r.thanh_vien), el('td', {}, r.quyen), el('td', {}, r.bai), el('td', {}, r.mo_ta, r.mo_ta && r.tu_khoa ? ' · ' : '', el('b', {}, r.tu_khoa)),
        el('td', {}, nut('Xóa', () => this.xoa([r]))));
    }) : [el('tr', {}, el('td', { colspan: '8' }, tat_ca.length ? 'Không có nhóm nào khớp bộ lọc.'
      : ['Danh sách đang trống nên chưa có ô chọn thẻ nhóm. Tìm theo Bước 1 và Bước 2 ở trên, hoặc ', nut('⬆ Tải lên file có sẵn…', () => this.taiLen()), ' Mỗi nhóm sẽ có một ô chọn thẻ nhóm ngay cạnh tên.']))]));
  }

  /* ---------- chia thẻ */
  cacLuaChon(dau) { return [['', dau], ...this.d.the_nhom.map(t => [t.id, t.ten]), [THE_MOI, THE_MOI]].map(([v, t]) => el('option', { value: v }, t)); }
  /** Giá trị ô chọn; chọn “+ Thẻ mới…” thì hỏi tên và tạo luôn. null = hủy. */
  async layThe(o) { return o.value === THE_MOI ? this.cha.taoThe() : o.value; }
  datTick(r, co) { co ? this.tick.add(r.id) : this.tick.delete(r.id); }
  datThe(r, ma) { ma ? this.da_chon.set(r.id, ma) : this.da_chon.delete(r.id); }
  oChonThe(r) {
    const o = el('select', { 'aria-label': `Thẻ cho ${r.ten}`, onchange: async () => { const ma = await this.layThe(o); if (ma !== null) this.datThe(r, ma); this.ve(); } }, this.cacLuaChon('Chọn thẻ nhóm…'));
    o.value = this.da_chon.get(r.id) || '';
    o.classList.toggle('co', !!o.value);
    return o;
  }
  /** Thanh chọn thẻ phía trên bảng; ds: các nhóm đang hiện. */
  veChonThe(ds) {
    const con = new Set(this.d.tim_nhom.map(r => r.id));
    for (const [id, ma] of this.da_chon) if (!con.has(id) || !tim(this.d.the_nhom, ma)) this.da_chon.delete(id);
    for (const id of this.tick) if (!con.has(id)) this.tick.delete(id);
    const hien = ds.filter(r => this.tick.has(r.id)).length, an = this.tick.size - hien, con_lai = ds.filter(r => !this.da_chon.has(r.id)).length;
    this.tick_het.checked = !!ds.length && hien === ds.length;
    this.tick_het.indeterminate = !!hien && hien < ds.length;
    this.dem_tick.textContent = this.tick.size ? `Đã tick ${this.tick.size} nhóm${an ? ` (${an} nhóm đang ẩn do bộ lọc)` : ''}, gắn thẻ:` : 'Tick các nhóm cần gắn thẻ, rồi chọn thẻ ở đây:';
    this.the_het.replaceChildren(...this.cacLuaChon('Chọn thẻ nhóm…'), el('option', { value: BO_CHON }, BO_CHON));
    this.the_het.value = '';
    this.the_het.disabled = !this.tick.size;
    this.nut_luu.textContent = this.da_chon.size ? `💾 Lưu ${this.da_chon.size} nhóm đã chọn thẻ nhóm` : '💾 Lưu';
    this.nut_luu.disabled = !this.da_chon.size;
    this.nut_con.textContent = `Chuyển ${con_lai} nhóm còn lại sang “${CHUA_CO_THE}”`;
    this.nut_con.hidden = !con_lai;
  }
  /** Chọn thẻ cho mọi nhóm đã tick; vẫn phải bấm Lưu mới chuyển. */
  async chonNhieu() {
    const bo = this.the_het.value === BO_CHON, ma = bo ? '' : await this.layThe(this.the_het), ds = this.d.tim_nhom.filter(r => this.tick.has(r.id));
    if (ma || bo) { for (const r of ds) this.datThe(r, ma); this.tick.clear(); }
    this.ve();
    if (ma) this.noi(`Đã chọn thẻ nhóm “${tenThe(this.d, ma)}” cho ${ds.length} nhóm. Bấm Lưu để chuyển.`);
  }
  /** Các nhóm đang hiện mà chưa chọn thẻ: sang thẻ Nhóm, ô “Chưa có thẻ nhóm”. */
  async chuyenCon() {
    const ds = this.dangLoc().filter(r => !this.da_chon.has(r.id));
    if (!await hoiCo('Chuyển nhóm còn lại', `Chuyển ${ds.length} nhóm đang hiện mà chưa chọn thẻ sang thẻ 1. Nhóm, ô “${CHUA_CO_THE}”?\nSang đó anh vẫn gắn thẻ hoặc xóa được.`, 'Chuyển')) return;
    const so = chiaThe(this.d, ds.map(r => [r, '']));
    await this.cha.luu();
    this.noi(`Đã chuyển ${so} nhóm sang thẻ 1. Nhóm, ô “${CHUA_CO_THE}”.`);
  }
  async luuThe() {
    const cap = this.d.tim_nhom.filter(r => this.da_chon.has(r.id)).map(r => [r, this.da_chon.get(r.id)]), so = chiaThe(this.d, cap);
    this.da_chon.clear();
    await this.cha.luu();
    this.noi(`Đã chuyển ${so} nhóm sang thẻ 1. Nhóm: ${[...new Set(cap.map(c => c[1]))].map(ma => `${tenThe(this.d, ma)} (${cap.filter(c => c[1] === ma).length})`).join(', ')}.`);
  }
  async xoa(ds) {
    if (!await hoiCo('Xóa nhóm', ds.length === 1 ? `Xóa “${ds[0].ten}” khỏi danh sách tìm nhóm?` : `Xóa ${ds.length} nhóm đang lọc khỏi danh sách tìm nhóm?\n(Nhóm đã đưa sang thẻ 1. Nhóm vẫn còn bên đó.)`, 'Xóa')) return;
    this.d.tim_nhom = this.d.tim_nhom.filter(r => !ds.includes(r));
    await this.cha.luu();
    this.noi(`Đã xóa ${ds.length} nhóm.`);
  }
  async xoaLoc() { const ds = this.dangLoc(); if (ds.length) await this.xoa(ds); }
  async taiXuongDs() {
    const so = this.dangLoc().length;
    if (!so) return this.noi('Chưa có nhóm nào để tải xuống.', true);
    const kieu = await this.hoiKieu('Tải danh sách nhóm xuống', doanChu(`Tải ${so} nhóm đang hiện. Chọn loại file:`));
    if (kieu) this.xuat(kieu);
  }
  xuat(duoi) {
    const ds = this.dangLoc(), tu = this.loc_tu.value.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40), bang = [COT_NHOM_FB, ...ds.map(dongNhomFb)];
    const o = v => /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
    taiXuong(`nhom-facebook_${tu ? tu + '_' : ''}${homNay()}.${duoi}`, duoi === 'xlsx' ? taoExcelNhom(bang) : new Blob(['\ufeff' + bang.map(r => r.map(v => o(String(v ?? ''))).join(',')).join('\r\n')], { type: 'text/csv' }));
    this.noi(`Đã tải xuống ${ds.length} nhóm (${duoi === 'xlsx' ? 'Excel' : 'CSV'}).`);
  }
  async chepBang() {
    const ds = this.dangLoc();
    if (!ds.length) return this.noi('Chưa có nhóm nào để sao chép.', true);
    if (await chep([COT_NHOM_FB, ...ds.map(dongNhomFb)].map(r => r.map(v => String(v ?? '').replace(/[\t\n]+/g, ' ')).join('\t')).join('\n'))) this.noi(`Đã sao chép ${ds.length} nhóm. Dán vào Excel hoặc Google Sheets.`);
  }
}
