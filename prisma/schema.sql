PRAGMA foreign_keys = ON;

CREATE TABLE "Customer" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE COLLATE NOCASE,
  "passwordHash" TEXT,
  "googleId" TEXT UNIQUE,
  "fullName" TEXT NOT NULL,
  "phone" TEXT,
  "avatarUrl" TEXT,
  "defaultShippingAddress" TEXT,
  "emailVerifiedAt" DATETIME,
  "isActive" BOOLEAN NOT NULL DEFAULT 1,
  "lastLoginAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(passwordHash IS NOT NULL OR googleId IS NOT NULL)
);

CREATE TABLE "Staff" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "employeeCode" TEXT NOT NULL UNIQUE,
  "email" TEXT NOT NULL UNIQUE COLLATE NOCASE,
  "passwordHash" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "phone" TEXT,
  "role" TEXT NOT NULL,
  "mustChangePassword" BOOLEAN NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT 1,
  "lastLoginAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(role IN ('ADMIN','STAFF'))
);

CREATE TABLE "CustomerSession" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" DATETIME NOT NULL,
  "revokedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "CustomerToken" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE CASCADE,
  "type" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" DATETIME NOT NULL,
  "usedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(type IN ('VERIFY_EMAIL','RESET_PASSWORD'))
);

CREATE TABLE "StaffSession" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "staffId" TEXT NOT NULL REFERENCES "Staff"("id") ON DELETE CASCADE,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "expiresAt" DATETIME NOT NULL,
  "revokedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "staffId" TEXT REFERENCES "Staff"("id"),
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT,
  "details" TEXT,
  "ipAddress" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Category" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "iconUrl" TEXT,
  "description" TEXT
);

CREATE TABLE "Product" (
  "id" INTEGER NOT NULL PRIMARY KEY,
  "categoryId" TEXT NOT NULL REFERENCES "Category"("id"),
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "brand" TEXT NOT NULL,
  "price" INTEGER NOT NULL,
  "oldPrice" INTEGER,
  "stock" INTEGER NOT NULL,
  "image" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "isNew" BOOLEAN NOT NULL DEFAULT 0,
  "isHot" BOOLEAN NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(price>=0),
  CHECK(stock>=0)
);

CREATE TABLE "ProductSpec" (
  "productId" INTEGER NOT NULL PRIMARY KEY REFERENCES "Product"("id"),
  "socket" TEXT,
  "ramType" TEXT,
  "formFactor" TEXT,
  "storageType" TEXT,
  "powerConsumption" INTEGER,
  "wattage" INTEGER,
  "recommendedPSU" INTEGER,
  "gpuLength" INTEGER,
  "gpuSupport" INTEGER
);

CREATE TABLE "CartItem" (
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id") ON DELETE CASCADE,
  "productId" INTEGER NOT NULL REFERENCES "Product"("id"),
  "quantity" INTEGER NOT NULL,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (customerId,productId),
  CHECK(quantity>0)
);

CREATE TABLE "ProductReview" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" INTEGER NOT NULL REFERENCES "Product"("id"),
  "customerId" TEXT NOT NULL REFERENCES "Customer"("id"),
  "rating" INTEGER NOT NULL,
  "comment" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(productId,customerId),
  CHECK(rating BETWEEN 1 AND 5)
);

CREATE TABLE "Order" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderCode" TEXT NOT NULL UNIQUE,
  "channel" TEXT NOT NULL,
  "customerId" TEXT REFERENCES "Customer"("id"),
  "staffId" TEXT REFERENCES "Staff"("id"),
  "customerName" TEXT NOT NULL,
  "customerPhone" TEXT,
  "customerEmail" TEXT,
  "shippingAddress" TEXT,
  "city" TEXT,
  "orderNotes" TEXT,
  "subtotal" INTEGER NOT NULL,
  "shippingFee" INTEGER NOT NULL DEFAULT 0,
  "discountAmount" INTEGER NOT NULL DEFAULT 0,
  "totalAmount" INTEGER NOT NULL,
  "orderStatus" TEXT NOT NULL,
  "paymentStatus" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(channel IN ('ONLINE','POS')),
  CHECK(channel<>'POS' OR staffId IS NOT NULL),
  CHECK(channel<>'ONLINE' OR customerPhone IS NOT NULL),
  CHECK(subtotal>=0 AND shippingFee>=0 AND discountAmount>=0 AND totalAmount>=0),
  CHECK(totalAmount=subtotal+shippingFee-discountAmount)
);

CREATE TABLE "OrderItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id"),
  "productId" INTEGER NOT NULL REFERENCES "Product"("id"),
  "productName" TEXT NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "quantity" INTEGER NOT NULL,
  UNIQUE(orderId,productId),
  CHECK(quantity>0),
  CHECK(unitPrice>=0)
);

CREATE TABLE "OrderStatusHistory" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id"),
  "fromStatus" TEXT,
  "toStatus" TEXT NOT NULL,
  "actorType" TEXT NOT NULL,
  "changedByStaffId" TEXT REFERENCES "Staff"("id"),
  "changedByCustomerId" TEXT REFERENCES "Customer"("id"),
  "reason" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(actorType IN ('CUSTOMER','STAFF','SYSTEM')),
  CHECK((actorType='STAFF')=(changedByStaffId IS NOT NULL)),
  CHECK((actorType='CUSTOMER')=(changedByCustomerId IS NOT NULL))
);

CREATE TABLE "InventoryTransaction" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" INTEGER NOT NULL REFERENCES "Product"("id"),
  "orderId" TEXT REFERENCES "Order"("id"),
  "createdByStaffId" TEXT REFERENCES "Staff"("id"),
  "type" TEXT NOT NULL,
  "quantityChange" INTEGER NOT NULL,
  "stockAfter" INTEGER NOT NULL,
  "reason" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(type IN ('IMPORT','SALE','RETURN','ADJUST')),
  CHECK(stockAfter>=0),
  CHECK((type='IMPORT' AND quantityChange>0) OR (type='SALE' AND quantityChange<0) OR (type='RETURN' AND quantityChange>0) OR (type='ADJUST' AND quantityChange<>0)),
  CHECK(type NOT IN ('SALE','RETURN') OR orderId IS NOT NULL)
);

CREATE TABLE "Payment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id"),
  "paymentMethod" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "paymentReference" TEXT NOT NULL UNIQUE,
  "qrPayload" TEXT,
  "paidAt" DATETIME,
  "expiresAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(amount>0)
);

CREATE TABLE "PaymentTransaction" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "paymentId" TEXT NOT NULL REFERENCES "Payment"("id"),
  "transactionRef" TEXT UNIQUE,
  "amount" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "gatewayResponse" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(amount>0)
);

CREATE TABLE "Invoice" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "invoiceNumber" TEXT NOT NULL UNIQUE,
  "orderId" TEXT NOT NULL UNIQUE REFERENCES "Order"("id"),
  "buyerName" TEXT NOT NULL,
  "buyerAddress" TEXT,
  "buyerTaxCode" TEXT,
  "taxAmount" INTEGER NOT NULL DEFAULT 0,
  "totalAmount" INTEGER NOT NULL,
  "pdfPath" TEXT,
  "issuedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK(taxAmount>=0 AND totalAmount>=0)
);

CREATE UNIQUE INDEX one_paid_per_order ON "Payment"("orderId") WHERE "paidAt" IS NOT NULL;

CREATE TRIGGER lock_item_INSERT_NEW BEFORE INSERT ON "OrderItem" WHEN EXISTS(SELECT 1 FROM "Invoice" WHERE orderId=NEW.orderId)
BEGIN SELECT RAISE(ABORT,'order already invoiced'); END;

CREATE TRIGGER lock_item_UPDATE_OLD BEFORE UPDATE ON "OrderItem" WHEN EXISTS(SELECT 1 FROM "Invoice" WHERE orderId=OLD.orderId)
BEGIN SELECT RAISE(ABORT,'order already invoiced'); END;

CREATE TRIGGER lock_item_UPDATE_NEW BEFORE UPDATE ON "OrderItem" WHEN EXISTS(SELECT 1 FROM "Invoice" WHERE orderId=NEW.orderId)
BEGIN SELECT RAISE(ABORT,'order already invoiced'); END;

CREATE TRIGGER lock_item_DELETE_OLD BEFORE DELETE ON "OrderItem" WHEN EXISTS(SELECT 1 FROM "Invoice" WHERE orderId=OLD.orderId)
BEGIN SELECT RAISE(ABORT,'order already invoiced'); END;

CREATE TRIGGER lock_order BEFORE UPDATE OF subtotal,shippingFee,discountAmount,totalAmount,customerName,customerPhone,customerEmail ON "Order" WHEN EXISTS(SELECT 1 FROM "Invoice" WHERE orderId=OLD.id)
BEGIN SELECT RAISE(ABORT,'order already invoiced'); END;

CREATE INDEX idx_Order_customerId_createdAt ON "Order"(customerId,createdAt);

CREATE INDEX idx_Order_staffId ON "Order"(staffId);

CREATE INDEX idx_Order_orderStatus_createdAt ON "Order"(orderStatus,createdAt);

CREATE INDEX idx_Order_paymentStatus ON "Order"(paymentStatus);

CREATE INDEX idx_OrderItem_productId ON "OrderItem"(productId);

CREATE INDEX idx_Product_categoryId_isActive ON "Product"(categoryId,isActive);

CREATE INDEX idx_Product_brand ON "Product"(brand);

CREATE INDEX idx_InventoryTransaction_productId_createdAt ON "InventoryTransaction"(productId,createdAt);

CREATE INDEX idx_InventoryTransaction_orderId ON "InventoryTransaction"(orderId);

CREATE INDEX idx_OrderStatusHistory_orderId_createdAt ON "OrderStatusHistory"(orderId,createdAt);

CREATE INDEX idx_Payment_orderId ON "Payment"(orderId);

CREATE INDEX idx_PaymentTransaction_paymentId ON "PaymentTransaction"(paymentId);

CREATE INDEX idx_ProductReview_customerId ON "ProductReview"(customerId);

CREATE INDEX idx_CustomerSession_customerId ON "CustomerSession"(customerId);

CREATE INDEX idx_CustomerToken_customerId ON "CustomerToken"(customerId);

CREATE INDEX idx_StaffSession_staffId ON "StaffSession"(staffId);

CREATE INDEX idx_AuditLog_staffId_createdAt ON "AuditLog"(staffId,createdAt);

CREATE INDEX idx_AuditLog_entityType_entityId ON "AuditLog"(entityType,entityId);

CREATE INDEX idx_CartItem_productId ON "CartItem"(productId);

CREATE INDEX idx_OrderStatusHistory_changedByStaffId ON "OrderStatusHistory"(changedByStaffId);

CREATE INDEX idx_OrderStatusHistory_changedByCustomerId ON "OrderStatusHistory"(changedByCustomerId);

CREATE INDEX idx_InventoryTransaction_createdByStaffId ON "InventoryTransaction"(createdByStaffId);

CREATE TRIGGER inv_check BEFORE INSERT ON "InventoryTransaction"
WHEN NEW.stockAfter <> (SELECT stock FROM "Product" WHERE id=NEW.productId)+NEW.quantityChange
BEGIN SELECT RAISE(ABORT,'stockAfter must equal current stock + quantityChange'); END;

CREATE TRIGGER inv_apply AFTER INSERT ON "InventoryTransaction"
BEGIN UPDATE "Product" SET stock=NEW.stockAfter, updatedAt=CURRENT_TIMESTAMP WHERE id=NEW.productId; END;
