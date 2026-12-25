/* Mọi chữ bôi đen, sao chép được nhờ user-select:text trong CSS (kể cả chữ trên nút và thẻ).
   Phần này giữ cho việc bôi đen không bị tính là bấm nút, đổi thẻ, tick ô. Dùng chung cho trang chính và 2 công cụ. */
(() => {
  let bam = null;
  const vung = () => { const s = getSelection(); return [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset]; };
  addEventListener('pointerdown', e => { bam = e.button ? null : { x: e.clientX, y: e.clientY, cu: vung() }; }, true);
  addEventListener('click', e => {
    const b = bam;
    bam = null;
    if (!b || !e.isTrusted || !e.detail || Math.hypot(e.clientX - b.x, e.clientY - b.y) < 6 || e.target.matches?.('input,textarea,select,canvas')) return;
    const moi = vung();
    if (moi.every((v, i) => v === b.cu[i]) || String(getSelection()).trim().length < 2) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  addEventListener('keydown', e => {                     // ô chọn sổ xuống không bôi đen được: bấm vào ô rồi Ctrl+C
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && e.target.matches?.('select') && e.target.selectedOptions[0])
      navigator.clipboard?.writeText(e.target.selectedOptions[0].textContent.trim()).catch(() => {});
  });
})();
