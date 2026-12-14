/**
 * PCForge Production Online Checkout Engine
 * Integrates with Backend REST API: Server Cart Validation, Stock Reservation, VietQR & COD
 */

document.addEventListener("DOMContentLoaded", async () => {
  const cart = getCart();
  const summaryEl = document.getElementById("orderSummary");
  const form = document.getElementById("checkoutForm");

  if (!cart.length) {
    if (summaryEl) {
      summaryEl.innerHTML = '<div style="padding:20px;text-align:center"><p>Giỏ hàng rỗng.</p><a href="products.html" class="btn btn-primary">Chọn linh kiện</a></div>';
    }
    return;
  }

  // 1. Recalculate and validate cart server-side if API available
  let cartData = null;
  if (window.API) {
    try {
      const valRes = await API.validateCart(cart);
      if (valRes.success) {
        cartData = valRes.data;
      }
    } catch (e) {
      console.warn("Server cart validation fallback to local:", e);
    }
  }

  const items = cartData?.items || cart.map(i => ({ ...i, product: products.find(p => p.id === i.id) })).filter(i => i.product).map(i => ({
    id: i.id,
    name: i.product.name,
    price: i.product.price,
    quantity: i.quantity,
    lineTotal: i.product.price * i.quantity
  }));

  const subtotal = cartData ? cartData.subtotal : items.reduce((s, i) => s + i.lineTotal, 0);
  const shipping = cartData ? cartData.shippingFee : (subtotal >= 1000000 ? 0 : 30000);
  const total = subtotal + shipping;

  // Render Order Summary Sidebar
  if (summaryEl) {
    summaryEl.innerHTML = `
      <h2>Tóm tắt đơn hàng</h2>
      <div class="checkout-items-list" style="margin-bottom:16px">
        ${items.map(i => `
          <div class="order-item" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border)">
            <span>${i.name} × <strong>${i.quantity}</strong></span>
            <span>${money(i.lineTotal)}</span>
          </div>
        `).join("")}
      </div>
      <div class="summary-row"><span>Tạm tính</span><strong>${money(subtotal)}</strong></div>
      <div class="summary-row"><span>Phí vận chuyển</span><strong>${shipping ? money(shipping) : "Miễn phí"}</strong></div>
      <div class="summary-row total" style="margin-top:8px;font-size:1.1rem;color:var(--primary)">
        <span>Tổng thanh toán</span>
        <strong>${money(total)}</strong>
      </div>
    `;
  }

  // Auto-fill logged-in customer info if available
  const currentUser = typeof Auth !== "undefined" ? Auth.getCurrentUser() : null;
  if (currentUser) {
    const fn = document.getElementById("fullName");
    const em = document.getElementById("email");
    const ph = document.getElementById("phone");
    if (fn && !fn.value) fn.value = currentUser.name || "";
    if (em && !em.value) em.value = currentUser.email || "";
    if (ph && !ph.value && currentUser.phone) ph.value = currentUser.phone;
  }

  // Field validation rules
  const fields = [
    ["fullName", "Họ và tên", v => v.trim().length >= 2],
    ["email", "Email", v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())],
    ["phone", "Số điện thoại", v => /^0\d{9,10}$/.test(v.trim())],
    ["city", "Tỉnh/Thành phố", v => v.trim().length >= 2],
    ["address", "Địa chỉ", v => v.trim().length >= 5],
    ["payment", "Phương thức thanh toán", v => v !== ""]
  ];

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let valid = true;
    fields.forEach(([id, label, rule]) => {
      const input = document.getElementById(id);
      const err = document.getElementById(id + "Error");
      if (!input || !rule(input.value)) {
        valid = false;
        if (err) err.textContent = `${label} không hợp lệ.`;
      } else if (err) {
        err.textContent = "";
      }
    });

    if (!valid) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Đang xử lý đơn hàng...";
    }

    const paymentInput = document.getElementById("payment").value;
    const paymentMethod = (paymentInput === "BANK" || paymentInput === "VIETQR") ? "VIETQR" : paymentInput;

    const payload = {
      items: cart.map(i => ({ id: i.id, quantity: i.quantity })),
      customerName: document.getElementById("fullName").value.trim(),
      customerEmail: document.getElementById("email").value.trim(),
      customerPhone: document.getElementById("phone").value.trim(),
      shippingAddress: document.getElementById("address").value.trim(),
      city: document.getElementById("city").value.trim(),
      paymentMethod: paymentMethod
    };

    try {
      let orderCode = "";
      let qrData = null;

      if (window.API) {
        const res = await API.createOrder(payload);
        orderCode = res.data.order.orderCode;
        qrData = res.data.qrData;
      } else {
        // Offline fallback
        orderCode = "PF" + Date.now().toString().slice(-8);
        const orders = JSON.parse(localStorage.getItem("pcforge_orders") || "[]");
        orders.unshift({ orderId: orderCode, total, date: new Date().toISOString() });
        localStorage.setItem("pcforge_orders", JSON.stringify(orders));
      }

      saveCart([]); // Clear shopping cart upon order submission

      // 2. Handle Payment Method Branching
      if (payload.paymentMethod === "VIETQR" && qrData) {
        showVietQrPaymentModal(orderCode, qrData, total);
      } else {
        showOrderSuccess(orderCode, payload.paymentMethod, total);
      }

    } catch (err) {
      console.error("Order creation error:", err);
      showToast(err.message || "Không thể hoàn tất đơn hàng. Vui lòng kiểm tra lại tồn kho!", "danger");
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Đặt hàng ngay";
      }
    }
  });

  function showOrderSuccess(orderCode, paymentMethod, totalAmount) {
    const isCOD = paymentMethod === "COD";
    document.querySelector("main").innerHTML = `
      <div class="order-success" style="max-width:620px;margin:40px auto;padding:32px;background:var(--surface);border:1px solid var(--border);border-radius:16px;text-align:center;box-shadow:var(--shadow-md)">
        <div class="success-icon" style="font-size:48px;color:#10b981;margin-bottom:12px">✓</div>
        <h1 style="color:var(--text);margin-bottom:8px">Đặt hàng thành công!</h1>
        <p style="color:var(--text-muted);font-size:15px">Mã đơn hàng: <strong style="color:var(--primary);font-size:18px">#${orderCode}</strong></p>
        
        <div style="background:var(--primary-light,#eff6ff);border-radius:8px;padding:16px;margin:20px 0;text-align:left;font-size:14px">
          <div>• Tổng tiền đơn hàng: <strong>${money(totalAmount)}</strong></div>
          <div>• Phương thức thanh toán: <strong>${isCOD ? "COD - Thanh toán tiền mặt khi nhận hàng" : paymentMethod}</strong></div>
          <div>• Trạng thái đơn: <span style="color:#2563eb;font-weight:600">Đã tiếp nhận (Đang chuẩn bị hàng)</span></div>
          ${isCOD ? '<div style="margin-top:6px;color:#d97706">• Nhân viên bưu tá sẽ liên hệ thu tiền mặt khi giao kiện hàng đến bạn.</div>' : ""}
        </div>

        <p style="color:var(--text-muted);font-size:13.5px">Thông tin xác nhận đơn hàng đã được gửi đến email của bạn.</p>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:24px">
          <a class="btn btn-primary" href="index.html">Về trang chủ</a>
          <a class="btn btn-outline" href="auth.html?tab=login">Theo dõi đơn hàng</a>
        </div>
      </div>
    `;
  }

  function showVietQrPaymentModal(orderCode, qrData, totalAmount) {
    let pollInterval = null;

    const modalHtml = `
      <div class="auth-modal-backdrop open" id="vietQrModalBackdrop" style="display:grid;place-items:center;z-index:9999">
        <div class="auth-modal-content" style="max-width:440px;width:92%;padding:24px;border-radius:16px;background:var(--surface);text-align:center;box-shadow:var(--shadow-lg)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <span style="font-size:13px;font-weight:700;color:var(--primary);background:var(--primary-light,#eff6ff);padding:3px 8px;border-radius:6px">VIETQR NAPAS 247</span>
            <button id="closeQrModalBtn" style="border:none;background:none;font-size:22px;cursor:pointer;color:var(--text-muted)">&times;</button>
          </div>

          <h2 style="font-size:18px;margin-bottom:6px;color:var(--text)">Quét mã VietQR để thanh toán</h2>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:14px">Mở ứng dụng ngân hàng bất kỳ để quét mã QR chuyển khoản</p>

          <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid var(--border);display:inline-block;margin-bottom:10px">
            <img id="qrPaymentImg" src="${qrData.qrUrl}" onerror="this.onerror=null;this.src='/assets/images/qr-techcombank.jpg'" alt="VietQR Payment" style="width:230px;height:230px;object-fit:contain;display:block">
          </div>
          <div style="margin-bottom:12px">
            <button type="button" id="btnToggleOriginalQr" style="background:none;border:none;color:var(--primary);cursor:pointer;font-size:12px;text-decoration:underline">
              Xem ảnh mã QR gốc
            </button>
          </div>

          <div style="background:var(--bg);border-radius:8px;padding:12px;text-align:left;font-size:13px;line-height:1.6;margin-bottom:16px">
            <div>Ngân hàng: <strong>${qrData.bankName}</strong></div>
            <div>Số tài khoản: <strong style="color:var(--primary)">${qrData.accountNo}</strong></div>
            <div>Chủ tài khoản: <strong>${qrData.accountName}</strong></div>
            <div>Số tiền chính xác: <strong style="color:#e11d48;font-size:15px">${money(totalAmount)}</strong></div>
            <div>Nội dung chuyển: <strong style="color:#2563eb;background:#e0f2fe;padding:1px 6px;border-radius:4px">${orderCode}</strong></div>
          </div>

          <div id="paymentPollStatus" style="font-size:13px;color:var(--text-muted);display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:14px">
            <span class="status-dot" style="width:8px;height:8px;border-radius:50%;background:#f59e0b;display:inline-block;animation:pulse 1.5s infinite"></span>
            Đang chờ ngân hàng xác nhận giao dịch...
          </div>

          <!-- Nút Sandbox Test dành cho kiểm thử demo không cần chuyển tiền thật -->
          <div style="border-top:1px dashed var(--border);padding-top:12px;margin-top:10px">
            <button id="btnMockVerifyPayment" class="btn btn-outline" style="width:100%;font-size:12px;padding:8px">
              ⚡ Mô phỏng chuyển tiền thành công (Sandbox Test)
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalHtml);

    // Live status polling every 2.5 seconds
    pollInterval = setInterval(async () => {
      try {
        if (window.API) {
          const res = await API.checkPaymentStatus(orderCode);
          if (res.data?.paymentStatus === "PAID") {
            clearInterval(pollInterval);
            document.getElementById("vietQrModalBackdrop")?.remove();
            showOrderSuccess(orderCode, "VIETQR", totalAmount);
            showToast("Thanh toán VietQR đã được xác nhận thành công!", "success");
          }
        }
      } catch (e) {
        console.warn("Polling status error:", e);
      }
    }, 2500);

    // Mock verify button handler
    document.getElementById("btnMockVerifyPayment")?.addEventListener("click", async () => {
      try {
        const btn = document.getElementById("btnMockVerifyPayment");
        if (btn) btn.textContent = "Đang kích hoạt xác nhận...";
        await API.verifyPayment(orderCode, "SANDBOX_MOCK_SUCCESS");
        clearInterval(pollInterval);
        document.getElementById("vietQrModalBackdrop")?.remove();
        showOrderSuccess(orderCode, "VIETQR", totalAmount);
        showToast("Thanh toán thành công qua Sandbox Adapter!", "success");
      } catch (e) {
        alert("Lỗi xác nhận sandbox: " + e.message);
      }
    });

    let showingOriginal = false;
    document.getElementById("btnToggleOriginalQr")?.addEventListener("click", () => {
      const img = document.getElementById("qrPaymentImg");
      const btn = document.getElementById("btnToggleOriginalQr");
      if (!img || !btn) return;
      showingOriginal = !showingOriginal;
      if (showingOriginal) {
        img.src = "/assets/images/qr-techcombank.jpg";
        btn.textContent = "Xem mã VietQR tự động điền";
      } else {
        img.src = qrData.qrUrl;
        btn.textContent = "Xem ảnh mã QR gốc";
      }
    });

    document.getElementById("closeQrModalBtn")?.addEventListener("click", () => {
      clearInterval(pollInterval);
      document.getElementById("vietQrModalBackdrop")?.remove();
      showOrderSuccess(orderCode, "VIETQR", totalAmount);
    });
  }
});
