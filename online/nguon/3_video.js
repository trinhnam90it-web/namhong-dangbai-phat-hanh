/* Ghép ảnh thành video dọc 1080x1920 ngay trong trình duyệt (thay ffmpeg): ảnh ở giữa, nền là chính ảnh đó làm mờ,
   mỗi ảnh mờ dần vào / ra 0,3 giây; có nhạc thì lặp nhạc, không thì rãnh âm thanh im lặng. */
async function chonMaVideo(W, H, fps, bitrate) {
  const co_ban = { width: W, height: H, bitrate, framerate: fps };
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f'])
    for (const hw of ['prefer-hardware', 'prefer-software', 'no-preference']) {
      const cfg = { ...co_ban, codec, hardwareAcceleration: hw, avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return [cfg, 'avc']; } catch (e) { /* thử mã khác */ }
    }
  const cfg = { ...co_ban, codec: 'vp09.00.40.08' };          // máy không có H.264: Facebook cũng nhận VP9
  try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return [cfg, 'vp9']; } catch (e) { /* hết cách */ }
  return null;
}
async function chonMaTieng() {
  if (typeof AudioEncoder === 'undefined') return null;
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const cfg = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 };
    try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) return [cfg, mux]; } catch (e) { /* thử mã khác */ }
  }
  return null;
}
const nhuong = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

async function lamVideoTuAnh(anh, giay, nhac) {
  if (typeof VideoEncoder === 'undefined') throw new Error('Trình duyệt này không làm được video. Mở bằng Chrome hoặc Edge bản mới.');
  const W = 1080, H = 1920, fps = 30, khung = Math.round(giay * fps), tong = khung * anh.length / fps;
  const mv = await chonMaVideo(W, H, fps, 8e6), mt = await chonMaTieng();
  if (!mv) throw new Error('Máy này không mã hoá được video. Cập nhật Chrome / Edge rồi thử lại.');
  const dich = new Mp4Muxer.ArrayBufferTarget();
  const mux = new Mp4Muxer.Muxer({ target: dich, video: { codec: mv[1], width: W, height: H, frameRate: fps },
    audio: mt ? { codec: mt[1], numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let hong = null;
  const tieng = [];
  if (mt) {
    const n_mau = Math.round(tong * 48000), kenh_ = [new Float32Array(n_mau), new Float32Array(n_mau)];
    if (nhac) {
      const buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await nhac.arrayBuffer())
        .catch(() => { inRa('  Không đọc được file nhạc nền, video không có nhạc.'); return null; });
      if (buf) for (const c of [0, 1]) {
        const g = buf.getChannelData(Math.min(c, buf.numberOfChannels - 1));
        for (let o = 0; o < n_mau; o += g.length) kenh_[c].set(g.subarray(0, Math.min(g.length, n_mau - o)), o);
      }
    }
    const ae = new AudioEncoder({ output: (c, m) => tieng.push([c, m]), error: e => { hong = e; } });
    ae.configure(mt[0]);
    for (let o = 0; o < n_mau; o += 4800) {
      const n = Math.min(4800, n_mau - o), d = new Float32Array(n * 2);
      d.set(kenh_[0].subarray(o, o + n), 0); d.set(kenh_[1].subarray(o, o + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o * 1e6 / 48000), data: d });
      ae.encode(ad); ad.close();
    }
    await ae.flush(); ae.close();
  }
  let it = 0;
  const dayTieng = ts => { while (it < tieng.length && tieng[it][0].timestamp <= ts) mux.addAudioChunk(...tieng[it++]); };
  const ve = new VideoEncoder({ output: (c, m) => { dayTieng(c.timestamp); mux.addVideoChunk(c, m); }, error: e => { hong = e; } });
  ve.configure(mv[0]);

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [nen, xn] = mk(W, H), [mo_, xm] = mk(W / 4, H / 4), [c, x] = mk(W, H);
  for (const [i, a] of anh.entries()) {
    const im = await createImageBitmap(a.blob);
    const phu = Math.max(W / im.width, H / im.height) * 1.12 / 4, vua = Math.min(1000 / im.width, 1700 / im.height);
    xm.filter = 'blur(8px)';
    xm.drawImage(im, (W / 4 - im.width * phu) / 2, (H / 4 - im.height * phu) / 2, im.width * phu, im.height * phu);
    xn.imageSmoothingQuality = 'high';
    xn.drawImage(mo_, 0, 0, W, H);
    xn.drawImage(im, (W - im.width * vua) / 2, (H - im.height * vua) / 2, im.width * vua, im.height * vua);
    im.close();
    for (let f = 0; f < khung; f++) {
      if (hong) throw hong;
      const t = f / fps, sang = Math.max(0, Math.min(1, t / .3, (giay - t) / .3)), n = i * khung + f;
      x.globalAlpha = 1; x.drawImage(nen, 0, 0);
      if (sang < 1) { x.globalAlpha = 1 - sang; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
      const vf = new VideoFrame(c, { timestamp: Math.round(n * 1e6 / fps), duration: Math.round(1e6 / fps) });
      ve.encode(vf, { keyFrame: n % (fps * 2) === 0 }); vf.close();
      while (ve.encodeQueueSize > 8) await nhuong();
      if (f % 6 === 0) await nhuong();
    }
    inRa(`  Video: xong ảnh ${i + 1}/${anh.length}`);
  }
  await ve.flush(); ve.close();
  if (hong) throw hong;
  dayTieng(Infinity);
  mux.finalize();
  return new Blob([dich.buffer], { type: 'video/mp4' });
}
