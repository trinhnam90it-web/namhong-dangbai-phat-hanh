# Nam Hồng Đăng Bài – bản online

Mở bằng Chrome / Edge trên máy tính: https://trinhnam90it-web.github.io/namhong-dangbai-phat-hanh/online/

Chuyển nguyên các thẻ, nút và quy tắc đăng của bản cài máy 2.2.1 sang trang web. Trình duyệt gọi thẳng Facebook,
không qua máy chủ hay dịch vụ trung gian. Mã Facebook, cài đặt, nhật ký, Hội nhóm chỉ nằm trong trình duyệt của từng máy.
**Không đưa `config.json`, mã `EAA…`, App Secret lên kho này (kho công khai).**

## Sửa và ra bản mới
1. Sửa file trong `nguon/` (`2_loi.js`: đăng bài · `3_video.js`: làm video · `5_`, `6_`: Hội nhóm · `7_ung_dung.js`: các thẻ).
2. Tăng `BAN_ONLINE` trong `nguon/1_kho.js`, ghi thêm vào lịch sử bên dưới.
3. Chạy `python3 online/nguon/dong_goi.py` → ra `index.html` + `phien-ban.json`.
4. Đẩy lên `main`, và chép 2 file đó vào `online/` của nhánh `gh-pages` (đang là trang web).

Chú ý: workflow `dang-huong-dan.yml` ở kho phần mềm ghi đè cả nhánh `gh-pages` mỗi khi sửa cẩm nang.
Sau khi nó chạy phải đưa lại thư mục `online/`, hoặc sửa workflow cho giữ thư mục này.

## Lịch sử
- **Bản online 1 (25/12/2026)** – chuyển từ bản cài máy 2.2.1.
