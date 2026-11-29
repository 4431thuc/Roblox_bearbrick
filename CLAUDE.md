# CLAUDE.md

Game web 3D Bearbrick (Three.js r160, Tailwind CDN), giao diện tiếng Việt, chạy trên PC và điện thoại. Không có build: mở `index.html` là chạy; deploy GitHub Pages từ nhánh `main`.

## Đọc gì trước
- `treemap.md`: bản đồ file, biến toàn cục, luồng chạy, checklist mở rộng. **Đọc nó trước rồi chỉ mở đúng file cần sửa.**
- `rulegame.md`: luật chơi từng chế độ. `version.md`: nhật ký thay đổi. `README.md`: cho người chơi.

## Quy tắc khi sửa code
- Logic nằm trong `js/` (script thường, không `import/export`, chung global scope, chạy theo thứ tự thẻ `<script defer>` trong `index.html`). `index.html` chỉ giữ HTML, CSS, markup HUD/sảnh và danh sách script.
- Lệnh chạy ngay lúc nạp file chỉ được dùng thứ khai báo ở file đứng trước. Code trong hàm thì không bị giới hạn.
- Thêm file mới: thêm thẻ script đúng vị trí. Khi deploy: đổi `?v=` ở mọi thẻ script để điện thoại không dùng file cũ.
- Mỗi file bắt đầu `'use strict';` + một dòng mô tả. Chữ hiển thị cho người chơi luôn có 2 bản Tiếng Việt / English: `L(vi, en)` trong JS, `i18nData` cho dữ liệu, `I18N_DOM` cho chữ tĩnh HTML (mục 3b `treemap.md`).
- Bố cục phải dùng được trên điện thoại dọc (~390px): kiểm tra HUD không che vùng chơi.
- Thay đổi tính năng: cập nhật `version.md` (mục theo ngày), và `README.md` / `rulegame.md` / `treemap.md` nếu đổi cấu trúc hoặc luật chơi.
- Kiểm tra trước khi commit: `for f in $(find js -name '*.js'); do node --check "$f"; done` và `git diff --check`.
- Đổi chữ hiển thị: chạy `node tools/smoke-office.js --rounds 2 --lang <thư mục>` để tìm chữ tiếng Việt còn sót khi ở English.
- Sửa chế độ Cờ công sở (`js/modes/office/`, xem mục 4b trong `treemap.md`): chạy thêm `node tools/smoke-office.js --rounds 6` (cần Chrome/Edge + mạng), chụp `--combat-shot` khi đổi hình ảnh.
