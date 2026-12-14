# MASTER IMPLEMENTATION PLAN: PCForge Commerce & POS

**Document Version:** 1.0  
**Status:** In Progress (Phase 1 Completed)  
**Execution Strategy:** Incremental, non-destructive, zero UI regression.

---

## Roadmap Overview

```
Phase 1: Source Code Audit & Feature Documentation         [COMPLETED]
Phase 2: System & Database Architecture Specification     [COMPLETED]
Phase 3: Backend Foundation, Prisma Schema & Auth/RBAC    [NEXT UP]
Phase 4: Product Catalog & Concurrency Inventory Engine   [SCHEDULED]
Phase 5: Online Cart, Customer Profile & Checkout Engine  [SCHEDULED]
Phase 6: Multi-Method Payment (COD & VietQR Verification) [SCHEDULED]
Phase 7: In-Store Point of Sale (POS) Module for Staff    [SCHEDULED]
Phase 8: Centralized Invoicing & PDF/Email Service        [SCHEDULED]
Phase 9: Administrative Management & Reporting Portal     [SCHEDULED]
Phase 10: Automated Testing Suite & Deployment Package    [SCHEDULED]
```

---

## Detailed Phase Breakdown

### Phase 1: Source Code Audit & Feature Documentation (Completed)
- Inspect all existing 8 HTML files, 7 CSS files, and 12 JS files.
- Produce `PROJECT_AUDIT.md`, `EXISTING_FEATURES.md`, `UI_UX_PRESERVATION.md`.
- Document all 24 existing hardware components, compatibility rules, 3D PC simulator, and client-side interactions.

### Phase 2: System & Database Architecture Specification (Completed)
- Produce `SYSTEM_ARCHITECTURE.md` and `DATABASE_DESIGN.md`.
- Define the 4 system actors (`GUEST`, `CUSTOMER`, `SALES_STAFF`, `ADMIN`).
- Define dual sales channels: Online E-Commerce and In-Store POS.
- Define relational schema, order state machine, and payment workflows.

### Phase 3: Backend Foundation, Prisma Schema & Auth/RBAC
- Initialize Node.js backend workspace in a clean `./server` directory or unified root.
- Install production dependencies: `express`, `prisma`, `@prisma/client`, `zod`, `bcryptjs`/`argon2`, `jsonwebtoken`, `cors`, `dotenv`, `nodemailer`, `pdfkit`.
- Configure TypeScript compiler (`tsconfig.json`).
- Write complete `prisma/schema.prisma` mapping all entities defined in `DATABASE_DESIGN.md`.
- Generate Prisma Client and run migrations.
- Create seed script (`prisma/seed.ts`) loading all 24 existing products from `js/data.js` plus sample users for each role:
  - Admin: `admin@pcforge.vn`
  - Sales Staff: `staff@pcforge.vn`
  - Customer: `customer@pcforge.vn`
- Implement JWT authentication with HttpOnly cookies / bearer headers, refresh token rotation, and RBAC middleware (`requireAuth`, `requireRole`).

### Phase 4: Product Catalog & Concurrency Inventory Engine
- Implement REST API endpoints:
  - `GET /api/products` (Pagination, category filter, brand filter, price range, search query, sorting).
  - `GET /api/products/:id` (Single product details, specs, live stock).
  - `GET /api/categories` (Category list with icons and count).
  - `POST /api/products` (Admin only - create new product).
  - `PUT /api/products/:id` (Admin only - update product details).
  - `PATCH /api/inventory/adjust` (Admin & Staff - adjust stock with reason).
- Wire existing frontend scripts (`js/products.js`, `js/product-detail.js`, `js/app.js`, `js/builder.js`) to fetch from `/api/products` with transparent fallback if offline.

### Phase 5: Online Cart, Customer Profile & Checkout Engine
- Build server-side cart validation service (`POST /api/cart/validate`).
- Recalculate item prices from the database, check stock availability, and compute official shipping fee.
- Update `js/cart.js` and `js/checkout.js` to submit validated carts.
- Wire `auth.html` and header modals to real backend auth (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/forgot-password`, `/api/auth/reset-password`).
- Populate customer profile and real order history in the header modal.

### Phase 6: Multi-Method Payment (COD & VietQR Verification)
- Implement `POST /api/orders` (Online checkout submission):
  - Atomically reserves/deducts stock.
  - Creates Order, OrderItems, and Payment records.
- **Payment Method A: COD**
  - Generates order with `PENDING_CONFIRMATION` / `UNPAID`.
  - Dispatches order confirmation email to customer.
- **Payment Method B: VietQR Bank Transfer**
  - Generates verifiable NAPAS VietQR string with exact reference `PF-{ORDER_ID}` and amount.
  - Returns QR data URL for frontend modal rendering.
  - Implements payment verification endpoint `POST /api/payments/verify-webhook` and a sandboxed verification trigger.
  - Automatically transitions order to `CONFIRMED` and payment to `PAID` upon verified transaction.

### Phase 7: In-Store Point of Sale (POS) Module for Staff
- Create `pos.html` designed strictly using the PCForge visual design system.
- Restricted to `SALES_STAFF` and `ADMIN` roles.
- Features:
  - Instant live product search and category filtering.
  - Add to POS cart, adjust quantities, stock warning indicator.
  - Walk-in customer info or existing customer telephone lookup.
  - Payment switcher:
    - **Cash:** Inputs amount tendered, calculates change automatically.
    - **VietQR:** Generates instant customer-facing QR code.
  - Atomically creates `channel: "POS"` order and deductions from shared inventory.
  - Triggers instant receipt generation and one-click thermal/A4 printing dialog.

### Phase 8: Centralized Invoicing & PDF/Email Service
- Create `InvoiceService` with `pdfkit`:
  - Generates professional PCForge branded PDF invoices with order number, store info, customer details, item breakdown, tax, and totals.
  - Exposes download endpoint `GET /api/invoices/:id/pdf` with strict ownership validation (Customer can only download their own; Staff/Admin can download any).
- Implement transactional email dispatcher using `nodemailer`:
  - Sends order confirmation with order recap.
  - Sends payment receipt with PDF invoice attached upon successful payment.
  - Logs all attempts to database `EmailLogs`.

### Phase 9: Administrative Management & Reporting Portal
- Create `admin.html` reusing PCForge styling, CSS variables, and dark/light mode.
- Restricted to `ADMIN` role.
- Tabs & Features:
  - **Overview Dashboard:** Revenue KPI metrics, orders count, low-stock alerts, monthly sales chart.
  - **Order Management:** View all Online & POS orders, update order status with state-machine transition guard (`CONFIRMED` -> `PROCESSING` -> `SHIPPING` -> `DELIVERED` -> `COMPLETED`).
  - **Inventory Management:** Live inventory list, stock adjustment modal with required audit reason.
  - **Catalog Management:** Create/Edit products and categories.
  - **Staff Management:** Create employee accounts, activate/deactivate accounts.
  - **Audit Logs:** View historical inventory transactions and system audit entries.

### Phase 10: Automated Testing Suite & Deployment Package
- Implement automated test suite covering:
  - Auth tests (Login, registration, token refresh, invalid credentials, disabled account).
  - RBAC tests (Guest vs Customer vs Staff vs Admin permission boundaries).
  - Online E-Commerce tests (Cart recalculation, COD order, VietQR verification, out-of-stock rejection).
  - POS tests (Walk-in transaction, cash calculation, stock deduction).
  - Concurrency tests (Simultaneous checkout on limited inventory).
  - Invoicing tests (PDF generation and unauthorized access prevention).
- Provide production-ready configuration:
  - `.env.example`
  - Comprehensive `README.md` with step-by-step setup and demo credentials.
  - Zero-friction start script (`npm run dev` / `npm start`).

