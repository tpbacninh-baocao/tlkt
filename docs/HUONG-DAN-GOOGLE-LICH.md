# Nhắc trên điện thoại và qua email bằng Google Lịch

App TLKT chạy trên thiết bị của bạn và không có máy chủ riêng, nên khi đóng app thì không tự báo được. Để điện thoại (iPhone, Android) **tự báo** và **tự gửi email** nhắc việc, app đưa các nhắc quan trọng 14 ngày tới vào **Google Lịch của chính bạn**:

- Tạo lịch riêng **“TLKT – Nhắc việc”**.
- Mỗi nhắc là một sự kiện đúng giờ (ví dụ 16:00 nhắc nhật ký iTNK; 11:00 hôm sau báo thức hạn 12:00; hôm công bố nhắc nhập TMS/TTR/iTNK), kèm **thông báo trên điện thoại** và **email** về Gmail bạn đăng nhập.
- Nhắc nào đã xong thì tự biến khỏi lịch ở lần đồng bộ sau; đồng bộ nhiều lần không bị nhân đôi.
- Chỉ gửi tiêu đề nhắc lên Google của bạn (tiêu đề đã ẩn danh nếu bạn bật **Cài đặt → Bảo mật → Ẩn danh**). Dữ liệu cuộc kiểm tra vẫn nằm trên thiết bị.

## Thiết lập một lần (khoảng 10 phút)
1. Vào **console.cloud.google.com**, đăng nhập đúng tài khoản Google muốn nhận nhắc → tạo **dự án mới** (ví dụ “TLKT”).
2. **APIs & Services → Library** → tìm **Google Calendar API** → **Enable**.
3. **APIs & Services → OAuth consent screen** → **External** → điền tên ứng dụng (TLKT) và email → ở **Test users** thêm **chính email của bạn** → Lưu. Để chế độ **Testing**.
4. **Credentials → Create credentials → OAuth client ID → Web application**. Ở **Authorized JavaScript origins** thêm địa chỉ chạy app, không có dấu `/` ở cuối, ví dụ `https://tpbacninh-baocao.github.io` → Create.
5. Sao chép **Client ID** (dạng `….apps.googleusercontent.com`) → trong app: **Cài đặt → Nhắc việc → Nhắc trên điện thoại và qua email** → dán vào ô → **Đồng bộ nhắc lên Google Lịch**. Lần đầu Google hỏi quyền; vì app đang ở chế độ thử nên có cảnh báo “chưa được xác minh”: chọn **Advanced → Go to TLKT**.
6. Trên điện thoại cài **Google Lịch**, đăng nhập cùng tài khoản, bảo đảm lịch “TLKT – Nhắc việc” được bật và cho phép thông báo. (iPhone: có thể thêm tài khoản Google vào ứng dụng Lịch của iPhone thay cho Google Lịch.)

## Dùng hằng ngày
- Mỗi ngày mở app, nếu có dải vàng “Chưa đồng bộ nhắc lên Google Lịch hôm nay” thì bấm **Đồng bộ ngay**. Sau khi **công bố**, **kết thúc kiểm tra**, **ban hành** nên đồng bộ lại để lịch có nhắc mới.
- Ở chế độ Testing, Google có thể bắt đăng nhập lại sau 7 ngày: bấm Đồng bộ và cho phép lại.
- Không muốn dùng Google: vẫn có **Tải lịch .ics** (Cài đặt → Nhắc việc) và nút **Thêm Google Lịch** ở từng việc.

## Giới hạn cần biết
- Việc đồng bộ cần bạn mở app và bấm đồng bộ (trình duyệt không cho web tự chạy ngầm). Giữa hai lần đồng bộ, lịch giữ nguyên các nhắc đã đưa lên; nhắc phát sinh sau đó chỉ có khi mở app (thẻ nhắc trong app).
- Chưa kiểm tra được với tài khoản Google thật trong môi trường phát triển: phần đồng bộ đã được kiểm thử bằng một lịch Google giả; bạn nên thử lần đầu và báo kết quả.
