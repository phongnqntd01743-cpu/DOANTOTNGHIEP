# PCForge - Production-Ready Hybrid E-Commerce & In-Store POS Commerce System

Hệ thống quản lý thương mại và bán lẻ linh kiện máy tính chuyên nghiệp, tích hợp song song hai kênh bán hàng:
1. **Cửa hàng trực tuyến (Online E-Commerce)** với mô phỏng 3D PC Builder thời gian thực (Three.js), giỏ hàng tính toán phía máy chủ, thanh toán COD và chuyển khoản VietQR chuẩn NAPAS 247 có xác thực đối soát tự động.
2. **Trạm bán hàng tại quầy (In-Store Point of Sale - POS)** dành cho nhân viên thu ngân tại showroom, hỗ trợ bán nhanh, tính tiền thừa, quét VietQR động, trừ kho tức thời và xuất hóa đơn in nhiệt / hóa đơn điện tử PDF.

Toàn bộ giao diện người dùng, màu sắc, phông chữ, responsive và trải nghiệm người dùng gốc (UI/UX) được **bảo toàn nguyên vẹn 100%**.

---

## 1. Công nghệ & Kiến trúc Hệ thống

- **Frontend:** HTML5 Semantic, CSS3 Native Variables, Responsive Grid/Flexbox, Vanilla JavaScript (ES6+), Three.js r128 + OrbitControls (Mô phỏng thùng PC 3D 360°).
- **Backend:** Node.js v25, Express.js, TypeScript.
- **Cơ sở dữ liệu & ORM:** Prisma ORM v6 kết nối Relational Database (Mặc định SQLite không cần cài đặt thêm server DB; hoàn toàn tương thích chuyển đổi sang PostgreSQL / SQL Server qua tệp `.env`).
- **Xác thực & Bảo mật (RBAC):** Băm mật khẩu bằng Bcrypt/Argon2, phân quyền 4 vai trò (`GUEST`, `CUSTOMER`, `SALES_STAFF`, `ADMIN`), xác thực kép Access Token (JWT) + Refresh Token (HttpOnly Cookie) chống giả mạo.
- **Xác thực dữ liệu:** Zod Schema Validation.
- **Thanh toán:**
  - **COD:** Thanh toán tiền mặt khi nhận hàng.
  - **VietQR:** Sinh mã QR thanh toán chuẩn NAPAS liên ngân hàng kèm mã tham chiếu duy nhất `PF-{ORDER_CODE}`, tích hợp Sandbox Adapter kiểm thử không cần nạp tiền thật.
  - **POS Cash:** Tính tiền khách đưa và tiền thối lại tự động.
- **Hóa đơn & Email:**
  - **PDFKit:** Tự động xuất file PDF hóa đơn bán hàng lưu trữ bất biến.
  - **Nodemailer:** Mẫu email HTML chuyên nghiệp thông báo đặt hàng, xác nhận thanh toán kèm hóa đơn đính kèm.

---

## 2. Hướng dẫn Khởi chạy Hệ thống

### 2.1 Cài đặt phụ thuộc & Chuẩn bị Cơ sở dữ liệu
```bash
# 1. Cài đặt các gói thư viện
npm install

# 2. Khởi tạo cấu trúc Database (SQLite)
npm run db:push

# 3. Nạp dữ liệu hạt giống (24 linh kiện gốc & 3 tài khoản mẫu)
npm run db:seed
```

### 2.2 Khởi chạy Server
```bash
# Chế độ phát triển (Live reload với tsx)
npm run dev

# Hoặc biên dịch TypeScript và chạy Production
npm run build
npm start
```

Sau khi chạy, máy chủ mở tại: **`http://localhost:4000`**

---

## 3. Các Trang Giao Diện & Truy Cập

| Phân hệ | Đường dẫn URL | Mô tả chức năng |
| :--- | :--- | :--- |
| **Cửa hàng Online** | [http://localhost:4000/index.html](http://localhost:4000/index.html) | Trang chủ mua sắm, danh mục linh kiện, Flash sale đếm ngược, sản phẩm hot. |
| **Danh mục sản phẩm** | [http://localhost:4000/products.html](http://localhost:4000/products.html) | Tìm kiếm, bộ lọc theo hãng, danh mục, khoảng giá, sắp xếp giá/đánh giá. |
| **PC Builder 3D** | [http://localhost:4000/builder.html](http://localhost:4000/builder.html) | Mô phỏng thùng máy 3D xoay 360°, đổi LED ARGB, kiểm tra tương thích socket/RAM/nguồn, thêm cả cấu hình vào giỏ. |
| **Giỏ hàng** | [http://localhost:4000/cart.html](http://localhost:4000/cart.html) | Xem giỏ hàng, tăng giảm số lượng, tính phí vận chuyển tự động. |
| **Thanh toán** | [http://localhost:4000/checkout.html](http://localhost:4000/checkout.html) | Điền thông tin giao hàng, chọn COD hoặc VietQR, quét mã QR có polling xác thực thời gian thực. |
| **Tài khoản** | [http://localhost:4000/auth.html](http://localhost:4000/auth.html) | Đăng nhập, đăng ký đo độ mạnh mật khẩu, khôi phục mật khẩu bằng OTP 6 số, xem hồ sơ và đơn hàng. |
| **Trạm POS tại quầy** | [http://localhost:4000/pos.html](http://localhost:4000/pos.html) | Dành cho Nhân viên bán hàng (`SALES_STAFF` / `ADMIN`), bán hàng tại quầy, tính tiền thối, in hóa đơn. |
| **Bảng Quản trị (Admin)**| [http://localhost:4000/admin.html](http://localhost:4000/admin.html) | Dành cho Quản trị viên (`ADMIN`), KPI doanh thu, quản lý đơn, điều chỉnh tồn kho kèm lý do, quản lý nhân sự. |

---

## 4. Tài khoản Demo cho các Vai trò (RBAC Demo Accounts)

Các tài khoản này được tạo tự động khi chạy lệnh `npm run db:seed`:

| Vai trò | Email đăng nhập | Mật khẩu | Quyền hạn chính |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (ADMIN)** | `admin@pcforge.vn` | `Admin@123456` | Toàn quyền quản trị hệ thống, xem doanh thu, cập nhật đơn hàng, điều chỉnh kho, thêm nhân viên. |
| **Nhân viên (SALES_STAFF)** | `staff@pcforge.vn` | `Staff@123456` | Đăng nhập vào trạm POS (`pos.html`), bán hàng tại quầy, tính tiền mặt/QR, in hóa đơn. |
| **Khách hàng (CUSTOMER)** | `customer@pcforge.vn` | `Customer@123456` | Mua sắm online, thanh toán COD/VietQR, xem lịch sử đơn hàng cá nhân, tải hóa đơn PDF của mình. |
| **Khách (GUEST)** | *(Không cần đăng nhập)* | — | Duyệt sản phẩm, tìm kiếm, trải nghiệm 3D PC Builder, thêm hàng vào giỏ hàng. |

---

## 5. Chạy Kiểm Thử Tự Động (Automated Test Suite)

Dự án bao gồm bộ kiểm thử tự động toàn diện kiểm tra tất cả các quy trình nghiệp vụ:
- Xác thực tài khoản hợp lệ / từ chối mật khẩu sai.
- Kiểm tra trùng email và quy trình OTP quên mật khẩu.
- Bộ lọc danh mục sản phẩm và nạp chi tiết linh kiện.
- Kiểm tra tính toán giỏ hàng máy chủ & ngưỡng miễn phí vận chuyển ($\ge 1.000.000$ ₫).
- Tạo đơn hàng Online với mã VietQR.
- Xác thực thanh toán VietQR và tự động xuất hóa đơn PDF.
- Tạo đơn bán hàng POS tiền mặt, tính tiền thối và trừ kho tức thì.
- Kiểm tra tính nguyên tử (atomic) và an toàn kho: Hủy đơn hàng tự động hoàn kho an toàn.

Chạy kiểm thử:
```bash
npm test
```
*Kết quả:* **13/13 ca kiểm thử đều đạt (PASSED ✓)**.

---

## 6. Danh sách REST API Endpoints

- **Auth:**
  - `POST /api/auth/register` — Đăng ký tài khoản
  - `POST /api/auth/login` — Đăng nhập
  - `POST /api/auth/google` — Đăng nhập Google
  - `POST /api/auth/logout` — Đăng xuất
  - `POST /api/auth/forgot-password` — Gửi mã OTP
  - `POST /api/auth/verify-otp` — Xác thực OTP
  - `POST /api/auth/reset-password` — Đặt mật khẩu mới
  - `GET /api/auth/me` — Lấy thông tin tài khoản hiện tại
- **Catalog & Inventory:**
  - `GET /api/products` — Danh sách sản phẩm (hỗ trợ lọc, tìm kiếm, sắp xếp, phân trang)
  - `GET /api/products/:id` — Chi tiết sản phẩm
  - `GET /api/categories` — Danh mục linh kiện
  - `GET /api/brands` — Danh sách thương hiệu
- **Cart & Orders:**
  - `POST /api/cart/validate` — Tính toán và xác thực lại giỏ hàng từ cơ sở dữ liệu
  - `POST /api/orders` — Đặt hàng Online (hỗ trợ COD và VietQR)
  - `GET /api/orders` — Lấy danh sách đơn hàng (Customer xem đơn của mình, Admin/Staff xem tất cả)
  - `GET /api/orders/:idOrCode` — Xem chi tiết đơn hàng
  - `PATCH /api/orders/:id/status` — Cập nhật trạng thái đơn hàng (ADMIN/STAFF)
  - `POST /api/orders/:id/cancel` — Yêu cầu hủy đơn và hoàn trả kho
- **Payments:**
  - `POST /api/payments/verify` — Xác nhận thanh toán (Webhook / Sandbox)
  - `GET /api/payments/status/:orderCode` — Thăm dò trạng thái thanh toán thời gian thực
- **Invoices:**
  - `GET /api/invoices/:idOrNumber` — Xem chi tiết hóa đơn
  - `GET /api/invoices/:idOrNumber/pdf` — Tải tệp hóa đơn PDF có bản quyền
- **POS:**
  - `POST /api/pos/orders` — Tạo đơn hàng tại quầy (tiền mặt / VietQR)
  - `GET /api/pos/summary` — Báo cáo doanh số ca làm việc hôm nay
- **Admin:**
  - `GET /api/admin/dashboard` — Số liệu KPI doanh thu, cảnh báo sắp hết kho
  - `PATCH /api/admin/inventory` — Điều chỉnh tồn kho kèm lý do lưu nhật ký kiểm toán
  - `GET /api/admin/employees` — Quản lý nhân viên
  - `POST /api/admin/employees` — Tạo mới nhân viên
  - `PATCH /api/admin/users/:id/status` — Kích hoạt hoặc khóa tài khoản
