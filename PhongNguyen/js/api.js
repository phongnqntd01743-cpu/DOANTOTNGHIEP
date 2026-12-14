/**
 * PCForge API Client Helper
 * Connects the Vanilla JS frontend to the production Express REST API
 */

const API_BASE = ""; // Relative URL since frontend is served by Express server

const API = {
  getToken() {
    return localStorage.getItem("pcforge_access_token") || "";
  },

  setToken(token) {
    if (token) localStorage.setItem("pcforge_access_token", token);
    else localStorage.removeItem("pcforge_access_token");
  },

  async request(endpoint, options = {}) {
    const url = endpoint.startsWith("http") ? endpoint : `${API_BASE}${endpoint}`;
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };

    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const res = await fetch(url, {
        ...options,
        headers,
        credentials: "include"
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.message || `HTTP ${res.status}: Lỗi máy chủ`);
      }

      return data;
    } catch (err) {
      console.warn(`[API Call ${endpoint}]`, err.message);
      throw err;
    }
  },

  // Auth
  async login(email, password) {
    const res = await this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    if (res.data?.accessToken) this.setToken(res.data.accessToken);
    return res;
  },

  async register(data) {
    const res = await this.request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data)
    });
    if (res.data?.accessToken) this.setToken(res.data.accessToken);
    return res;
  },

  async loginWithGoogle(data) {
    const res = await this.request("/api/auth/google", {
      method: "POST",
      body: JSON.stringify(data)
    });
    if (res.data?.accessToken) this.setToken(res.data.accessToken);
    return res;
  },

  async getAuthConfig() {
    return this.request("/api/auth/config");
  },

  async getGoogleAuthUrl() {
    return this.request("/api/auth/google/url");
  },

  async setupGoogleAuth(clientId, clientSecret) {
    return this.request("/api/auth/google/config", {
      method: "POST",
      body: JSON.stringify({ clientId, clientSecret })
    });
  },

  async logout() {
    try {
      await this.request("/api/auth/logout", { method: "POST" });
    } catch {}
    this.setToken("");
  },

  async getMe() {
    return this.request("/api/auth/me");
  },

  async requestPasswordReset(email) {
    return this.request("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  async verifyOtp(email, otp) {
    return this.request("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp })
    });
  },

  async resetPassword(email, otp, newPassword) {
    return this.request("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, otp, newPassword })
    });
  },

  // Products
  async getProducts(params = {}) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") q.append(k, String(v));
    });
    return this.request(`/api/products?${q.toString()}`);
  },

  async getProduct(id) {
    return this.request(`/api/products/${id}`);
  },

  async getCategories() {
    return this.request("/api/categories");
  },

  // Cart
  async validateCart(items) {
    return this.request("/api/cart/validate", {
      method: "POST",
      body: JSON.stringify({ items })
    });
  },

  // Orders & Payment
  async createOrder(orderData) {
    return this.request("/api/orders", {
      method: "POST",
      body: JSON.stringify(orderData)
    });
  },

  async getMyOrders() {
    return this.request("/api/orders");
  },

  async getOrder(idOrCode) {
    return this.request(`/api/orders/${idOrCode}`);
  },

  async verifyPayment(orderCode, transactionRef) {
    return this.request("/api/payments/verify", {
      method: "POST",
      body: JSON.stringify({ orderCode, transactionRef })
    });
  },

  async checkPaymentStatus(orderCode) {
    return this.request(`/api/payments/status/${orderCode}`);
  },

  // POS
  async createPosOrder(posData) {
    return this.request("/api/pos/orders", {
      method: "POST",
      body: JSON.stringify(posData)
    });
  },

  async getPosSummary() {
    return this.request("/api/pos/summary");
  },

  // Admin
  async getAdminDashboard() {
    return this.request("/api/admin/dashboard");
  },

  async adjustInventory(productId, newStock, reason) {
    return this.request("/api/admin/inventory", {
      method: "PATCH",
      body: JSON.stringify({ productId, newStock, reason })
    });
  },

  async updateOrderStatus(orderId, status, reason) {
    return this.request(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, reason })
    });
  },

  async getEmployees() {
    return this.request("/api/admin/employees");
  },

  async createEmployee(data) {
    return this.request("/api/admin/employees", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async toggleUserActive(userId, isActive) {
    return this.request(`/api/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive })
    });
  }
};

window.API = API;

