# Script phụ "App Van ban dang nhap" (đăng nhập bằng Google cho App Văn bản)

H duyệt 15:50 21/12/2026 (vòng 4 KK37): nút Đăng nhập bằng Google, không bắt H vào Google Cloud.

Dự án Apps Script RIÊNG dưới takikj02, chạy dưới quyền người bấm (USER_ACCESSING, ANYONE), chỉ xin `userinfo.email`.
Đọc Gmail người bấm, ký vé HMAC-SHA256 bằng KHOA_DN, đưa về App Văn bản `?gdn=<vé>`; App Văn bản kiểm vé (`dnGoogle_` trong app-thong-bao/script/Code.js).

## Việc của robot (luồng GitHub)
1. Tạo dự án script mới "App Van ban dang nhap" (takikj02), ghi scriptId vào `app-thong-bao/dang-nhap/.clasp.json`.
2. Khoá KHOA_DN (64 ký tự hex): robot tạo lần đầu, chỉ lưu trong dự án script phụ của takikj02 (không có GitHub secret vì máy chủ mây chặn API secrets); mỗi lần chạy robot clasp pull lấy lại khoá cũ. Khoá không vào kho, không in ra nhật ký.
3. Khi đẩy mã, tạo tệp `khoa-dn.js` (không commit), dùng khoá ở bước 2:
   - `app-thong-bao/dang-nhap/khoa-dn.js`: `var KHOA_DN='<khoá>'; var DN_CHO_PHEP=['<mã link thử App Văn bản>','<mã link chính nếu có>'];`
   - `app-thong-bao/script/khoa-dn.js`: `var KHOA_DN='<khoá>'; var DN_URL='https://script.google.com/macros/s/<mã link script đăng nhập>/exec';`
4. Triển khai script đăng nhập một link cố định (web app), rồi đẩy App Văn bản như cũ (link thử giữ mã AKfycbzlQHKud0Xyh8qLfThWNCCPUyKOBzX1GeT_XhPxQ86QoL0XkRiun5tnLGYSLRE3_r9X).
Thiếu khoa-dn.js thì App Văn bản chỉ ẩn nút Google, mọi việc khác chạy bình thường.

Đã làm 21/12/2026 (KK04): Script ID 1FFKHUxipU-9EWFlxv67beCiFWJVsjjKRyK4rWO-J5zTNz7Vu1KyPQsCp, link cố định AKfycbz4TvqECSH0dIgJuS65fEfRkXoyz-kNW_ANDee8LfH-HjjEfdydI8RnOWHHljA0nVuT; App Văn bản link thử bản @7. Từ nay chạy robot day-ma-app-thong-bao.yml như cũ, script phụ tự cập nhật.
