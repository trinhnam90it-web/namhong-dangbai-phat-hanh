# Nam Hồng Đăng Bài

Mở bằng Chrome / Edge trên máy tính: https://trinhnam90it-web.github.io/namhong-dangbai-phat-hanh/online/

Chuyển nguyên các thẻ, nút và quy tắc đăng của bản cài máy 2.2.1 sang trang web. Trình duyệt gọi thẳng Facebook,
không qua máy chủ hay dịch vụ trung gian. Mã Facebook, cài đặt, nhật ký, Hội nhóm chỉ nằm trong trình duyệt của từng máy.
**Không đưa `config.json`, mã `EAA…`, App Secret lên kho này (kho công khai).**

## Sửa và ra bản mới
1. Sửa file trong `nguon/` (`2_loi.js`: đăng bài · `5_`, `6_`: Hội nhóm · `7_the_noi_dung.js` và `cong-cu/`: thẻ Nội dung · `8_ung_dung.js`: các thẻ · `boi-den.js`: bôi đen, sao chép chữ).
2. Làm demo thì **không** đổi số phiên bản. Khi anh Nam duyệt lên bản chính mới tăng số cuối của `PHIEN_BAN` trong `nguon/1_kho.js` (2.3.0 → 2.3.1 … 2.3.9 → 2.4.0) và ghi vào lịch sử bên dưới.
3. Chạy `python3 online/nguon/dong_goi.py` → ra `index.html`, `chen-logo.html`, `lam-video.html`, `phien-ban.json`, `ma-nguon.zip` (toàn bộ mã nguồn, nút Backup dùng).
   Bản xem thử: `python3 online/nguon/dong_goi.py demo` → ra `online-demo/` (kho dữ liệu riêng, chặn đăng thật; không đưa vào nhánh main). Lên bản chính xong thì xóa `online-demo/` khỏi gh-pages, để không lộn link (anh Nam yêu cầu 26/12/2026).
4. Đẩy lên `main`, và chép các file đó vào `online/` của nhánh `gh-pages` (đang là trang web).

Chú ý: workflow `dang-huong-dan.yml` ở kho phần mềm ghi đè cả nhánh `gh-pages` mỗi khi sửa cẩm nang.
Sau khi nó chạy phải đưa lại thư mục `online/`, hoặc sửa workflow cho giữ thư mục này.

## Lịch sử
Mỗi lần sửa: đưa lên demo trước, anh Nam duyệt mới lên bản chính (trừ khi anh bảo lên thẳng).
- **2.4.2 (26/12/2026)** – bỏ phần thừa (anh Nam duyệt): gói đăng nhóm cũ và ô Hội nhóm Facebook ở Cài đặt, nút ghi tay Đăng bài / Ghi tương tác, tải và nhập config.json / hoi_nhom.json, nút Làm mới / Xem / Sao chép bảng / Làm mẫu nón, lịch làm quen 7 ngày và Chấm điểm, Fanpage Bước 3 và Thư mục ảnh chung. Dữ liệu cũ giữ nguyên. Việc hôm nay của nhóm theo vòng đăng của via; phải có nhân viên mới đăng fanpage.
- **2.4.1 (26/12/2026)** – trang của via: nút Đăng bài via, Đăng video via (chép nội dung, mở trang cá nhân hoặc chỗ đăng Reels) (lên thẳng theo ý anh Nam).
- **2.4.0 (26/12/2026)** – Thư mục phần mềm chọn riêng ở Cài đặt (NamHong_DangNhom, NamHong_CaiDat), tách khỏi Thư mục gốc của ảnh; chưa chọn thì như cũ. Trang của via: báo rõ kết quả đã gửi, phần mềm đã nhận hay hai bên khác thư mục, tự tải bản mới; nội dung bài có Lưu, Sửa (lên thẳng theo ý anh Nam).
- **2.3.9 (26/12/2026)** – Đăng nhóm: via đã nối thư mục thì kết quả đăng tự về phần mềm (`ketqua_<mã>.json`), ẩn ô dán và nút Chép kết quả; sửa được số người hỏi trong Lịch sử đăng (lên thẳng theo ý anh Nam).
- **2.3.8 (26/12/2026)** – Đăng nhóm: danh sách nhóm của via khóa lại, bấm “Sửa nhóm” mới tick được, bấm “Lưu” mới cập nhật sang trang của via (lên thẳng theo ý anh Nam).
- **2.3.7 (26/12/2026)** – Đăng nhóm nằm trong từng thẻ nhóm, nhiều via cùng lo một thẻ, mỗi via cài đặt, nhóm riêng (nhóm via khác đã nhận thì ẩn) và một link cố định;
  nội dung bài dán ngay ở trang của via; kết quả tự chép về, xem từng nhóm rồi lưu. Có lịch sử đăng theo via. Nhóm đăng xong xuống cuối danh sách; nối thư mục một lần thì thêm, bớt nhóm trang via tự đổi theo.
- **2.3.6 (26/12/2026)** – Hội nhóm: bấm tên nhóm là mở Facebook (bỏ nút Mở nhóm); sắp lại nút thêm, sửa, xóa, chuyển thẻ nhóm; thẻ mới “3. Đăng nhóm” (`6_b_dang_nhom.js`, trang `dang-nhom.html`):
  soạn nội dung theo thẻ nhóm, chép link sang trình duyệt đã đăng nhập, mở từng nhóm theo lượt, dán kết quả về. Người dùng tự đăng. Mở lần đầu mỗi phiên bản: mời chép phần đã nhập ở demo, chỉ thêm phần còn thiếu.
- **2.3.5 (26/12/2026)** – Hội nhóm: thêm thẻ “2. Tìm nhóm FB” (`6_a_tim_nhom.js`, chuyển từ Công cụ Nam Hồng), tải lên / tải xuống Excel, CSV, tick nhiều nhóm để gắn thẻ;
  thẻ Nhóm quản lý theo thẻ nhóm, xóa thì nhóm sang ô “Đã xóa”; bỏ các nút lấy nhóm cũ trùng công dụng. Mở lần đầu tự nhận thẻ và nhóm đã chia ở demo trên cùng trình duyệt.
- **2.3.4 (25/12/2026)** – Làm video, mục Nhạc: chọn thư mục nhạc một lần mỗi máy, dùng chung cho mọi người; đọc cả thư mục con, nghe thử, chọn bài; chọn ngẫu nhiên mỗi video một bài khác nhau. Phần mềm chỉ đọc thư mục nhạc.
- **2.3.3 (25/12/2026)** – Trang chính bỏ tự ghép video từ ảnh (và 3 ô cài đặt của nó), chỉ đăng video có sẵn trong thư mục; ai chưa có video thì báo trước khi đăng.
- **2.3.2 (25/12/2026)** – Làm video: mỗi kinh doanh chọn một thư mục riêng, lấy ảnh và lưu video cùng chỗ đó (thư mục nằm trong AnhMoi_chenlogo cũng được); bỏ hộp chặn “Không dùng được”; hỏi trước khi đổi thư mục đăng bài.
- **2.3.1 (25/12/2026)** – Chèn logo bỏ ô “Lưu để đăng cho”, ảnh chỉ lưu vào một thư mục anh chọn; thư mục chưa mở được thì hỏi chọn lại trước khi xuất.
- **2.3.0 (25/12/2026)** – Cập nhật dữ liệu và Backup mỗi phần chọn một thư mục riêng, file lưu thẳng vào đó; số phiên bản chỉ tăng khi lên bản chính.
- **2.2.9 (25/12/2026)** – thẻ Hệ thống: Lưu dữ liệu lên Drive / Lấy dữ liệu mới từ Drive (một file mã hóa trong thư mục Hệ thống › Cập nhật dữ liệu);
  Backup toàn bộ (dữ liệu + code) theo ngày trong Hệ thống › Backup.
- **2.2.8 (25/12/2026, gộp vào 2.2.9)** – thẻ Hệ thống: tải sao lưu về (một file có mật khẩu, gồm mọi dữ liệu), tải sao lưu lên để khôi phục, quay lại được.
- **2.2.7 (25/12/2026)** – đổi mọi màu đỏ sang tông xanh của đầu trang (trừ báo lỗi và nút xóa). Lên bản chính, gồm cả 2.2.5 và 2.2.6.
- **2.2.6 (25/12/2026, gộp vào 2.2.7)** – phần đầu trang xanh rêu, thẻ đánh số, thẻ đang chọn màu chanh như Công cụ Nam Hồng;
  mọi thẻ chung một khung 1240px; cài đặt Chèn logo, Làm video dùng chung giữa các máy qua thư mục NamHong_CaiDat trong Thư mục gốc.
- **2.2.5 (25/12/2026, gộp vào 2.2.7)** – đối chiếu với Công cụ Nam Hồng 2.19: Làm video mỗi người một khung riêng, chạy song song;
  chọn từng ảnh theo thứ tự; tự ghi Nhật ký khi xuất ảnh, video.
- **2.2.4 (25/12/2026)** – hộp Nội dung chọn được nơi lấy ảnh, video cho lần đăng tới; ghi phiên bản cạnh tên phần mềm;
  mọi thẻ dùng chung một khung rộng;
  bỏ cách đánh số “bản online”, từ đây dùng một số phiên bản duy nhất.
- **Bản online 3 (25/12/2026)** – Chèn logo và Làm video bỏ số phiên bản riêng; Chèn logo lưu thêm vào thư mục tự chọn,
  Làm video mặc định lấy ảnh từ thư mục đó.
- **Bản online 2 (chỉ ra bản demo)** – thẻ Nội dung sau Trang chính, gồm Chèn logo (1.11) và
  Làm video (1.4) lấy từ Công cụ Nam Hồng 2.19: lấy ảnh gốc ở `AnhGoc`, lưu thẳng vào `AnhMoi_<Tên>`; mọi chữ bôi đen, sao chép được.
- **Bản online 1 (25/12/2026)** – chuyển từ bản cài máy 2.2.1.
