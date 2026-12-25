"""Ghép các file trong nguon/ thành ../index.html (1 file duy nhất) và ghi ../phien-ban.json."""
import json
import re
from pathlib import Path

d = Path(__file__).resolve().parent
doc = lambda ten: (d / ten).read_text(encoding="utf-8")  # noqa: E731
js = "\n".join(p.read_text(encoding="utf-8") for p in sorted(d.glob("[0-9]_*.js")))
m = re.search(r"PHIEN_BAN = '([\d.]+)', BAN_ONLINE = (\d+)", js)
muxer = "/* mp4-muxer 5.2.1 - MIT License - Copyright (c) 2023 Vanilagy - https://github.com/Vanilagy/mp4-muxer */\n" + doc("mp4-muxer.js")
trang = doc("khung.html")
for cho, chu in (("/*CSS*/", doc("giao-dien.css")), ("/*CONFIG*/", doc("config.mau.json")), ("/*MUXER*/", muxer), ("/*JS*/", js)):
    assert trang.count(cho) == 1 and (cho == "/*CSS*/" or cho == "/*CONFIG*/" or "</script" not in chu), cho
    trang = trang.replace(cho, chu)
(d.parent / "index.html").write_text(trang, encoding="utf-8")
(d.parent / "phien-ban.json").write_text(json.dumps({"phien_ban": m[1], "ban_online": int(m[2])}) + "\n", encoding="utf-8")
print("index.html", len(trang) // 1024, "KB · bản online", m[2])
