# UI/UX PRESERVATION SPECIFICATION: PCForge

**Document Version:** 1.0  
**Priority:** ABSOLUTE MAXIMUM CONSTRAINT  

---

## 1. Guiding Principles
The highest priority of this transformation is to preserve 100% of the existing UI/UX, layouts, styling, visual hierarchy, responsive breakpoints, animations, and interactive behaviors.

The transformation must feel like an invisible upgrade: to a customer or staff member visiting the website, every pixel, transition, and layout looks exactly as intended in the original design—while under the hood, every single button, form submission, and data fetch connects to a secure, production-grade backend and relational database.

---

## 2. Core Design Tokens & Visual Identity

### 2.1 Color Palette & CSS Variables
All stylesheets in PCForge (`style.css`, `auth.css`, `builder.css`, `cart.css`, `pc3d.css`, `products.css`) rely on consistent CSS custom properties. Any new interface element (POS, Admin, Invoice preview) must strictly reuse these exact variables:

```css
:root {
  /* Brand Accents */
  --primary: #2563eb;           /* PCForge Core Blue */
  --primary-hover: #1d4ed8;     /* Darker Blue Hover State */
  --primary-light: #eff6ff;     /* Subtle blue tint background */
  --accent: #3b82f6;            /* Secondary interactive highlight */
  
  /* Status Colors */
  --green: #10b981;             /* Success / Positive Stock / Compatible */
  --green-bg: #ecfdf5;          /* Success alert badge background */
  --amber: #f59e0b;             /* Warning / Moderate Risk */
  --amber-bg: #fffbeb;          /* Warning badge background */
  --red: #ef4444;               /* Danger / Out of Stock / Incompatible */
  --red-bg: #fef2f2;            /* Danger badge background */
  
  /* Dark / Light Mode Surfaces */
  --bg: #f8fafc;                /* Page background (Light mode) */
  --surface: #ffffff;           /* Card & container background (Light mode) */
  --border: #e2e8f0;            /* Dividers, input borders, card outlines */
  --text: #0f172a;              /* Primary text (Dark slate) */
  --text-muted: #64748b;        /* Subtitles, meta-text, helper notes */
  
  /* Radius & Shadows */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.04);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
}

/* Dark Theme Overrides */
[data-theme="dark"] {
  --bg: #0b0f19;
  --surface: #131b2e;
  --border: #1e293b;
  --text: #f1f5f9;
  --text-muted: #94a3b8;
  --primary-light: rgba(37, 99, 235, 0.15);
}
```

### 2.2 Typography
- **Primary Typeface:** `Inter`, sans-serif (imported via Google Fonts).
- **Weights Used:** 400 (regular prose), 500 (labels/controls), 600 (subheadings, prices), 700 (card titles), 800 (hero headlines & brand).
- **Formatting Standards:** All monetary values must be rendered using `Intl.NumberFormat("vi-VN").format(n) + " ₫"` (e.g., `8.990.000 ₫`).

### 2.3 Component Hierarchy & Button System
- **Primary Action (`.btn.btn-primary`):** Solid `--primary` background, white text, smooth transform transition on hover.
- **Secondary Action (`.btn.btn-secondary`):** Muted background with high-contrast text.
- **Outline Action (`.btn.btn-outline`):** Transparent background with `--border` and `--text`.
- **Badges (`.product-badge`):**
  - `.new`: Neon green accent pill.
  - `.hot`: Fiery orange/red gradient pill.
  - `.sale`: Bright crimson discount pill.

---

## 3. Strict Non-Regression Rules

1. **No External Frontend Framework Replacement:**
   - The existing website is built on pure HTML5, CSS3, and modern Vanilla JS.
   - Do NOT replace the existing codebase with Next.js, React, Vue, Angular, or Tailwind CDN.
   - Preserving Vanilla JS guarantees instantaneous page loads, zero build-step fragility for the frontend, and 100% fidelity to the author's layout and styling.
2. **Preserve Three.js 3D PC Simulation:**
   - Under no circumstances should `js/pc3d.js`, `js/vendor/three.min.js`, or `js/vendor/OrbitControls.js` be stripped, altered in behavior, or replaced with static screenshots.
   - The 3D builder is the hallmark feature of PCForge.
3. **Preserve Navigation & Layout Grid:**
   - All existing HTML pages (`index.html`, `products.html`, `product-detail.html`, `builder.html`, `cart.html`, `checkout.html`, `auth.html`, `contact.html`) must remain in their original file locations with their identical DOM structures.
4. **Preserve Header Actions & State Synchronization:**
   - The header account button, user avatar dropdown, dynamic cart badge, theme toggle button, and search box must continue functioning exactly as designed, but powered by real JWT session verification.

---

## 4. UI Extension Strategy for New Features

Where new business features require user interfaces (such as POS terminal for Sales Staff, Admin Portal for administrators, VietQR payment confirmation dialog, and PDF invoice printing), they must be designed strictly within PCForge's existing visual design language:

### 4.1 In-Store POS Interface (`pos.html`)
- Reuses the PCForge header with a specialized "POS Station" badge.
- Two-column split layout matching `builder.html` and `cart.html`:
  - **Left column:** Fast product catalog grid with instant barcode/name search, category pills, and live stock indicator.
  - **Right column:** Active POS sale register showing selected items, quantity steppers, subtotal, customer phone/name lookup, discount input, payment method switcher (`Tiền mặt (CASH)` vs `VietQR Code`), and a prominent "Hoàn tất đơn & In hóa đơn" button.
- POS modal dialogs for VietQR scan and Cash change calculation (`Số tiền khách đưa`, `Tiền thối lại`).

### 4.2 Administrator Workspace (`admin.html`)
- Built using the same typography, CSS variables, dark/light theme support, and card styling as PCForge.
- Sub-panels:
  - **Dashboard:** Revenue cards, total orders, live inventory valuation, low stock alerts.
  - **Orders:** Online and POS orders table with order status badges, payment status badges, customer details, and action buttons (Confirm, Ship, Complete, Cancel, View Invoice).
  - **Products & Stock:** Add/edit products, image uploads, stock adjustment with reason log.
  - **Employees:** Manage staff accounts, roles (`SALES_STAFF`, `ADMIN`), and activation state.
  - **Invoices:** Search and download PDF invoices.
  - **Audit Logs:** System activity audit trail.

### 4.3 Verifiable VietQR Payment Modal
- When a customer or sales staff chooses "Chuyển khoản VietQR":
  - A clean modal pops up displaying the official VietQR image containing the exact order amount and unique payment code (e.g. `PF-948271`).
  - Account name, Account number, Bank name (e.g., MBBank / Vietcombank).
  - Live polling / WebSocket check for payment receipt with countdown timer.
  - No client-side "Fake Paid" button—status changes only upon server verification.

