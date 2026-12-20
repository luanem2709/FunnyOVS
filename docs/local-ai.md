# FunnyOVS với Qwen3 4B trên Windows

Chế độ này dùng mô hình đã huấn luyện sẵn. Máy chủ FunnyOVS chỉ nhận kết nối tại 127.0.0.1:8788 và gửi yêu cầu AI đến llama.cpp tại 127.0.0.1:8174. Nếu thiếu Qwen, yêu cầu AI sẽ thất bại. Không cần tài khoản hoặc API key đám mây.

## Tài nguyên và dừng tác vụ

Ứng dụng chỉ dựng cảnh đang xem. Khi mở thành phố, mô hình nhân viên và nội thất chỉ được nạp lúc vào văn phòng. Lần chuyển cảnh có thể mất một lúc. Khi bạn ngừng điều khiển camera, cảnh 3D nhắm tới 30 khung hình/giây, hoặc 10 nếu bật giảm chuyển động. Vòng lặp vẽ tạm dừng khi cửa sổ bị ẩn. Các tác vụ AI vẫn tiếp tục chạy khi thu ứng dụng xuống khay.

**Dừng khẩn cấp** gửi tín hiệu hủy đến Qwen, JCode và các tác vụ đang chạy. Các bước tiếp theo trong nhóm bị hủy và câu trả lời muộn bị bỏ qua. Tệp đã lưu trước khi hủy vẫn được giữ lại. Sau khi tiếp tục hoạt động, hãy giao lại việc nếu muốn chạy lại.

## Cài đặt

1. Cài Node.js 24, chạy `npm ci` và `npm run build` trong kho FunnyOVS.
2. Tạo thư mục `FunnyOVS-Local` cùng cấp với thư mục kho. Khi khởi động, ứng dụng tìm Node 24 trong PATH, đường dẫn cài đặt đã lưu và cuối cùng là gói Codex đang cài trên Windows nếu có. Nếu không tìm thấy, hãy cài Node 24 và chạy lại trình cài đặt bên dưới.
3. Lưu [Qwen3-4B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-4B-GGUF) trực tiếp trong FunnyOVS-Local. SHA-256 của bản đã thử là `7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5`.
4. Giải nén [llama.cpp bản Windows Vulkan b13358](https://github.com/ggml-org/llama.cpp/releases/tag/b13358) sao cho có `FunnyOVS-Local/runtime/llama-server.exe` và các DLL đi kèm.
5. Đặt tên thư mục kho là `FunnyOVS`. Chạy `.\scripts\install-local-desktop.ps1` bằng PowerShell sau khi dựng giao diện. Giữ nguyên cả hai thư mục cạnh nhau. Bản cài này dùng Node.js, mã nguồn và thư viện trong kho.
6. Mở **FunnyOVS Local** trên Desktop hoặc `FunnyOVS-Local\App\FunnyOVS.exe`. Ứng dụng khởi động Qwen và máy chủ nội bộ, mở thành phố 3D trong cửa sổ Electron. Chọn tòa nhà có biển hoặc tên phòng trên thanh dưới để vào làm việc. Bấm **Thành phố** để quay lại. Dùng thanh bên trái để mở AI, tổ chức, CRM, nhật ký và tổng quan. Thu gọn bảng AI giữ lại hội thoại cho tới khi đổi thẻ hoặc tải lại ứng dụng.
7. Nút X thu ứng dụng xuống khay. Nhấp phải biểu tượng FunnyOVS và chọn **Thoát hẳn** để dừng cả ứng dụng và các dịch vụ sau khi hoàn thành công việc. Khi nâng cấp, thoát hẳn rồi dựng và chạy lại script cài đặt.

## JCode trên Windows x64

Chạy `.\scripts\install-jcode.ps1` một lần để tải [JCode v1.9.0](https://github.com/1jehuang/jcode/releases/tag/v1.9.0) vào `FunnyOVS-Local\jcode`. Trình cài và máy chủ kiểm tra SHA-256 trước khi dùng. Bản phát hành được chọn cố định, không tự cập nhật.

Trong **AI → JCode**, nhập yêu cầu và dán mã hoặc chọn một tệp nguồn UTF-8 tối đa 2800 ký tự. Có thể chọn viết hàm, đề xuất sửa lỗi hoặc soạn kiểm thử. JCode chạy từng yêu cầu độc lập với Qwen3-4B qua llama.cpp. Chỉ yêu cầu hiện tại cùng nội dung tệp đính kèm được gửi đi. Thời gian tối đa mỗi lượt là 120 giây.

Mỗi lần chạy dùng thư mục tạm riêng, tắt công cụ, cập nhật và đo từ xa. Lời nhắc được truyền dưới dạng đối số tiến trình cục bộ, nên không nhập khóa hoặc thông tin nhạy cảm. JCode không tự chạy kiểm thử, sửa tệp gốc hoặc đọc cả kho. Sao chép kết quả hoặc duyệt và lưu thành bản nháp Markdown hay TXT trong thư mục làm việc.

## Giao việc cho nhóm AI

Trong ứng dụng Windows mở **Tổ chức** và chọn **Văn phòng** hoặc **Lập trình**. Nhập mục tiêu hoặc chọn **Mẫu** để thêm gợi ý vào cuối nội dung đang soạn. Bấm **Đính kèm** hoặc thả một tệp văn bản UTF-8 vào ô soạn. Tệp tối đa 3800 ký tự, toàn bộ yêu cầu tối đa 4000 ký tự kể cả phần đánh dấu tệp. Bấm **Giao cho nhóm** hoặc nhấn **Ctrl + Enter**. Bạn có thể chuyển tab hoặc thu gọn bảng trong khi chờ. Yêu cầu chưa gửi được giữ trong phiên hiện tại.

Trong **Luồng việc**, việc đang chạy được ghim lên đầu. Chọn **Hủy việc** và xác nhận nếu muốn dừng riêng việc đó. Chọn **Xem kết quả** để đọc bản nháp, xem nhận xét, sao chép từng khối mã hoặc tải báo cáo.

| Bước | Văn phòng | Lập trình |
| --- | --- | --- |
| Phân tích | Chi dùng Qwen để chia nhỏ yêu cầu | Chi dùng Qwen để chia nhỏ yêu cầu |
| Thực hiện | Hà soạn báo cáo, bảng hoặc tài liệu bằng Qwen | Đức dùng JCode với Qwen để viết mã và ví dụ kiểm thử |
| Rà soát | Khoa đối chiếu bản nháp với yêu cầu | Khoa rà soát mã và đề xuất kiểm thử |

Ba vai trò dùng chung một mô hình theo lượt. Bấm từng bước để đọc kết quả. **Thư mục** mở nơi lưu tệp Markdown mới chứa bản nháp và ý kiến rà soát. Các khối JavaScript dạng script có nhãn js hoặc javascript được kiểm tra cú pháp bằng Node.js. Nhóm không chạy mã hay kiểm thử, ghi đè tệp gốc, gửi thư hoặc tự gọi công cụ ngoài. Kết quả AI có thể sai. Nội dung được lưu cục bộ trong lịch sử công việc và tệp kết quả, tránh đưa bí mật vào yêu cầu.

Nhóm xử lý một yêu cầu tại một thời điểm. Bước thất bại sẽ chặn các bước sau. **Dừng khẩn cấp** dừng các công việc của toàn ứng dụng. **Tùy chọn** mở cơ chế giao việc thông thường và lịch tự động, có phạm vi công cụ riêng.

## Phạm vi

- Script bật `OFFICE_LOCAL_ONLY=1` cho phiên chạy này. Khởi động ứng dụng thông thường vẫn dùng cấu hình nhà cung cấp ban đầu.
- Mô hình có cửa sổ 8192 token, xử lý một yêu cầu mỗi lần và tự ngủ sau 120 giây rảnh. Lần hỏi kế tiếp sẽ mất thêm thời gian nạp lại.
- Gửi tối đa 2000 ký tự mỗi lượt. Ngữ cảnh gồm tối đa ba cặp hỏi đáp trước và câu hiện tại, tổng cộng tối đa 5000 ký tự. Đổi thẻ trong ứng dụng sẽ xóa lịch sử chat.
- **Đính kèm** cho phép bạn chọn một tệp TXT hoặc MD mã UTF-8 tối đa 2800 ký tự. Nội dung chỉ gửi cho Qwen khi bạn gửi câu hỏi. Dùng **Xóa chat** để bỏ ngữ cảnh tài liệu sau khi hoàn tất.
- Chọn **Lưu thành tệp** dưới câu trả lời, sửa nội dung và tên rồi bấm **Lưu tệp mới**. Chỉ tạo TXT hoặc MD trong thư mục làm việc, không ghi đè. Thư mục mặc định là `FunnyOVS-Local/office/workspace`.
- Chọn **Mở trên máy** hoặc gõ riêng một lệnh như “mở Notepad”, “mở máy tính”, “mở Chrome”, “mở thư mục làm việc”. Kiểm tra đích rồi chọn **Mở** hoặc **Hủy**. Lệnh được nhận diện trực tiếp từ câu nhập khi không đính kèm tài liệu. Nội dung tài liệu và phản hồi của mô hình không được thực thi. Chrome mở trang trống và cần được cài ở Program Files. Tính năng chỉ khởi chạy ứng dụng, không nhập liệu bên trong.
- Chế độ này giới hạn tuyến gọi AI. Các tính năng độc lập như duyệt web, email, GitHub vẫn có thể dùng mạng khi được sử dụng.
- Dữ liệu của phiên bản này nằm trong `FunnyOVS-Local/office`. Xem các tệp *.err.log trong FunnyOVS-Local khi không khởi động được.
