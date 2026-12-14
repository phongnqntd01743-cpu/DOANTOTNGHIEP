/**
 * PCForge Point of Sale (POS) Engine
 * Designed for Sales Staff & Cashiers at physical showrooms
 */

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Check Authentication & Roles
  const user = typeof Auth !== "undefined" ? Auth.getCurrentUser() : null;
  if (!user || (user.role !== "STAFF" && user.role !== "SALES_STAFF" && user.role !== "ADMIN")) {
    renderPosAccessGuard();
    return;
  }

  function renderPosAccessGuard() {
    const mainEl = document.querySelector(".page-main");
    if (!mainEl) return;
    mainEl.innerHTML = `
      <div class="pos-guard-card">
        <div style="width:64px;height:64px;border-radius:50%;background:#eff6ff;color:#2563eb;display:grid;place-items:center;margin:0 auto 16px;font-size:28px">
          🛒
        </div>
        <h2 style="font-size:22px;margin-bottom:8px">Yêu cầu quyền Bán hàng (POS)</h2>
        <p style="color:var(--text-muted);font-size:14px;margin-bottom:24px;line-height:1.5">
          Trạm Point of Sale dành riêng cho Nhân viên bán hàng (Sales Staff) hoặc Quản trị viên (Admin).
        </p>
        <div style="display:flex;flex-direction:column;gap:12px">
          <button id="btnQuickLoginStaff" class="btn btn-primary" style="height:44px;font-size:14px;font-weight:700">
            ⚡ Đăng nhập nhanh Nhân viên POS Demo (staff@pcforge.vn)
          </button>
          <button id="btnQuickLoginAdminPOS" class="btn btn-secondary" style="height:40px;font-size:13.5px;font-weight:600">
            ⚡ Đăng nhập nhanh Admin Demo (admin@pcforge.vn)
          </button>
          <a href="auth.html?tab=login&redirect=pos.html" class="btn btn-outline" style="height:40px;font-size:13.5px;justify-content:center">
            Đến trang Đăng nhập
          </a>
        </div>
      </div>
    `;

    document.getElementById("btnQuickLoginStaff")?.addEventListener("click", async () => {
      const res = await Auth.login("staff@pcforge.vn", "Staff@123456", true);
      if (res.success) {
        window.location.reload();
      } else {
        alert("Lỗi đăng nhập: " + res.message);
      }
    });

    document.getElementById("btnQuickLoginAdminPOS")?.addEventListener("click", async () => {
      const res = await Auth.login("admin@pcforge.vn", "Admin@123456", true);
      if (res.success) {
        window.location.reload();
      } else {
        alert("Lỗi đăng nhập: " + res.message);
      }
    });
  }

  let catalog = [];
  let posBill = [];
  let currentCategory = "all";

  const gridEl = document.getElementById("posProductGrid");
  const billEl = document.getElementById("posBillItems");
  const subtotalEl = document.getElementById("posSubtotal");
  const totalEl = document.getElementById("posTotal");
  const searchInput = document.getElementById("posSearchInput");
  const paymentSelect = document.getElementById("posPaymentMethod");
  const cashContainer = document.getElementById("posCashContainer");
  const tenderedInput = document.getElementById("posAmountTendered");
  const changeBox = document.getElementById("posChangeBox");
  const changeText = document.getElementById("posChangeText");
  const dailySummaryEl = document.getElementById("posDailySummary");

  // 2. Fetch live products from backend
  async function loadCatalog() {
    if (window.API) {
      try {
        const res = await API.getProducts({ limit: 100 });
        if (res.success) catalog = res.data;
      } catch (e) {
        console.warn("Fallback to bundled products:", e);
        catalog = [...products];
      }
    } else {
      catalog = [...products];
    }
    renderCatalog();
    loadDailySummary();
  }

  async function loadDailySummary() {
    if (window.API && dailySummaryEl) {
      try {
        const res = await API.getPosSummary();
        if (res.success) {
          dailySummaryEl.textContent = `Doanh thu hôm nay: ${money(res.data.totalSales)} (${res.data.orderCount} đơn)`;
        }
      } catch {}
    }
  }

  // 3. Render Catalog
  function renderCatalog() {
    if (!gridEl) return;
    const query = (searchInput?.value || "").trim().toLowerCase();

    let filtered = catalog.filter(p => {
      const matchCat = currentCategory === "all" || p.category === currentCategory || (currentCategory === "Gear" && ["Keyboard", "Mouse", "Headset"].includes(p.category));
      const matchQuery = !query || (p.name + " " + p.brand + " " + (p.id)).toLowerCase().includes(query);
      return matchCat && matchQuery;
    });

    if (filtered.length === 0) {
      gridEl.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)">Không tìm thấy linh kiện phù hợp.</div>';
      return;
    }

    gridEl.innerHTML = filtered.map(p => {
      const isOut = p.stock <= 0;
      return `
        <div class="pos-item-card" data-pos-add="${p.id}" style="${isOut ? 'opacity:0.5;pointer-events:none' : ''}">
          <div class="pos-item-thumb">
            <img src="${p.image}" alt="${p.name}" loading="lazy">
          </div>
          <div>
            <div class="pos-item-title" title="${p.name}">${p.name}</div>
            <div class="pos-item-price">${money(p.price)}</div>
            <div class="pos-item-stock" style="color:${p.stock <= 5 ? '#ef4444' : 'var(--text-muted)'}">
              ${isOut ? 'HẾT HÀNG' : `Kho: Còn ${p.stock} cái`}
            </div>
          </div>
        </div>
      `;
    }).join("");

    gridEl.querySelectorAll("[data-pos-add]").forEach(el => {
      el.addEventListener("click", () => {
        const id = Number(el.dataset.posAdd);
        addToBill(id);
      });
    });
  }

  // 4. POS Bill State Management
  function addToBill(productId) {
    const p = catalog.find(x => x.id === productId);
    if (!p) return;

    const existing = posBill.find(item => item.id === productId);
    if (existing) {
      if (existing.quantity >= p.stock) {
        showToast(`Sản phẩm "${p.name}" chỉ còn ${p.stock} trong kho!`, "warning");
        return;
      }
      existing.quantity++;
      existing.lineTotal = existing.quantity * existing.price;
    } else {
      if (p.stock < 1) {
        showToast("Sản phẩm đã hết hàng trong kho!", "danger");
        return;
      }
      posBill.push({
        id: p.id,
        name: p.name,
        price: p.price,
        stock: p.stock,
        quantity: 1,
        lineTotal: p.price
      });
    }

    renderBill();
  }

  function renderBill() {
    if (!billEl) return;

    if (posBill.length === 0) {
      billEl.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px 10px">Chưa có linh kiện nào trong hóa đơn.</td></tr>';
      if (subtotalEl) subtotalEl.textContent = "0 ₫";
      if (totalEl) totalEl.textContent = "0 ₫";
      calculateChange();
      return;
    }

    const subtotal = posBill.reduce((s, i) => s + i.lineTotal, 0);

    billEl.innerHTML = posBill.map(item => `
      <tr>
        <td>
          <strong style="display:block;color:var(--text);font-size:12.5px">${item.name}</strong>
          <small style="color:var(--text-muted)">Mã SP: #${item.id}</small>
        </td>
        <td style="text-align:center">
          <div class="qty-control small" style="margin:0 auto;display:inline-flex">
            <button data-bill-minus="${item.id}" style="width:22px;height:22px;padding:0;font-size:12px">−</button>
            <input value="${item.quantity}" readonly style="width:26px;height:22px;padding:0;text-align:center;font-size:12px">
            <button data-bill-plus="${item.id}" style="width:22px;height:22px;padding:0;font-size:12px">+</button>
          </div>
        </td>
        <td style="text-align:right;white-space:nowrap">${money(item.price)}</td>
        <td style="text-align:right;font-weight:700;color:var(--primary);white-space:nowrap">${money(item.lineTotal)}</td>
        <td style="text-align:center">
          <button data-bill-remove="${item.id}" style="border:none;background:none;color:#ef4444;cursor:pointer;font-weight:700;font-size:14px" title="Xóa linh kiện">✕</button>
        </td>
      </tr>
    `).join("");

    if (subtotalEl) subtotalEl.textContent = money(subtotal);
    if (totalEl) totalEl.textContent = money(subtotal);

    billEl.querySelectorAll("[data-bill-plus]").forEach(b => {
      b.onclick = () => {
        const id = Number(b.dataset.billPlus);
        const item = posBill.find(x => x.id === id);
        if (item && item.quantity < item.stock) {
          item.quantity++;
          item.lineTotal = item.quantity * item.price;
          renderBill();
        } else {
          showToast("Đã đạt giới hạn tồn kho hiện tại!", "warning");
        }
      };
    });

    billEl.querySelectorAll("[data-bill-minus]").forEach(b => {
      b.onclick = () => {
        const id = Number(b.dataset.billMinus);
        const item = posBill.find(x => x.id === id);
        if (item) {
          item.quantity--;
          if (item.quantity <= 0) {
            posBill = posBill.filter(x => x.id !== id);
          } else {
            item.lineTotal = item.quantity * item.price;
          }
          renderBill();
        }
      };
    });

    billEl.querySelectorAll("[data-bill-remove]").forEach(b => {
      b.onclick = () => {
        const id = Number(b.dataset.billRemove);
        posBill = posBill.filter(x => x.id !== id);
        renderBill();
      };
    });

    calculateChange();
  }

  function calculateChange() {
    const subtotal = posBill.reduce((s, i) => s + i.lineTotal, 0);
    const tendered = Number(tenderedInput?.value || 0);

    if (tendered > 0 && subtotal > 0 && tendered >= subtotal) {
      if (changeBox) changeBox.style.display = "flex";
      if (changeText) changeText.textContent = money(tendered - subtotal);
    } else {
      if (changeBox) changeBox.style.display = "none";
    }
  }

  tenderedInput?.addEventListener("input", calculateChange);

  // Category Filtering
  document.querySelectorAll(".pos-cat-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".pos-cat-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      currentCategory = pill.dataset.cat;
      renderCatalog();
    });
  });

  searchInput?.addEventListener("input", renderCatalog);

  paymentSelect?.addEventListener("change", (e) => {
    if (cashContainer) {
      cashContainer.style.display = e.target.value === "CASH" ? "block" : "none";
    }
  });

  document.getElementById("btnClearPosBill")?.addEventListener("click", () => {
    posBill = [];
    renderBill();
  });

  // 5. Complete POS Order Submission
  document.getElementById("btnCompletePosOrder")?.addEventListener("click", async () => {
    if (posBill.length === 0) {
      showToast("Vui lòng chọn ít nhất một linh kiện vào hóa đơn!", "warning");
      return;
    }

    const subtotal = posBill.reduce((s, i) => s + i.lineTotal, 0);
    const paymentMethod = paymentSelect.value;
    const amountTendered = Number(tenderedInput?.value || subtotal);

    if (paymentMethod === "CASH" && amountTendered < subtotal) {
      showToast("Số tiền khách đưa không đủ thanh toán tổng hóa đơn!", "danger");
      tenderedInput?.focus();
      return;
    }

    const customerName = document.getElementById("posCustomerName")?.value.trim() || "Khách lẻ tại quầy";
    const customerPhone = document.getElementById("posCustomerPhone")?.value.trim() || "Tại showroom";

    const payload = {
      items: posBill.map(i => ({ id: i.id, quantity: i.quantity })),
      customerName,
      customerPhone,
      customerEmail: "pos@pcforge.local",
      paymentMethod,
      amountTendered
    };

    const completeBtn = document.getElementById("btnCompletePosOrder");
    if (completeBtn) {
      completeBtn.disabled = true;
      completeBtn.textContent = "Đang xử lý...";
    }

    try {
      const res = await API.createPosOrder(payload);

      if (paymentMethod === "VIETQR" && res.data?.qrData) {
        showPosQrModal(res.data.order.orderCode, res.data.qrData, subtotal);
      } else {
        finishPosTransaction(res.data);
      }

    } catch (err) {
      console.error("POS creation failed:", err);
      showToast(err.message || "Lỗi tạo hóa đơn POS!", "danger");
    } finally {
      if (completeBtn) {
        completeBtn.disabled = false;
        completeBtn.textContent = "✓ Hoàn tất đơn & In hóa đơn";
      }
    }
  });

  function finishPosTransaction(data) {
    showToast(`Đã thanh toán thành công đơn hàng #${data.order.orderCode}!`, "success");

    // Print Thermal / A4 Receipt
    printThermalReceipt(data);

    // Reset Bill & Refresh Stock & History
    posBill = [];
    if (tenderedInput) tenderedInput.value = "";
    document.getElementById("posCustomerName").value = "";
    document.getElementById("posCustomerPhone").value = "";
    renderBill();
    loadCatalog();
    loadPosHistory();
  }

  function printThermalReceipt(data) {
    const printBox = document.getElementById("printReceiptContainer");
    if (!printBox) return;

    printBox.innerHTML = `
      <div style="font-family:monospace;width:300px;margin:0 auto;padding:16px;color:#000;background:#fff">
        <div style="text-align:center;border-bottom:1px dashed #000;padding-bottom:8px;margin-bottom:8px">
          <h2 style="margin:0;font-size:18px">PCFORGE STORE</h2>
          <small>Showroom: Da Nang, Viet Nam</small><br>
          <small>Hotline: 1900 6868</small>
        </div>
        <div style="font-size:12px;margin-bottom:8px">
          <div>HD: #${data.order.orderCode}</div>
          <div>Ngay: ${new Date().toLocaleString("vi-VN")}</div>
          <div>Khach: ${data.order.customerName}</div>
          <div>Thu ngan: ${user ? user.name : "Staff"}</div>
        </div>
        <table style="width:100%;font-size:12px;border-collapse:collapse;margin-bottom:8px">
          <tr style="border-bottom:1px solid #000;text-align:left">
            <th>Ten</th>
            <th style="text-align:center">SL</th>
            <th style="text-align:right">T.Tien</th>
          </tr>
          ${data.order.items.map(i => `
            <tr>
              <td>${i.productName}</td>
              <td style="text-align:center">${i.quantity}</td>
              <td style="text-align:right">${new Intl.NumberFormat("vi-VN").format(i.lineTotal)}</td>
            </tr>
          `).join("")}
        </table>
        <div style="border-top:1px dashed #000;padding-top:6px;font-size:13px;line-height:1.6">
          <div style="display:flex;justify-content:space-between">
            <strong>TONG CONG:</strong>
            <strong>${new Intl.NumberFormat("vi-VN").format(data.order.totalAmount)} ₫</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px">
            <span>Tien khach dua:</span>
            <span>${new Intl.NumberFormat("vi-VN").format(data.amountTendered)} ₫</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px">
            <span>Tien thoi lai:</span>
            <span>${new Intl.NumberFormat("vi-VN").format(data.changeAmount || 0)} ₫</span>
          </div>
        </div>
        <div style="text-align:center;margin-top:16px;font-size:11px;border-top:1px solid #000;padding-top:8px">
          Cam on quy khach & Hen gap lai!<br>
          Bao hanh theo serial & hoa don dien tu.
        </div>
      </div>
    `;

    printBox.style.display = "block";
    window.print();
    printBox.style.display = "none";
  }

  function showPosQrModal(orderCode, qrData, totalAmount) {
    let poll = null;
    const modalHtml = `
      <div class="auth-modal-backdrop open" id="posQrModal">
        <div class="auth-modal-content" style="max-width:380px;text-align:center;padding:24px">
          <h3 style="margin-bottom:6px">Khách quét VietQR</h3>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px">Mã đơn: #${orderCode} - Số tiền: <strong style="color:var(--primary)">${money(totalAmount)}</strong></p>
          <img id="posQrImg" src="${qrData.qrUrl}" onerror="this.onerror=null;this.src='/assets/images/qr-techcombank.jpg'" alt="VietQR" style="width:220px;height:220px;border-radius:8px;border:1px solid var(--border);object-fit:contain">
          <div style="margin-top:6px">
            <button type="button" id="btnPosToggleQr" style="background:none;border:none;color:var(--primary);cursor:pointer;font-size:11.5px;text-decoration:underline">
              Xem ảnh mã QR gốc
            </button>
          </div>
          <div style="margin-top:14px;font-size:13px;color:#f59e0b">Đang chờ ngân hàng xác nhận giao dịch...</div>
          <div style="margin-top:16px;display:flex;gap:8px">
            <button id="btnPosVerifySandbox" class="btn btn-outline" style="flex:1;font-size:12px">⚡ Xác nhận (Sandbox)</button>
            <button id="btnPosCancelQr" class="btn btn-secondary" style="font-size:12px">Hủy</button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML("beforeend", modalHtml);

    poll = setInterval(async () => {
      try {
        const res = await API.checkPaymentStatus(orderCode);
        if (res.data?.paymentStatus === "PAID") {
          clearInterval(poll);
          document.getElementById("posQrModal")?.remove();
          finishPosTransaction({ order: { orderCode, totalAmount, items: posBill }, amountTendered: totalAmount, changeAmount: 0 });
        }
      } catch {}
    }, 2500);

    let showingOriginalPos = false;
    document.getElementById("btnPosToggleQr")?.addEventListener("click", () => {
      const img = document.getElementById("posQrImg");
      const btn = document.getElementById("btnPosToggleQr");
      if (!img || !btn) return;
      showingOriginalPos = !showingOriginalPos;
      if (showingOriginalPos) {
        img.src = "/assets/images/qr-techcombank.jpg";
        btn.textContent = "Xem mã VietQR tự động điền";
      } else {
        img.src = qrData.qrUrl;
        btn.textContent = "Xem ảnh mã QR gốc";
      }
    });

    document.getElementById("btnPosVerifySandbox")?.addEventListener("click", async () => {
      await API.verifyPayment(orderCode, "POS_SANDBOX_SUCCESS");
      clearInterval(poll);
      document.getElementById("posQrModal")?.remove();
      finishPosTransaction({ order: { orderCode, totalAmount, items: posBill }, amountTendered: totalAmount, changeAmount: 0 });
    });

    document.getElementById("btnPosCancelQr")?.addEventListener("click", () => {
      clearInterval(poll);
      document.getElementById("posQrModal")?.remove();
    });
  }

  // 5. Tải danh sách đơn hàng POS gần đây (kẻ bảng có ô rõ ràng)
  async function loadPosHistory() {
    const tbody = document.getElementById("posHistoryTableBody");
    if (!tbody || !window.API) return;

    try {
      const res = await API.request("/api/orders?channel=POS&limit=20");
      if (res && res.success && Array.isArray(res.data)) {
        const list = res.data;
        if (list.length === 0) {
          tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted)">Chưa có giao dịch POS nào trong ngày.</td></tr>';
          return;
        }

        tbody.innerHTML = list.map(o => `
          <tr>
            <td><strong>#${o.orderCode}</strong></td>
            <td>${new Date(o.createdAt).toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' })} ${new Date(o.createdAt).toLocaleDateString("vi-VN")}</td>
            <td><strong>${o.customerName || "Khách vãng lai"}</strong></td>
            <td>${o.customerPhone || "—"}</td>
            <td><span class="status-badge" style="background:#e0e7ff;color:#4338ca;border-color:#c7d2fe">${o.paymentMethod}</span></td>
            <td style="font-weight:700;color:var(--primary);white-space:nowrap">${money(o.totalAmount)}</td>
            <td><span class="status-badge ${o.paymentStatus === 'PAID' ? 'badge-paid' : 'badge-unpaid'}">${o.paymentStatus}</span></td>
            <td><span class="status-badge badge-completed">${o.orderStatus}</span></td>
            <td>
              ${o.invoice ? `<a href="/api/invoices/${o.invoice.invoiceNumber}/pdf" target="_blank" class="btn btn-outline" style="padding:3px 10px;font-size:11.5px;text-decoration:none">📄 Tải PDF</a>` : "—"}
            </td>
          </tr>
        `).join("");
      }
    } catch (e) {
      console.warn("Could not load POS history:", e);
    }
  }

  document.getElementById("btnRefreshPosHistory")?.addEventListener("click", () => {
    loadPosHistory();
    loadDailySummary();
  });

  loadCatalog();
  loadPosHistory();
});

