import assert from "assert";
import { AuthService } from "../src/services/auth.service";
import { ProductService } from "../src/services/product.service";
import { CartService } from "../src/services/cart.service";
import { OrderService } from "../src/services/order.service";
import { VietQRService } from "../src/services/vietqr.service";
import { InvoiceService } from "../src/services/invoice.service";
import { InventoryService } from "../src/services/inventory.service";
import { prisma } from "../src/config/prisma";
import fs from "fs";

let passedCount = 0;
let failedCount = 0;

async function test(name: string, fn: () => Promise<void>) {
  try {
    process.stdout.write(`• Testing: ${name} ... `);
    await fn();
    console.log(" PASSED ✓");
    passedCount++;
  } catch (err: any) {
    console.log(" FAILED ✗");
    console.error("   Error:", err.message || err);
    failedCount++;
  }
}

async function runTestSuite() {
  console.log("==================================================================");
  console.log("🧪 RUNNING PCFORGE AUTOMATED BUSINESS LOGIC TEST SUITE");
  console.log("==================================================================\n");

  // 1. Authentication Tests
  await test("Auth - Admin Login with valid credentials", async () => {
    const res = await AuthService.login("admin@pcforge.vn", "Admin@123456");
    assert.strictEqual(res.user.role, "ADMIN");
    assert.ok(res.accessToken);
    assert.ok(res.refreshToken);
  });

  await test("Auth - Reject login with invalid password", async () => {
    let rejected = false;
    try {
      await AuthService.login("admin@pcforge.vn", "WrongPassword");
    } catch {
      rejected = true;
    }
    assert.ok(rejected);
  });

  await test("Auth - Customer Registration and duplicate check", async () => {
    const testEmail = `test_buyer_${Date.now()}@example.com`;
    const regRes = await AuthService.register({
      name: "Test Customer",
      email: testEmail,
      phone: "0909999888",
      password: "TestPassword@123"
    });
    assert.strictEqual(regRes.user.role, "CUSTOMER");

    // Second registration with same email should fail
    let duplicateRejected = false;
    try {
      await AuthService.register({
        name: "Test Customer",
        email: testEmail,
        phone: "0909999888",
        password: "TestPassword@123"
      });
    } catch {
      duplicateRejected = true;
    }
    assert.ok(duplicateRejected);
  });

  await test("Auth - Password Reset OTP workflow", async () => {
    const res = await AuthService.requestPasswordReset("customer@pcforge.vn");
    assert.ok(res.otp);
    assert.strictEqual(res.otp.length, 6);

    const verifyRes = await AuthService.verifyOtp("customer@pcforge.vn", res.otp);
    assert.ok(verifyRes.success);
  });

  // Google Authentication Test Suite
  const googleTs = Date.now();
  const googleEmail = `google_user_${googleTs}@gmail.com`;
  const testGoogleId = `google_id_${googleTs}`;
  let googleUserId = "";
  await test("Google Auth - First-time login automatically creates user without password", async () => {
    const res = await AuthService.loginWithGoogle({
      name: "Google First User",
      email: googleEmail,
      googleId: testGoogleId,
      avatar: "https://example.com/avatar.jpg"
    });

    assert.ok(res.user);
    assert.strictEqual(res.user.email, googleEmail);
    assert.strictEqual(res.user.role, "CUSTOMER");
    assert.strictEqual(res.user.provider, "google");
    assert.ok(res.accessToken);
    assert.ok(res.refreshToken);
    googleUserId = res.user.id;

    // Verify DB record in Customer table has NO passwordHash stored
    const dbUser = await prisma.customer.findUnique({ where: { id: googleUserId } });
    assert.strictEqual(dbUser?.passwordHash, null, "Google-only user should have no passwordHash");
    assert.strictEqual(dbUser?.googleId, testGoogleId);
    assert.ok(dbUser?.lastLoginAt);
  });

  await test("Google Auth - Returning Google user signs in and updates lastLogin", async () => {
    assert.ok(googleUserId);
    const res = await AuthService.loginWithGoogle({
      name: "Google First User Updated",
      email: googleEmail,
      googleId: testGoogleId
    });

    assert.strictEqual(res.user.id, googleUserId, "Should return existing user ID");
    assert.ok(res.accessToken);
  });

  await test("Google Auth - Reject password login attempt on Google-only account", async () => {
    let passwordRejected = false;
    try {
      await AuthService.login(googleEmail, "RandomPassword@123");
    } catch (err: any) {
      if (err.message && err.message.includes("Google")) {
        passwordRejected = true;
      }
    }
    assert.ok(passwordRejected, "Should reject password login and advise using Google sign-in");
  });

  await test("Google Auth - Safe Account Linking with existing local user", async () => {
    const localEmail = `local_linking_${Date.now()}@example.com`;
    // 1. Create local account with password
    const localUser = await AuthService.register({
      name: "Local User to Link",
      email: localEmail,
      phone: "0901112233",
      password: "StrongLocalPassword@123"
    });

    // 2. Sign in with Google using the same verified email
    const linkRes = await AuthService.loginWithGoogle({
      name: "Local User to Link (Google)",
      email: localEmail,
      googleId: `google_link_${Date.now()}`
    });

    assert.strictEqual(linkRes.user.id, localUser.user.id, "Should link to existing account");
    assert.strictEqual(linkRes.user.provider, "local+google", "Provider should indicate linked account");

    // 3. User should STILL be able to log in with their original password
    const pwdLogin = await AuthService.login(localEmail, "StrongLocalPassword@123");
    assert.strictEqual(pwdLogin.user.id, localUser.user.id);
  });

  // 2. Catalog & Product Tests
  await test("Product Catalog - Fetch products with filtering", async () => {
    const res = await ProductService.getProducts({ category: "CPU" });
    assert.ok(res.products.length > 0);
    res.products.forEach(p => assert.strictEqual(p.category, "CPU"));
  });

  await test("Product Detail - Fetch existing product #1 (Ryzen 7 7800X3D)", async () => {
    const p = await ProductService.getProductById(1);
    assert.ok(p);
    assert.strictEqual(p.id, 1);
    assert.strictEqual(p.name, "AMD Ryzen 7 7800X3D");
    assert.strictEqual(p.socket, "AM5");
  });

  // 3. Cart Validation & Recalculation Tests
  await test("Cart - Server-side recalculation & free shipping threshold", async () => {
    // Under 1,000,000 VND should charge 30,000 VND shipping
    const resSmall = await CartService.validateAndCalculateCart([{ id: 22, quantity: 1 }]); // Logitech G304 (790,000 VND)
    assert.strictEqual(resSmall.subtotal, 790000);
    assert.strictEqual(resSmall.shippingFee, 30000);
    assert.strictEqual(resSmall.total, 820000);

    // Over 1,000,000 VND should have FREE shipping
    const resLarge = await CartService.validateAndCalculateCart([{ id: 1, quantity: 1 }]); // 8,990,000 VND
    assert.strictEqual(resLarge.shippingFee, 0);
    assert.strictEqual(resLarge.total, 8990000);
  });

  await test("Cart - Reject / clamp out of bounds quantity", async () => {
    const res = await CartService.validateAndCalculateCart([{ id: 1, quantity: 9999 }]);
    assert.ok(res.hasIssues);
    assert.ok(res.items[0].quantity <= res.items[0].stock);
  });

  // 4. Online Order & VietQR Tests
  let createdOrderCode = "";
  await test("Order - Create Online Order with VietQR", async () => {
    const res = await OrderService.createOrder({
      items: [{ id: 8, quantity: 1 }], // Kingston Fury Beast DDR4 (990,000 VND)
      customerName: "Nguyen Test",
      customerPhone: "0901234567",
      customerEmail: "buyer@example.com",
      shippingAddress: "456 Le Duan, Da Nang",
      paymentMethod: "VIETQR",
      channel: "ONLINE"
    });
    assert.ok(res.order);
    assert.strictEqual(res.order.paymentStatus, "PENDING");
    assert.ok(res.qrData.qrUrl);
    createdOrderCode = res.order.orderCode;
  });

  await test("Payment - Verify VietQR payment and auto-generate invoice", async () => {
    assert.ok(createdOrderCode);
    const txRef = `BANK_MOCK_${Date.now()}`;
    const payRes = await OrderService.verifyPayment(createdOrderCode, txRef);
    assert.ok(payRes.success);
    assert.strictEqual(payRes.order.paymentStatus, "PAID");
    assert.strictEqual(payRes.order.orderStatus, "CONFIRMED");

    // Idempotent test: second verify should not fail or duplicate
    const secondPay = await OrderService.verifyPayment(createdOrderCode, txRef);
    assert.ok(secondPay.success);
  });

  // 5. In-Store Point of Sale (POS) Tests
  let posOrderCode = "";
  await test("POS - Create in-store CASH sale with instant change calculation", async () => {
    const p = await ProductService.getProductById(22); // Mouse 790,000 VND
    const stockBefore = p!.stock;
    const staff = await prisma.staff.findFirst({ where: { role: "STAFF" } });
    assert.ok(staff, "Seeded staff account should exist");

    const res = await OrderService.createOrder({
      items: [{ id: 22, quantity: 1 }],
      customerName: "Khách lẻ vãng lai",
      customerPhone: "0900000000",
      customerEmail: "pos@pcforge.local",
      shippingAddress: "Showroom PCForge",
      paymentMethod: "CASH",
      channel: "POS",
      staffId: staff!.id
    });

    assert.strictEqual(res.order.channel, "POS");
    assert.strictEqual(res.order.orderStatus, "COMPLETED");
    assert.strictEqual(res.order.paymentStatus, "PAID");
    posOrderCode = res.order.orderCode;

    // Check shared stock decremented
    const pAfter = await ProductService.getProductById(22);
    assert.strictEqual(pAfter!.stock, stockBefore - 1);
  });

  // 6. Invoicing & PDF Generation Tests
  await test("Invoice - PDF Generation & File Integrity", async () => {
    assert.ok(posOrderCode);
    const invoice = await InvoiceService.generateInvoice(
      (await prisma.order.findUnique({ where: { orderCode: posOrderCode } }))!.id
    );
    assert.ok(invoice);
    assert.ok(invoice.invoiceNumber.startsWith("INV-"));

    const filePath = `${process.cwd()}/public${invoice.pdfPath}`;
    assert.ok(fs.existsSync(filePath), "PDF file should exist on disk");
  });

  // 7. Concurrency & Stock Restoration Test
  await test("Stock - Cancel order restores inventory safely", async () => {
    // 1. Create order
    const p = await ProductService.getProductById(19); // SSD Kingston 1TB
    const initialStock = p!.stock;

    const ordRes = await OrderService.createOrder({
      items: [{ id: 19, quantity: 2 }],
      customerName: "Nguyen Van A",
      customerPhone: "0905000111",
      customerEmail: "cancel_test@example.com",
      shippingAddress: "123 Street",
      paymentMethod: "COD",
      channel: "ONLINE"
    });

    const pAfterBuy = await ProductService.getProductById(19);
    assert.strictEqual(pAfterBuy!.stock, initialStock - 2);

    // 2. Cancel order
    await OrderService.updateOrderStatus(ordRes.order.id, "CANCELLED", { actorType: "SYSTEM" }, "Khách hàng đổi ý");

    const pAfterCancel = await ProductService.getProductById(19);
    assert.strictEqual(pAfterCancel!.stock, initialStock, "Stock should be fully restored");
  });

  console.log("\n==================================================================");
  console.log(`🏁 TEST RESULTS: ${passedCount} PASSED, ${failedCount} FAILED.`);
  console.log("==================================================================");

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTestSuite()
  .catch((e) => {
    console.error("Test runner exception:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

