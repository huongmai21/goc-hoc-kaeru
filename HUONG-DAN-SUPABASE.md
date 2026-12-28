# Cài đăng nhập, đồng bộ và trợ lý AI

Phần A bắt buộc nếu muốn đăng nhập. Phần B đưa trang lên mạng. Phần C chỉ cần khi muốn dùng AI.
Tên nút trong Supabase và Google có thể thay đổi theo thời gian.

## A. Đăng nhập và đồng bộ

1. Tạo tài khoản và một dự án mới ở https://supabase.com. Chọn gói Free. Lưu mật khẩu database ở chỗ an toàn, trang này không cần tới nó.
2. Mở **SQL Editor**, dán toàn bộ nội dung file `supabase/schema.sql` rồi bấm **Run**.
3. Mở **Settings > API Keys** (hoặc nút **Connect**), chép Project URL và publishable key (bắt đầu bằng `sb_publishable_`).
4. Điền vào `config.js`:

   ```js
   window.KAERU = {
     url: 'https://ma-du-an.supabase.co',
     key: 'sb_publishable_...',
     ai: true
   };
   ```

Hai giá trị này được phép công khai: mỗi người chỉ đọc được dữ liệu của mình nhờ quy tắc trong `schema.sql`.
**Không bao giờ** đưa secret key (`sb_secret_...`), `service_role` hay Gemini API key vào `config.js` hoặc GitHub.

## B. Đưa lên GitHub Pages

1. Commit và push các file mới.

   ```powershell
   git add .
   git commit -m "Thêm đăng nhập, đồng bộ Supabase và trợ lý Gemini"
   git push
   ```

2. Trên GitHub, vào **Settings > Pages**, chọn nhánh `main`, thư mục `/ (root)`. Với tài khoản GitHub miễn phí, repository phải là Public.
3. Trong Supabase, mở **Authentication > URL Configuration**:
   - Site URL: `https://TEN-GITHUB.github.io/goc-hoc-kaeru/`
   - Redirect URLs: thêm `https://TEN-GITHUB.github.io/goc-hoc-kaeru/**`
4. Mở trang đã đăng, bấm **Đăng nhập > Tạo tài khoản mới**, rồi bấm link xác nhận trong email.
5. Đăng nhập. Nếu trình duyệt đang có dữ liệu cũ, trang sẽ hỏi có đưa lên tài khoản không. Để nạp kế hoạch có sẵn, vào **Môn học > Nhập từ file** và chọn `ke-hoach-2027.json`.
6. Nếu chỉ mình bạn dùng, hãy tìm mục cho phép người mới đăng ký trong phần Authentication của Supabase và tắt đi.

## C. Trợ lý AI bằng Gemini

> Ở gói miễn phí, Google có thể dùng nội dung bạn gửi để cải thiện sản phẩm và có người xem lại. Đừng nhập thông tin riêng tư hay dữ liệu công ty. Người dùng API phải từ 18 tuổi.

1. Tạo API key ở https://aistudio.google.com. Không bật thanh toán nếu muốn giữ gói miễn phí.
2. Trong Supabase, mở **Edge Functions > Deploy a new function > Via Editor**. Đặt tên đúng là `kaeru-ai`, thay toàn bộ mã bằng nội dung file `supabase/functions/kaeru-ai/index.ts`, rồi bấm **Deploy function**.
3. Mở trang **Secrets** của Edge Functions và thêm:

   | Tên | Giá trị |
   | --- | --- |
   | `GEMINI_API_KEY` | key vừa tạo |
   | `ALLOWED_EMAILS` | email bạn dùng để đăng nhập, nhiều email cách nhau bằng dấu phẩy |
   | `GEMINI_MODEL` | không bắt buộc, mặc định `gemini-3.8-flash` |
   | `GEMINI_FALLBACK` | không bắt buộc, model dự phòng khi quá tải, mặc định `gemini-3.6-flash` |

4. Tải lại trang, vào **Trợ lý AI** và bấm **Mình hiểu, bật trợ lý**.

Chỉ email trong `ALLOWED_EMAILS` gọi được AI, nên người khác không dùng hết lượt miễn phí của bạn.

## Khi gặp trục trặc

| Hiện tượng | Cách xử lý |
| --- | --- |
| "hãy chạy file supabase/schema.sql" | Làm lại bước A2 |
| Không nhận được email | Xem hộp thư rác. Email có sẵn của Supabase chỉ gửi khoảng 2 thư mỗi giờ |
| Link trong email mở ra trang khác | Kiểm tra lại bước B3 |
| Bấm link xác nhận nhưng chưa đăng nhập | Quay lại trang và đăng nhập bằng mật khẩu |
| Không kết nối được sau một thời gian không dùng | Dự án miễn phí tạm dừng sau khoảng một tuần ít hoạt động. Vào Supabase để bật lại |
| Chưa gọi được máy chủ AI | Kiểm tra tên function là `kaeru-ai` và xem **Logs** của nó |
| Gemini đang quá tải | Lỗi tạm thời phía Google. Chờ ít phút rồi bấm **Hỏi lại** |
| Đã chạm giới hạn dùng AI | Chờ rồi thử lại. Xem hạn mức tại https://aistudio.google.com/rate-limit |

## Cách đồng bộ hoạt động

- Thay đổi lưu ngay trên máy rồi gửi lên. Mất mạng vẫn sửa được, có mạng lại thì tự gửi.
- Nếu hai thiết bị cùng sửa một mục, bản gửi lên sau được giữ.
- Đăng xuất sẽ xoá bản lưu của tài khoản đó trên máy.
- Bản trên claude.ai lưu riêng, không đồng bộ với Supabase. Muốn chuyển dữ liệu, dùng nút sao lưu và nhập file trong Môn học.
