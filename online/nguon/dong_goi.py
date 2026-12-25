"""Ghép các file trong nguon/ thành trang web: index.html, chen-logo.html, lam-video.html và phien-ban.json.

python3 dong_goi.py        -> ra ../ (bản đang dùng)
python3 dong_goi.py demo   -> ra ../../online-demo/ (bản xem thử: kho dữ liệu riêng, không đăng thật)
"""
import json
import re
import sys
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
ban = re.search(r"PHIEN_BAN = '(\d+\.\d+\.\d+)'", js)[1]
muxer = "/* mp4-muxer 5.2.1 - MIT License - Copyright (c) 2023 Vanilagy - https://github.com/Vanilagy/mp4-muxer */\n" + doc("mp4-muxer.js")
boi_den = ("/*BOIDEN*/", doc("boi-den.js"))
trang = dien(doc("khung.html"), ("/*CSS*/", doc("giao-dien.css")), ("/*CONFIG*/", doc("config.mau.json")), ("/*MUXER*/", muxer), boi_den, ("/*JS*/", js))
if demo:
    trang = trang.replace("<title>Nam Hồng Đăng Bài</title>", "<title>DEMO – Nam Hồng Đăng Bài</title>")
(ra / "index.html").write_text(trang, encoding="utf-8")
for ten in ("chen-logo.html", "lam-video.html"):
    (ra / ten).write_text(dien(doc("cong-cu/" + ten), boi_den), encoding="utf-8")
# ban_online: chỉ để trang bản cũ (“bản online 3” trở về trước) còn mở trên máy nhận ra có bản mới
(ra / "phien-ban.json").write_text(json.dumps({"phien_ban": ban, "ban_online": int(ban.split(".")[2])}) + "\n", encoding="utf-8")
print(ra, "index.html", len(trang) // 1024, "KB · phiên bản", ban, "demo" if demo else "")
