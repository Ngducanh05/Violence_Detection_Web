# 🛡️ Violence Detection System (VDA) - Frontend

Hệ thống nhận diện và cảnh báo bạo lực sớm qua luồng video (Camera) sử dụng công nghệ AI Deep Learning. Đây là mã nguồn Frontend (Giao diện người dùng) của dự án.

## 🚀 Công nghệ sử dụng (Tech Stack)
* **Core:** React 18, TypeScript, Vite
* **UI Framework:** Ant Design (antd), Tailwind CSS (tùy chỉnh cục bộ)
* **Animation & 3D:** Framer Motion, GSAP, Three.js (@react-three/fiber)
* **State Management:** Zustand
* **API Client:** Axios
* **Đa ngôn ngữ (i18n):** React-i18next

---

## 🛠️ Hướng dẫn cài đặt và Khởi chạy
Dự án sử dụng `npm` và quản lý các thư viện (dependencies) thông qua `package.json`.

1. Mở Terminal tại thư mục gốc của dự án.
2. Cài đặt toàn bộ thư viện tự động:
   ```bash
   npm install

   run hệ thống: npm run dev 

   admin_test là tài khoản admin
   user_test là tài khoản user 
   pass gì cũng được
------------------------------------

Danh sách các Endpoints mà Frontend đang chờ Backend xử lý để hệ thống có thể hoạt động hoàn chỉnh:
1. Authentication & Profile (Xác thực & Hồ sơ)
POST /auth/login: Nhận { email, password } ➔ Trả về { access_token: "..." }.

POST /auth/register: Nhận { email, username, phone, password }.

GET /profile/me: Lấy thông tin user hiện tại (Gửi kèm Token ở Header). Trả về: { id, username, email, role: "admin" | "user", phone }.

PUT /profile/me: Cập nhật thông tin cá nhân.

PUT /profile/me/password: Đổi mật khẩu nhận { current_password, new_password }.

2. Video & Analysis (Quản lý & Phân tích Video)
GET /videos: Lấy danh sách lịch sử Video đã phân tích.

POST /videos/upload: Upload video mới lên để AI xử lý (Gửi dạng multipart/form-data, tên field: video).

DELETE /videos/:id: Xóa video khỏi lịch sử (Soft-delete).

3. Reports (Báo cáo vi phạm)
GET /reports: Lấy danh sách báo cáo.

POST /reports/export/:id: Xuất báo cáo dạng PDF. (Endpoint này cần trả về định dạng file Blob/PDF để FE tải xuống).

DELETE /reports/:id: Xóa báo cáo.

4. Machine Learning Review (Dành riêng cho Admin)
GET /ml/events: Lấy danh sách các sự kiện AI bắt lỗi cần con người duyệt lại.

POST /ml/events/:id/review: Gửi quyết định phê duyệt của Admin (Approve/Reject).

5. System Users (Dành riêng cho Admin)
GET /admin/users: Lấy danh sách tài khoản trong hệ thống.

PATCH /admin/users/:id/status: Khóa (blocked) hoặc Mở khóa (active) tài khoản.

PATCH /admin/users/:id/role: Cấp quyền (admin hoặc user).

6. Dashboard Stats (Thống kê tổng quan)
GET /stats/overview: Lấy dữ liệu cho 2 biểu đồ phân tích xu hướng (ActivityChart) và tỷ lệ (ViolencePieChart).