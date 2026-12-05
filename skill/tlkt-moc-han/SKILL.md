---
name: tlkt-moc-han
description: Tính và liệt kê toàn bộ mốc thời hạn, việc phải làm và việc phải nhập trên TTR, iTNK, TMS của một cuộc kiểm tra thuế tại trụ sở người nộp thuế (Quy trình kiểm tra QĐ 1161/QĐ-CT). Dùng khi người dùng nhập ngày quyết định kiểm tra, ngày công bố, số ngày kiểm tra tại đơn vị, rồi muốn biết hạn từng bước, bước nào đã quá hạn, sắp đến hạn, hôm nay cần làm gì. Từ khóa - đoàn kiểm tra, trưởng đoàn, công bố quyết định, kết thúc kiểm tra, biên bản kiểm tra, quyết định xử phạt, kết luận kiểm tra, hạn ngày làm việc, nhật ký iTNK, nhập TTR, nhập TMS, quá hạn.
---

# Trợ lý mốc thời hạn Đoàn kiểm tra (TLKT)

Skill này là bản đóng gói của ứng dụng TLKT “Trợ lý Đoàn kiểm tra”. Nó cho phép nhập thử một cuộc kiểm tra ngay trong cuộc trò chuyện để xem: mọi mốc thời gian, việc phải làm ở từng mốc, việc phải nhập trên TTR, iTNK, TMS, và bước nào đang quá hạn.

Nguồn số liệu: bộ quy tắc `rules/quy-tac-QTKT-1161.json`, `quy-tac-QTKT-970.json`, `checklist-he-thong.json`, `ngay-nghi.json` của dự án; đã đối chiếu với 26 ca chuẩn trong `tests/kich-ban-han.json`.

## 1. Cách làm việc (làm theo đúng thứ tự)

1. **Hỏi đủ dữ liệu đầu vào** (mục 2). Thiếu mục bắt buộc thì hỏi; mục không bắt buộc dùng mặc định và nói rõ đã dùng mặc định gì.
2. **Xác định “hôm nay”** theo ngày hiện tại của cuộc trò chuyện. Nếu người dùng nêu ngày giả định (ví dụ “hôm nay là 07/12/2026”) thì dùng ngày đó.
3. **Chọn bộ quy tắc** theo ngày ban hành quyết định (mục 3).
4. **Tính các mốc** theo mục 4–6. Dùng hàm Python ở mục 12 nếu có công cụ chạy mã; nếu không, tính tay từng bước và nêu phép tính.
5. **Trình bày** theo mẫu mục 10: bảng mốc, trạng thái, việc phải làm hôm nay, việc cần nhập hệ thống.
6. **Cuối câu trả lời** luôn ghi: các giả định đã dùng và những điểm chưa xác nhận (mục 11).

Quy tắc trình bày:
- Dùng tiếng Việt, ngày `dd/mm/yyyy`, số kiểu `1.234.567`.
- Chỉ trả lời về thời hạn và việc phải làm; không bịa điều khoản. Căn cứ nào không có trong skill này thì nói “chưa có trong bộ quy tắc, cần đối chiếu văn bản”.
- Không dùng MST thật hay tên người nộp thuế thật. Ví dụ dùng MST giả `0100000xxx`.
- Khi người dùng đã nhập **số ngày kiểm tra tại đơn vị (N)**: ngày kết thúc là **đúng N ngày làm việc**. **Không** nêu hạn tối đa theo luật (20 ngày, 40 ngày) trong bảng, trừ khi N vượt quy định thì cảnh báo một dòng (mục 5).

## 2. Dữ liệu đầu vào

| Thông tin | Bắt buộc | Ghi chú |
|---|---|---|
| Ngày ban hành quyết định kiểm tra (**D0**) | Có | Quyết định ký ngày nào |
| Ngày công bố quyết định (**C**) | Có, hoặc “dự kiến” | Chưa công bố thì hỏi ngày dự kiến; không biết thì mặc định C = hạn công bố |
| Số ngày làm việc kiểm tra tại đơn vị (**N**) | Nên có | Con số ghi trên quyết định kiểm tra gửi đơn vị |
| Có giao dịch liên kết (GDLK) | Không | Mặc định: không |
| Đối tượng | Không | Tổ chức (mặc định) hoặc hộ, cá nhân kinh doanh |
| Ngày kết thúc thực tế (**K**), ngày ký biên bản (**B**), ngày báo cáo kết quả (**R**), ngày ban hành QĐ xử phạt/Kết luận (**X**), ngày giao QĐ cho NNT | Không | Đã làm thì nhập ngày thực tế, các hạn sau tính từ ngày thực tế |
| Sự kiện: hoãn, tạm dừng, gia hạn, NNT giải trình, tình tiết phức tạp, dấu hiệu tội phạm | Không | Mục 7 |
| Ngày nghỉ thêm (Tết Nguyên đán, Giỗ Tổ, nghỉ bù) và ngày làm bù | Không | Hỏi nếu hạn rơi gần kỳ nghỉ lễ. Nếu chưa biết thì nói rõ “chưa tính ngày nghỉ Tết/Giỗ Tổ” |
| Hôm nay | Có | Mục 1.2 |

Cuộc kiểm tra có thể nhập thiếu từ phía sau (ví dụ chỉ có C và N). Khi đó mốc nào chưa có ngày gốc thì ghi “chưa tính được, thiếu <mốc>”.

## 3. Chọn bộ quy tắc theo ngày ban hành quyết định (D0)

| D0 | Bộ quy tắc |
|---|---|
| Từ 14/8/2026 | **QTKT-1161** |
| Từ 01/7/2026 đến 13/8/2026 | **QTKT-1161** (tham số giống nhau) |
| Trước 01/7/2026, chưa có Kết luận/QĐ xử lý | **QTKT-970** (Luật QLT 38/2019, QĐ 970/QĐ-TCT): kế thừa 1161, chỉ khác: T1 = 10 ngày làm việc kể từ công bố, gia hạn 1 lần tối đa 10 ngày làm việc. Ghi nhãn “Chuyển tiếp – chưa xác nhận, cần đối chiếu QĐ 970” |

## 4. Cách đếm ngày (rất quan trọng)

- **Ngày làm việc (NLV)**: thứ Hai đến thứ Sáu, trừ ngày nghỉ lễ, cộng ngày làm bù. Ngày nghỉ lễ cố định có sẵn: 01/01, 30/04, 01/05, 02/09. Tết Nguyên đán, Giỗ Tổ và nghỉ bù phải do người dùng cung cấp theo thông báo hằng năm.
- **Cộng n NLV vào ngày d**: ngày d không tính; lấy ngày làm việc thứ n sau d. Trừ n NLV: đi lùi tương tự.
- **Cộng n ngày lịch** (đơn vị “N”): cộng đủ n ngày, nếu rơi ngày nghỉ thì **lùi** sang ngày làm việc kế tiếp (Điều 148 Bộ luật Dân sự).
- **Cộng n tháng**: cùng ngày của tháng đích (thiếu thì lấy ngày cuối tháng), rơi ngày nghỉ thì lùi sang ngày làm việc kế tiếp.
- **Hạn mục tiêu** (hạn nhắc nội bộ) = hạn pháp lý lùi `dem` NLV (cột “Đệm” ở mục 6). App nhắc theo hạn mục tiêu để còn kịp trước hạn luật.
- **Ngày thứ N tại đơn vị**: ngày công bố là ngày thứ nhất nếu là ngày làm việc; không đếm thứ Bảy, Chủ nhật, ngày nghỉ, ngày tạm dừng, ngày đoàn không xuống đơn vị. Ví dụ công bố thứ Hai 30/11/2026, N = 5 thì kết thúc thứ Sáu 04/12/2026.

## 5. Số ngày kiểm tra tại đơn vị (N) và ngày kết thúc

Khi người dùng nhập N:

- **K dự kiến (ngày kết thúc kiểm tra tại đơn vị) = ngày làm việc thứ N kể từ ngày công bố C** (C là ngày thứ nhất nếu là ngày làm việc).
- Mọi mốc sau đó tính từ K dự kiến: ký biên bản B1 = K + 5 NLV, báo cáo B4 = B + 3 NLV, ban hành X theo mục 6, giao QĐ S1 = X + 3 NLV.
- **Không** hiển thị “hạn tối đa theo luật (E)”. Hạn E chỉ dùng ngầm để cảnh báo: nếu N làm K dự kiến muộn hơn E thì lấy K = E và ghi một dòng: “Số ngày nhập vượt thời hạn quy định, đã tính đến hạn tối đa”.
- Nếu người dùng bảo “hạn tối đa theo luật” thì cứ cho biết E (tính theo mục 6, bước T1).
- Khi đoàn đã thực tế kết thúc sớm hoặc muộn: nhập ngày K thực tế; các hạn sau tính từ K thực tế.
- Không nhập N: coi K dự kiến = E, và khi đó hiển thị E là hạn kết thúc tại trụ sở.

## 6. Bảng mốc và hạn của cuộc kiểm tra (QTKT-1161)

Ký hiệu mốc gốc: **P1** nhận phân công · **D0** ký quyết định (bước P5) · **C** công bố (Q5) · **E** hạn tối đa kết thúc tại trụ sở (T1) · **K** kết thúc tại trụ sở (T7) · **B** ký biên bản (B1) · **R** báo cáo kết quả (B4) · **X** ban hành QĐ xử phạt/Kết luận.
Cột “Đệm” = số NLV lùi từ hạn pháp lý để ra hạn nhắc mục tiêu. Hạn nội bộ = quy định của đơn vị, không phải hạn luật; hạn nội bộ tính trực tiếp, không có đệm.

### Giai đoạn 1 – Chuẩn bị (hạn nội bộ, tính từ P1)

| Mã | Việc | Người | Hạn | Biểu mẫu |
|---|---|---|---|---|
| P1 | Nhận phân công làm trưởng đoàn | Lãnh đạo phòng/tổ | Mốc gốc P1 (không có hạn) | – |
| P2 | Thu thập dữ liệu, phân tích rủi ro, lập phiếu phân tích | Trưởng đoàn | P1 + 10 NLV (nội bộ) | 08/QTKT-TC |
| P3 | Liên hệ NNT, thống nhất lịch dự kiến | Trưởng đoàn | P1 + 10 NLV (nội bộ) | – |
| P4 | Trình hồ sơ ban hành quyết định kiểm tra | Trưởng đoàn | P1 + 15 NLV (nội bộ) | 06/KTT, 08/QTKT-TC |
| P5 | Lãnh đạo ký quyết định kiểm tra và quyết định giám sát (= D0) | Thủ trưởng | P1 + 20 NLV (nội bộ) | 06/KTT |

### Giai đoạn 2 – Chờ công bố (tính từ D0)

| Mã | Việc | Hạn pháp lý | Đệm | Biểu mẫu | Căn cứ |
|---|---|---|---|---|---|
| Q1 | Gửi quyết định kiểm tra cho NNT (và bản sao cho cơ quan thuế quản lý trực tiếp nếu không trực tiếp quản lý) | D0 + 3 NLV | 1 | 06/KTT | Đ16.2 |
| Q2 | Đôn đốc người giám sát lập kế hoạch giám sát | D0 + 5 NLV, nhưng không muộn hơn C | 1 | 02-TTKT | Đ7.1.a Quy chế giám sát |
| Q3 | Phân công công việc thành viên đoàn | Trước C | 1 | 09/QTKT-TC | Đ16.3 |
| Q4 | Thông báo người giám sát dự buổi công bố | Trước C | 1 | – | Đ11.3 Quy chế giám sát |
| Q5 | **Công bố quyết định (= C)**, lập biên bản công bố | D0 + 10 NLV (nếu hoãn: ngày dự kiến công bố lại) | 1 | 08/KTT, 06-TTKT | Đ17.1 |

### Giai đoạn 3 – Đang kiểm tra tại đơn vị (tính từ C)

| Mã | Việc | Hạn | Đệm | Biểu mẫu | Căn cứ |
|---|---|---|---|---|---|
| T1 | Hạn tối đa kết thúc tại trụ sở (= **E**) | C + 20 ngày lịch (40 nếu có GDLK) + ngày tạm dừng + ngày gia hạn, rồi **lùi một lần** ở cuối; bộ 970: C + 10 NLV. Hộ, cá nhân kinh doanh: 20 ngày, gia hạn 1 lần ≤ 20 ngày | – | – | Đ17.2.b, Đ27 |
| T2 | Ghi nhật ký kiểm tra điện tử iTNK hằng ngày (cả đoàn) | Mỗi ngày làm việc tại đơn vị: nhắc 16:00, hạn 12:00 trưa ngày làm việc kế tiếp (quy định nội bộ) | – | – | Đ17.5 |
| T3 | Hạn chót đề nghị gia hạn (chỉ khi cần) | E − 3 NLV | 0 | 07/KTT | Đ17.2.g |
| T5 | Thành viên lập biên bản xác nhận số liệu phần việc | Trước K (chưa có K thì trước E) | 1 | 11/QTKT-TC | Đ17.2.h |
| T6 | Thống nhất kết quả trong đoàn, hoàn thiện dự thảo biên bản | Trước K | 1 | 14/KTT | Đ17.3.a |
| T7 | **Kết thúc kiểm tra (= K)**: công khai dự thảo biên bản, bàn giao dự thảo | Ngày thứ N tại đơn vị (nếu đã nhập N); nếu không: E | 1 | 15/KTT | Đ17.3.c |

### Giai đoạn 4 – Biên bản (tính từ K, B, R)

| Mã | Việc | Hạn | Đệm | Biểu mẫu | Căn cứ |
|---|---|---|---|---|---|
| B1 | NNT giải trình, hoàn thiện, **ký biên bản (= B)**; lập tối thiểu 04 bản | K + 5 NLV | 1 | 14/KTT | Đ17.3.c, g |
| B2 | Có điều kiện: hết hạn B1 mà NNT không ký → lập biên bản vi phạm hành chính (có chữ ký chính quyền cấp xã hoặc ≥ 1 người chứng kiến) | Hạn B1 + 1 NLV | 0 | – | Đ17.3.đ |
| B3a | Theo dõi: NNT yêu cầu giải trình trực tiếp | B + 2 NLV | – | – | Đ17.3.e, Điều 61 Luật XLVPHC |
| B3b | Theo dõi: NNT giải trình bằng văn bản hoặc đề nghị gia hạn giải trình | B + 5 NLV | – | – | như trên |
| B4 | **Báo cáo kết quả kiểm tra (= R)** kèm dự thảo QĐ xử phạt hoặc Kết luận | B + 3 NLV | 1 | 12/QTKT-TC, MQĐ02, 17/KTT | Đ17.4.a |

### Giai đoạn 5 – Chờ quyết định xử lý

| Mã | Việc | Hạn | Đệm | Căn cứ |
|---|---|---|---|---|
| B5 | Người giám sát gửi báo cáo kết quả giám sát (05-TTKT) | R + 5 NLV, nhưng không muộn hơn X | 1 | Đ17.1 Quy chế giám sát |
| X | **Ban hành QĐ xử phạt (MQĐ02) hoặc Kết luận kiểm tra 17/KTT (= X)** | Theo chế độ X, bảng dưới | 1 | Đ17.4.c, d |

Chế độ X (chọn theo thứ tự ưu tiên):

| Chế độ | Khi nào | Hạn |
|---|---|---|
| **X3** | Có tình tiết đặc biệt nghiêm trọng, phức tạp (phải ghi lý do) | B + 2 tháng |
| **X2** | NNT giải trình trong hạn hoặc phải xác minh tình tiết | B + 1 tháng |
| **X1** | Có truy thu/xử phạt, NNT không giải trình | B + 7 NLV |
| **X4** | Không truy thu, không xử phạt → Kết luận kiểm tra | B + 7 NLV |

### Giai đoạn 6 – Sau quyết định (tính từ X)

| Mã | Việc | Hạn | Đệm | Căn cứ |
|---|---|---|---|---|
| S1 | Giao QĐ xử phạt/Kết luận cho NNT, gửi đủ các bản | X + 3 NLV (với Kết luận: quy trình không quy định riêng, app dùng 3 NLV làm mục tiêu) | 1 | Đ17.4.e, g |
| S3 | Cung cấp thông tin điều chỉnh nghĩa vụ thuế cho bộ phận quản lý | X + 3 NLV (nội bộ) | – | Nhiệm vụ nội bộ |
| S4 | Theo dõi, đôn đốc NNT nộp tiền (chỉ khi có số phải nộp) | Ngày giao QĐ + 10 ngày lịch (mặc định, cần đối chiếu văn bản hiện hành) | 0 | Đ17.7 |
| S5 | Nhập đủ dữ liệu TTR/TMS, **Hoàn thành cuộc trên iTNK** | X + 2 NLV (nội bộ) | – | Đ33 |
| S6 | Lập hồ sơ, bàn giao lưu trữ (biên bản 06/QTKT-MC) | X + 12 tháng; nhắc từ 30 ngày trước | 0 | Đ35.2.e |
| S7 | Có điều kiện: phát hiện dấu hiệu tội phạm → báo cáo đề xuất chuyển hồ sơ cho cơ quan điều tra | Ngày phát hiện + 5 NLV | 1 | Đ17.4.h |

## 7. Sự kiện làm thay đổi hạn

| Sự kiện | Cách tính |
|---|---|
| **Hoãn** công bố (chỉ trước C) | Hạn công bố Q5 = ngày dự kiến công bố lại. Biểu mẫu 10/KTT. Nhập TTR “thông báo hoãn” |
| **Tạm dừng** (trong khoảng C…K) | E cộng thêm (đến ngày − từ ngày + 1) ngày lịch; các ngày tạm dừng không tính là ngày làm việc tại đơn vị. Biểu mẫu 10/QTKT-TC |
| **Gia hạn** (chỉ 1 lần) | E mới = E gốc (chưa lùi, đã cộng tạm dừng) + số ngày gia hạn, rồi lùi. Tối đa 20 ngày (40 nếu GDLK); bộ 970: tối đa 10 NLV. Đề nghị trước E − 3 NLV, biểu mẫu 07/KTT |
| **Kéo dài do trao đổi thông tin với cơ quan thuế nước ngoài** | E kéo đến ngày người dùng nhập, tối đa C + 24 tháng |
| **Điều chỉnh** quyết định (đoàn, nội dung, thời kỳ) | Không đổi hạn; ghi nhận số QĐ điều chỉnh; nhập TTR, iTNK |
| **Bãi bỏ** quyết định | Cuộc dừng, mọi nhắc dừng trừ việc nhập hủy trên TTR, iTNK. Biểu mẫu 09/KTT |
| **NNT giải trình** sau biên bản | Chọn chế độ X2 |
| **Tình tiết phức tạp** | Chọn chế độ X3, bắt buộc ghi lý do |
| **Dấu hiệu tội phạm** | Sinh bước S7 từ ngày phát hiện |
| **Yêu cầu NNT cung cấp tài liệu** | NNT có **6 giờ làm việc** (khung 07:30–11:30, 13:00–17:00). Ví dụ gửi 15:00 thứ Hai → hạn 11:30 thứ Ba. Quá hạn: gợi ý lập biên bản vi phạm hành chính (Đ17.2.d) |
| **Vướng mắc** | Lãnh đạo bộ phận chỉ đạo trong 2 NLV kể từ ngày báo cáo; gửi văn bản lấy ý kiến trong 2 NLV kể từ ngày lãnh đạo chỉ đạo; đoàn tổng hợp báo cáo trong 2 NLV kể từ ngày nhận ý kiến (Đ17.2.đ) |

## 8. Trạng thái: khi nào là “quá hạn”

Hạn dùng để so sánh với hôm nay:
- Bước hạn pháp lý: so với **hạn pháp lý**.
- Bước hạn nội bộ: so với **hạn nội bộ**.
- Bước T7 khi đã nhập N: so với **ngày kết thúc dự kiến** (không so với E).

| Trạng thái | Điều kiện |
|---|---|
| ✅ Xong đúng hạn / ☑️ Xong trễ | Đã làm: ngày làm ≤ hạn / > hạn (ghi lý do trễ) |
| 🔴 **Quá hạn** | Hôm nay > hạn, chưa làm. Thêm ⚫ nếu chưa ghi lý do giải trình |
| 🟠 Hôm nay là hạn | Hôm nay = hạn |
| 🟡 Sắp đến hạn | Còn ≤ 3 NLV |
| 🟢 Còn hạn | Còn > 3 NLV |
| ⚪ Không áp dụng | Bước có điều kiện chưa phát sinh (B2, S4, S7), bước tùy chọn T3 khi không gia hạn, cuộc bị bãi bỏ |

**Quy tắc quan trọng:** hạn được tính từ một **mốc còn dự kiến** (chưa có ngày thực tế) thì **chỉ hiện “dự kiến”, không bao giờ báo quá hạn**; chỉ báo quá hạn khi mốc gốc đã có ngày thực tế. Ví dụ K mới dự kiến thì hạn ký biên bản B1 chỉ là dự kiến; đến khi bấm ngày K thực tế mới có hạn B1 thật.

Mỗi dòng trong bảng trả lời nên cho biết: số NLV còn lại (hoặc đã trễ bao nhiêu NLV).

## 9. Việc phải nhập trên TTR, iTNK, TMS

Quy tắc chung: việc nhập phát sinh vào ngày xảy ra mốc, **hạn nhập = ngày phát sinh + 1 NLV** (trừ ghi chú). Nếu nhập muộn công bố hoặc muộn kết thúc, hệ thống iTNK yêu cầu nhập lý do giải trình.

| Khi nào | Hệ thống | Chức năng cần nhập |
|---|---|---|
| Ký QĐ (D0) | TTR | Thanh tra kiểm tra doanh nghiệp → Nhập quyết định TTKT |
| D0 | iTNK | Nhập thông tin quyết định; danh sách thành viên đoàn; danh sách tổ giám sát |
| Phân công (Q3) | iTNK | Phân công nhiệm vụ (hạng mục công việc) |
| Công bố (C) | TTR | Lịch trình TTKT – ngày công bố quyết định |
| C | iTNK | Công bố quyết định (nếu trễ phải nhập lý do giải trình) |
| C | TMS | 1.4.1 – Nhập công bố quyết định kiểm tra tại trụ sở NNT |
| Hoãn | TTR | Nhập thông báo hoãn |
| Tạm dừng | TTR; iTNK | Tạm dừng thanh tra kiểm tra; Tạm dừng cuộc |
| Gia hạn | TTR; iTNK | Nhập quyết định bổ sung thời hạn TTKT; Gia hạn cuộc |
| Điều chỉnh quyết định | TTR; iTNK | Nhập quyết định bổ sung; cập nhật danh sách thành viên/thông tin quyết định |
| Bãi bỏ | TTR; iTNK | Nhập quyết định hủy; Bãi bỏ cuộc |
| **Mỗi ngày làm việc tại đơn vị** | iTNK | Nhật ký đoàn, tiến độ công việc; trưởng đoàn phê duyệt kết quả công việc. Hạn 12:00 trưa ngày làm việc kế tiếp |
| Kết thúc (K) | iTNK | Kết thúc cuộc (muộn thì nhập lý do) |
| K | TTR | Lịch trình TTKT – ngày làm việc thực tế |
| Ký biên bản (B) | TTR | Nhập số liệu biên bản; phụ lục biên bản nếu có |
| Báo cáo kết quả (R) | iTNK | Báo cáo kết quả TTKT (sau khi đã Kết thúc) |
| Ban hành X – là Kết luận (X4) | TTR | Nhập kết luận thanh tra kiểm tra |
| X – là QĐ xử phạt (X1–X3) | TTR | Nhập quyết định xử lý và hành vi vi phạm |
| X – là QĐ xử phạt | TMS | 4.1 – Nhập quyết định (xử lý) |
| X | TMS | 1.4.1 – Nhập ngày kết luận |
| X | iTNK | Lãnh đạo phê duyệt báo cáo kết quả (nhắc lãnh đạo); sau đó **Hoàn thành cuộc** (chỉ làm được khi đã Kết thúc cuộc và nhập Báo cáo kết quả) |
| Mỗi lần NNT nộp tiền | TTR | Nhập số thu nộp sau TTKT |
| X, nếu có điều chỉnh số thuế GTGT chưa khấu trừ, số lỗ | Theo dõi doanh nghiệp | Yêu cầu NNT điều chỉnh; theo dõi xác nhận đã điều chỉnh trong 10 NLV |

Tên chức năng trên hệ thống có thể đổi theo phiên bản; nếu khác thì hướng dẫn người dùng theo tên mới họ cung cấp.

### Việc định kỳ ngoài cuộc kiểm tra

| Việc | Lịch |
|---|---|
| Rà soát dữ liệu kiểm tra trên TTR trước chốt số liệu ngày 15 | Ngày 13 hằng tháng |
| Rà soát trước chốt số liệu cuối tháng | Trước ngày cuối tháng 2 ngày |
| Nhập báo cáo tháng (03, 04, 05/QTKT-MC) – hạn trước ngày 01 tháng sau | Nhắc ngày 28 |
| Nhập báo cáo năm kết quả kiểm tra – hạn trước 05/01 | Nhắc 02/01 |
| Đôn đốc thu nộp sau kiểm tra | Thứ Sáu hằng tuần |
| Rà soát tiến độ kế hoạch kiểm tra quý | Trước ngày cuối quý 5 ngày |
| Công khai kế hoạch/chuyên đề | Trong 30 ngày từ ngày phê duyệt (Đ14) |
| Báo cáo cấp trên chuyên đề phát sinh | 15 ngày từ ngày phê duyệt; báo cáo kết thúc chuyên đề: 15 NLV từ ngày tổng kết |

## 10. Mẫu trình bày kết quả

Trả lời theo khung sau:

1. **Tóm tắt một dòng**: “Cuộc kiểm tra <tên giả>, công bố <C>, kiểm tra N ngày: dự kiến kết thúc <K>. Hôm nay <ngày>: có <số> việc quá hạn, <số> việc sắp đến hạn.”
2. **Bảng mốc** (cột: Mã · Việc · Hạn · Trạng thái · Còn/Trễ). Sắp theo thứ tự thời gian; mốc đã xong ghi ngày làm thực tế.
3. **Việc phải làm hôm nay và 3 ngày làm việc tới**, mỗi việc kèm biểu mẫu.
4. **Việc cần nhập hệ thống** đang chờ (TTR, iTNK, TMS) và hạn nhập.
5. **Giả định đã dùng** và **điểm chưa xác nhận**.

Nếu người dùng nhập tiếp một ngày thực tế (ví dụ “đã công bố ngày 30/11”, “đã ký biên bản 10/12”) thì tính lại toàn bộ, nêu những hạn nào thay đổi so với lần trước.

## 11. Giả định đã chọn và điểm chưa xác nhận

Luôn nhắc lại khi liên quan:

- **20 ngày tại trụ sở (T1)** quy định ghi “ngày” (không ghi “ngày làm việc”), nên tính là **ngày lịch** (rồi lùi nếu rơi ngày nghỉ). Đơn vị cần xác nhận lại với cách tính của TTR. Đây là hạn ngầm; khi nhập N thì ngày kết thúc theo N.
- **Hạn nội bộ** (P2–P5, S3, S5, nhật ký 12:00): là quy định của đơn vị, không phải hạn luật.
- **Kết luận kiểm tra (S1)**: quy trình không quy định hạn giao riêng; dùng 3 NLV làm mục tiêu.
- **Hạn nộp tiền (S4)** mặc định 10 ngày kể từ ngày nhận quyết định; cần đối chiếu văn bản hiện hành.
- **Bộ quy tắc 970** là bộ chuyển tiếp, chưa được đối chiếu; cần xác nhận trước khi dùng cho cuộc thật.
- **Ngày nghỉ**: chỉ có sẵn 01/01, 30/04, 01/05, 02/09. Tết Nguyên đán, Giỗ Tổ, nghỉ bù, ngày làm bù do người dùng cung cấp. Chưa có thì hạn có thể sai nếu vắt qua kỳ nghỉ.
- **Đệm 1 NLV** ở nhiều bước là “hạn nhắc mục tiêu” của app, không phải hạn luật.
- Chế độ “thận trọng” (tùy chọn): coi ngày bắt đầu là ngày thứ nhất khi đếm NLV và không lùi qua ngày nghỉ; mặc định tắt.
- Skill không thay thế văn bản quy phạm; khi có mâu thuẫn, văn bản chính thức quyết định.

## 12. Hàm tính ngày (Python, đã kiểm chứng 26 ca chuẩn)

Dùng khi có công cụ chạy mã. Chạy bằng `python3`. Thêm Tết, Giỗ Tổ vào `NGHI_THEM`, ngày làm bù vào `LAM_BU` nếu người dùng cung cấp.

```python
from datetime import date, timedelta
import calendar

NGHI_CO_DINH = {(1, 1), (4, 30), (5, 1), (9, 2)}   # Tết DL, 30/4, 1/5, 2/9
NGHI_THEM = set()   # thêm date(...) cho Tết Nguyên đán, Giỗ Tổ, nghỉ bù
LAM_BU = set()      # thứ Bảy/Chủ nhật đi làm bù

def la_nlv(d):
    if d in LAM_BU: return True
    if d.weekday() >= 5: return False
    return (d.month, d.day) not in NGHI_CO_DINH and d not in NGHI_THEM

def lui(d):                      # rơi ngày nghỉ -> ngày làm việc kế tiếp
    while not la_nlv(d): d += timedelta(1)
    return d

def cong_nlv(d, n):              # ngày d không tính; n âm = đi lùi
    b = 1 if n > 0 else -1
    for _ in range(abs(n)):
        d += timedelta(b)
        while not la_nlv(d): d += timedelta(b)
    return d

def cong_ngay(d, n):  return lui(d + timedelta(n))          # ngày lịch, rồi lùi
def cong_thang(d, m):
    y, mo = divmod(d.year * 12 + d.month - 1 + m, 12)
    ngay = min(d.day, calendar.monthrange(y, mo + 1)[1])
    return lui(date(y, mo + 1, ngay))

def han_E(C, so=20, tam_dung=0, gia_han=0):                 # T1: lùi MỘT lần ở cuối
    return lui(C + timedelta(so + tam_dung + gia_han))

def ket_thuc_du_kien(C, N, khong_xuong=()):                 # ngày LV thứ N, ngày công bố là ngày 1
    d, dem = C, 0
    while True:
        if la_nlv(d) and d not in khong_xuong:
            dem += 1
            if dem == N: return d
        d += timedelta(1)

def muc_tieu(han, dem):  return cong_nlv(han, -dem) if dem else han
```

Cách dùng:

```python
D = date.fromisoformat
D0, C, N = D('2026-11-23'), D('2026-11-30'), 5

q1 = cong_nlv(D0, 3)                 # Q1: hạn pháp lý D0 + 3 NLV
q1_muc_tieu = muc_tieu(q1, 1)        # hạn nhắc mục tiêu (lùi 1 NLV)
q5 = cong_nlv(D0, 10)                # Q5: hạn công bố
K  = ket_thuc_du_kien(C, N)          # T7: ngày thứ N tại đơn vị
E  = han_E(C)                        # T1: hạn tối đa (chỉ dùng ngầm)
B1 = cong_nlv(K, 5)                  # B1: hạn ký biên bản
B  = B1                              # giả sử ký đúng hạn
B4 = cong_nlv(B, 3)                  # R: hạn báo cáo kết quả
X1 = cong_nlv(B, 7)                  # X1/X4: 7 NLV; X2: cong_thang(B,1); X3: cong_thang(B,2)
S1 = cong_nlv(X1, 3)                 # S1
S6 = cong_thang(X1, 12)              # S6: lưu trữ
```

Xác định quá hạn: nếu `hom_nay > han` và mốc gốc là ngày thực tế thì quá hạn; nếu mốc gốc còn dự kiến thì chỉ báo “dự kiến”.

## 13. Ví dụ chạy sẵn (kết quả lấy từ chính ứng dụng)

**Đầu vào:** quyết định ký 23/11/2026 · đã gửi quyết định 25/11 · đã phân công, đôn đốc, thông báo người giám sát 27/11 · công bố 30/11/2026 · kiểm tra tại đơn vị **5 ngày** · không GDLK · **hôm nay 07/12/2026 (thứ Hai)** · chưa kết thúc.

| Mã | Việc | Hạn | Trạng thái |
|---|---|---|---|
| P5 | Ký quyết định | 23/11/2026 | ✅ Xong |
| Q1 | Gửi QĐ cho NNT | 26/11 (mục tiêu 25/11) | ✅ Xong đúng hạn 25/11 |
| Q2, Q3, Q4 | Đôn đốc giám sát; phân công; báo người giám sát | 30/11 (mục tiêu 27/11) | ✅ Xong 27/11 |
| Q5 | Công bố QĐ | 07/12 (mục tiêu 04/12) | ✅ Xong đúng hạn 30/11 |
| T7 | **Kết thúc kiểm tra tại đơn vị, công khai dự thảo biên bản** | **04/12/2026 (ngày thứ 5 tại đơn vị)** | 🔴 **Quá hạn 1 NLV** – chưa ghi ngày kết thúc |
| T5, T6 | Biên bản xác nhận số liệu; thống nhất kết quả trong đoàn | trước K = 04/12 | Dự kiến (chưa xác nhận K) |
| B1 | Ký biên bản | 11/12 (mục tiêu 10/12) | Dự kiến, còn 4 NLV |
| B3a | Theo dõi giải trình trực tiếp | 15/12 | Dự kiến |
| B3b | Theo dõi giải trình văn bản | 18/12 | Dự kiến |
| B4 | Báo cáo kết quả | 16/12 (mục tiêu 15/12) | Dự kiến, còn 7 NLV |
| X | Ban hành QĐ xử phạt hoặc Kết luận (X1/X4) | 22/12 (mục tiêu 21/12) | Dự kiến |
| S1 | Giao QĐ cho NNT | 25/12 (mục tiêu 24/12) | Dự kiến |
| S5 | Hoàn thành cuộc trên iTNK | 24/12 (nội bộ) | Dự kiến |
| S6 | Bàn giao lưu trữ | 22/12/2027 | Dự kiến |

Điều rút ra: chỉ T7 quá hạn vì mốc gốc C (30/11) đã có ngày thực tế. Các hạn phía sau mới là dự kiến nên chưa báo quá hạn. Khi người dùng báo “đã kết thúc ngày 08/12”, tính lại: B1 = 08/12 + 5 NLV = 15/12, B4 = B + 3 NLV, và các hạn sau dịch theo.

Việc cần làm ngay: ghi ngày kết thúc thực tế; nhập iTNK “Kết thúc cuộc” (nếu muộn nhập lý do); nhập TTR “Lịch trình – ngày làm việc thực tế”; nhật ký ngày 04/12 (hạn 12:00 thứ Hai 07/12).

## 14. Bộ kiểm tra nhanh (đối chiếu khi tính)

Giả sử không có ngày nghỉ lễ nào ngoài thứ Bảy, Chủ nhật.

| Phép tính | Kết quả đúng |
|---|---|
| D0 = 05/10/2026: Q1 | 08/10/2026 |
| D0 = 05/10/2026: Q2 | 12/10/2026 |
| D0 = 05/10/2026: Q5 | 19/10/2026 |
| C = 12/10/2026: E (T1) | 02/11/2026 (01/11 là Chủ nhật, lùi sang thứ Hai) |
| C = 12/10/2026: T3 (E − 3 NLV) | 28/10/2026 |
| C = 12/10/2026, gia hạn 20 ngày: E | 23/11/2026 |
| C = 12/10/2026, tạm dừng 19–23/10: E | 06/11/2026 |
| C = 12/10/2026, có GDLK: E | 23/11/2026 |
| K = 30/10/2026: B1 | 06/11/2026 |
| B = 03/11/2026: B4 | 06/11/2026 |
| B = 03/11/2026: B3a / B3b | 05/11 / 10/11/2026 |
| B = 03/11/2026: X1 hoặc X4 | 12/11/2026 |
| B = 03/11/2026: X2 | 03/12/2026 |
| B = 03/11/2026: X3 | 04/01/2027 (03/01/2027 là Chủ nhật) |
| X = 10/11/2026: S1 | 13/11/2026 |
| X = 10/11/2026: S6 | 10/11/2027 |
| R = 05/11/2026: B5 | 12/11/2026 |
| Phát hiện tội phạm 20/10/2026: S7 | 27/10/2026 |
| Bộ 970, C = 22/06/2026: E | 06/07/2026 |
| Công bố 12/10/2026 (thứ Hai), N = 5 | Kết thúc 16/10/2026 |
| Công bố 12/10/2026, N = 10 | Kết thúc 23/10/2026 |
| Công bố thứ Bảy 17/10/2026, N = 1 | Kết thúc 19/10/2026 |

Nếu kết quả khác bảng này, rà lại cách đếm ở mục 4 trước khi trả lời.
