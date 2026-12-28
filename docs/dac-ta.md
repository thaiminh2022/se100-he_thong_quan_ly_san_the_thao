# Đặc tả hoàn thành dự án – Hệ thống Quản lý Sân Thể thao

Nhóm 8 · SE100.R11 · Cập nhật 01/12/2026

> Bản gốc (luôn mới nhất): https://claude.ai/artifact/XE9wtu4MeQ1od3Xvn5NXa7 — file này là bản sao để đọc trong repo.

## 1. Mục tiêu và cách dùng tài liệu

Dự án được đánh dấu **hoàn thành** khi một người dùng thật có thể vận hành trọn một ngày làm việc của một trung tâm thể thao đa sân, đa môn (cầu lông, pickleball, …) của một doanh nghiệp trên hệ thống: khách đặt sân, lễ tân check-in, thu tiền, bán F&B và cho thuê dụng cụ, xử lý sự cố, chốt ca, và chủ trung tâm xem báo cáo. Phạm vi này là **mức 2 – Trung tâm thể thao** như Báo cáo lần 1 đã chọn; quản lý nhiều chi nhánh (mức 3) không thuộc dự án. Công nghệ: website Next.js (TypeScript) + Supabase (mục 12). Ghép sân và mở lớp học đã bị bỏ khỏi phạm vi.

Tài liệu này được suy ra từ Báo cáo lần 1 của Nhóm 8 (SE100.R11). Mỗi yêu cầu có mã để đối chiếu khi nghiệm thu, và mức ưu tiên như sau:

- **P0 – Bắt buộc:** thiếu một mục P0 thì dự án chưa hoàn thành.
- **P1 – Nên có:** nên làm nếu còn thời gian; thiếu thì ghi rõ trong báo cáo cuối.
- **P2 – Mở rộng:** không tính vào điều kiện hoàn thành.

Báo cáo lần 1 không nêu hạn nộp, công nghệ hay số buổi demo, nên các mục đó được ghi là câu hỏi mở ở phần cuối tài liệu.

## 2. Điều kiện để đánh dấu hoàn thành

Dự án xong khi đủ bốn cổng dưới đây; thiếu một cổng là chưa xong.

| Cổng          | Điều kiện đạt                                                                                                  | Phần chi tiết |
| ------------- | -------------------------------------------------------------------------------------------------------------- | ------------- |
| A. Chức năng  | 100% yêu cầu P0 chạy được trên bản demo, không còn lỗi chặn (blocker)                                          | Mục 3         |
| B. Nghiệp vụ  | 6 luồng chính chạy xuyên suốt từ đầu đến cuối và các quy tắc ràng buộc được hệ thống cưỡng chế                 | Mục 5, 6      |
| C. Chất lượng | Đạt các yêu cầu phi chức năng P0 (bảo mật, toàn vẹn dữ liệu, hiệu năng)                                        | Mục 8         |
| D. Bàn giao   | Website chạy trên URL công khai (W1–W7); đủ tài liệu, mã nguồn, dữ liệu mẫu, kịch bản demo và báo cáo kiểm thử | Mục 9, 10     |

Một yêu cầu chỉ được tính là **xong** khi: có mã nguồn đã hợp nhất vào nhánh chính, có ít nhất một ca kiểm thử đạt, và người khác trong nhóm đã chạy thử trên màn hình thật (không chỉ chạy trên máy người viết).

## 3. Chức năng bắt buộc theo module

Cột cuối là điều kiện nghiệm thu: thấy đúng kết quả đó trên hệ thống thì yêu cầu đạt.

### A. Tài khoản và phân quyền

| Mã  | Yêu cầu                                                                                                       | Ưu tiên | Nghiệm thu khi                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| A1  | Khách đăng ký, đăng nhập bằng số điện thoại hoặc email                                                        | P0      | Tạo tài khoản, đăng nhập được; mật khẩu lưu dạng băm, không lưu bản rõ                                       |
| A2  | Tài khoản nhân viên theo 5 vai trò: Chủ trung tâm, Lễ tân, Kế toán, Quản lý vật tư/Canteen, Nhân viên vệ sinh | P0      | Mỗi vai trò chỉ thấy menu đúng quyền; gọi trực tiếp trang trái quyền bị từ chối                              |
| A3  | Chủ trung tâm cấp, đổi, thu hồi quyền nhân viên                                                               | P0      | Nhân viên bị thu hồi không đăng nhập được, phiên đang mở hết hiệu lực; nhật ký cũ vẫn giữ tên người thao tác |
| A4  | Khách vãng lai xem thông tin công khai không cần tài khoản                                                    | P0      | Xem được địa chỉ, bảng giá, quy định, danh sách sân                                                          |

### B. Sân, bảng giá, lịch mở cửa

| Mã  | Yêu cầu                                                                                                         | Ưu tiên | Nghiệm thu khi                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| B1  | Thêm, sửa, đổi trạng thái sân: mã, tên, loại môn, sức chứa, vị trí, ảnh, trạng thái (Trống, Đang dùng, Bảo trì) | P0      | Sân mới xuất hiện trên lưới đặt sân; sân đang bảo trì không nhận đặt mới                                         |
| B2  | Bảng giá theo khung giờ và loại ngày (thường, cuối tuần, lễ), có ngày hiệu lực và hết hạn                       | P0      | Đặt cùng một sân ở giờ vàng và giờ thường cho giá khác nhau; đổi bảng giá không làm đổi giá các lượt đã xác nhận |
| B3  | Lịch mở cửa theo ngày hoặc mùa                                                                                  | P0      | Đặt ngoài giờ mở cửa bị từ chối                                                                                  |
| B4  | Thời gian đệm vệ sinh cấu hình theo từng sân (mặc định 0 phút)                                                  | P1      | Đặt liền kề khi đệm = 15 phút bị từ chối                                                                         |

### C. Đặt sân và vận hành lịch

| Mã  | Yêu cầu                                                                                       | Ưu tiên | Nghiệm thu khi                                                                                       |
| --- | --------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| C1  | Lưới lịch trống theo sân, ngày, giờ (dựa trên đặt đã xác nhận, giữ chỗ còn hiệu lực, bảo trì) | P0      | Slot đang giữ chỗ hoặc bảo trì hiện là không trống                                                   |
| C2  | Khách có tài khoản tự đặt online                                                              | P0      | Từ chọn sân đến có mã đặt và trạng thái Chờ cọc, không cần nhân viên                                 |
| C3  | Lễ tân đặt hộ tại quầy (kể cả khách vãng lai) qua cùng bước kiểm tra xung đột                 | P0      | Đặt hộ vào slot đã có người đặt bị chặn                                                              |
| C4  | Dời, đổi sân, gia hạn, hủy theo chính sách đã lưu cùng lượt đặt                               | P0      | Dời lịch giữ lịch mới và thả lịch cũ trong cùng một giao dịch; lỗi giữa chừng thì lịch cũ còn nguyên |
| C5  | Giữ chỗ 10 phút, quá hạn tự giải phóng                                                        | P0      | Sau hạn mà chưa nhận được thanh toán, đơn chuyển Hết hạn và slot trống lại                           |
| C6  | Check-in, check-out; quá 15 phút không check-in thì tự chuyển Vắng mặt                        | P0      | Trạng thái đổi đúng mốc, sân được giải phóng trên lưới, khách bị ghi 1 điểm phạt                     |
| C7  | Lịch lặp lại cho khách cố định (tháng/quý) dùng chung cơ chế kiểm tra xung đột                | P1      | Tạo chuỗi 8 tuần; tuần nào trùng thì báo rõ tuần đó                                                  |
| C8  | Nhắc lịch trước 60 phút qua SMS/Zalo/email theo kênh khách đồng ý                             | P1      | Có nhật ký thông báo đã gửi (nguyên mẫu có thể dùng dịch vụ giả lập)                                 |

### D. Thanh toán, hóa đơn, hoàn tiền

| Mã  | Yêu cầu                                                                                                   | Ưu tiên | Nghiệm thu khi                                                                               |
| --- | --------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| D1  | Đặt cọc online qua QR/ví/cổng thanh toán (môi trường thử nghiệm) gắn mã đặt, số tiền, hạn giữ chỗ         | P0      | Thông báo thành công → đơn sang Đã xác nhận; thông báo gửi lặp chỉ ghi tiền một lần          |
| D2  | Thu tại quầy: tiền mặt (ghi số nhận, tiền trả lại), POS, QR tĩnh (xác nhận thủ công + nhập mã tham chiếu) | P0      | Mỗi khoản thu lưu phương thức, mã tham chiếu, người thu, ca làm                              |
| D3  | Hóa đơn gộp: tiền sân + F&B + phí thuê; trừ giảm giá hợp lệ và tiền cọc                                   | P0      | Số còn phải thu tính đúng theo công thức ở mục 6; cọc dụng cụ tách riêng khỏi doanh thu thuê |
| D4  | Hoàn tiền có người duyệt, lý do, chứng từ                                                                 | P0      | Tổng hoàn không vượt khoản đã thu; chỉ ghi Đã hoàn khi có chứng từ xác nhận                  |
| D5  | Chốt ca và đối soát tiền mặt, chuyển khoản, POS                                                           | P0      | Chênh lệch phải có lý do, người phụ trách, trạng thái xử lý                                  |
| D6  | Nút đồng bộ giao dịch treo; ẩn phương thức thanh toán lỗi và chuyển sang giữ chỗ linh động                | P1      | Mô phỏng cổng lỗi thì khách vẫn giữ được chỗ và trả tiền mặt tại quầy                        |
| D7  | Phiếu thanh toán là chứng từ nội bộ, không tự nhận là hóa đơn điện tử hợp pháp                            | P0      | Phiếu in/hiển thị có dòng ghi chú này                                                        |

### E. Dịch vụ đi kèm và kho

| Mã  | Yêu cầu                                                                                                                                 | Ưu tiên | Nghiệm thu khi                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------- |
| E1  | Bán nước, đồ ăn, phụ kiện và gắn vào hóa đơn của lượt đặt sân                                                                           | P0      | Món bán xuất hiện trên hóa đơn gộp với số lượng, đơn giá, thành tiền |
| E2  | Cho thuê dụng cụ (vợt, giày, bóng) với trạng thái Sẵn sàng, Đang thuê, Hư hỏng/Mất                                                      | P0      | Thuê → tồn khả dụng giảm; trả → tăng lại; không cho thuê khi hết     |
| E3  | Nhập, xuất, tồn kho có phiếu biến động                                                                                                  | P0      | Tồn không bao giờ âm; mỗi thay đổi truy ngược được về một phiếu      |
| E4  | Cảnh báo khi chạm mức tồn tối thiểu; lập yêu cầu bổ sung                                                                                | P1      | Hàng xuống dưới ngưỡng thì Quản lý vật tư thấy cảnh báo              |
| E5  | Dụng cụ hư/mất: hệ thống đề xuất mức đền theo bảng khấu hao, nhân viên xác nhận rồi mới cộng vào hóa đơn; tự tạo phiếu báo hỏng tài sản | P1      | Xem lưu ý mục 6.4 về mâu thuẫn trong báo cáo                         |

### F. Khách hàng và CRM

| Mã  | Yêu cầu                                                                      | Ưu tiên | Nghiệm thu khi                                                                    |
| --- | ---------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------- |
| F1  | Khách xem lịch sử đặt sân và trạng thái thanh toán                           | P0      | Hiển thị đúng các lượt đã đặt của chính khách đó, không thấy của người khác       |
| F2  | Hội viên (Đồng/Bạc/Vàng), tích điểm, voucher/khuyến mãi do chủ phê duyệt     | P1      | Voucher hợp lệ được trừ đúng vào hóa đơn; hết hạn không dùng được                 |
| F3  | Điểm phạt no-show; quá 3 điểm mất quyền đặt online không cọc                 | P1      | Khách có 4 điểm phạt bị ép đặt cọc                                                |
| F4  | Phản hồi/đánh giá 1–5 sao, trạng thái Chờ xử lý / Đã phản hồi                | P1      | Khách gửi được; quản lý trả lời được; chỉ khách đã chơi mới đánh giá được lượt đó |
| F5  | Ghi nhận lựa chọn nhận tin quảng bá, cập nhật/xóa dữ liệu theo yêu cầu       | P1      | Khách từ chối quảng bá thì không nhận tin khuyến mãi, vẫn nhận nhắc lịch          |
| F6  | Công nợ của khách cố định (nhóm thuê sân theo tháng/quý) do Kế toán theo dõi | P1      | Xem được số còn nợ của từng khách cố định và các lượt chưa thu đủ                 |

### G. Vận hành, ca làm và bảo trì

| Mã  | Yêu cầu                                                                                                                                                                                       | Ưu tiên | Nghiệm thu khi                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| G1  | Mở ca, chốt ca; mọi khoản thu gắn một ca và một nhân viên                                                                                                                                     | P0      | Không thu được tiền khi chưa mở ca                                                                |
| G2  | Ticket sự cố (nhân viên hoặc khách tạo) có vị trí sân, mức độ; sân chuyển Bảo trì cho đến khi ticket Đã khắc phục — ticket nhân viên chặn ngay, ticket khách chặn sau khi Lễ tân/Chủ xác nhận | P0      | Sân đang có ticket mở (đã xác nhận) không nhận đặt mới; ticket khách chưa xác nhận không khóa sân |
| G3  | Sân đóng: liệt kê các lượt đặt bị ảnh hưởng, thông báo khách, cho chọn đổi sân/giờ, hủy hoàn tiền hoặc cộng vào ví điểm                                                                       | P0      | Đóng 1 sân có 3 lượt đặt tương lai thì cả 3 được liệt kê và xử lý                                 |
| G4  | Nhật ký thao tác (audit log) cho thao tác về tiền, lịch, quyền: ai, lúc nào, trước/sau                                                                                                        | P0      | Tra được ai đã sửa một lượt đặt; không sửa được nhật ký                                           |
| G5  | Thông báo nội bộ cho lễ tân khi có ticket mới; nhân viên vệ sinh xem lịch sân và nhận chỉ thị                                                                                                 | P1      | Ticket mới hiện thông báo ngay trên màn hình lễ tân                                               |
| G6  | Lịch bảo trì định kỳ (thay lưới, đèn, mặt sân) dùng chung kiểm tra xung đột                                                                                                                   | P1      | Lịch bảo trì chặn đặt sân trong khoảng đó                                                         |

### H. Giải đấu

| Mã  | Yêu cầu                             | Ưu tiên | Nghiệm thu khi                |
| --- | ----------------------------------- | ------- | ----------------------------- |
| H2  | Tổ chức giải đấu (đăng ký, thu phí) | P2      | Không tính vào điều kiện xong |

### I. Báo cáo (Chủ trung tâm và Kế toán)

| Mã  | Yêu cầu                                                           | Ưu tiên | Nghiệm thu khi                                                   |
| --- | ----------------------------------------------------------------- | ------- | ---------------------------------------------------------------- |
| I1  | Doanh thu theo ngày/tuần/tháng, theo sân, môn, khung giờ          | P0      | Số khớp với bộ dữ liệu mẫu đã tính tay                           |
| I2  | Tỷ lệ lấp đầy sân, giờ cao điểm/thấp điểm                         | P0      | Tỷ lệ = giờ đã bán / giờ mở cửa; khớp dữ liệu mẫu                |
| I3  | Đối soát thu chi theo ca, theo nhân viên                          | P0      | Tổng tiền mặt + chuyển khoản khớp số liệu phần mềm; lệch hiện rõ |
| I4  | Tỷ lệ hủy và khách không nhận sân                                 | P1      | Tính đúng trên dữ liệu mẫu                                       |
| I5  | Tồn kho và tình trạng dụng cụ cho thuê                            | P1      | Liệt kê đúng mặt hàng dưới ngưỡng và dụng cụ hư/mất              |
| I6  | Nhập chi phí bảo trì, điện nước và so với doanh thu               | P1      | Có biên lợi nhuận theo kỳ                                        |
| I7  | Báo cáo sự cố và khiếu nại; khách quen/mới và hiệu quả khuyến mãi | P1 / P2 | Sự cố và khiếu nại là P1; phân tích khách và khuyến mãi là P2    |

## 4. Tác nhân và phân quyền

Hệ thống có 6 loại người dùng và 3 tác nhân hệ thống; mỗi người dùng phải làm được việc chính của mình và không làm được việc của vai trò khác.

| Vai trò                  | Phải làm được                                                                                                             | Không được làm                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Chủ trung tâm            | Xem mọi báo cáo; đặt bảng giá; phê duyệt khuyến mãi và hoàn tiền; cấp quyền nhân viên                                     | —                                                                       |
| Lễ tân                   | Đặt, dời, hủy lịch; check-in/out; thu tiền; lập hóa đơn gộp; tạo ticket                                                   | Sửa bảng giá; tự duyệt hoàn tiền; xem lãi lỗ toàn trung tâm             |
| Kế toán                  | Đối soát ca; theo dõi công nợ khách cố định; nhập chi phí; xem báo cáo tài chính                                          | Tạo/hủy lịch đặt sân                                                    |
| Quản lý vật tư / Canteen | Nhập xuất kho; quản lý dụng cụ thuê; bán F\&B; nhận cảnh báo tồn                                                          | Xem báo cáo doanh thu; đổi giá sân                                      |
| Nhân viên vệ sinh        | Xem lịch sân; nhận chỉ thị; báo sự cố                                                                                     | Xem dữ liệu khách hàng hay tiền                                         |
| Khách hàng có tài khoản  | Đặt sân online; xem lịch sử; xem hội viên/điểm; đánh giá                                                                  | Xem lượt đặt của người khác                                             |
| Khách vãng lai           | Xem thông tin công khai; tự đặt online (Họ tên + SĐT, thanh toán trước 100%, tra cứu qua mã token) hoặc nhờ lễ tân đặt hộ | Đặt cọc 30%, dời/hủy tự phục vụ, tích điểm hội viên (cần tạo tài khoản) |

Tác nhân hệ thống: **Cổng thanh toán / QR ngân hàng** (trong đồ án dùng môi trường thử nghiệm hoặc bản giả lập), **Dịch vụ thông báo** (Web/Email/SMS/Zalo, có thể giả lập), và **Bộ hẹn giờ** tự giải phóng giữ chỗ và đánh dấu vắng mặt. Bộ phận bảo trì, nhà cung cấp vật tư và huấn luyện viên là bên ngoài; hệ thống chỉ cần ghi nhận kết quả họ đã làm.

Bảng quyền trên là đề xuất suy từ mục 4.5 của báo cáo; phần "Không được làm" là giả định của tài liệu này, nhóm nên xác nhận lại.

## 5. Luồng nghiệp vụ phải chạy được

Có 6 luồng chính, mỗi luồng phải chạy từ đầu đến cuối trên bản demo mà không phải sửa dữ liệu bằng tay giữa chừng. Tài liệu lấy đúng thứ tự bước từ mục V của báo cáo.

| Luồng                             | Các bước tối thiểu                                                                                                                                      | Xong khi                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1. Tham khảo thông tin            | Khách xem danh sách sân, bảng giá, lịch trống; có thể đăng nhập/đăng ký, đặt nhanh không cần tài khoản (trả trước 100%) hoặc nhờ lễ tân đặt hộ          | Khách vãng lai xem được lịch trống mà không đăng nhập                               |
| 2. Đặt sân (online hoặc tại quầy) | Chọn sân và giờ → hệ thống kiểm tra hợp lệ và xung đột → tính giá và cọc → khách xác nhận → mã đặt, Chờ cọc → đủ điều kiện thì Đã xác nhận và khóa slot | Đặt online và đặt tại quầy đi qua cùng một bước kiểm tra, không tạo được lịch trùng |
| 3. Xử lý đơn trong ngày           | Danh sách lịch hôm nay → nhắc lịch → check-in → chơi → check-out ghi nhận dịch vụ phát sinh → chốt thanh toán; đơn quá hạn giữ chỗ tự giải phóng        | Một lượt đi hết vòng đời trong sơ đồ bên dưới                                       |
| 4. Thanh toán                     | Cọc online, thu tại quầy (tiền mặt, POS, QR tĩnh), hóa đơn gộp, hoàn tiền, chốt ca và đối soát                                                          | Số còn phải thu đúng công thức mục 6.3; chốt ca khớp hoặc có lý do chênh lệch       |
| 5. Sự cố và ngoại lệ              | Dụng cụ hư/mất; báo sự cố → sân bảo trì; sân đóng → xử lý các lượt bị ảnh hưởng; vắng mặt; trùng lịch; cổng thanh toán lỗi                              | Mỗi kịch bản ở T2–T15 (mục 10) cho đúng kết quả mong đợi                            |
| 6. Báo cáo                        | Chủ và Kế toán xem doanh thu, lấp đầy, đối soát ca                                                                                                      | Số khớp dữ liệu mẫu đã tính tay (T16)                                               |

Vòng đời một lượt đặt (luồng 2 và 3):

![Trạng thái lượt đặt sân](images/trang-thai-luot-dat.png)

Lượt đặt chỉ ra khỏi Chờ cọc theo hai hướng: đủ cọc thì Đã xác nhận, quá 10 phút thì Hết hạn. Từ Đã xác nhận có ba lối ra: check-in, vắng mặt, hoặc hủy; Hết hạn, Vắng mặt, Đã hủy và Hoàn thành là trạng thái cuối, không quay lại được.

## 6. Quy tắc nghiệp vụ và ràng buộc

Mọi quy tắc dưới đây phải do hệ thống cưỡng chế (nhập sai thì bị từ chối), không chỉ hiển thị cảnh báo. Các con số là bộ cấu hình thử nghiệm của báo cáo; chúng là tham số trung tâm chọn, phải đổi được mà không sửa mã.

### 6.1 Tham số cấu hình

| Tham số                                | Giá trị mặc định                                |
| -------------------------------------- | ----------------------------------------------- |
| Bước thời gian đặt sân                 | 30 phút                                         |
| Thời gian giữ chỗ chờ thanh toán       | 10 phút                                         |
| Cọc tối thiểu                          | 30% tiền sân                                    |
| Đặt trước tối đa                       | 30 ngày                                         |
| Nhắc lịch trước giờ chơi               | 60 phút                                         |
| Đệm vệ sinh giữa hai lượt              | 0 phút, tăng được theo từng sân                 |
| Hủy trước ít nhất 24 giờ               | Hoàn toàn bộ cọc                                |
| Hủy muộn hoặc vắng mặt                 | Phí hủy bằng số cọc đã yêu cầu                  |
| Trễ check-in quá                       | 15 phút thì tự chuyển Vắng mặt, ghi 1 điểm phạt |
| Điểm phạt bị khóa đặt online không cọc | Trên 3 điểm                                     |
| Chơi quá giờ tính phụ phí              | Quá 15 phút và sân kế tiếp đang trống           |

### 6.2 Quy tắc thời gian và xung đột

- Giờ bắt đầu phải nhỏ hơn giờ kết thúc và nằm trong giờ mở cửa; mỗi lượt tính từ giờ bắt đầu đến trước giờ kết thúc.
- Hai lượt liền kề chỉ hợp lệ khi đủ thời gian đệm vệ sinh.
- Thời gian lưu thống nhất và hiển thị theo múi giờ Asia/Ho\_Chi\_Minh.
- Lịch đặt, bảo trì và lịch định kỳ dùng cùng một cơ chế kiểm tra xung đột.
- Hai yêu cầu cùng giữ một slot: ghi nhận trước thì giữ, ghi nhận sau chuyển trạng thái Xung đột và gợi ý sân hoặc giờ trống gần nhất.
- Dời lịch là một giao dịch nguyên vẹn: giữ lịch mới và thả lịch cũ cùng lúc, lỗi thì lịch cũ giữ nguyên.

### 6.3 Quy tắc tiền và dữ liệu

Tiền lưu bằng số nguyên đồng Việt Nam; đơn giá, cọc, phí hủy, số tiền hoàn không âm; số lượng và thời lượng thuê lớn hơn 0; phần trăm nằm trong 0–100; mã sân, khách, lượt đặt, hóa đơn, giao dịch là duy nhất. Không gộp hồ sơ khách chỉ vì trùng số điện thoại khi chưa xác minh.

```latex
\text{Tổng phải trả} = \text{Tiền sân} + \text{Dịch vụ} + \text{Phí phát sinh} - \text{Giảm giá}
```

```latex
\text{Còn phải thu} = \text{Tổng phải trả} - (\text{Thu thành công} - \text{Hoàn thành công})
```

Nếu "Còn phải thu" âm thì ghi là tiền cần hoàn. Cọc dụng cụ có thể hoàn được theo dõi riêng, không tính vào doanh thu thuê.

### 6.4 Trạng thái

| Đối tượng                  | Các trạng thái hợp lệ                                                     |
| -------------------------- | ------------------------------------------------------------------------- |
| Lượt đặt                   | Chờ cọc, Đã xác nhận, Đang sử dụng, Hoàn thành, Đã hủy, Hết hạn, Vắng mặt |
| Thanh toán (quản lý riêng) | Chưa thu, Thu một phần, Đã thu đủ, Chờ hoàn, Đã hoàn                      |
| Sân                        | Trống, Đang dùng, Bảo trì                                                 |
| Dụng cụ thuê               | Sẵn sàng, Đang thuê, Hư hỏng/Mất                                          |

Hoàn thành lượt chơi không có nghĩa đã trả đủ tiền; hai trạng thái này độc lập.

### 6.5 Thay đổi theo thời gian

Bảng giá, lịch mở cửa, chính sách cọc/hủy và voucher phải có phiên bản theo ngày hiệu lực, và lượt đặt đã xác nhận giữ bản chụp giá và chính sách lúc đặt. Giao dịch thanh toán bất biến: sửa sai bằng giao dịch điều chỉnh, không sửa đè lên bản ghi cũ. Lịch sử trạng thái lượt đặt lưu lý do, người sửa, thời điểm.

### 6.6 Pháp lý

Phải có các điều sau: thu thập dữ liệu tối thiểu và thông báo mục đích; hiển thị giá, cọc, hủy, hoàn tiền trước khi khách xác nhận và lưu phiên bản điều khoản cùng thời điểm xác nhận; ghi nhận sự cố và chứng cứ mà không tự kết luận trách nhiệm pháp lý. Báo cáo viện dẫn Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP (hiệu lực từ 01/01/2026); nhóm nên tự kiểm tra lại văn bản gốc trước khi trích trong báo cáo cuối.

## 7. Đối tượng, dữ liệu và thiết kế hướng đối tượng

Hệ thống phải lưu ít nhất 9 nhóm dữ liệu dưới đây, đúng các trường mà Báo cáo lần 1 (mục 4.7) đã liệt kê; thêm trường được, bớt trường phải có lý do.

| Nhóm dữ liệu       | Trường bắt buộc                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Khách hàng         | Mã, họ tên, số điện thoại, email, mật khẩu (băm), điểm tích lũy, hạng hội viên, ngày tạo, trạng thái                           |
| Nhân viên          | Mã, họ tên, số điện thoại, CCCD/CMND, tên đăng nhập, mật khẩu (băm), vai trò, trạng thái                                       |
| Sân                | Mã, tên/số sân, loại môn, sức chứa/kích thước, vị trí, trạng thái, ảnh                                                         |
| Lượt đặt sân       | Mã, khách, sân, thời điểm tạo, ngày chơi, giờ bắt đầu/kết thúc, tiền cọc, tổng dự kiến, nhân viên tạo, trạng thái              |
| Bảng giá           | Mã, loại sân, khung giờ, loại ngày, đơn giá, ngày hiệu lực, ngày hết hạn                                                       |
| Thanh toán         | Mã giao dịch, mã lượt đặt hoặc hóa đơn, số tiền, phương thức, mã tham chiếu ngân hàng, thời gian, thu ngân, trạng thái         |
| Dụng cụ / hàng hóa | Mã, tên, loại (bán đứt / cho thuê), đơn vị, tồn, mức cảnh báo, giá bán, giá thuê, tình trạng                                   |
| Bảo trì / sự cố    | Mã, sân hoặc tài sản, thời gian báo, mức độ (thấp/trung bình/nghiêm trọng), mô tả, người báo, người xử lý, chi phí, trạng thái |
| Phản hồi           | Mã, khách, lượt đặt, điểm 1–5, nội dung, ngày gửi, trạng thái                                                                  |

Vì môn học là phương pháp phát triển phần mềm hướng đối tượng, dự án nên chứng minh được các điểm sau (đây là gợi ý của tài liệu này, chưa phải yêu cầu đã có trong báo cáo; hãy đối chiếu với đề cương môn):

- Có biểu đồ lớp khớp với mã nguồn: mỗi nhóm dữ liệu ở trên là một lớp, quan hệ (1–n, n–n) khớp với cách lưu.
- Quy tắc nghiệp vụ nằm trong lớp miền (ví dụ kiểm tra xung đột lịch, tính giá, tính phí hủy), không rải trong giao diện.
- Trạng thái lượt đặt, thanh toán, sân được đóng gói sao cho không nhảy trạng thái sai (ví dụ từ Đã hủy sang Đang sử dụng).
- Các biến thể có chung hành vi được tách bằng kế thừa hoặc giao diện (người dùng theo vai trò, phương thức thanh toán, cách tính giá), thêm biến thể mới không phải sửa luồng chính.

## 8. Yêu cầu phi chức năng

Báo cáo lần 1 nêu rất ít yêu cầu phi chức năng, nên bảng dưới đây ghi rõ mục nào lấy từ báo cáo, mục nào là đề xuất của tài liệu này (các con số đề xuất cần nhóm chốt lại).

| Mã  | Yêu cầu                                                                                      | Ưu tiên | Nguồn                      | Cách kiểm tra                                       |
| --- | -------------------------------------------------------------------------------------------- | ------- | -------------------------- | --------------------------------------------------- |
| N1  | Phân quyền được cưỡng chế ở phía máy chủ, không chỉ ẩn nút trên giao diện                    | P0      | Báo cáo                    | Gọi trực tiếp đường dẫn của vai trò khác bị từ chối |
| N2  | Mật khẩu lưu dạng băm; không in mật khẩu hay thông tin thẻ ra nhật ký                        | P0      | Đề xuất                    | Xem cơ sở dữ liệu và nhật ký                        |
| N3  | Giao dịch thanh toán bất biến; thông báo thanh toán gửi lặp chỉ ghi một lần                  | P0      | Báo cáo                    | Gửi cùng một thông báo 2 lần, số tiền không đổi     |
| N4  | Hai người đặt cùng slot cùng lúc: chỉ một người thành công                                   | P0      | Báo cáo                    | Chạy 2 phiên song song đặt cùng slot                |
| N5  | Mọi thao tác về tiền, lịch, quyền đều có nhật ký không sửa được                              | P0      | Báo cáo                    | Tra nhật ký theo mã lượt đặt                        |
| N6  | Thời gian lưu và hiển thị nhất quán theo Asia/Ho\_Chi\_Minh                                  | P0      | Báo cáo                    | Đặt sát nửa đêm vẫn đúng ngày                       |
| N7  | Khách xem được lịch trống và đặt sân trên điện thoại; nhân viên dùng máy tính, máy tính bảng | P1      | Báo cáo (thiết bị quản lý) | Mở trên điện thoại và máy tính, không vỡ bố cục     |
| N8  | Lưới lịch tải trong khoảng 2 giây với dữ liệu mẫu 20 sân × 30 ngày                           | P1      | Đề xuất                    | Đo thời gian tải trên máy demo                      |
| N9  | Thu thập dữ liệu tối thiểu, có điều khoản hiển thị trước khi khách xác nhận                  | P0      | Báo cáo                    | Điều khoản hiện ở bước xác nhận, có lưu phiên bản   |
| N10 | Dữ liệu mẫu và câu lệnh nạp dữ liệu để người khác chạy lại được trong dưới 10 phút           | P0      | Đề xuất                    | Một thành viên khác cài và chạy theo hướng dẫn      |

## 9. Sản phẩm bàn giao

Chỉ có Báo cáo lần 1 là chắc chắn đã có. Tên "Lần 1" cho thấy còn các lần sau, nhưng nội dung từng lần không nằm trong file nên các dòng còn lại là giả định theo thông lệ một đồ án môn phương pháp hướng đối tượng. Hãy đối chiếu với yêu cầu chính thức của giảng viên.

| Sản phẩm                               | Nội dung tối thiểu                                                                      | Chắc chắn? |
| -------------------------------------- | --------------------------------------------------------------------------------------- | ---------- |
| Báo cáo lần 1: yêu cầu và tính khả thi | Đã có (file bạn gửi)                                                                    | Có         |
| Báo cáo phân tích và thiết kế          | Use case, biểu đồ lớp, trình tự cho các luồng P0, sơ đồ dữ liệu                         | Giả định   |
| Mã nguồn chạy được                     | Nhánh chính biên dịch được, có hướng dẫn cài đặt trong README                           | Giả định   |
| Dữ liệu mẫu                            | Ít nhất 20 sân, 3 môn, 30 khách, 100 lượt đặt trải nhiều trạng thái, một vài ca đã chốt | Đề xuất    |
| Kịch bản demo                          | Chạy được 6 luồng ở mục 5 theo đúng thứ tự trong không quá 20 phút                      | Đề xuất    |
| Báo cáo kiểm thử                       | Bảng ca kiểm thử theo mã yêu cầu, kết quả đạt/không đạt, lỗi còn tồn                    | Giả định   |
| Hướng dẫn sử dụng                      | Mỗi vai trò một trang hướng dẫn các việc chính                                          | Đề xuất    |
| Slide thuyết trình                     | Vấn đề, giải pháp, demo, kết quả, hạn chế                                               | Giả định   |

## 10. Kiểm thử và nghiệm thu

Ngưỡng đề xuất để đánh dấu xong: 100% ca kiểm thử P0 đạt, ít nhất 80% ca P1 đạt, không còn lỗi chặn; lỗi nhỏ còn lại phải liệt kê trong báo cáo kiểm thử. Mỗi ca dưới đây lấy từ các kịch bản lệch luồng mà báo cáo (mục 6.5) đã mô tả, nên chạy được là bằng chứng rõ nhất.

| Mã ca | Kịch bản                                                      | Kết quả mong đợi                                                     | Liên quan  |
| ----- | ------------------------------------------------------------- | -------------------------------------------------------------------- | ---------- |
| T1    | Khách đặt sân online, trả cọc thành công                      | Đơn Đã xác nhận, slot bị khóa, khách nhận thông báo                  | C2, D1     |
| T2    | Khách đặt rồi bỏ dở, không trả cọc trong 10 phút              | Đơn Hết hạn, slot trống lại                                          | C5         |
| T3    | Hai phiên đặt cùng sân cùng giờ                               | Một đơn thành công, đơn sau Xung đột kèm gợi ý thay thế              | N4         |
| T4    | Đặt ngoài giờ mở cửa, hoặc giờ bắt đầu ≥ giờ kết thúc         | Bị từ chối, có thông báo lý do                                       | B3         |
| T5    | Khách không check-in sau 15 phút                              | Vắng mặt, sân trống, +1 điểm phạt                                    | C6, F3     |
| T6    | Hủy trước 24 giờ, và hủy muộn                                 | Lần đầu hoàn toàn bộ cọc; lần sau mất cọc                            | C4, D4     |
| T7    | Thông báo thanh toán gửi lặp                                  | Tiền chỉ ghi một lần                                                 | D1, N3     |
| T8    | Hóa đơn gộp có sân, 2 nước, 1 vợt thuê, cọc đã trả, 1 voucher | Đúng công thức ở mục 6.3, số dư không âm bất thường                  | D3, E1, E2 |
| T9    | Trả vợt bị hỏng                                               | Tồn giảm, có phiếu báo hỏng, đề xuất mức đền được nhân viên xác nhận | E5         |
| T10   | Báo sự cố trên một sân đang có 3 lượt đặt tương lai           | Sân sang Bảo trì, không nhận đặt mới, 3 lượt được liệt kê và xử lý   | G2, G3     |
| T11   | Chốt ca có chênh lệch tiền mặt                                | Bắt buộc nhập lý do và người phụ trách                               | D5         |
| T12   | Nhân viên lễ tân mở trang báo cáo doanh thu                   | Bị từ chối                                                           | A2, N1     |
| T13   | Dời lịch sang slot đã có người, và dời giữa chừng bị lỗi      | Lịch cũ giữ nguyên                                                   | C4         |
| T14   | Đổi bảng giá sau khi có lượt đã xác nhận                      | Lượt cũ giữ giá cũ, lượt mới dùng giá mới                            | B2         |
| T15   | Cổng thanh toán lỗi (mô phỏng)                                | Ẩn phương thức lỗi, cho giữ chỗ và trả tiền mặt                      | D6         |
| T16   | Doanh thu và tỷ lệ lấp đầy trên dữ liệu mẫu                   | Khớp số đã tính tay                                                  | I1, I2     |

## 11. Ngoài phạm vi

Những mục dưới đây không cần làm để đánh dấu xong, dù báo cáo có nhắc đến:

- **Quản lý nhiều chi nhánh** (mức 3): nhóm đã loại trừ vì dữ liệu lớn, phân quyền và đồng bộ phức tạp.
- **Thanh toán thật**: mọi thanh toán (cổng online, QR, POS) đều giả lập, đã được giảng viên cho phép; SMS và Zalo cũng giả lập. Chỉ email là gửi thật (mục 12).
- **Hóa đơn điện tử hợp pháp / hóa đơn VAT**: phiếu thanh toán chỉ là chứng từ nội bộ.
- **Điều khiển đèn thông minh / IoT** và đèn chớp báo sắp hết giờ: báo cáo nêu ý tưởng, không mô tả như yêu cầu bắt buộc.
- **Chấm công và tính lương**: chỉ nêu trong hiện trạng thủ công; phần mềm của nhóm chỉ có ca làm việc và giao ca.
- **Ghép sân, bảng tin cạ chơi và mở lớp học (đã bỏ theo quyết định của nhóm), tổ chức giải đấu** (H2), và quản lý hạn sử dụng hàng hóa.
- **Ứng dụng di động riêng**: báo cáo chỉ nói Web/Portal; chỉ cần giao diện web dùng tốt trên điện thoại (N7).

## 12. Công nghệ, triển khai và website thật

Giảng viên yêu cầu sản phẩm là một **website thật**: chạy trên Internet ở một URL công khai, dữ liệu lưu thật, người dùng thật đăng ký và đăng nhập được, không phải bản mockup hay chỉ chạy trên máy cá nhân. Nhóm chọn Next.js + Supabase.

| Thành phần           | Lựa chọn                                                                                                                                                 | Đáp ứng            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Giao diện và máy chủ | Next.js (TypeScript); Route Handler nhận thông báo từ cổng thanh toán                                                                                    | Mọi màn hình; D1   |
| Logic nghiệp vụ      | Lớp TypeScript miền: bảng giá, chính sách hủy, máy trạng thái lượt đặt, hóa đơn                                                                          | Mục 7, biểu đồ lớp |
| Cơ sở dữ liệu        | Supabase Postgres: ràng buộc loại trừ chống trùng lịch; unique mã giao dịch; bảng thanh toán và nhật ký chỉ thêm; tiền kiểu số nguyên VNĐ; `timestamptz` | N3–N6, G4, T3, T7  |
| Xác thực, phân quyền | Supabase Auth + row-level security, cột vai trò cho nhân viên                                                                                            | A1–A3, N1          |
| Thời gian thực       | Supabase Realtime                                                                                                                                        | C1, G5             |
| Hẹn giờ              | `pg_cron` chạy mỗi phút                                                                                                                                  | C5, C6, C8         |
| Thao tác nhiều bước  | Hàm Postgres gọi qua RPC (chạy trong một giao dịch)                                                                                                      | C4, T13            |
| Email                | SMTP thật cho xác minh tài khoản, đặt lại mật khẩu, xác nhận và nhắc lịch                                                                                | A1, C8             |
| Triển khai           | Vercel + Supabase cloud                                                                                                                                  | W1                 |
| Kiểm thử             | Vitest cho lớp miền; Playwright cho T1–T16                                                                                                               | Mục 10             |

"Website thật" thêm các yêu cầu **P0** sau:

- **W1:** Có URL công khai qua HTTPS, mở được từ máy bất kỳ mà không cần chạy trên máy của thành viên nào.
- **W2:** Một dự án Supabase cloud dùng chung cho phát triển và demo (quyết định của nhóm 01/12); thử nghiệm phá dữ liệu làm trên Supabase local; trước ngày demo nạp lại dữ liệu mẫu sạch.
- **W3:** Email gửi thật: xác minh tài khoản, đặt lại mật khẩu, xác nhận đặt sân.
- **W4:** Có trang công khai: giới thiệu, bảng giá, quy định, chính sách bảo mật và điều khoản (N9).
- **W5:** Khóa bí mật (service role của Supabase, khóa cổng thanh toán) chỉ nằm trong biến môi trường phía máy chủ, không có trong mã trình duyệt hay trong repo.
- **W6:** Dùng tốt trên điện thoại (N7 nâng lên P0).
- **W7:** Sẵn sàng ngày demo: chạy thử trên URL thật trước 1 ngày. Gói miễn phí của Supabase có thể tạm dừng dự án khi lâu không dùng, nên kiểm tra giới hạn hiện hành.

Thanh toán được phép giả lập, không có tiền thật. Nhóm tự làm một **cổng thanh toán giả**: một trang "thanh toán" có nút Thành công / Thất bại / Treo, sau đó gửi thông báo (webhook) về Route Handler giống cổng thật, kèm mã giao dịch. Nhờ vậy vẫn kiểm thử được D1, D6, T7, T15 (gửi lặp, lỗi, treo). QR tĩnh và POS cũng giả lập: lễ tân nhập mã tham chiếu bất kỳ rồi bấm xác nhận (D2). Nhãn "Thanh toán thử nghiệm" phải hiện rõ trên màn hình thanh toán để không ai nhầm là thu tiền thật.

## 13. Checklist cuối cùng

Tick hết các mục dưới đây thì đánh dấu dự án xong.

- [ ] Tất cả yêu cầu P0 ở mục 3 (A1–A4, B1–B3, C1–C6, D1–D5, D7, E1–E3, F1, G1–G4, I1–I3) chạy được trên bản demo
- [ ] 6 luồng nghiệp vụ ở mục 5 chạy xuyên suốt, không phải sửa dữ liệu bằng tay giữa chừng
- [ ] Mọi quy tắc ở mục 6 bị hệ thống cưỡng chế; các tham số ở 6.1 đổi được mà không sửa mã
- [ ] 5 vai trò nhân viên và 2 loại khách đúng quyền (T12 đạt)
- [ ] 9 nhóm dữ liệu đủ trường; biểu đồ lớp khớp mã nguồn
- [ ] Yêu cầu phi chức năng P0 (N1–N6, N9, N10) đạt
- [ ] 16 ca kiểm thử T1–T16 đã chạy; 100% ca P0 đạt, ≥ 80% ca P1 đạt
- [ ] Dữ liệu mẫu nạp được bởi người khác trong dưới 10 phút
- [ ] Website thật chạy trên URL công khai và đạt W1–W7; đã demo thử đủ 20 phút trên URL đó, cả nhóm xem
- [ ] Đủ sản phẩm bàn giao ở mục 9 theo yêu cầu chính thức của giảng viên
- [ ] Mục P1 chưa làm đã được liệt kê trong báo cáo cuối kèm lý do

### Câu hỏi cần nhóm chốt

- Hạn nộp từng lần báo cáo và ngày demo là khi nào? Báo cáo lần 1 không nêu.
- Đã chốt nền tảng: website thật bằng Next.js + Supabase (mục 12). Thanh toán được phép giả lập hoàn toàn.
- Giảng viên yêu cầu những tài liệu UML nào cụ thể?
- Báo cáo mâu thuẫn: mục 5.5 nói hệ thống tự cộng tiền đền bù vào hóa đơn, còn mục 6.4 nói hệ thống không tự áp mức bồi thường khi các bên chưa thống nhất. Tài liệu này chọn cách đề xuất rồi nhân viên xác nhận (E5); nhóm nên thống nhất.
- Hóa đơn đỏ (VAT): mục 4.5 nói Kế toán xuất hóa đơn VAT, còn mục 6.4 nói nguyên mẫu không phải hệ thống phát hành hóa đơn hợp pháp. Tài liệu này để VAT ngoài phạm vi.
- Thời gian giữ chỗ: mục 6.2 ghi 10 phút, mục 6.5 ghi 5–10 phút. Tài liệu này dùng 10 phút.
- Trạng thái "Xung đột": có trong mục 5.5 và 6.5 nhưng không có trong danh sách trạng thái chính thức ở mục 6.3. Nhóm cần thêm vào danh sách hoặc coi xung đột là một lượt đặt bị từ chối.
- Phân công: 5 người, khoảng 9 module. Gợi ý mỗi người một mảng: đặt sân và lịch; thanh toán, hóa đơn, chốt ca; kho, F&B, cho thuê; tài khoản, quyền, CRM; báo cáo, sự cố và phụ trách kiểm thử.
