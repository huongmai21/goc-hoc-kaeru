# Góc học Kaeru

Trang web quản lý nhiều môn học và mục tiêu: lộ trình, buổi học, công việc, lịch, ghi chú, tài liệu, thói quen, tiến độ, trợ lý và portfolio. Tất cả nằm trong một file `index.html`.

## Chạy trên máy

Mở `index.html` bằng trình duyệt. Không cần cài đặt gì.

## Đưa lên GitHub Pages

Vào Settings > Pages của repository, chọn nhánh `main` và thư mục `/ (root)`.

## Dữ liệu

- Khi mở từ file hoặc GitHub Pages: dữ liệu nằm trong trình duyệt (localStorage), không đồng bộ giữa các thiết bị và không nằm trong repository.
- Khi mở bản trên claude.ai: dữ liệu lưu riêng theo tài khoản.
- Vào Môn học để lưu bản sao lưu hoặc nhập lại từ file `.json`. Các file `ke-hoach-*.json` và `kaeru-sao-luu*.json` chứa thông tin cá nhân nên đã được bỏ qua trong `.gitignore`.

## Trợ lý

- Nhắc chậm tiến độ và xếp lại lịch chạy được ở mọi nơi, chỉ khi trang đang mở.
- Trò chuyện với AI chỉ chạy ở bản claude.ai, dùng Claude trong tài khoản của người xem. Bản GitHub Pages có nút chép tóm tắt để dán vào ứng dụng AI khác.
