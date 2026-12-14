# SYSTEM ARCHITECTURE: PCForge Enterprise Commerce & POS

**Document Version:** 1.0  
**Target Architecture:** Production-Grade Hybrid Commerce & POS Engine  

---

## 1. Architectural Overview & Design Topology

The PCForge system is architected as a high-performance, modular full-stack commerce engine supporting two unified sales channels:
1. **Online E-Commerce Channel:** Public self-service shopping, guest cart validation, customer profile, COD & VietQR checkout, automated notifications.
2. **In-Store Point of Sale (POS) Channel:** Staff-operated register, barcode/instant search, walk-in customer support, physical cash handling with change calculation, instant POS VietQR generation, receipt/invoice printing.

Both channels operate on a **single source of truth**:
- Unified Product Catalog & Categories.
- Unified Real-Time Concurrency-Safe Inventory.
- Unified Relational Order & Financial Transaction Ledger.
- Unified Customer Directory.
- Centralized Invoicing & Accounting Snapshot Engine.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             CLIENT LAYER                                    │
│                                                                             │
│  [ Online E-Commerce Customer ]                [ In-Store Sales Staff ]     │
│   - index.html, products.html                   - pos.html (POS Terminal)   │
│   - builder.html (3D PC Showcase)               - Realtime stock check      │
│   - cart.html, checkout.html                    - Cash register & QR        │
│   - auth.html (Profile, Orders)                 - Thermal / A4 Print        │
│                                                                             │
│                           [ Administrator ]                                 │
│                            - admin.html (Executive Dashboard & ERP)         │
│                            - Inventory, Catalog, Staff, Audits              │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ HTTPS / JSON REST API
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                    NODE.JS / EXPRESS / TYPESCRIPT BACKEND                   │
│                                                                             │
│  ┌──────────────────┐  ┌───────────────────┐  ┌──────────────────────────┐  │
│  │ Security & Auth  │  │ RBAC Middleware   │  │ Validation & Sanitizer   │  │
│  │ Argon2id / JWT   │  │ 4 Roles / Scopes  │  │ Zod Schemas              │  │
│  └─────────┬────────┘  └─────────┬─────────┘  └────────────┬─────────────┘  │
│            │                     │                         │                │
│  ┌─────────▼─────────────────────▼─────────────────────────▼─────────────┐  │
│  │                         BUSINESS SERVICES                             │  │
│  │  - AuthService (Register, Login, Google OAuth, 2FA/OTP Reset)         │  │
│  │  - ProductService (Catalog, Pricing, Multi-facet Search)              │  │
│  │  - InventoryEngine (Concurrency-Safe Stock Lock, Deduction, Rollback) │  │
│  │  - Cart & CheckoutService (Server-Side Recalculation)                │  │
│  │  - OrderService (Online vs POS, Status Transition State Machine)      │  │
│  │  - PaymentEngine (COD, VietQR Generator, Webhook/Sandbox Adapter)     │  │
│  │  - InvoiceService (PDFKit Document Generation & Immutable Snapshot)   │  │
│  │  - NotificationService (Transactional HTML Email via Nodemailer/SMTP) │  │
│  │  - AuditLogger (Financial & Operational Audit Trail)                  │  │
│  └───────────────────────────────┬───────────────────────────────────────┘  │
│                                  │ Prisma ORM Client                        │
└──────────────────────────────────┼──────────────────────────────────────────┘
                                   │
┌──────────────────────────────────▼──────────────────────────────────────────┐
│                   RELATIONAL DATABASE (ACID COMPLIANT)                      │
│                                                                             │
│  - Users, Roles, Permissions, UserRoles                                     │
│  - Customers, Employees                                                     │
│  - Categories, Products, Inventory, InventoryTransactions                   │
│  - Orders, OrderItems, OrderStatusHistory                                   │
│  - Payments, PaymentTransactions                                            │
│  - Invoices, InvoiceItems                                                   │
│  - AuditLogs, EmailLogs                                                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Actor Model & Role-Based Access Control (RBAC)

The system supports four clearly delineated actors. Backend authorization is enforced through cryptographically signed JWT tokens and fine-grained middleware:

| Actor | Identification | Permissions & Scope |
| :--- | :--- | :--- |
| **1. Guest** | Unauthenticated | Browse catalog, search, filter, view 3D builder, manage local cart. No access to customer orders or backend management. |
| **2. Customer** | Role: `CUSTOMER` | All guest permissions + Manage own profile & addresses, checkout online, choose payment method, view personal order history, download own invoices, request order cancellation. Restricted strictly to own records. |
| **3. Sales Staff** | Role: `SALES_STAFF` | Staff workspace access, operate POS register, search catalog with live stock, create POS orders, input cash or generate POS VietQR, confirm authorized payments, issue and print invoices, view daily store sales. No access to admin settings or employee management. |
| **4. Administrator** | Role: `ADMIN` | Complete system governance: Executive dashboard, revenue statistics, product CRUD, category CRUD, inventory adjustment with audit log, employee provisioning and deactivation, online & POS order management, payment audits, system configuration. |

---

## 3. Core Business Workflows

### 3.1 Order Lifecycle & State Machine
Order status and payment status are strictly decoupled:

#### Order Status (`OrderStatus`):
- `PENDING_CONFIRMATION` (Initial state for online COD or awaiting payment review)
- `CONFIRMED` (Order accepted by system/staff)
- `PROCESSING` (Items picked and packed)
- `READY_TO_SHIP` (Handed over to fulfillment/carrier)
- `SHIPPING` (In transit to customer)
- `DELIVERED` (Customer received parcel)
- `COMPLETED` (Order finalized, warranty active)
- `CANCELLED` (Order aborted; stock restored)

#### Payment Status (`PaymentStatus`):
- `UNPAID` (Default for COD before delivery)
- `PENDING` (Awaiting bank transfer confirmation)
- `PAID` (Funds verified by webhook/bank adapter or cash collected)
- `FAILED` (Transfer failed or rejected)
- `EXPIRED` (Payment window timed out)
- `REFUNDED` (Funds returned to buyer)

#### Strict State Transitions:
```text
Online COD:
  PENDING_CONFIRMATION (UNPAID) -> CONFIRMED -> PROCESSING -> SHIPPING -> DELIVERED -> COMPLETED (PAID upon cash delivery)

Online VietQR:
  PENDING_CONFIRMATION (PENDING) 
     │ (Verified Bank Webhook / Instant Mock Confirmation)
     ▼
  CONFIRMED (PAID) -> PROCESSING -> SHIPPING -> DELIVERED -> COMPLETED

In-Store POS:
  Cash:   COMPLETED (PAID - CASH) -> Invoice printed immediately.
  VietQR: PENDING (PENDING) -> PAID -> COMPLETED -> Invoice printed.

Cancellation:
  Any pre-shipment state -> CANCELLED (Triggers InventoryEngine.restoreStock)
```

---

### 3.2 Concurrency-Safe Shared Inventory Engine
- Both Online and POS sales share the exact same inventory pool.
- **Race Condition Prevention:** Stock deduction and validation are executed inside atomic Prisma database transactions (`prisma.$transaction`) using database row locking or conditional updates:
  ```typescript
  // Atomic decrement ensuring stock never goes below zero
  const updatedProduct = await tx.product.update({
    where: { id: productId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } }
  });
  ```
- **Audit Logging:** Every inventory change creates an immutable `InventoryTransaction` record documenting: `productId`, `quantityChange`, `previousStock`, `newStock`, `reason` (`ONLINE_ORDER`, `POS_SALE`, `MANUAL_ADJUSTMENT`, `CANCEL_RESTOCK`), and `actorId`.

---

### 3.3 Payment Processing Architecture

#### A. Cash on Delivery (COD)
1. Customer submits checkout form.
2. Backend validates stock, calculates item prices and shipping.
3. Order created with `PaymentStatus = UNPAID`.
4. Delivery person collects cash upon arrival.
5. Staff or Courier updates status to `PAID`.
6. Email notification and digital invoice sent automatically.

#### B. Verifiable VietQR Bank Transfer
1. Backend generates a unique, cryptographically random payment reference code: `PF-{ORDER_ID}-{RANDOM}`.
2. Payload formatted according to the National Payment Corporation of Vietnam (NAPAS) VietQR standard:
   - Bank Code: `970422` (MB Bank) or `970436` (Vietcombank)
   - Account Number: Configured in `.env`
   - Amount: Exact order total in VND
   - Description / Reference: Unique payment reference
3. Displayed to customer with interactive QR code.
4. **Verification Hook:**
   - Real-world: Webhook listener verifying secret signature and matching exact reference + amount.
   - Development/Sandbox: A secure, isolated Mock Payment Adapter allowing developers and instructors to simulate instant bank callback without using real bank funds.
5. Idempotent payment processing ensures duplicate webhooks cannot credit an order twice.

#### C. In-Store POS Cash Payment
1. Sales Staff selects products.
2. System computes order total.
3. Staff selects `CASH` and enters `amountTendered` (Số tiền khách đưa).
4. System automatically validates that `amountTendered >= total` and calculates `change` (Tiền thối).
5. Transaction completes atomically: stock decremented, payment marked `PAID`, invoice generated and ready for 1-click thermal/A4 printing.

---

### 3.4 Invoicing & Document Engine
- Every completed transaction generates an immutable `Invoice` and `InvoiceItem` record snapshotting:
  - Unique invoice number (e.g. `INV-202611-0001`).
  - Buyer information, store information, and date.
  - Frozen unit prices, historical product names, discounts, subtotal, and total.
  - Payment method and transaction reference.
- **PDF Generation:** Powered by a clean Node.js PDF generator (`pdfkit`) outputting branded, downloadable PDFs.
- Customers can view and download their invoices from their personal account.
- Staff can print receipts directly from the POS interface.

---

### 3.5 Transactional Email Notification System
- Powered by `nodemailer` with standard SMTP or Resend API adapters.
- Responsive HTML email templates matching PCForge brand styling:
  1. **Account Welcome & Registration**
  2. **Order Confirmation & VietQR Instructions**
  3. **Payment Receipt & Invoice PDF Attachment**
  4. **Shipping & Delivery Tracking Updates**
  5. **Password Reset OTP Verification**
- Robust error handling: Email failures are logged in `EmailLogs` table and never abort an already successful database transaction.

