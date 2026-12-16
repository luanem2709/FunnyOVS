# FunnyOVS với Qwen3 4B trên Windows

Chế độ này dùng mô hình đã huấn luyện sẵn. Máy chủ FunnyOVS chỉ nhận kết nối tại 127.0.0.1:8788 và gửi yêu cầu AI đến llama.cpp tại 127.0.0.1:8174. Nếu thiếu Qwen, yêu cầu AI sẽ thất bại. Không cần tài khoản hoặc API key đám mây.

## Cài đặt

1. Cài Node.js 24, chạy `npm ci` và `npm run build` trong kho FunnyOVS.
2. Tạo thư mục `FunnyOVS-Local` cùng cấp với thư mục kho.
3. Lưu [Qwen3-4B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-4B-GGUF) trực tiếp trong FunnyOVS-Local. SHA-256 của bản đã thử là `7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5`.
4. Giải nén [llama.cpp bản Windows Vulkan b13358](https://github.com/ggml-org/llama.cpp/releases/tag/b13358) sao cho có `FunnyOVS-Local/runtime/llama-server.exe` và các DLL đi kèm.
5. Đặt tên thư mục kho là `FunnyOVS`. Chạy `.\scripts\install-local-desktop.ps1` bằng PowerShell sau khi dựng giao diện. Giữ nguyên cả hai thư mục cạnh nhau. Bản cài này dùng Node.js, mã nguồn và thư viện trong kho.
6. Mở **FunnyOVS Local** trên Desktop hoặc `FunnyOVS-Local\App\FunnyOVS.exe`. Ứng dụng khởi động Qwen và máy chủ nội bộ, mở thành phố 3D trong cửa sổ Electron. Chọn tòa nhà có biển hoặc tên phòng trên thanh dưới để vào làm việc. Bấm **Thành phố** để quay lại. Dùng thanh bên trái để mở AI, tổ chức, CRM, nhật ký và tổng quan. Thu gọn bảng AI giữ lại hội thoại cho tới khi đổi thẻ hoặc tải lại ứng dụng.
7. Nút X thu ứng dụng xuống khay. Nhấp phải biểu tượng FunnyOVS và chọn **Thoát hẳn** để dừng cả ứng dụng và các dịch vụ sau khi hoàn thành công việc. Khi nâng cấp, thoát hẳn rồi dựng và chạy lại script cài đặt.

## JCode trên Windows x64

Chạy `.\scripts\install-jcode.ps1` một lần để tải [JCode v1.9.0](https://github.com/1jehuang/jcode/releases/tag/v1.9.0) vào `FunnyOVS-Local\jcode`. Trình cài và máy chủ kiểm tra SHA-256 trước khi dùng. Bản phát hành được chọn cố định, không tự cập nhật.

Trong **AI → JCode**, nhập yêu cầu và dán mã hoặc chọn một tệp nguồn UTF-8 tối đa 2800 ký tự. Có thể chọn viết hàm, đề xuất sửa lỗi hoặc soạn kiểm thử. JCode chạy từng yêu cầu độc lập với Qwen3-4B qua llama.cpp. Chỉ yêu cầu hiện tại cùng nội dung tệp đính kèm được gửi đi. Thời gian tối đa mỗi lượt là 120 giây.

Mỗi lần chạy dùng thư mục tạm riêng, tắt công cụ, cập nhật và đo từ xa. Lời nhắc được truyền dưới dạng đối số tiến trình cục bộ, nên không nhập khóa hoặc thông tin nhạy cảm. JCode không tự chạy kiểm thử, sửa tệp gốc hoặc đọc cả kho. Sao chép kết quả hoặc duyệt và lưu thành bản nháp Markdown hay TXT trong thư mục làm việc.

## Phạm vi

- Script bật `OFFICE_LOCAL_ONLY=1` cho phiên chạy này. Khởi động ứng dụng thông thường vẫn dùng cấu hình nhà cung cấp ban đầu.
- Mô hình có cửa sổ 8192 token, xử lý một yêu cầu mỗi lần và tự ngủ sau 120 giây rảnh. Lần hỏi kế tiếp sẽ mất thêm thời gian nạp lại.
- Gửi tối đa 2000 ký tự mỗi lượt. Ngữ cảnh gồm tối đa ba cặp hỏi đáp trước và câu hiện tại, tổng cộng tối đa 5000 ký tự. Đổi thẻ trong ứng dụng sẽ xóa lịch sử chat.
- **Đính kèm** cho phép bạn chọn một tệp TXT hoặc MD mã UTF-8 tối đa 2800 ký tự. Nội dung chỉ gửi cho Qwen khi bạn gửi câu hỏi. Dùng **Xóa chat** để bỏ ngữ cảnh tài liệu sau khi hoàn tất.
- Chọn **Lưu thành tệp** dưới câu trả lời, sửa nội dung và tên rồi bấm **Lưu tệp mới**. Chỉ tạo TXT hoặc MD trong thư mục làm việc, không ghi đè. Thư mục mặc định là `FunnyOVS-Local/office/workspace`.
- Chọn **Mở trên máy** hoặc gõ riêng một lệnh như “mở Notepad”, “mở máy tính”, “mở Chrome”, “mở thư mục làm việc”. Kiểm tra đích rồi chọn **Mở** hoặc **Hủy**. Lệnh được nhận diện trực tiếp từ câu nhập khi không đính kèm tài liệu. Nội dung tài liệu và phản hồi của mô hình không được thực thi. Chrome mở trang trống và cần được cài ở Program Files. Tính năng chỉ khởi chạy ứng dụng, không nhập liệu bên trong.
- Chế độ này giới hạn tuyến gọi AI. Các tính năng độc lập như duyệt web, email, GitHub vẫn có thể dùng mạng khi được sử dụng.
- Dữ liệu của phiên bản này nằm trong `FunnyOVS-Local/office`. Xem các tệp *.err.log trong FunnyOVS-Local khi không khởi động được.
