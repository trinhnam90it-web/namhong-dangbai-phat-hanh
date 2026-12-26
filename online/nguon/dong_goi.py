"""Ghép các file trong nguon/ thành trang web: index.html, chen-logo.html, lam-video.html, dang-nhom.html, phien-ban.json và ma-nguon.zip.

python3 dong_goi.py        -> ra ../ (bản đang dùng)
python3 dong_goi.py demo   -> ra ../../online-demo/ (bản xem thử: kho dữ liệu riêng, không đăng thật)
"""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

d = Path(__file__).resolve().parent
demo = sys.argv[1:] == ["demo"]
ra = d.parent.parent / "online-demo" if demo else d.parent
ra.mkdir(exist_ok=True)
doc = lambda ten: (d / ten).read_text(encoding="utf-8")  # noqa: E731


def dien(trang, *cap):
    for cho, chu in cap:
        assert trang.count(cho) == 1 and (cho == "/*CSS*/" or cho == "/*CONFIG*/" or "</script" not in chu), cho
        trang = trang.replace(cho, chu)
    return trang


js = "\n".join(p.read_text(encoding="utf-8") for p in sorted(d.glob("[0-9]_*.js")))
if demo:
    assert js.count("LA_DEMO = false;") == 1
    js = js.replace("LA_DEMO = false;", "LA_DEMO = true;")
    ma = hashlib.sha256("".join([js, doc("khung.html"), doc("giao-dien.css"), doc("cong-cu/chen-logo.html"), doc("cong-cu/lam-video.html"), doc("cong-cu/dang-nhom.html")]).encode()).hexdigest()[:8]
    assert js.count("MA_DUNG = '';") == 1
    js = js.replace("MA_DUNG = '';", f"MA_DUNG = '{ma}';")
ban = re.search(r"PHIEN_BAN = '(\d+\.\d+\.\d+)'", js)[1]
boi_den = ("/*BOIDEN*/", doc("boi-den.js"))
trang = dien(doc("khung.html"), ("/*CSS*/", doc("giao-dien.css")), ("/*CONFIG*/", doc("config.mau.json")), boi_den, ("/*JS*/", js))
if demo:
    trang = trang.replace("<title>Nam Hồng Đăng Bài</title>", "<title>DEMO – Nam Hồng Đăng Bài</title>")
(ra / "index.html").write_text(trang, encoding="utf-8")
ma_trang = hashlib.sha256(doc("cong-cu/dang-nhom.html").encode()).hexdigest()[:8]   # trang của via tự nhận ra có bản mới
for ten in ("chen-logo.html", "lam-video.html", "dang-nhom.html"):
    (ra / ten).write_text(dien(doc("cong-cu/" + ten), boi_den, *([("/*MA_TRANG*/", ma_trang)] if ten == "dang-nhom.html" else [])), encoding="utf-8")
# ban_online: chỉ để trang bản cũ (“bản online 3” trở về trước) còn mở trên máy nhận ra có bản mới
(ra / "phien-ban.json").write_text(json.dumps({"phien_ban": ban, "ban_online": int("".join(ban.split(".")[1:])), "ma_trang_via": ma_trang, **({"ma": ma} if demo else {})}) + "\n", encoding="utf-8")
# ma-nguon.zip: đủ để dựng lại phần mềm ở nơi khác; nút "Backup toàn bộ" chép file này vào Google Drive
with zipfile.ZipFile(ra / "ma-nguon.zip", "w", zipfile.ZIP_DEFLATED) as z:
    ds = [(p, "online/" + p.relative_to(d.parent).as_posix()) for p in [d.parent / "README.md", *sorted(d.rglob("*"))] if p.is_file() and "__pycache__" not in p.parts]
    for p, ten in ds + [(ra / t, f"{ra.name}/{t}") for t in ("index.html", "chen-logo.html", "lam-video.html", "dang-nhom.html", "phien-ban.json")]:
        z.writestr(zipfile.ZipInfo(ten, (2026, 1, 1, 0, 0, 0)), p.read_bytes(), zipfile.ZIP_DEFLATED)   # ngày cố định: mã không đổi thì file không đổi
print(ra, "index.html", len(trang) // 1024, "KB · phiên bản", ban, "demo" if demo else "")
