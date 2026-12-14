# PROJECT AUDIT: PCForge E-Commerce & PC Builder

**Document Version:** 1.0  
**Audit Date:** November 2026  
**Auditor:** Senior Software Architect & Lead Security Engineer  

---

## 1. Executive Summary
PCForge is a desktop/mobile-responsive e-commerce and 3D PC Builder web application originally developed as an advanced client-side frontend project for the FPT Polytechnic JavaScript curriculum. The application demonstrates exceptional visual design, smooth animations, interactive 3D hardware visualization via Three.js, and comprehensive client-side state handling.

However, all business logic currently runs entirely in the browser:
- Product catalogs are hardcoded in static JavaScript files (`js/data.js`).
- State persistence relies exclusively on browser `localStorage` and `sessionStorage`.
- Authentication is simulated locally (passwords stored in plaintext within `localStorage`).
- Order placement generates random client-side IDs without backend stock deduction, payment verification, or financial auditing.
- No unified database, relational schema, concurrency control, or server-side API exists.

Our mission is to transform this frontend into a **real-world production-grade commerce system** supporting both **Online E-Commerce** and **In-Store Point of Sale (POS)** channels with shared inventory, four-role RBAC, verifiable VietQR and COD payments, automated PDF invoices, real transactional email notifications, and end-to-end relational data integrity—while strictly preserving 100% of the existing UI/UX and visual design.

---

## 2. Existing Technology Stack

| Layer | Technologies & Libraries | Purpose |
| :--- | :--- | :--- |
| **Markup & Semantics** | HTML5 (Semantic elements: `<article>`, `<section>`, `<header>`, `<main>`, `<footer>`, `<aside>`) | 8 static HTML pages (`index.html`, `products.html`, `product-detail.html`, `builder.html`, `cart.html`, `checkout.html`, `auth.html`, `contact.html`, plus legacy `login.html`) |
| **Styling & Theme** | Native CSS3 with CSS Custom Properties (Variables), Flexbox, CSS Grid | Modern dark/light theme engine, responsive breakpoints (Desktop, Tablet, Mobile) |
| **Frontend Scripting** | Vanilla ECMAScript (ES6+) | DOM manipulation, client-side routing via query parameters, filtering, cart logic |
| **3D Simulation** | Three.js (r128 bundled: `js/vendor/three.min.js`), `OrbitControls.js` | 360° interactive PC chassis viewer, ARGB fan/LED lighting, component ghost boxes, assembly animations, glass door toggle |
| **Client Storage** | Browser `localStorage` & `sessionStorage` | Storing cart (`pcforge_cart`), active build (`pcforge_build`), users (`pcforge_users`), current user (`pcforge_current_user`), orders (`pcforge_orders`), contacts (`pcforge_contacts`), and OTP data (`pcforge_pwd_reset`) |
| **Third-Party Integrations** | Google Identity Services (GIS - `https://accounts.google.com/gsi/client`), Google Fonts (`Inter`), UI Avatars API | Client-side Google prompt / credential decoding |
| **Runtime Environment** | Node.js v25.8.1, npm 11.11.0 (available on host system) | Backend runtime ready for implementation |
| **Backend / Database** | None currently present | Target: Node.js, Express, TypeScript, Prisma ORM, Relational Database |

---

## 3. Project Structure & Inventory

```text
D:\PhongNguyen
├── assets/
│   ├── images/
│   │   ├── icons/            # 14 component category icons (case, cpu, gpu, ram, etc.)
│   │   │   └── _original/    # High-resolution master icons
│   │   ├── products/         # 24 real product images (Ryzen 7 7800X3D, RTX 4070 SUPER, etc.)
│   │   ├── category-strip-ref.png
│   │   ├── flash-sale-gpu.png
│   │   ├── hero-art.png
│   │   ├── hero-banner.png
│   │   ├── hero-pc.png
│   │   ├── logo.svg
│   │   └── ui-reference.png
├── css/
│   ├── auth.css              # Styling for login/register/forgot card, OTP boxes, password meter
│   ├── builder.css           # Styling for PC builder component picker & selected sidebar
│   ├── cart.css              # Cart layout, summary box, order items, checkout form layout
│   ├── pc3d.css              # 3D viewport canvas, glass toggle button, ARGB controls, spec pills
│   ├── products.css          # Product filters, price range, brand select, product grid
│   ├── responsive.css        # Mobile and tablet layout adjustments
│   └── style.css             # Core design system: typography, header, hero, footer, product cards, toasts
├── js/
│   ├── vendor/
│   │   ├── OrbitControls.js  # Camera controls for 3D showcase
│   │   └── three.min.js      # Three.js 3D library
│   ├── app.js                # Global header, theme toggler, toast engine, cart badge, mini-builder
│   ├── auth.js               # User auth, registration, login, OTP reset, profile modal, orders modal
│   ├── builder.js            # Builder logic, compatibility checker, power estimation, 3D interaction
│   ├── cart.js               # Cart rendering, item quantity adjustment, subtotal/shipping calculation
│   ├── checkout.js           # Form validation, fake order generation, success screen
│   ├── contact.js            # Contact form validation and localStorage storage
│   ├── data.js               # 24 hardcoded products, 13 categories, icon mappings, compatibility attributes
│   ├── pc3d.js               # Procedural Three.js PC model generator (Case, Fans, Mobo, GPU, AIO, RAM, Cables)
│   ├── product-detail.js     # Detail page viewer, specs table, quantity controls, related items
│   ├── products.js           # Filter, search, and sort engine for catalog
│   └── slider.js             # Hero carousel logic
├── auth.html                 # Dedicated Authentication page (Login / Register / Forgot Password)
├── builder.html              # Interactive 3D PC Builder page
├── cart.html                 # Shopping Cart page
├── checkout.html             # Order Checkout page
├── contact.html              # Contact information & customer inquiry form
├── index.html                # Homepage (Hero, Categories, Flash Sale, Hot Deals, New Arrivals, Mini-builder)
├── login.html                # Redirects / fallback to auth.html
├── product-detail.html       # Individual product specification and detail page
├── products.html             # Product catalog with multi-facet filtering
└── README.md                 # Original project summary
```

---

## 4. Source Code Component Analysis

### 4.1 Data Schema & Catalogs (`js/data.js`)
The existing application defines 24 hardware components across 13 distinct categories (`CPU`, `GPU`, `RAM`, `Mainboard`, `SSD`, `HDD`, `PSU`, `Case`, `Cooler`, `Monitor`, `Keyboard`, `Mouse`, `Headset`).
Each product contains rich domain attributes:
- Basic info: `id`, `name`, `category`, `brand`, `price`, `oldPrice`, `image`, `description`, `stock`, `rating`, `reviews`, `isNew`, `isHot`, `isSale`.
- Compatibility & Hardware specs: `socket`, `ramType`, `powerConsumption`, `recommendedPSU`, `gpuLength`, `gpuSupport`, `formFactor`, `wattage`, `storageType`.
*Assessment:* Highly structured and consistent. Directly transferable to a normalized database schema without data loss.

### 4.2 Authentication & User State (`js/auth.js`)
Contains an `Auth` service and an `AuthUI` controller:
- `Auth.register()`: Stores user objects in `localStorage` under `pcforge_users`. Checks email uniqueness locally.
- `Auth.login()`: Matches plaintext passwords against local storage.
- `Auth.requestPasswordReset()`: Generates a 6-digit random number, stores it in `sessionStorage` under `pcforge_pwd_reset`, and prints it into a toast alert on the screen.
- `AuthUI.updateHeader()`: Dynamically swaps the account icon in the header for an interactive user avatar and dropdown menu with "Thông tin tài khoản", "Lịch sử đơn hàng", and "Đăng xuất" without page reloads.
- `AuthUI.injectAuthModal()`: Embeds a quick-access modal dialog across all public pages.
*Assessment:* Clean DOM presentation and UX flow; requires replacement of client-side storage with secure HTTP-only cookies, JWT tokens, Argon2id hashing, and a real backend API.

### 4.3 Shopping Cart & Checkout (`js/cart.js`, `js/checkout.js`)
- `getCart()` and `saveCart()` manage an array of `{ id, quantity }` in `localStorage`.
- Shipping rule: Free shipping for orders $\ge 1,000,000$ ₫; otherwise $30,000$ ₫.
- Checkout validates form fields (name, email, phone, city, address, payment method: `COD`, `BANK`, `EWALLET`).
- On submit: Appends an order object to `pcforge_orders` and renders an in-place success view.
*Assessment:* Client calculates all totals and prices, creating significant vulnerability. Needs server-side cart recalculation, stock reservation, and real payment state management.

### 4.4 PC Builder & 3D Hardware Simulation (`js/builder.js`, `js/pc3d.js`)
- Real-time compatibility engine verifying:
  1. Socket match: CPU vs Motherboard (e.g., AM5, LGA1700).
  2. Memory standard: RAM vs Motherboard (e.g., DDR4, DDR5).
  3. Clearance: GPU length vs Case internal clearance (e.g., $\le 320\text{mm}$).
  4. Power load: Total wattage + 80W safety headroom vs PSU rated wattage.
- Procedural Three.js 3D model with interactive raycasting, lighting effects, animated fans, and real-time component highlights.
- Save & Load Build configurations to `localStorage`.
- "Thêm vào giỏ hàng" adds all selected parts into the cart in one click.
*Assessment:* An outstanding proprietary feature of PCForge. Must be 100% preserved and connected to live database inventory.

---

## 5. Security & Architectural Vulnerabilities in Current Codebase

1. **Client-Side Sensitive Data Exposure:**
   - User credentials, including passwords and OTP codes, are stored in plaintext in the browser's `localStorage` and `sessionStorage`.
   - Any script running on the page (or browser extension) can read all registered users and their credentials.
2. **Zero Server-Side Price & Quantity Validation:**
   - The client calculates item subtotal, shipping cost, and final order total. A malicious actor could easily modify prices or buy out-of-stock items.
3. **No Concurrency or Inventory Safety:**
   - Two users can simultaneously check out the same last item in stock. The client never checks live backend inventory prior to order finalization.
4. **Mocked Payment Confirmation:**
   - Selecting "Bank Transfer" simply creates an order record in `localStorage` without a payment reference, QR code, bank webhook, or transaction verification.
5. **Absence of Role-Based Access Control (RBAC):**
   - No distinction exists between regular customers, sales staff, and system administrators.
6. **No Invoicing & Auditing Trail:**
   - No immutable invoice snapshots, no financial records, and no audit logs for order status changes or stock adjustments.

---

## 6. Target Transformation Objectives

1. **Preserve 100% Existing UI/UX:**
   - Keep every existing HTML page, CSS class, font, color, button, 3D simulation, and interaction exactly intact.
   - Inject seamless API adapters into the existing JavaScript files so they consume real REST API endpoints instead of static mock arrays.
2. **Implement Production Backend & Database:**
   - Build a robust TypeScript + Express.js backend.
   - Relational Database managed through Prisma ORM with strict foreign keys, unique constraints, and transaction isolation.
3. **Support Dual Sales Channels:**
   - **Online E-Commerce:** Public browsing, customer shopping cart, server-side validated checkout, COD, VietQR bank transfer, email notifications, downloadable invoices.
   - **In-Store Point of Sale (POS):** Dedicated Sales Staff interface matching the PCForge visual identity, fast product search, walk-in customer support, instant cash / VietQR payment, invoice generation and thermal/A4 printing.
4. **Enforce 4-Role RBAC:**
   - `GUEST`, `CUSTOMER`, `SALES_STAFF`, `ADMIN` with backend middleware enforcement and ownership validation.
5. **Real-World Business Workflows:**
   - Concurrency-safe inventory reservations.
   - Validated order status transitions.
   - VietQR integration with verifiable payment references and idempotency protection.
   - Automated PDF invoice generation.
   - Transactional email dispatch for registrations, orders, and receipts.
   - Comprehensive Administrative Workspace for catalog, stock, employee, and revenue management.

