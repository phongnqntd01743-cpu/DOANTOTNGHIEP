# EXISTING FEATURES INVENTORY: PCForge

**Document Version:** 1.0  
**Purpose:** Exhaustive catalog of every visual component, page layout, interaction, and user workflow currently existing in PCForge. All items documented here must be strictly preserved during full-stack transformation.

---

## 1. Global Components & Design System

### 1.1 Header & Navigation (`.site-header`)
- **Brand Identity:** SVG logo mark (polygon bolt icon) with text `PCForge` and subtitle `Build Your Dream PC`, linking to `index.html`.
- **Main Navigation Menu (`#mainNav`):**
  - "Trang chủ" (`index.html`)
  - "Linh kiện" (`products.html`, dropdown arrow indicator)
  - "PC Builder" (`builder.html`)
  - "Khuyến mãi" (`products.html?filter=sale`)
  - "Liên hệ" (`contact.html`)
- **Mobile Hamburger Button (`#mobileMenuBtn`):**
  - Toggles `.open` class on navigation bar on smaller viewports.
- **Global Search Input (`#globalSearch`, `#globalSearchBtn`):**
  - Input with magnifying glass SVG icon. Pressing Enter or clicking searches query `?q=` on `products.html`.
- **Dark / Light Theme Toggle (`#themeToggleBtn`):**
  - Displays `🌙` in Light mode and `☀️` in Dark mode.
  - Toggles `data-theme="dark"` attribute on `<html>` root.
  - Persists preference in `localStorage["pcforge_theme"]`.
  - Dispatches toast notification on toggle.
- **Account Action Button / User Header Wrapper (`.header-user-wrapper`):**
  - **Unauthenticated state:** Renders `.account-btn` with user profile SVG icon. Clicking opens modal or navigates to `auth.html`.
  - **Authenticated state:** Renders `.header-user-btn` displaying the user's avatar image or two-letter initial avatar, first name, and dropdown arrow.
  - **Interactive Dropdown Menu (`#headerUserDropdown`):**
    - User display card with Full Name and Email.
    - "Thông tin tài khoản" (`#btnOpenProfile`): Opens User Profile modal.
    - "Lịch sử đơn hàng" (`#btnOpenOrders`): Opens Order History modal.
    - "PC Builder của tôi": Links to `builder.html`.
    - "Đăng xuất" (`#btnLogout`): Clears session and instantly updates header UI without page refresh.
- **Shopping Cart Badge (`#cartBadge`, `.cart-btn`):**
  - Cart SVG icon linking to `cart.html`.
  - Dynamic pill badge showing current total quantity of items in cart.

### 1.2 Footer (`.site-footer`)
- Four-column responsive grid:
  1. Brand logo, slogan, and mission statement.
  2. "Khám phá" navigation links (Linh kiện, PC Builder, Khuyến mãi).
  3. "Hỗ trợ" policy links (Liên hệ, Chính sách, Bảo hành).
  4. "Liên hệ" contact info (`support@pcforge.local`, `1900 6868`, Đà Nẵng, Việt Nam).
- Copyright footer bar (`.footer-bottom`).

### 1.3 Toast Notification Engine (`#toast-container`)
- Floating toasts anchored to top/bottom right of viewport.
- Styled variations: `.success` (green), `.warning` (amber), `.danger` (red), `.info` (blue).
- Auto-dismiss after 2600ms with fade-out transition.

---

## 2. Page-by-Page Feature Inventory

### 2.1 Homepage (`index.html`)
1. **Hero Section (`.hero`):**
   - Headline: "Build PC theo cách của bạn" with gradient text styling.
   - Subtitle detailing custom configuration, real-time compatibility, and warranty.
   - Primary Call-to-Action buttons: "Bắt đầu build PC ngay" (`builder.html`) and "Khám phá linh kiện" (`products.html`).
   - Hero Artwork: 3D illustrated PC chassis (`assets/images/hero-art.png` / `hero-banner.png`).
2. **Category Quick-Nav Strip (`#categoryStrip`):**
   - Horizontal scrollable or flex-wrap strip featuring 13 hardware category chips.
   - Each chip displays category icon image (`assets/images/icons/*.png`) and title.
   - Clicking navigates to `products.html?category={name}`.
3. **Flash Sale Countdown Banner (`.flash-sale`):**
   - "DEAL CHỚP NHOÁNG" kicker badge and headline.
   - Live 4-unit countdown timer (`#countdown`) displaying Ngày (Days), Giờ (Hours), Phút (Minutes), Giây (Seconds), synced via `localStorage["pcforge_sale_end"]`.
   - Feature banner image: `assets/images/flash-sale-gpu.png`.
4. **Product Showcase Grids:**
   - **Sản phẩm Mới (`#newProducts`):** Renders cards with `.product-badge.new`.
   - **Sản phẩm Bán chạy (`#hotProducts`):** Renders cards with `.product-badge.hot`.
   - **Đang giảm giá (`#saleProducts`):** Renders cards with `.product-badge.sale`.
5. **Mini PC Builder Widget (`.mini-builder`):**
   - Compact configuration preview showing 8 essential component slots (CPU, Mainboard, RAM, GPU, SSD, PSU, Case, Cooler).
   - Each slot displays icon, category name, chosen component name or "Chưa chọn".
   - Total estimated build price (`#miniBuildTotal`).
   - Quick action buttons: "Lưu cấu hình" (`#miniSaveBuild`), "Tải lại" (`#miniLoadBuild`), and "Mở PC Builder đầy đủ".
6. **Value Proposition Grid (`.features-grid`):**
   - 4 guarantee cards: 100% Chính hãng, Miễn phí giao hàng, Lắp ráp miễn phí, Đổi trả 7 ngày.

---

### 2.2 Product Catalog (`products.html`)
1. **Filter & Control Toolbar:**
   - Keyword search box (`#productSearch`).
   - Category filter dropdown (`#categoryFilter`) populated from categories list.
   - Brand filter dropdown (`#brandFilter`) populated dynamically from existing brands.
   - Price range filter (`#priceFilter`): Under 2M, 2M-5M, 5M-10M, 10M-20M, Above 20M.
   - Sort selector (`#sortSelect`): Giá tăng dần, Giá giảm dần, Đánh giá cao nhất, Mới nhất.
   - Reset filters button (`#resetFilters`).
   - Live matched count indicator (`#resultCount`).
2. **Product Grid (`#productGrid`):**
   - Responsive multi-column grid of product cards.
   - Empty state illustration when zero items match filters.
3. **Individual Product Card Anatomy (`.product-card`):**
   - Promotional badge (`New`, `Hot`, `Sale`).
   - Product image container with hover zoom and quick spec description overlay (`.product-hover-info`).
   - Clickable title and brand name.
   - Current price formatted in Vietnamese currency (`xx.xxx.xxx ₫`) and strikethrough original price (`.old-price`).
   - 5-star rating display (`★`), rating numeric value, and review count.
   - Action row: "Xem chi tiết" outline button and quick "Thêm vào giỏ" icon button (`.cart-icon-btn`).

---

### 2.3 Product Detail Page (`product-detail.html`)
1. **Dynamic Routing:**
   - Reads `?id={productId}` parameter from URL.
   - Dynamically updates browser `<title>` to `{Product Name} - PCForge`.
2. **Detail View Layout (`.product-detail`):**
   - High-resolution product image showcase (`#mainDetailImg`).
   - Category kicker, product name header.
   - Star rating, average score, and total reviews count.
   - Price highlight and discount calculation.
   - Full marketing description.
3. **Technical Specifications Table (`.spec-table`):**
   - Thương hiệu (Brand), Tình trạng kho (Live stock count), Socket, Hỗ trợ RAM, Công suất tiêu thụ, Nguồn đề xuất (Wattage).
4. **Purchase Controls:**
   - Quantity selector (`#minus`, `#qty`, `#plus`) bounded between 1 and available stock.
   - "Thêm vào giỏ hàng" button (`#addDetail`) with cart SVG icon.
   - "Dùng cho PC Builder →" direct transition button.
5. **Related Products Strip (`#relatedProducts`):**
   - Recommends 4 companion products from the same category.

---

### 2.4 Interactive 3D PC Builder (`builder.html`)
1. **Interactive 3D Simulation Viewport (`#pc3dViewport`):**
   - Built on Three.js WebGL renderer and `OrbitControls`.
   - **3D Procedural PC Chassis:** Custom motherboard PCB, CPU heat-spreader, RAM sticks, dual-slot GPU with rotating cooler fans, AIO liquid cooler radiator and CPU block with coolant tubes, M.2 SSD, ATX Power Supply, and internal braided power cables.
   - **ARGB Lighting Engine:** Real-time color cycling across case fans, GPU edge strip, and RAM modules.
   - **Interactive Raycasting:** Hovering or clicking any 3D part highlights the corresponding component in the selection list; conversely, hovering list items highlights the 3D model.
   - **Ghost Box Outlines:** Translucent wireframes indicate unoccupied component slots.
   - **Side Glass Panel Toggle:** Detach/attach tempered glass side door.
   - **Camera Reset & Animation Controls:** Reset viewpoint, toggle auto-rotation.
2. **Quick Specs Bar (`#pc3dQuickSpecs`):**
   - Real-time badges for chosen Case, Motherboard socket/RAM, CPU model, GPU model, and Total System Power Consumption vs PSU Wattage.
3. **Component Picker Panel (`#componentSections`):**
   - 9 categorized groups: CPU, Cooler, Mainboard, RAM, GPU, SSD, HDD, PSU, Case.
   - Each option card displays thumbnail, brand, component name, hardware spec tags (Socket, Form Factor, Length, Wattage), price, and Select/Deselect toggle button.
4. **Selected Components Sidebar (`#selectedComponents`):**
   - Vertical checklist of all 9 slots showing selected component thumbnail, category tag, name, price, and removal button (`×`).
5. **Real-Time Compatibility & Power Calculator:**
   - Checks CPU socket vs Motherboard socket compatibility.
   - Checks RAM standard (DDR4 vs DDR5) against Motherboard memory slots.
   - Checks physical GPU length against Case maximum clearance.
   - Calculates total power consumption + 80W safety margin and validates PSU capacity.
   - Status badge (`#buildStatusDot`): Green (Tương thích hoàn hảo) or Amber/Red (Cảnh báo tương thích).
   - Compatibility diagnostic messages list (`#compatibilityBox`).
6. **Build Management Actions:**
   - "Lưu cấu hình" (`#saveBuild`): Stores build state.
   - "Tải lại" (`#loadBuild`): Restores previously saved configuration.
   - "Kiểm tra tương thích" (`#checkCompatibility`): Runs diagnostic toast.
   - "Thêm cấu hình vào giỏ hàng" (`#addBuildToCart`): Transports all selected components into the shopping cart simultaneously.

---

### 2.5 Shopping Cart (`cart.html`)
1. **Empty Cart State:**
   - Cart icon, friendly empty message, and "Khám phá linh kiện" CTA.
2. **Active Cart List (`.cart-layout`):**
   - Cart item card: Thumbnail, clickable title, brand, category, unit price.
   - Quantity modifier (`[data-minus]`, `[data-plus]`) bounded to item stock.
   - Item removal button (`.remove-btn`).
   - "Xóa toàn bộ giỏ hàng" clear cart button.
3. **Order Summary Card (`.cart-summary`):**
   - Tạm tính (Subtotal).
   - Vận chuyển (Shipping fee: 30,000 ₫; Free if subtotal $\ge 1,000,000$ ₫).
   - Tổng cộng (Total).
   - "Tiến hành thanh toán →" navigation button to `checkout.html`.

---

### 2.6 Checkout (`checkout.html`)
1. **Customer Shipping Form (`#checkoutForm`):**
   - Họ và tên (`#fullName`)
   - Email (`#email`)
   - Số điện thoại (`#phone`)
   - Tỉnh/Thành phố (`#city`)
   - Địa chỉ chi tiết (`#address`)
   - Phương thức thanh toán (`#payment`): COD, Chuyển khoản ngân hàng (BANK), Ví điện tử (EWALLET).
2. **Order Summary Sidebar (`#orderSummary`):**
   - Line-by-line item breakdown with item name, quantity, and line total.
   - Subtotal, Shipping fee, and Grand Total.
3. **Order Confirmation Experience:**
   - Currently generates mock `PFxxxxxxxx` order ID and displays an in-place success card.

---

### 2.7 Authentication & User Management (`auth.html` & Modals)
1. **Unified Auth Card Container (`#authPageContainer`):**
   - Three tab switchers: **Đăng nhập**, **Đăng ký**, **Quên MK**.
2. **Login Panel:**
   - Email and Password inputs with inline validation.
   - Password visibility toggle (eye SVG icon).
   - "Ghi nhớ thông tin đăng nhập" checkbox.
   - Direct link to "Quên mật khẩu?".
   - Primary submit button.
   - "Đăng nhập bằng Google" branded button with Google official SVG colors.
3. **Registration Panel:**
   - Full name, Email, Phone number, Password, Confirm Password.
   - **Password Strength Meter:** Real-time 3-segment progress indicator (Yếu, Trung bình, Rất an toàn ✓).
   - Terms and conditions agreement checkbox.
4. **Forgot Password 3-Step Wizard:**
   - **Step 1:** Enter email to receive verification code.
   - **Step 2:** 6-digit split OTP input boxes with automatic focus-next, backspace navigation, and 60-second resend countdown timer.
   - **Step 3:** Enter new password and confirm new password with instant reset.
5. **User Profile Modal (`#userProfileModal`):**
   - Displays avatar image or two-letter initials, name, authentication provider (PCForge ID vs Google), registered email, phone number, and member since date.
6. **Order History Modal (`#userOrdersModal`):**
   - Lists previous customer orders with Order ID, purchase date, total amount, and status pill.

---

### 2.8 Contact & Inquiries (`contact.html`)
1. **Store Contact Directory:**
   - Showroom addresses, phone numbers, email, working hours.
2. **Customer Feedback Form (`#contactForm`):**
   - Họ và tên, Email, Nội dung tin nhắn.
   - Real-time field validation and toast feedback.
3. **Frequently Asked Questions (FAQ) Accordion.**

