# DATABASE DESIGN & ERD: PCForge Commerce Platform

**Document Version:** 1.0  
**Target ORM:** Prisma ORM  
**Engines Supported:** SQLite (Default for zero-config portable execution), PostgreSQL, SQL Server  

---

## 1. Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "has"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o| CUSTOMERS : "extends"
    USERS ||--o| EMPLOYEES : "extends"
    USERS ||--o{ NOTIFICATIONS : "receives"

    CATEGORIES ||--o{ PRODUCTS : "contains"
    PRODUCTS ||--o{ INVENTORY_TRANSACTIONS : "tracks"
    PRODUCTS ||--o{ ORDER_ITEMS : "included_in"

    CUSTOMERS ||--o{ ADDRESSES : "owns"
    CUSTOMERS ||--o{ ORDERS : "places"
    EMPLOYEES ||--o{ ORDERS : "processes"
    EMPLOYEES ||--o{ INVENTORY_TRANSACTIONS : "adjusts"

    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "records"
    ORDERS ||--o| PAYMENTS : "requires"
    ORDERS ||--o| INVOICES : "generates"

    PAYMENTS ||--o{ PAYMENT_TRANSACTIONS : "logs"
    INVOICES ||--o{ INVOICE_ITEMS : "details"

    USERS {
        string id PK
        string email UK
        string passwordHash
        string fullName
        string phone
        string role "CUSTOMER | SALES_STAFF | ADMIN"
        string avatarUrl
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    CUSTOMERS {
        string id PK
        string userId FK
        int loyaltyPoints
        string defaultShippingAddress
    }

    EMPLOYEES {
        string id PK
        string userId FK
        string employeeCode UK
        string department
        datetime hiredAt
    }

    CATEGORIES {
        string id PK
        string name UK
        string slug UK
        string iconUrl
        string description
    }

    PRODUCTS {
        int id PK
        string categoryId FK
        string name
        string slug UK
        string brand
        decimal price
        decimal oldPrice
        int stock
        string image
        string description
        float rating
        int reviewsCount
        boolean isNew
        boolean isHot
        boolean isSale
        string socket
        string ramType
        int powerConsumption
        int recommendedPSU
        int gpuLength
        int gpuSupport
        string formFactor
        int wattage
        string storageType
        datetime createdAt
        datetime updatedAt
    }

    INVENTORY_TRANSACTIONS {
        string id PK
        int productId FK
        int quantityChange
        int stockBefore
        int stockAfter
        string reason "ONLINE_ORDER | POS_SALE | RESTOCK | RETURN_RESTOCK | MANUAL_ADJUSTMENT"
        string referenceId
        string createdByUserId FK
        datetime createdAt
    }

    ORDERS {
        string id PK
        string orderCode UK
        string channel "ONLINE | POS"
        string customerId FK
        string employeeId FK
        string customerName
        string customerPhone
        string customerEmail
        string shippingAddress
        string city
        string orderNotes
        decimal subtotal
        decimal shippingFee
        decimal discountAmount
        decimal totalAmount
        string orderStatus "PENDING_CONFIRMATION | CONFIRMED | PROCESSING | SHIPPING | DELIVERED | COMPLETED | CANCELLED"
        string paymentStatus "UNPAID | PENDING | PAID | FAILED | EXPIRED | REFUNDED"
        string paymentMethod "COD | VIETQR | CASH | EWALLET"
        datetime createdAt
        datetime updatedAt
    }

    ORDER_ITEMS {
        string id PK
        string orderId FK
        int productId FK
        string productName
        decimal unitPrice
        int quantity
        decimal lineTotal
    }

    PAYMENTS {
        string id PK
        string orderId FK
        decimal amount
        string currency "VND"
        string paymentMethod
        string status
        string paymentReference UK
        string qrPayload
        datetime paidAt
        datetime expiresAt
        datetime createdAt
    }

    INVOICES {
        string id PK
        string invoiceNumber UK
        string orderId FK
        string customerName
        string customerEmail
        string customerPhone
        string customerAddress
        decimal subtotal
        decimal taxAmount
        decimal discountAmount
        decimal totalAmount
        string paymentMethod
        string pdfPath
        datetime issuedAt
    }

    INVOICE_ITEMS {
        string id PK
        string invoiceId FK
        string itemName
        decimal unitPrice
        int quantity
        decimal lineTotal
    }
```

---

## 2. Table Specifications & Data Integrity Rules

1. **Strict Immutability for Invoicing & Orders:**
   - When an order is placed, `productName` and `unitPrice` are frozen inside `OrderItems` and `InvoiceItems`. Subsequent price updates in the product catalog never modify past financial records.
2. **Preventing Negative Inventory:**
   - Both `Product.stock` and `InventoryTransactions` enforce non-negative values.
   - Any transaction attempting to deduct more stock than available triggers a rollback with an `INSUFFICIENT_STOCK` business exception.
3. **Monetary Precision:**
   - All price, subtotal, discount, fee, and total fields use high-precision numerical types (`Float` / `Decimal`) ensuring zero rounding error in Vietnamese Đồng transactions.
4. **Idempotency in Payments:**
   - `Payment.paymentReference` has a strict database `UNIQUE` constraint. Webhook delivery retries can never process the same payment twice.
5. **Soft vs Hard Deletion:**
   - Financial records (`Orders`, `Payments`, `Invoices`, `InventoryTransactions`) are never deleted.
   - Products and Users support deactivation (`isActive: false`) to preserve referential integrity across audit histories.

