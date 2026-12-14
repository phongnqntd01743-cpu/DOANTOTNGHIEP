/**
 * PCForge Administrator Workspace Controller
 */

document.addEventListener("DOMContentLoaded", async () => {
  const user = typeof Auth !== "undefined" ? Auth.getCurrentUser() : null;
  if (!user || user.role !== "ADMIN") {
    renderAccessGuard();
    return;
  }

  function renderAccessGuard() {
    const mainEl = document.querySelector(".page-main");
    if (!mainEl) return;
    mainEl.innerHTML = `
      <div class="admin-guard-card">
        <div style="width:64px;height:64px;border-radius:50%;background:#fef2f2;color:#ef4444;display:grid;place-items:center;margin:0 auto 16px;font-size:28px">
          🔒
        </div>
        <h2 style="font-size:22px;margin-bottom:8px">Yêu cầu quyền Quản trị viên (ADMIN)</h2>
        <p style="color:var(--text-muted);font-size:14px;margin-bottom:24px;line-height:1.5">
          Khu vực này được bảo mật và chỉ dành cho tài khoản có quyền Quản trị viên (Administrator).
        </p>
        <div style="display:flex;flex-direction:column;gap:12px">
          <button id="btnQuickLoginAdmin" class="btn btn-primary" style="height:44px;font-size:14px;font-weight:700">
            ⚡ Đăng nhập nhanh Admin Demo (admin@pcforge.vn)
          </button>
          <a href="auth.html?tab=login&redirect=admin.html" class="btn btn-outline" style="height:40px;font-size:13.5px;justify-content:center">
            Đến trang Đăng nhập
          </a>
          <a href="index.html" class="btn btn-secondary" style="height:40px;font-size:13.5px;justify-content:center">
            ← Quay lại Cửa hàng
          </a>
        </div>
      </div>
    `;

    document.getElementById("btnQuickLoginAdmin")?.addEventListener("click", async () => {
      const res = await Auth.login("admin@pcforge.vn", "Admin@123456", true);
      if (res.success) {
        window.location.reload();
      } else {
        alert("Không thể đăng nhập Admin: " + res.message);
      }
    });
  }

  // Tabs Management
  const tabBtns = document.querySelectorAll(".admin-tab-btn");
  const tabPanels = document.querySelectorAll(".admin-tab-panel");

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      tabPanels.forEach(p => p.classList.remove("active"));

      btn.classList.add("active");
      const targetPanel = document.getElementById(`panel-${btn.dataset.tab}`);
      if (targetPanel) targetPanel.classList.add("active");

      // Load data on tab switch
      if (btn.dataset.tab === "overview") loadOverview();
      if (btn.dataset.tab === "orders") loadOrders();
      if (btn.dataset.tab === "inventory") loadInventory();
      if (btn.dataset.tab === "employees") loadEmployees();
      if (btn.dataset.tab === "audits") loadAudits();
    });
  });

  // 1. Overview Dashboard
  async function loadOverview() {
    try {
      const res = await API.getAdminDashboard();
      if (res.success) {
        const d = res.data;
        document.getElementById("kpiTotalRevenue").textContent = money(d.totalRevenue);
        document.getElementById("kpiTotalOrders").textContent = d.totalOrders;
        document.getElementById("kpiChannels").textContent = `${d.onlineOrdersCount} Online / ${d.posOrdersCount} POS`;
        document.getElementById("kpiLowStock").textContent = d.lowStockCount;

        const tbody = document.getElementById("overviewRecentOrders");
        if (tbody) {
          if (d.recentOrders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center">Chưa có đơn hàng nào phát sinh.</td></tr>';
          } else {
            tbody.innerHTML = d.recentOrders.map(o => `
              <tr>
                <td><strong>#${o.orderCode}</strong></td>
                <td>${o.customerName}</td>
                <td><span class="status-badge" style="background:#e0f2fe;color:#0369a1">${o.channel}</span></td>
                <td><strong>${money(o.totalAmount)}</strong></td>
                <td><span class="status-badge ${o.paymentStatus === 'PAID' ? 'badge-paid' : 'badge-unpaid'}">${o.paymentStatus}</span></td>
                <td><span class="status-badge badge-pending">${o.orderStatus}</span></td>
                <td>${new Date(o.createdAt).toLocaleString("vi-VN")}</td>
                <td>
                  ${o.invoice ? `<a href="/api/invoices/${o.invoice.invoiceNumber}/pdf" target="_blank" class="btn btn-outline" style="padding:2px 8px;font-size:11px">PDF</a>` : "—"}
                </td>
              </tr>
            `).join("");
          }
        }
      }
    } catch (e) {
      console.error("Overview error:", e);
    }
  }

  // 2. Orders Management
  let allOrdersList = [];
  async function loadOrders() {
    const tbody = document.getElementById("allOrdersTableBody");
    if (!tbody) return;

    try {
      const status = document.getElementById("orderStatusFilter")?.value || "";
      const channel = document.getElementById("orderChannelFilter")?.value || "";
      const search = document.getElementById("orderSearchInput")?.value || "";

      const res = await API.request(`/api/orders?limit=100&orderStatus=${status}&channel=${channel}&search=${encodeURIComponent(search)}`);
      if (res.success) {
        allOrdersList = res.data;
        if (allOrdersList.length === 0) {
          tbody.innerHTML = '<tr><td colspan="8" style="text-align:center">Không tìm thấy đơn hàng.</td></tr>';
          return;
        }

        tbody.innerHTML = allOrdersList.map(o => `
          <tr>
            <td><strong>#${o.orderCode}</strong></td>
            <td>
              <div><strong>${o.customerName}</strong></div>
              <small style="color:var(--text-muted)">${o.customerPhone}</small>
            </td>
            <td><span class="status-badge" style="background:#e0f2fe;color:#0369a1">${o.channel}</span></td>
            <td>${o.paymentMethod}</td>
            <td><strong>${money(o.totalAmount)}</strong></td>
            <td><span class="status-badge ${o.paymentStatus === 'PAID' ? 'badge-paid' : 'badge-unpaid'}">${o.paymentStatus}</span></td>
            <td><span class="status-badge badge-pending">${o.orderStatus}</span></td>
            <td>
              <button class="btn btn-outline" data-update-status="${o.id}" data-code="${o.orderCode}" data-current="${o.orderStatus}" style="padding:3px 8px;font-size:12px">Cập nhật</button>
              ${o.invoice ? `<a href="/api/invoices/${o.invoice.invoiceNumber}/pdf" target="_blank" class="btn btn-outline" style="padding:3px 8px;font-size:12px;margin-left:4px">In PDF</a>` : ""}
            </td>
          </tr>
        `).join("");

        tbody.querySelectorAll("[data-update-status]").forEach(b => {
          b.onclick = () => {
            const orderId = b.dataset.updateStatus;
            const code = b.dataset.code;
            const current = b.dataset.current;
            document.getElementById("statusOrderId").value = orderId;
            document.getElementById("modalOrderInfo").textContent = `Đơn hàng #${code} (Trạng thái hiện tại: ${current})`;
            document.getElementById("selectNewStatus").value = current;
            document.getElementById("orderStatusModal")?.classList.add("open");
          };
        });
      }
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:red">Lỗi tải đơn hàng: ${e.message}</td></tr>`;
    }
  }

  document.getElementById("orderStatusFilter")?.addEventListener("change", loadOrders);
  document.getElementById("orderChannelFilter")?.addEventListener("change", loadOrders);
  document.getElementById("orderSearchInput")?.addEventListener("input", loadOrders);

  // Update Status Form
  document.getElementById("updateOrderStatusForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const orderId = document.getElementById("statusOrderId").value;
    const newStatus = document.getElementById("selectNewStatus").value;
    const reason = document.getElementById("statusReason").value;

    try {
      await API.updateOrderStatus(orderId, newStatus, reason);
      showToast("Cập nhật trạng thái đơn hàng thành công!", "success");
      document.getElementById("orderStatusModal")?.classList.remove("open");
      loadOrders();
    } catch (err) {
      alert("Lỗi cập nhật: " + err.message);
    }
  });

  document.getElementById("closeStatusModal")?.addEventListener("click", () => {
    document.getElementById("orderStatusModal")?.classList.remove("open");
  });

  // 3. Inventory Management
  async function loadInventory() {
    const tbody = document.getElementById("inventoryTableBody");
    if (!tbody) return;

    try {
      const res = await API.getProducts({ limit: 100 });
      if (res.success) {
        tbody.innerHTML = res.data.map(p => {
          const isLow = p.stock <= 10;
          return `
            <tr>
              <td>#${p.id}</td>
              <td><strong>${p.name}</strong></td>
              <td>${p.category}</td>
              <td>${p.brand}</td>
              <td>${money(p.price)}</td>
              <td><strong style="color:${isLow ? '#ef4444' : 'var(--text)'};font-size:15px">${p.stock}</strong></td>
              <td>
                <span class="status-badge" style="background:${p.stock > 0 ? '#10b98120' : '#ef444420'};color:${p.stock > 0 ? '#10b981' : '#ef4444'}">
                  ${p.stock > 0 ? (isLow ? "SẮP HẾT" : "CÒN HÀNG") : "HẾT HÀNG"}
                </span>
              </td>
              <td>
                <button class="btn btn-outline" data-adjust-stock="${p.id}" data-name="${p.name}" data-stock="${p.stock}" style="padding:3px 10px;font-size:12px">
                  Điều chỉnh kho
                </button>
              </td>
            </tr>
          `;
        }).join("");

        tbody.querySelectorAll("[data-adjust-stock]").forEach(b => {
          b.onclick = () => {
            document.getElementById("adjustProductId").value = b.dataset.adjustStock;
            document.getElementById("modalProductName").textContent = `Linh kiện: ${b.dataset.name} (Tồn hiện tại: ${b.dataset.stock})`;
            document.getElementById("adjustNewStock").value = b.dataset.stock;
            document.getElementById("adjustReason").value = "";
            document.getElementById("adjustStockModal")?.classList.add("open");
          };
        });
      }
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:red">Lỗi tải kho: ${e.message}</td></tr>`;
    }
  }

  document.getElementById("adjustStockForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const productId = Number(document.getElementById("adjustProductId").value);
    const newStock = Number(document.getElementById("adjustNewStock").value);
    const reason = document.getElementById("adjustReason").value;

    try {
      await API.adjustInventory(productId, newStock, reason);
      showToast("Đã điều chỉnh tồn kho thành công!", "success");
      document.getElementById("adjustStockModal")?.classList.remove("open");
      loadInventory();
    } catch (err) {
      alert("Lỗi: " + err.message);
    }
  });

  document.getElementById("closeAdjustStockModal")?.addEventListener("click", () => {
    document.getElementById("adjustStockModal")?.classList.remove("open");
  });

  // 4. Employees Management
  async function loadEmployees() {
    const tbody = document.getElementById("employeesTableBody");
    if (!tbody) return;

    try {
      const res = await API.getEmployees();
      if (res.success) {
        tbody.innerHTML = res.data.map(emp => `
          <tr>
            <td><strong>${emp.employeeCode}</strong></td>
            <td>${emp.user.fullName}</td>
            <td>${emp.user.email}</td>
            <td>${emp.user.phone || "—"}</td>
            <td>${emp.department}</td>
            <td><span class="status-badge" style="background:#e0f2fe;color:#0284c7">${emp.user.role}</span></td>
            <td>
              <span class="status-badge" style="background:${emp.user.isActive ? '#10b98120' : '#ef444420'};color:${emp.user.isActive ? '#10b981' : '#ef4444'}">
                ${emp.user.isActive ? "HOẠT ĐỘNG" : "ĐÃ KHÓA"}
              </span>
            </td>
            <td>
              <button class="btn btn-outline" data-toggle-user="${emp.user.id}" data-active="${emp.user.isActive}" style="padding:2px 8px;font-size:11px">
                ${emp.user.isActive ? "Khóa" : "Kích hoạt"}
              </button>
            </td>
          </tr>
        `).join("");

        tbody.querySelectorAll("[data-toggle-user]").forEach(b => {
          b.onclick = async () => {
            const userId = b.dataset.toggleUser;
            const active = b.dataset.active === "true";
            try {
              await API.toggleUserActive(userId, !active);
              showToast(`Đã ${!active ? "kích hoạt" : "khóa"} tài khoản nhân viên!`, "info");
              loadEmployees();
            } catch (err) {
              alert(err.message);
            }
          };
        });
      }
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:red">Lỗi tải nhân sự: ${e.message}</td></tr>`;
    }
  }

  document.getElementById("btnOpenAddEmployeeModal")?.addEventListener("click", () => {
    document.getElementById("addEmployeeModal")?.classList.add("open");
  });

  document.getElementById("closeAddEmpModal")?.addEventListener("click", () => {
    document.getElementById("addEmployeeModal")?.classList.remove("open");
  });

  document.getElementById("addEmployeeForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      fullName: document.getElementById("empFullName").value.trim(),
      email: document.getElementById("empEmail").value.trim(),
      password: document.getElementById("empPassword").value,
      department: document.getElementById("empDepartment").value.trim(),
      role: document.getElementById("empRole").value
    };

    try {
      await API.createEmployee(payload);
      showToast("Tạo tài khoản nhân viên thành công!", "success");
      document.getElementById("addEmployeeModal")?.classList.remove("open");
      document.getElementById("addEmployeeForm").reset();
      loadEmployees();
    } catch (err) {
      alert("Lỗi tạo nhân viên: " + err.message);
    }
  });

  // 5. Audits Logs
  async function loadAudits() {
    const tbody = document.getElementById("auditsTableBody");
    if (!tbody) return;

    try {
      const res = await API.request("/api/admin/inventory/logs");
      if (res.success) {
        if (res.data.length === 0) {
          tbody.innerHTML = '<tr><td colspan="7" style="text-align:center">Chưa có nhật ký.</td></tr>';
          return;
        }

        tbody.innerHTML = res.data.map(log => `
          <tr>
            <td>${new Date(log.createdAt).toLocaleString("vi-VN")}</td>
            <td><strong>${log.product.name}</strong></td>
            <td>
              <span style="font-weight:700;color:${log.quantityChange > 0 ? '#10b981' : '#ef4444'}">
                ${log.quantityChange > 0 ? '+' + log.quantityChange : log.quantityChange}
              </span>
            </td>
            <td>${log.stockBefore}</td>
            <td><strong>${log.stockAfter}</strong></td>
            <td>${log.reason}</td>
            <td>${log.referenceId || log.createdByUser?.fullName || "Hệ thống"}</td>
          </tr>
        `).join("");
      }
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:red">Lỗi tải nhật ký: ${e.message}</td></tr>`;
    }
  }

  // Initial load
  loadOverview();
});

