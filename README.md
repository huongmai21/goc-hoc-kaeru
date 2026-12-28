# Góc học Kaeru

Trang web quản lý nhiều môn học và mục tiêu: lộ trình, buổi học, công việc, lịch, ghi chú, tài liệu, thói quen, tiến độ, trợ lý và portfolio.

## Chạy trên máy

Mở `index.html` bằng trình duyệt. Không cần cài đặt gì.

## Đăng nhập, đồng bộ, AI và đưa lên mạng

Làm theo [HUONG-DAN-SUPABASE.md](HUONG-DAN-SUPABASE.md). Khi `config.js` còn trống, trang vẫn chạy và chỉ lưu trong trình duyệt.

## Các file

| File | Việc |
| --- | --- |
| `index.html` | Toàn bộ giao diện và logic |
| `config.js` | Địa chỉ và publishable key của Supabase |
| `supabase/schema.sql` | Bảng dữ liệu và quy tắc ai đọc được gì |
| `supabase/functions/kaeru-ai/index.ts` | Máy chủ nhỏ gọi Gemini, giữ API key ngoài trang web |
| `vendor/supabase.js` | Thư viện supabase-js 2.121.0 (giấy phép MIT) |

## Dữ liệu

- Chưa đăng nhập: dữ liệu nằm trong trình duyệt (localStorage).
- Đã đăng nhập: dữ liệu nằm trong Supabase, có một bản lưu trên máy để dùng khi mất mạng.
- Bản trên claude.ai: lưu riêng theo tài khoản Claude, không đồng bộ với Supabase.
- Vào Môn học để lưu bản sao lưu hoặc nhập lại từ file `.json`. Các file `ke-hoach-*.json` và `kaeru-sao-luu*.json` chứa thông tin cá nhân nên đã được bỏ qua trong `.gitignore`.

## Trợ lý

- Nhắc chậm tiến độ và xếp lại lịch chạy được ở mọi nơi, chỉ khi trang đang mở.
- Trò chuyện với AI dùng Gemini ở bản tự đăng, dùng Claude ở bản claude.ai.
