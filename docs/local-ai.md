# FunnyOVS với Qwen3 4B trên Windows

Chế độ này dùng mô hình đã huấn luyện sẵn. Máy chủ FunnyOVS chỉ nhận kết nối tại 127.0.0.1:8788 và gửi yêu cầu AI đến llama.cpp tại 127.0.0.1:8174. Nếu thiếu Qwen, yêu cầu AI sẽ thất bại. Không cần tài khoản hoặc API key đám mây.

## Cài đặt

1. Cài Node.js 24, chạy `npm ci` và `npm run build` trong kho FunnyOVS.
2. Tạo thư mục `FunnyOVS-Local` cùng cấp với thư mục kho.
3. Lưu [Qwen3-4B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-4B-GGUF) trực tiếp trong FunnyOVS-Local. SHA-256 của bản đã thử là `7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5`.
4. Giải nén [llama.cpp bản Windows Vulkan b13358](https://github.com/ggml-org/llama.cpp/releases/tag/b13358) sao cho có `FunnyOVS-Local/runtime/llama-server.exe` và các DLL đi kèm.
5. Chạy `.\scripts\local-ai.ps1` bằng PowerShell. Mở [thẻ AI](http://127.0.0.1:8788/office-3d/?tab=ai) nếu trình duyệt chưa mở. Dùng `.\scripts\local-ai.ps1 -Stop` để dừng cả hai tiến trình sau khi hoàn tất công việc.

## Phạm vi

- Script bật `OFFICE_LOCAL_ONLY=1` cho phiên chạy này. Khởi động ứng dụng thông thường vẫn dùng cấu hình nhà cung cấp ban đầu.
- Mô hình có cửa sổ 8192 token, xử lý một yêu cầu mỗi lần và tự ngủ sau 120 giây rảnh. Lần hỏi kế tiếp sẽ mất thêm thời gian nạp lại.
- Chat chỉ xử lý văn bản. Gửi tối đa 2000 ký tự mỗi lượt và giữ tối đa ba cặp hỏi đáp gần nhất trong giới hạn 5000 ký tự ngữ cảnh gửi đi. Đổi thẻ trong ứng dụng sẽ xóa lịch sử chat.
- Chế độ này giới hạn tuyến gọi AI. Các tính năng độc lập như duyệt web, email, GitHub vẫn có thể dùng mạng khi được sử dụng.
- Dữ liệu của phiên bản này nằm trong `FunnyOVS-Local/office`. Xem các tệp *.err.log trong FunnyOVS-Local khi không khởi động được.
