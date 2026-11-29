# Đối chiếu app với Quy trình kiểm tra thuế (QĐ 1161/QĐ-CT ngày 14/8/2026)

Đối chiếu từng quy định về **thời hạn và tình huống** của kiểm tra tại trụ sở người nộp thuế (Điều 16, 17, 18, 27, 32, 33, 34, 35 và Điều 2 khoản 2) với `rules/quy-tac-QTKT-1161.json` và cách app xử lý.
Văn bản đối chiếu: tệp Word người dùng cung cấp ngày 29/11/2026.

**Kết quả:** các thời hạn trong `rules/` **khớp** văn bản gốc. Đã bổ sung 4 điểm còn thiếu (mục C) và ghi chú quy định ngay cạnh từng mốc trong app. Các điểm do **đơn vị tự đặt** hoặc **văn bản không nêu rõ** nằm ở mục B, cần bạn xác nhận.

## A. Thời hạn trong văn bản và cách app tính
| Điều khoản | Nội dung | Thời hạn | Bước trong app | Khớp |
|---|---|---|---|---|
| Đ16.2 | Gửi QĐ kiểm tra cho người nộp thuế | ≤ 3 ngày làm việc kể từ ngày ban hành | Q1 | ✔ |
| Đ16.3 | Phân công thành viên đoàn | Trước khi công bố | Q3 | ✔ |
| Đ17.1 | Công bố QĐ kiểm tra | ≤ 10 ngày làm việc kể từ ngày ban hành (trừ bãi bỏ/hoãn) | Q5 | ✔ |
| Đ16.4.b | Hoãn trước khi công bố | Hạn công bố = ngày hết hoãn | Sự kiện Hoãn | ✔ |
| Đ17.2.b | Thời hạn kiểm tra | ≤ 20 ngày kể từ ngày công bố; có giao dịch liên kết ≤ 40; gia hạn 1 lần ≤ 20 (≤ 40); không tính thời gian tạm dừng | T1 (E) | ✔ (xem B1) |
| Đ17.2.b | Trao đổi thông tin với cơ quan thuế nước ngoài | Kéo dài, ≤ 02 năm | Sự kiện mới “Kéo dài (thông tin nước ngoài)” | ✔ bổ sung |
| Đ27 | Hộ, cá nhân kinh doanh | ≤ 20 ngày; gia hạn 1 lần ≤ 20 ngày (không có mức 40) | Form Công bố → Đối tượng | ✔ bổ sung |
| Đ17.2.d | Cung cấp tài liệu | 06 giờ làm việc | Tài liệu & vướng mắc | ✔ |
| Đ17.2.đ | Vướng mắc xin ý kiến | 3 chặng, mỗi chặng 02 ngày làm việc | Tài liệu & vướng mắc | ✔ |
| Đ17.2.g | Đề nghị gia hạn | ≤ 3 ngày làm việc trước khi hết hạn kiểm tra; 1 lần | T3 + Sự kiện Gia hạn | ✔ |
| Đ17.3.c | Giải trình, hoàn thiện, ký biên bản | ≤ 5 ngày làm việc kể từ ngày kết thúc kiểm tra | B1 | ✔ |
| Đ17.3.đ | Không ký biên bản | Hết 5 ngày làm việc kể từ ngày công khai dự thảo → lập BB VPHC | B2 | ✔ (xem B2) |
| Đ17.3.e | Giải trình | Văn bản/gia hạn giải trình 5 ngày làm việc; trực tiếp 2 ngày làm việc (kể từ ngày lập biên bản) | B3a, B3b | ✔ |
| Đ17.4.a | Báo cáo kết quả + dự thảo QĐ/KL | ≤ 3 ngày làm việc kể từ ngày ký biên bản | B4 | ✔ |
| Đ17.4.c.1 | QĐ xử phạt, không giải trình | ≤ 7 ngày làm việc kể từ ngày ký biên bản | X (X1) | ✔ |
| Đ17.4.c.2 | QĐ xử phạt, có giải trình/xác minh | ≤ 1 tháng | X (X2) | ✔ |
| Đ17.4.c.3 | Tình tiết đặc biệt nghiêm trọng/phức tạp | ≤ 2 tháng | X (X3) | ✔ |
| Đ17.4.d | Không truy thu, không xử phạt → Kết luận | ≤ 7 ngày làm việc | X (X4) | ✔ |
| Đ17.4.g | Giao QĐ xử phạt | ≤ 3 ngày làm việc kể từ ngày ra QĐ | S1 | ✔ (xem B4) |
| Đ17.4.h | Dấu hiệu tội phạm | ≤ 5 ngày làm việc kể từ ngày phát hiện | S7 | ✔ |
| Đ17.7 | Theo dõi, đôn đốc nộp tiền | Không nêu số ngày | S4 | ✔ (xem B5) |
| Đ18.c | Kiểm tra lại | Thời hiệu 02 năm kể từ ngày ký KL/QĐ | Thời hiệu kiểm tra lại | ✔ |
| Đ34 | Báo cáo định kỳ | Chốt số liệu ngày 15 và cuối tháng; tháng trước 01 tháng sau; năm trước 05/01 | Việc thường xuyên | ✔ |
| Đ35.2.e | Bàn giao lưu trữ | ≤ 01 năm kể từ ngày ký QĐ xử phạt/KL | S6 | ✔ |
| Đ32.5.b.2 | Kiểm tra điện tử | Ngày bắt đầu = ngày ghi trên biên bản xác nhận 01/QTKT-MC | Form Công bố (tích “phương thức điện tử”) | ✔ bổ sung |
| Đ32.6 | Sự cố hạ tầng điện tử | Sau 06 giờ làm việc chưa khắc phục: chuyển phương thức, tạm dừng | Sự kiện Tạm dừng | ✔ (ghi chú) |
| Điều 2.2 | Chuyển tiếp | Trước 01/7/2026: QĐ 970; từ 01/7 đến 13/8/2026: Luật 108 + QĐ 1161 cho bước chưa làm; từ 14/8/2026: QĐ 1161 | Bộ quy tắc theo ngày QĐ | ✔ |

## B. Điểm do đơn vị tự đặt hoặc văn bản không nêu rõ (cần xác nhận)
1. **“20 ngày” là ngày lịch hay ngày làm việc?** Văn bản chỉ viết “20 (hai mươi) ngày”. App mặc định **ngày lịch**; đổi ở Cài đặt → Quy tắc thời hạn (bản đầy đủ) nếu đơn vị/TTR tính khác.
2. **B2 – lập biên bản VPHC vì không ký biên bản:** văn bản không nêu hạn lập riêng; app nhắc ngay sau khi hết 5 ngày làm việc ký biên bản.
3. **Nhật ký iTNK:** Đ17.5 chỉ yêu cầu ghi nhật ký điện tử; việc nhắc 16:00 và **chậm nhất 12:00 trưa ngày làm việc hôm sau** là quy định của đơn vị bạn.
4. **S1 – giao Kết luận:** Đ17.4.g chỉ quy định hạn 3 ngày làm việc với **quyết định xử phạt**. App dùng 3 ngày làm việc làm mục tiêu cho cả Kết luận.
5. **Hạn nộp tiền theo QĐ xử phạt:** QĐ 1161 không nêu; app mặc định 10 ngày kể từ ngày nhận QĐ – đối chiếu văn bản hiện hành.
6. **Nhập dữ liệu hệ thống (Đ5, Đ33):** chỉ yêu cầu “kịp thời, đầy đủ”; hạn 1 ngày làm việc (nhắc trong ngày) là quy định nội bộ.
7. **Q2, Q4, B5 (giám sát đoàn kiểm tra):** theo Quy chế giám sát (QĐ 1614/QĐ-TCT), **không thuộc QĐ 1161** – cần đối chiếu nếu đã có quy chế mới.
8. **P2–P4, S3, S5:** các hạn nội bộ do đơn vị đặt (QĐ 1161 không quy định số ngày).

## C. Đã bổ sung trong lần đối chiếu này
- **Ghi chú quy định cạnh từng mốc** (ví dụ “Lập biên bản kiểm tra – 5 ngày làm việc kể từ ngày kết thúc kiểm tra tại đơn vị · Đ17.3.c, g QĐ 1161”) ở Công bố, Tiến độ của cuộc, Hôm nay, Căn cứ; mỗi bước có “Chi tiết quy định” trích điều khoản.
- **Màn “Quy định & tình huống”** (`#tinh-huong`, từ Cài đặt → Sao lưu & dữ liệu hoặc menu ⋯ của cuộc): 39 tình huống – hoãn, bãi bỏ, không nhận QĐ, tạm dừng, gia hạn, kéo dài vì thông tin nước ngoài, điều chỉnh QĐ, yêu cầu tài liệu, tạm giữ, vướng mắc, kiểm tra điện tử, ký/không ký biên bản, giải trình, X1–X4, giao QĐ, tội phạm, nộp tiền, lưu trữ, kiểm tra lại, HKD, chuyển tiếp… kèm điều khoản và cách app xử lý.
- **Hộ, cá nhân kinh doanh:** chọn ở form Công bố → thời hạn 20 ngày, bỏ mức 40 ngày, gia hạn tối đa 20 ngày (Đ27).
- **Kiểm tra bằng phương thức điện tử:** tích ở form Công bố → ô ngày đổi thành “ngày ghi trên biên bản xác nhận 01/QTKT-MC” (Đ32.5.b.2).
- **Sự kiện mới “Kéo dài (thông tin nước ngoài)”:** hạn kết thúc đổi theo ngày nhập, chặn quá 02 năm kể từ ngày công bố (Đ17.2.b).

## D. Ngoài phạm vi app
Điều 7–8, 19–21, 29–31 (kiểm tra hồ sơ thuế tại trụ sở cơ quan thuế; kiểm tra cá nhân) và các điều lập kế hoạch (Điều 9–15, 22–25) chỉ được hỗ trợ ở mức nhắc hạn công khai kế hoạch (30 ngày) và báo cáo chuyên đề (15 ngày / 15 ngày làm việc) trong bản đầy đủ.
