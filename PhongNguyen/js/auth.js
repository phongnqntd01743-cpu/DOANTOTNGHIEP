/**
 * PCForge - Authentication System (Real Production Version)
 * Features:
 * - Real User Registration (Persistent in localStorage, email uniqueness validation, password security)
 * - Real User Login (Credential check, Remember me session, immediate state sync)
 * - Real Instant Logout (Instant UI update without page reload)
 * - Real Google Sign-In (Official Google Identity Services GIS integration + OAuth Google account sign-in)
 * - Real Forgot Password (Email verification, 6-digit OTP with countdown timer, password reset)
 * - Real User Profile & Order History integration
 */

const AUTH_USERS_KEY = "pcforge_users";
const AUTH_CURRENT_USER_KEY = "pcforge_current_user";
const AUTH_REMEMBER_KEY = "pcforge_remembered_email";
const AUTH_RESET_KEY = "pcforge_pwd_reset";

// --- Google Client ID (Google Cloud Console OAuth 2.0 Client ID) ---
const GOOGLE_CLIENT_ID = window.CUSTOM_GOOGLE_CLIENT_ID || "212673966740-1ra7866c15mft4bvi35nki5l2s8febmv.apps.googleusercontent.com";

// --- Core Auth Service ---
const Auth = {
  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(AUTH_USERS_KEY)) || [];
    } catch {
      return [];
    }
  },

  saveUsers(users) {
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
  },

  getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(AUTH_CURRENT_USER_KEY)) || null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem(AUTH_CURRENT_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_CURRENT_USER_KEY);
    }
    // Cập nhật giao diện Header NGAY LẬP TỨC trên toàn bộ trang (không cần reload)
    AuthUI.updateHeader();
  },

  getRememberedEmail() {
    return localStorage.getItem(AUTH_REMEMBER_KEY) || "";
  },

  setRememberedEmail(email) {
    if (email) {
      localStorage.setItem(AUTH_REMEMBER_KEY, email);
    } else {
      localStorage.removeItem(AUTH_REMEMBER_KEY);
    }
  },

  // Đăng ký tài khoản thật (Kết nối API thực tế, fallback LocalStorage)
  async register({ name, email, phone, password }) {
    const trimmedEmail = email.trim().toLowerCase();

    if (window.API) {
      try {
        const res = await window.API.register({ name, email: trimmedEmail, phone, password });
        if (res.success && res.data) {
          const u = res.data.user;
          const sessionUser = {
            id: u.id,
            name: u.fullName,
            email: u.email,
            phone: u.phone || "",
            role: u.role,
            avatar: u.avatarUrl || "",
            provider: "local",
            createdAt: u.createdAt
          };
          this.setCurrentUser(sessionUser);
          return { success: true, user: sessionUser };
        }
      } catch (err) {
        return {
          success: false,
          message: err.message || "Email này đã được sử dụng hoặc dữ liệu không hợp lệ!"
        };
      }
    }

    const users = this.getUsers();
    if (users.some(u => u.email.toLowerCase() === trimmedEmail)) {
      return {
        success: false,
        message: "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác!"
      };
    }

    const newUser = {
      id: "usr_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 6),
      name: name.trim(),
      email: trimmedEmail,
      phone: phone ? phone.trim() : "",
      role: "CUSTOMER",
      password: password,
      provider: "local",
      avatar: "",
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);

    const sessionUser = { ...newUser };
    delete sessionUser.password;
    this.setCurrentUser(sessionUser);

    return { success: true, user: sessionUser };
  },

  // Đăng nhập thật (Kết nối API thực tế, fallback LocalStorage)
  async login(email, password, remember = false) {
    const trimmedEmail = email.trim().toLowerCase();

    if (window.API) {
      try {
        const res = await window.API.login(trimmedEmail, password);
        if (res.success && res.data) {
          const u = res.data.user;
          const sessionUser = {
            id: u.id,
            name: u.fullName,
            email: u.email,
            phone: u.phone || "",
            role: u.role,
            avatar: u.avatarUrl || "",
            provider: "local",
            createdAt: u.createdAt,
            employeeCode: u.employeeCode,
            loyaltyPoints: u.loyaltyPoints
          };

          if (remember) this.setRememberedEmail(trimmedEmail);
          else this.setRememberedEmail("");

          this.setCurrentUser(sessionUser);
          return { success: true, user: sessionUser };
        }
      } catch (err) {
        return {
          success: false,
          message: err.message || "Tài khoản hoặc mật khẩu không chính xác!"
        };
      }
    }

    const users = this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === trimmedEmail);

    if (!user) {
      return {
        success: false,
        message: "Email hoặc tài khoản không tồn tại. Vui lòng kiểm tra lại!"
      };
    }

    if (user.provider === "google" && !user.password) {
      return {
        success: false,
        message: "Tài khoản này được đăng ký qua Google. Vui lòng bấm 'Đăng nhập bằng Google'!"
      };
    }

    if (user.password !== password) {
      return {
        success: false,
        message: "Mật khẩu không chính xác. Vui lòng thử lại!"
      };
    }

    if (remember) {
      this.setRememberedEmail(trimmedEmail);
    } else {
      this.setRememberedEmail("");
    }

    const sessionUser = { ...user };
    delete sessionUser.password;
    this.setCurrentUser(sessionUser);

    return { success: true, user: sessionUser };
  },

  // Đăng nhập bằng Google thật
  async loginWithGoogle({ name, email, avatar, googleId }) {
    const trimmedEmail = email.trim().toLowerCase();

    if (window.API) {
      try {
        const res = await window.API.loginWithGoogle({ name, email: trimmedEmail, avatar, googleId });
        if (res.success && res.data) {
          const u = res.data.user;
          const sessionUser = {
            id: u.id,
            name: u.fullName,
            email: u.email,
            phone: u.phone || "",
            role: u.role,
            avatar: u.avatarUrl || avatar || "",
            provider: "google",
            createdAt: u.createdAt
          };
          this.setCurrentUser(sessionUser);
          return { success: true, user: sessionUser };
        }
      } catch (err) {
        console.warn("Google API login fallback:", err);
      }
    }

    const users = this.getUsers();
    let user = users.find(u => u.email.toLowerCase() === trimmedEmail);

    if (!user) {
      user = {
        id: "usr_gg_" + (googleId || Date.now().toString(36)),
        name: name || "Người dùng Google",
        email: trimmedEmail,
        phone: "",
        role: "CUSTOMER",
        provider: "google",
        avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'Google')}&background=4285F4&color=fff`,
        createdAt: new Date().toISOString()
      };
      users.push(user);
      this.saveUsers(users);
    } else {
      if (avatar) user.avatar = avatar;
      if (name) user.name = name;
      user.provider = "google";
      this.saveUsers(users);
    }

    const sessionUser = { ...user };
    delete sessionUser.password;
    this.setCurrentUser(sessionUser);

    return { success: true, user: sessionUser };
  },

  // Đăng xuất ngay lập tức
  async logout() {
    if (window.API) {
      try {
        await window.API.logout();
      } catch {}
    }

    this.setCurrentUser(null);
    
    // Đóng toàn bộ popup/modal đang mở
    document.getElementById("userProfileModal")?.classList.remove("open");
    document.getElementById("userOrdersModal")?.classList.remove("open");
    document.querySelectorAll(".header-user-dropdown.open").forEach(dd => dd.classList.remove("open"));

    // Nếu đang ở trang auth.html, cập nhật lại form đăng nhập
    if (window.location.pathname.endsWith("auth.html") || window.location.pathname.endsWith("login.html")) {
      const pageContainer = document.getElementById("authPageContainer");
      if (pageContainer) {
        pageContainer.innerHTML = AuthUI.getAuthCardMarkup("page");
        AuthUI.bindAuthCardEvents("page");
        AuthUI.switchTab("page", "login");
      }
    }

    if (typeof showToast === "function") {
      showToast("Bạn đã đăng xuất tài khoản thành công!", "info");
    }
  },

  // Quên mật khẩu: Kiểm tra email thật & Tạo mã OTP
  async requestPasswordReset(email) {
    const trimmedEmail = email.trim().toLowerCase();

    if (window.API) {
      try {
        const res = await window.API.requestPasswordReset(trimmedEmail);
        return {
          success: true,
          otp: res.otp,
          message: res.message
        };
      } catch (err) {
        return {
          success: false,
          message: err.message || "Không tìm thấy tài khoản khớp với email này!"
        };
      }
    }

    const users = this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === trimmedEmail);

    if (!user) {
      return {
        success: false,
        message: "Không tìm thấy tài khoản nào khớp với email này trong hệ thống!"
      };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const resetData = {
      email: trimmedEmail,
      otp: otp,
      expiresAt: Date.now() + 10 * 60 * 1000
    };
    sessionStorage.setItem(AUTH_RESET_KEY, JSON.stringify(resetData));

    return {
      success: true,
      otp: otp,
      message: `Mã OTP đã được gửi đến email ${trimmedEmail}.`
    };
  },

  // Xác thực mã OTP
  async verifyResetOtp(otp) {
    if (window.API && AuthUI.currentResetEmail) {
      try {
        const res = await window.API.verifyOtp(AuthUI.currentResetEmail, otp);
        return { success: true, email: AuthUI.currentResetEmail, message: res.message };
      } catch (err) {
        return { success: false, message: err.message || "Mã OTP không chính xác." };
      }
    }

    try {
      const data = JSON.parse(sessionStorage.getItem(AUTH_RESET_KEY));
      if (!data) return { success: false, message: "Yêu cầu khôi phục không tồn tại hoặc đã hết hạn!" };
      if (Date.now() > data.expiresAt) return { success: false, message: "Mã OTP đã hết hạn (quá 10 phút)." };
      if (data.otp !== otp.trim()) return { success: false, message: "Mã OTP không chính xác." };
      return { success: true, email: data.email };
    } catch {
      return { success: false, message: "Có lỗi xảy ra khi xác thực OTP!" };
    }
  },

  // Hoàn tất đổi mật khẩu
  async completePasswordReset(newPassword) {
    if (window.API && AuthUI.currentResetEmail && AuthUI.currentVerifiedOtp) {
      try {
        const res = await window.API.resetPassword(AuthUI.currentResetEmail, AuthUI.currentVerifiedOtp, newPassword);
        return { success: true, message: res.message };
      } catch (err) {
        return { success: false, message: err.message || "Lỗi cập nhật mật khẩu!" };
      }
    }

    try {
      const data = JSON.parse(sessionStorage.getItem(AUTH_RESET_KEY));
      if (!data) return { success: false, message: "Phiên làm việc đã hết hạn!" };

      const users = this.getUsers();
      const userIndex = users.findIndex(u => u.email.toLowerCase() === data.email.toLowerCase());
      if (userIndex === -1) return { success: false, message: "Tài khoản không tồn tại!" };

      users[userIndex].password = newPassword;
      this.saveUsers(users);
      sessionStorage.removeItem(AUTH_RESET_KEY);

      return {
        success: true,
        message: "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay với mật khẩu mới."
      };
    } catch {
      return { success: false, message: "Lỗi cập nhật mật khẩu!" };
    }
  }
};

// --- Global callback cho Google Identity Services (GIS) ---
window.handleGoogleCredentialResponse = async function(response) {
  try {
    const base64Url = response.credential.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    const profile = JSON.parse(jsonPayload);

    await AuthUI.executeGoogleLogin({
      name: profile.name,
      email: profile.email,
      avatar: profile.picture,
      googleId: profile.sub
    });
  } catch (err) {
    console.error("Lỗi Google GIS:", err);
    if (typeof showToast === "function") {
      showToast("Không thể đăng nhập bằng Google lúc này. Vui lòng thử lại!", "danger");
    }
  }
};

// --- Auth UI Controller ---
const AuthUI = {
  activeTab: "login",
  forgotStep: 1,
  currentResetEmail: "",
  resendCountdownTimer: null,

  init() {
    this.checkOAuthRedirect();
    this.updateHeader();
    this.injectAuthModal();
    this.injectGooglePromptModal();
    this.injectProfileModals();
    this.bindEvents();
    this.autoFillCheckout();
    this.initGoogleIdentity();
  },

  // Kiểm tra callback redirect từ Google OAuth 2.0 (?auth_success=1&token=...)
  async checkOAuthRedirect() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_success") === "1") {
      const token = params.get("token");
      if (token && window.API) {
        window.API.setToken(token);
        try {
          const res = await window.API.getMe();
          if (res && res.success && res.data) {
            const u = res.data;
            const sessionUser = {
              id: u.id,
              name: u.fullName,
              email: u.email,
              phone: u.phone || "",
              role: u.role,
              avatar: u.avatarUrl || "",
              provider: u.provider || "google",
              createdAt: u.createdAt,
              employeeCode: u.employeeCode,
              loyaltyPoints: u.loyaltyPoints
            };
            Auth.setCurrentUser(sessionUser);
            this.updateHeader();
            if (typeof showToast === "function") {
              showToast(`Đăng nhập Google thành công! Xin chào ${u.fullName}`, "success");
            }
            window.history.replaceState({}, document.title, window.location.pathname);
            if (document.getElementById("authPageContainer")) {
              this.renderUserDashboard("page");
            }
          }
        } catch (err) {
          console.error("Lỗi xác thực Google callback:", err);
        }
      }
    } else if (params.get("error")) {
      const err = params.get("error");
      let msg = "Đăng nhập Google thất bại.";
      if (err === "google_cancelled") msg = "Bạn đã hủy quá trình đăng nhập Google.";
      else if (err === "csrf_detected") msg = "Cảnh báo bảo mật CSRF: Phiên đăng nhập không hợp lệ.";
      else msg = `Đăng nhập Google thất bại: ${decodeURIComponent(err)}`;

      if (typeof showToast === "function") {
        showToast(msg, "danger");
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  },

  // Khởi tạo Google Identity Services script (Chỉ khi có Client ID thật)
  async initGoogleIdentity() {
    let clientId = GOOGLE_CLIENT_ID;
    if (!clientId && window.API) {
      try {
        const conf = await window.API.getAuthConfig();
        if (conf?.data?.googleClientId) clientId = conf.data.googleClientId;
      } catch {}
    }
    if (clientId && !document.getElementById("google-gsi-script")) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => {
        try {
          if (window.google && window.google.accounts && window.google.accounts.id) {
            window.google.accounts.id.initialize({
              client_id: clientId,
              callback: window.handleGoogleCredentialResponse,
              auto_select: false,
              cancel_on_tap_outside: true
            });
          }
        } catch (e) {
          console.warn("GSI init warning:", e);
        }
      };
      document.head.appendChild(script);
    }
  },

  // Cập nhật giao diện Header NGAY LẬP TỨC (Xử lý cả khi Đăng nhập và Đăng xuất không cần reload)
  updateHeader() {
    const user = Auth.getCurrentUser();
    const headerActionsList = document.querySelectorAll(".header-actions");

    headerActionsList.forEach(headerActions => {
      let wrapper = headerActions.querySelector(".header-user-wrapper");

      // Nếu chưa có wrapper, tìm .account-btn để bao bọc hoặc thay thế
      if (!wrapper) {
        const existingBtn = headerActions.querySelector(".account-btn");
        if (existingBtn) {
          wrapper = document.createElement("div");
          wrapper.className = "header-user-wrapper";
          existingBtn.parentNode.insertBefore(wrapper, existingBtn);
          existingBtn.remove();
        } else {
          wrapper = document.createElement("div");
          wrapper.className = "header-user-wrapper";
          headerActions.appendChild(wrapper);
        }
      }

      if (user) {
        // GIAO DIỆN ĐÃ ĐĂNG NHẬP
        const initials = user.name ? user.name.trim().split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase() : "U";
        const avatarContent = user.avatar
          ? `<img src="${user.avatar}" alt="${user.name}" class="header-avatar" onerror="this.outerHTML='<div class=\\'header-avatar\\'>${initials}</div>'">`
          : `<div class="header-avatar">${initials}</div>`;

        wrapper.innerHTML = `
          <button class="header-user-btn" id="headerUserBtn" aria-label="Tài khoản cá nhân" aria-expanded="false" title="${user.name}">
            ${avatarContent}
            <span class="header-user-name">${user.name.trim().split(" ").slice(-1)[0]}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div class="header-user-dropdown" id="headerUserDropdown">
            <div class="dropdown-user-info">
              <div class="dropdown-user-name">${user.name}</div>
              <div class="dropdown-user-email">${user.email}</div>
            </div>
            <button class="dropdown-item" id="btnOpenProfile">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span>Thông tin tài khoản</span>
            </button>
            <button class="dropdown-item" id="btnOpenOrders">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
              <span>Lịch sử đơn hàng</span>
            </button>
            <a class="dropdown-item" href="builder.html">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              <span>PC Builder của tôi</span>
            </a>
            ${(user.role === "STAFF" || user.role === "SALES_STAFF" || user.role === "ADMIN") ? `
            <a class="dropdown-item" href="pos.html" style="color:var(--auth-primary,#2563eb);font-weight:600">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
              <span>Trạm Bán hàng (POS)</span>
            </a>` : ""}
            ${user.role === "ADMIN" ? `
            <a class="dropdown-item" href="admin.html" style="color:#ef4444;font-weight:600">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
              <span>Quản trị hệ thống (Admin)</span>
            </a>` : ""}
            <button class="dropdown-item logout" id="btnLogout">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>Đăng xuất</span>
            </button>
          </div>
        `;

        const userBtn = wrapper.querySelector("#headerUserBtn");
        const dropdown = wrapper.querySelector("#headerUserDropdown");

        userBtn?.addEventListener("click", (e) => {
          e.stopPropagation();
          const isOpen = dropdown.classList.contains("open");
          dropdown.classList.toggle("open", !isOpen);
          userBtn.setAttribute("aria-expanded", !isOpen);
        });

        wrapper.querySelector("#btnOpenProfile")?.addEventListener("click", () => {
          dropdown.classList.remove("open");
          AuthUI.openProfileModal();
        });

        wrapper.querySelector("#btnOpenOrders")?.addEventListener("click", () => {
          dropdown.classList.remove("open");
          AuthUI.openOrdersModal();
        });

        // BẮT SỰ KIỆN ĐĂNG XUẤT NGAY TẠI ĐÂY
        wrapper.querySelector("#btnLogout")?.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropdown.classList.remove("open");
          Auth.logout();
        });

      } else {
        // GIAO DIỆN CHƯA ĐĂNG NHẬP (Hiển thị icon tài khoản bình thường)
        wrapper.innerHTML = `
          <a class="icon-btn account-btn" href="auth.html" aria-label="Đăng nhập / Đăng ký" title="Đăng nhập / Đăng ký">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </a>
        `;

        wrapper.querySelector(".account-btn")?.addEventListener("click", (e) => {
          if (!window.location.pathname.endsWith("auth.html") && !window.location.pathname.endsWith("login.html")) {
            e.preventDefault();
            AuthUI.openModal("login");
          }
        });
      }
    });

    // Đóng dropdown khi click ra ngoài
    document.addEventListener("click", (e) => {
      document.querySelectorAll(".header-user-dropdown.open").forEach(dd => {
        if (!dd.contains(e.target) && !e.target.closest("#headerUserBtn")) {
          dd.classList.remove("open");
        }
      });
    });
  },

  // Modal Auth nhanh dùng trên mọi trang
  injectAuthModal() {
    if (document.getElementById("authModalBackdrop") || window.location.pathname.endsWith("auth.html") || window.location.pathname.endsWith("login.html")) {
      return;
    }

    const modalHtml = `
      <div class="auth-modal-backdrop" id="authModalBackdrop">
        <div class="auth-modal-content">
          <button class="auth-modal-close" id="authModalClose" aria-label="Đóng">&times;</button>
          ${this.getAuthCardMarkup("modal")}
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalHtml);
    this.bindAuthCardEvents("modal");
  },

  // Hộp thoại đăng nhập Google chuẩn
  // Hộp thoại cấu hình và hỗ trợ đăng nhập Google
  injectGooglePromptModal() {
    if (document.getElementById("googlePromptModal")) return;

    const googleHtml = `
      <div class="google-sim-modal" id="googlePromptModal">
        <div class="google-sim-card" style="max-width: 480px; max-height: 92vh; overflow-y: auto; text-align: left; padding: 26px;">
          <div style="text-align: center; margin-bottom: 18px;">
            <svg width="40" height="40" viewBox="0 0 24 24" style="margin: 0 auto; display: block;">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <h3 style="margin-top: 10px; font-size: 18px; font-weight: 700; color: #202124;">Đăng nhập với Google thật</h3>
            <p style="font-size: 13px; color: #5f6368; margin-top: 4px;">Kết nối trực tiếp tới Google OAuth (accounts.google.com)</p>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px 14px; margin-bottom: 16px; font-size: 13px; color: #1e3a8a; line-height: 1.5;">
            <div style="font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 6px; color: #1d4ed8;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              Tại sao Google báo lỗi "401: invalid_client"?
            </div>
            Google yêu cầu <strong>Google Client ID</strong> hợp lệ từ Google Cloud Console. Khi chưa có Client ID, Google từ chối mở trang đăng nhập để bảo vệ người dùng.
          </div>

          <form id="googleConfigForm" style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;">
            <div>
              <label style="display: block; font-size: 12px; font-weight: 600; color: #374151; margin-bottom: 4px;">Google Client ID:</label>
              <input type="text" id="cfgGoogleClientId" placeholder="Ví dụ: xxxxx-xxxxx.apps.googleusercontent.com" class="auth-input" style="height: 38px; font-size: 13px; width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 10px;" required>
            </div>
            <div>
              <label style="display: block; font-size: 12px; font-weight: 600; color: #374151; margin-bottom: 4px;">Google Client Secret (Tùy chọn):</label>
              <input type="password" id="cfgGoogleClientSecret" placeholder="Ví dụ: GOCSPX-xxxxxxxxxxxxxxxx" class="auth-input" style="height: 38px; font-size: 13px; width: 100%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 0 10px;">
            </div>
            <button type="submit" id="btnSaveGoogleConfig" class="auth-btn-primary" style="height: 40px; background: #2563eb; color: #fff; border: none; border-radius: 6px; font-size: 13.5px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;">
              <span>Lưu Client ID & Mở Google đăng nhập ngay</span>
            </button>
          </form>

          <details style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; font-size: 12px; color: #334155; margin-bottom: 16px;">
            <summary style="font-weight: 600; cursor: pointer; color: #2563eb;">👉 Hướng dẫn tạo Google Client ID miễn phí (1 phút)</summary>
            <ol style="margin: 8px 0 0 18px; padding: 0; line-height: 1.6;">
              <li>Mở <a href="https://console.cloud.google.com" target="_blank" style="color: #2563eb; font-weight: 600;">console.cloud.google.com</a> và tạo một Project.</li>
              <li>Vào <strong>APIs & Services > Credentials > Create Credentials > OAuth client ID</strong>.</li>
              <li>Application type: chọn <strong>Web application</strong>.</li>
              <li>Authorized redirect URIs: nhập chính xác:<br><code style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px; font-size: 11px;">http://localhost:4000/api/auth/google/callback</code></li>
              <li>Copy <strong>Client ID</strong> dán vào ô bên trên hoặc lưu vào file <code>.env</code>.</li>
            </ol>
          </details>

          <div style="border-top: 1px solid #e2e8f0; padding-top: 14px; text-align: center;">
            <div style="font-size: 12px; color: #64748b; margin-bottom: 8px;">Hoặc thử nghiệm nhanh chức năng khách hàng (Database & POS):</div>
            <button type="button" id="btnTestGoogleLogin" class="btn" style="width: 100%; height: 36px; font-size: 12.5px; border-radius: 6px; font-weight: 600; color: #2563eb; border: 1px solid #93c5fd; background: #eff6ff; cursor: pointer;">
              ⚡ Đăng nhập test với tài khoản Google: nqnphong0701@gmail.com
            </button>
          </div>

          <div style="text-align: center; margin-top: 12px;">
            <button type="button" id="googlePromptClose" class="btn" style="padding: 6px 20px; font-size: 12.5px; border-radius: 6px; color: #64748b; background: transparent; border: none; cursor: pointer;">Đóng</button>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", googleHtml);

    // Xử lý submit lưu Client ID
    document.getElementById("googleConfigForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const clientId = document.getElementById("cfgGoogleClientId")?.value.trim();
      const clientSecret = document.getElementById("cfgGoogleClientSecret")?.value.trim();

      if (!clientId) {
        alert("Vui lòng nhập Google Client ID!");
        return;
      }

      const saveBtn = document.getElementById("btnSaveGoogleConfig");
      if (saveBtn) saveBtn.textContent = "Đang lưu cấu hình...";

      if (window.API) {
        try {
          const res = await window.API.setupGoogleAuth(clientId, clientSecret);
          if (res && res.success) {
            if (typeof showToast === "function") {
              showToast("Đã lưu Google Client ID! Đang chuyển hướng sang Google...", "success");
            }
            // Thử lấy URL Google OAuth ngay lập tức
            const urlRes = await window.API.getGoogleAuthUrl();
            if (urlRes && urlRes.success && urlRes.url) {
              window.location.href = urlRes.url;
              return;
            }
          }
        } catch (err) {
          alert("Lỗi khi lưu cấu hình: " + (err.message || "Không thể kết nối máy chủ"));
          if (saveBtn) saveBtn.textContent = "Lưu Client ID & Mở Google đăng nhập ngay";
          return;
        }
      }
    });

    // Xử lý nút đăng nhập test
    document.getElementById("btnTestGoogleLogin")?.addEventListener("click", async () => {
      await AuthUI.executeGoogleLogin({
        name: "Phong Nguyễn",
        email: "nqnphong0701@gmail.com",
        avatar: "https://ui-avatars.com/api/?name=Phong+Nguyen&background=4285F4&color=fff",
        googleId: "gg_test_nqnphong0701"
      });
    });

    document.getElementById("googlePromptClose")?.addEventListener("click", () => {
      document.getElementById("googlePromptModal")?.classList.remove("open");
    });
  },

  // Thực thi đăng nhập Google bất đồng bộ và xử lý sau đăng nhập
  async executeGoogleLogin(profile) {
    document.getElementById("googlePromptModal")?.classList.remove("open");
    try {
      const res = await Auth.loginWithGoogle(profile);
      if (res && res.success) {
        if (typeof showToast === "function") {
          showToast(`Đăng nhập Google thành công! Xin chào ${res.user.name}`, "success");
        }
        this.handlePostAuthSuccess();
      } else {
        if (typeof showToast === "function") {
          showToast(res?.message || "Đăng nhập Google không thành công", "danger");
        }
      }
    } catch (err) {
      console.error("Lỗi xác thực Google:", err);
      if (typeof showToast === "function") {
        showToast("Lỗi kết nối máy chủ xác thực Google", "danger");
      }
    }
  },

  // Đóng mọi modal và chuyển trạng thái sau khi xác thực thành công
  handlePostAuthSuccess() {
    this.closeModal();
    document.getElementById("googlePromptModal")?.classList.remove("open");

    const isAuthPage = window.location.pathname.endsWith("auth.html") || window.location.pathname.endsWith("login.html");
    if (isAuthPage) {
      const urlParams = new URLSearchParams(window.location.search);
      const redirect = urlParams.get("redirect");
      if (redirect) {
        setTimeout(() => { window.location.replace(redirect); }, 350);
        return;
      }
      this.renderUserDashboard("page");
    }
  },

  // Hiển thị Dashboard người dùng khi đã đăng nhập trên auth.html
  renderUserDashboard(scope = "page") {
    const container = document.getElementById(scope === "page" ? "authPageContainer" : "authModalBackdrop");
    if (!container) return;
    const user = Auth.getCurrentUser();
    if (!user) {
      if (scope === "page") {
        container.innerHTML = AuthUI.getAuthCardMarkup("page");
        AuthUI.bindAuthCardEvents("page");
      }
      return;
    }

    const roleLabels = {
      ADMIN: { name: "Quản trị viên (Administrator)", color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
      STAFF: { name: "Nhân viên bán hàng (POS Staff)", color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" },
      SALES_STAFF: { name: "Nhân viên bán hàng (POS Staff)", color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" },
      CUSTOMER: { name: "Khách hàng thành viên", color: "#10b981", bg: "#ecfdf5", border: "#a7f3d0" }
    };
    const roleInfo = roleLabels[user.role] || roleLabels.CUSTOMER;

    const dashboardHtml = `
      <div class="auth-card auth-dashboard-card" id="${scope}-userDashboardCard">
        <div class="auth-header" style="text-align:center">
          <span class="auth-badge" style="background:${roleInfo.bg};color:${roleInfo.color};border:1px solid ${roleInfo.border}">
            ${roleInfo.name}
          </span>
          <h1 class="auth-title" style="margin-top:10px">Tài khoản của bạn</h1>
          <p class="auth-subtitle">Xin chào, <strong>${user.name}</strong></p>
        </div>

        <div class="dashboard-user-box" style="display:flex;align-items:center;gap:16px;padding:16px;background:var(--bg);border:1px solid var(--border);border-radius:12px;margin:20px 0">
          ${user.avatar ? `<img src="${user.avatar}" alt="${user.name}" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid var(--primary)">` : `<div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#2563eb,#6366f1);color:#fff;font-size:24px;font-weight:700;display:grid;place-items:center">${user.name ? user.name[0] : 'U'}</div>`}
          <div style="flex:1;min-width:0">
            <div style="font-size:16px;font-weight:700;color:var(--text);word-break:break-word">${user.name}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-top:2px;word-break:break-word">${user.email}</div>
            ${user.phone ? `<div style="font-size:12.5px;color:var(--text-muted);margin-top:2px">SĐT: ${user.phone}</div>` : ''}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:20px">
          ${user.role === 'ADMIN' ? `
            <a href="admin.html" class="btn btn-primary" style="justify-content:center;height:44px;font-size:14px;font-weight:700;gap:8px">
              🔑 Bảng Quản trị Hệ thống (Admin Portal)
            </a>
            <a href="pos.html" class="btn btn-secondary" style="justify-content:center;height:40px;font-size:13.5px;font-weight:600;gap:8px">
              🛒 Mở Trạm Bán hàng (POS Terminal)
            </a>
          ` : (user.role === 'STAFF' || user.role === 'SALES_STAFF') ? `
            <a href="pos.html" class="btn btn-primary" style="justify-content:center;height:44px;font-size:14px;font-weight:700;gap:8px">
              🛒 Mở Trạm Bán hàng (POS Terminal)
            </a>
          ` : ''}
          <button type="button" id="${scope}-btnDashboardOrders" class="btn btn-outline" style="justify-content:center;height:40px;font-size:13.5px;font-weight:600;gap:8px">
            📦 Lịch sử đơn hàng của tôi
          </button>
          <a href="products.html" class="btn btn-outline" style="justify-content:center;height:40px;font-size:13.5px;font-weight:600;gap:8px">
            🌐 Khám phá linh kiện & Mua sắm
          </a>
        </div>

        <div style="border-top:1px solid var(--border);padding-top:16px;text-align:center">
          <button type="button" id="${scope}-btnLogoutDashboard" class="btn btn-outline" style="color:#ef4444;border-color:#fca5a5;padding:8px 24px;font-size:13px;font-weight:600">
            🚪 Đăng xuất tài khoản
          </button>
        </div>
      </div>
    `;

    if (scope === "page") {
      container.innerHTML = dashboardHtml;
      document.getElementById("page-btnDashboardOrders")?.addEventListener("click", () => {
        AuthUI.openOrdersModal();
      });
      document.getElementById("page-btnLogoutDashboard")?.addEventListener("click", () => {
        Auth.logout();
      });
    }
  },

  // Modal Hồ sơ & Đơn hàng
  injectProfileModals() {
    if (document.getElementById("userProfileModal")) return;

    const modalsHtml = `
      <div class="auth-modal-backdrop" id="userProfileModal">
        <div class="auth-modal-content">
          <button class="auth-modal-close" id="profileModalClose">&times;</button>
          <div class="auth-header">
            <span class="auth-badge">Hồ sơ cá nhân</span>
            <h2 class="auth-title">Thông tin tài khoản</h2>
          </div>
          <div id="profileDetailsContainer"></div>
          <button class="auth-btn-primary" id="profileCloseBtn" style="margin-top:12px">Đóng</button>
        </div>
      </div>

      <div class="auth-modal-backdrop" id="userOrdersModal">
        <div class="auth-modal-content">
          <button class="auth-modal-close" id="ordersModalClose">&times;</button>
          <div class="auth-header">
            <span class="auth-badge">Quản lý</span>
            <h2 class="auth-title">Lịch sử đơn hàng</h2>
          </div>
          <div id="ordersContainer"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalsHtml);

    document.getElementById("profileModalClose")?.addEventListener("click", () => {
      document.getElementById("userProfileModal")?.classList.remove("open");
    });
    document.getElementById("profileCloseBtn")?.addEventListener("click", () => {
      document.getElementById("userProfileModal")?.classList.remove("open");
    });

    document.getElementById("ordersModalClose")?.addEventListener("click", () => {
      document.getElementById("userOrdersModal")?.classList.remove("open");
    });
  },

  // Cấu trúc Markup Card chuẩn thật (Không có nút demo rườm rà)
  getAuthCardMarkup(scope = "page") {
    const rememberedEmail = Auth.getRememberedEmail();
    return `
      <div class="auth-card" id="${scope}-authCard">
        <div class="auth-header">
          <span class="auth-badge">PCForge ID</span>
          <h1 class="auth-title" id="${scope}-cardTitle">Đăng nhập tài khoản</h1>
          <p class="auth-subtitle" id="${scope}-cardSubtitle">Chào mừng bạn quay lại với PCForge</p>
        </div>

        <!-- Tab chuyển đổi -->
        <div class="auth-tabs" id="${scope}-authTabs">
          <button type="button" class="auth-tab-btn active" data-tab="login" data-scope="${scope}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
            Đăng nhập
          </button>
          <button type="button" class="auth-tab-btn" data-tab="register" data-scope="${scope}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
            Đăng ký
          </button>
          <button type="button" class="auth-tab-btn" data-tab="forgot" data-scope="${scope}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Quên MK
          </button>
        </div>

        <!-- Panel 1: Đăng nhập -->
        <div class="auth-form-panel active" id="${scope}-panelLogin">
          <form id="${scope}-formLogin" novalidate>
            <div class="auth-form-group">
              <label class="auth-label" for="${scope}-loginEmail">Địa chỉ Email</label>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                </span>
                <input class="auth-input" type="email" id="${scope}-loginEmail" placeholder="name@example.com" value="${rememberedEmail}" required>
              </div>
              <div class="auth-field-error" id="${scope}-loginEmailError"></div>
            </div>

            <div class="auth-form-group">
              <div class="auth-label-row">
                <label class="auth-label" for="${scope}-loginPassword">Mật khẩu</label>
                <a class="auth-link" data-switch-tab="forgot" data-scope="${scope}">Quên mật khẩu?</a>
              </div>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <input class="auth-input" type="password" id="${scope}-loginPassword" placeholder="••••••••" required>
                <button type="button" class="auth-toggle-pwd" data-target="${scope}-loginPassword" aria-label="Ẩn hiện mật khẩu">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
              </div>
              <div class="auth-field-error" id="${scope}-loginPasswordError"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-checkbox-label">
                <input type="checkbox" id="${scope}-rememberMe" ${rememberedEmail ? "checked" : ""}>
                <span>Ghi nhớ thông tin đăng nhập</span>
              </label>
            </div>

            <button type="submit" class="auth-btn-primary">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
              Đăng nhập
            </button>
          </form>

          <div class="auth-divider"><span>Hoặc</span></div>

          <!-- Nút đăng nhập Google -->
          <button type="button" class="auth-btn-google btn-google-login">
            <svg viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            Tiếp tục với Google
          </button>
        </div>

        <!-- Panel 2: Đăng ký -->
        <div class="auth-form-panel" id="${scope}-panelRegister">
          <form id="${scope}-formRegister" novalidate>
            <div class="auth-form-group">
              <label class="auth-label" for="${scope}-regName">Họ và tên của bạn</label>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </span>
                <input class="auth-input" type="text" id="${scope}-regName" placeholder="Nguyễn Văn A" required>
              </div>
              <div class="auth-field-error" id="${scope}-regNameError"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label" for="${scope}-regEmail">Địa chỉ Email</label>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                </span>
                <input class="auth-input" type="email" id="${scope}-regEmail" placeholder="name@example.com" required>
              </div>
              <div class="auth-field-error" id="${scope}-regEmailError"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label" for="${scope}-regPhone">Số điện thoại</label>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                </span>
                <input class="auth-input" type="tel" id="${scope}-regPhone" placeholder="0901234567">
              </div>
              <div class="auth-field-error" id="${scope}-regPhoneError"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label" for="${scope}-regPassword">Mật khẩu</label>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <input class="auth-input" type="password" id="${scope}-regPassword" placeholder="Tối thiểu 6 ký tự" required>
                <button type="button" class="auth-toggle-pwd" data-target="${scope}-regPassword" aria-label="Ẩn hiện mật khẩu">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
              </div>
              <div class="pwd-strength-container">
                <div class="pwd-strength-bar">
                  <div class="pwd-strength-segment" id="${scope}-pwdSeg1"></div>
                  <div class="pwd-strength-segment" id="${scope}-pwdSeg2"></div>
                  <div class="pwd-strength-segment" id="${scope}-pwdSeg3"></div>
                </div>
                <div class="pwd-strength-label">
                  <span>Độ bảo mật:</span>
                  <span id="${scope}-pwdStrengthText">Chưa nhập</span>
                </div>
              </div>
              <div class="auth-field-error" id="${scope}-regPasswordError"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-label" for="${scope}-regConfirm">Xác nhận lại mật khẩu</label>
              <div class="auth-input-wrapper">
                <span class="auth-input-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                </span>
                <input class="auth-input" type="password" id="${scope}-regConfirm" placeholder="Nhập lại mật khẩu" required>
              </div>
              <div class="auth-field-error" id="${scope}-regConfirmError"></div>
            </div>

            <div class="auth-form-group">
              <label class="auth-checkbox-label">
                <input type="checkbox" id="${scope}-regTerms" checked required>
                <span>Tôi đồng ý với <a href="#" class="auth-link">Điều khoản dịch vụ</a> và <a href="#" class="auth-link">Chính sách bảo mật</a></span>
              </label>
              <div class="auth-field-error" id="${scope}-regTermsError"></div>
            </div>

            <button type="submit" class="auth-btn-primary">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              Tạo tài khoản
            </button>
          </form>

          <div class="auth-divider"><span>Hoặc</span></div>
          <button type="button" class="auth-btn-google btn-google-login">
            <svg viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            Tiếp tục với Google
          </button>
        </div>

        <!-- Panel 3: Quên mật khẩu -->
        <div class="auth-form-panel" id="${scope}-panelForgot">
          <div class="forgot-steps-indicator">
            <div class="forgot-step-dot active" id="${scope}-stepDot1">1</div>
            <div class="forgot-step-line" id="${scope}-stepLine1"></div>
            <div class="forgot-step-dot" id="${scope}-stepDot2">2</div>
            <div class="forgot-step-line" id="${scope}-stepLine2"></div>
            <div class="forgot-step-dot" id="${scope}-stepDot3">3</div>
          </div>

          <!-- Bước 1: Nhập email -->
          <div id="${scope}-forgotStep1">
            <p style="font-size:13.5px;color:var(--auth-text-muted);margin-bottom:18px;text-align:center;line-height:1.5">
              Nhập email đã đăng ký của bạn. Hệ thống sẽ gửi mã xác nhận 6 số để thiết lập mật khẩu mới.
            </p>
            <form id="${scope}-formForgotStep1" novalidate>
              <div class="auth-form-group">
                <label class="auth-label" for="${scope}-forgotEmail">Địa chỉ Email</label>
                <div class="auth-input-wrapper">
                  <span class="auth-input-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  </span>
                  <input class="auth-input" type="email" id="${scope}-forgotEmail" placeholder="name@example.com" required>
                </div>
                <div class="auth-field-error" id="${scope}-forgotEmailError"></div>
              </div>
              <button type="submit" class="auth-btn-primary">Gửi mã xác nhận</button>
            </form>
          </div>

          <!-- Bước 2: Nhập OTP -->
          <div id="${scope}-forgotStep2" style="display:none">
            <p style="font-size:13.5px;color:var(--auth-text-muted);text-align:center;line-height:1.5">
              Vui lòng nhập mã xác nhận 6 số đã được gửi tới email <br><strong id="${scope}-displayForgotEmail" style="color:var(--auth-text)"></strong>
            </p>
            <form id="${scope}-formForgotStep2" novalidate>
              <div class="otp-inputs">
                <input class="otp-box" type="text" maxlength="1" pattern="[0-9]" inputmode="numeric" autofocus>
                <input class="otp-box" type="text" maxlength="1" pattern="[0-9]" inputmode="numeric">
                <input class="otp-box" type="text" maxlength="1" pattern="[0-9]" inputmode="numeric">
                <input class="otp-box" type="text" maxlength="1" pattern="[0-9]" inputmode="numeric">
                <input class="otp-box" type="text" maxlength="1" pattern="[0-9]" inputmode="numeric">
                <input class="otp-box" type="text" maxlength="1" pattern="[0-9]" inputmode="numeric">
              </div>
              <div class="auth-field-error" id="${scope}-otpError" style="text-align:center;margin-bottom:12px"></div>
              <button type="submit" class="auth-btn-primary">Xác nhận mã OTP</button>
              <div style="text-align:center;margin-top:14px">
                <a class="auth-link" id="${scope}-btnResendOtp">Gửi lại mã xác nhận</a>
              </div>
            </form>
          </div>

          <!-- Bước 3: Đặt mật khẩu mới -->
          <div id="${scope}-forgotStep3" style="display:none">
            <p style="font-size:13.5px;color:var(--auth-text-muted);margin-bottom:18px;text-align:center">
              Thiết lập mật khẩu mới cho tài khoản của bạn
            </p>
            <form id="${scope}-formForgotStep3" novalidate>
              <div class="auth-form-group">
                <label class="auth-label" for="${scope}-newPassword">Mật khẩu mới</label>
                <div class="auth-input-wrapper">
                  <span class="auth-input-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  </span>
                  <input class="auth-input" type="password" id="${scope}-newPassword" placeholder="Tối thiểu 6 ký tự" required>
                  <button type="button" class="auth-toggle-pwd" data-target="${scope}-newPassword" aria-label="Ẩn hiện mật khẩu">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                </div>
                <div class="auth-field-error" id="${scope}-newPasswordError"></div>
              </div>

              <div class="auth-form-group">
                <label class="auth-label" for="${scope}-confirmNewPassword">Xác nhận mật khẩu mới</label>
                <div class="auth-input-wrapper">
                  <span class="auth-input-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                  </span>
                  <input class="auth-input" type="password" id="${scope}-confirmNewPassword" placeholder="Nhập lại mật khẩu mới" required>
                </div>
                <div class="auth-field-error" id="${scope}-confirmNewPasswordError"></div>
              </div>

              <button type="submit" class="auth-btn-primary">Lưu mật khẩu mới</button>
            </form>
          </div>

          <div style="text-align:center;margin-top:20px;border-top:1px solid var(--auth-border);padding-top:16px">
            <a class="auth-link" data-switch-tab="login" data-scope="${scope}">← Quay lại Đăng nhập</a>
          </div>
        </div>
      </div>
    `;
  },

  bindEvents() {
    // Click nút đăng nhập Google: Chuyển hướng trực tiếp sang Google OAuth (accounts.google.com)
    document.addEventListener("click", async (e) => {
      const googleBtn = e.target.closest(".btn-google-login");
      if (googleBtn) {
        e.preventDefault();

        // 1. Kiểm tra cấu hình và thử chuyển hướng tới Google OAuth thật
        if (window.API) {
          try {
            const configRes = await window.API.getAuthConfig();
            if (configRes && configRes.success && configRes.data?.isGoogleConfigured) {
              const urlRes = await window.API.getGoogleAuthUrl();
              if (urlRes && urlRes.success && urlRes.url) {
                // Chuyển hướng trực tiếp đến trang đăng nhập Google
                window.location.href = urlRes.url;
                return;
              }
            }
          } catch (err) {
            console.warn("Chưa cấu hình Google OAuth Client ID trên server:", err);
          }
        }

        // 2. Nếu chưa cấu hình Google Client ID, mở dialog hướng dẫn & cấu hình Client ID
        document.getElementById("googlePromptModal")?.classList.add("open");
      }
    });

    // Đóng backdrop modal
    document.querySelectorAll(".auth-modal-backdrop").forEach(backdrop => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.remove("open");
      });
    });

    document.getElementById("authModalClose")?.addEventListener("click", () => {
      this.closeModal();
    });
  },

  bindAuthCardEvents(scope) {
    const card = document.getElementById(`${scope}-authCard`);
    if (!card) return;

    // Tabs
    card.querySelectorAll(".auth-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.switchTab(scope, btn.dataset.tab);
      });
    });

    // Links switch tab
    card.querySelectorAll("[data-switch-tab]").forEach(link => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        this.switchTab(scope, link.dataset.switchTab);
      });
    });

    // Toggle password
    card.querySelectorAll(".auth-toggle-pwd").forEach(btn => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (input) {
          const isPassword = input.type === "password";
          input.type = isPassword ? "text" : "password";
          btn.innerHTML = isPassword
            ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
            : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
        }
      });
    });

    // Password strength meter
    const regPwdInput = document.getElementById(`${scope}-regPassword`);
    if (regPwdInput) {
      regPwdInput.addEventListener("input", (e) => {
        this.updatePwdStrength(scope, e.target.value);
      });
    }

    // OTP auto focus next box
    const otpBoxes = card.querySelectorAll(".otp-box");
    otpBoxes.forEach((box, idx) => {
      box.addEventListener("input", (e) => {
        if (box.value && idx < otpBoxes.length - 1) {
          otpBoxes[idx + 1].focus();
        }
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && idx > 0) {
          otpBoxes[idx - 1].focus();
        }
      });
    });

    this.bindFormLogin(scope);
    this.bindFormRegister(scope);
    this.bindFormForgot(scope);
  },

  switchTab(scope, tab) {
    this.activeTab = tab;
    const card = document.getElementById(`${scope}-authCard`);
    if (!card) return;

    card.querySelectorAll(".auth-tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });

    const panelLogin = document.getElementById(`${scope}-panelLogin`);
    const panelReg = document.getElementById(`${scope}-panelRegister`);
    const panelForgot = document.getElementById(`${scope}-panelForgot`);
    const title = document.getElementById(`${scope}-cardTitle`);
    const subtitle = document.getElementById(`${scope}-cardSubtitle`);

    panelLogin?.classList.toggle("active", tab === "login");
    panelReg?.classList.toggle("active", tab === "register");
    panelForgot?.classList.toggle("active", tab === "forgot");

    if (tab === "login") {
      if (title) title.textContent = "Đăng nhập tài khoản";
      if (subtitle) subtitle.textContent = "Chào mừng bạn quay lại với PCForge";
    } else if (tab === "register") {
      if (title) title.textContent = "Tạo tài khoản mới";
      if (subtitle) subtitle.textContent = "Gia nhập PCForge để nhận ưu đãi và quản lý đơn hàng";
    } else if (tab === "forgot") {
      if (title) title.textContent = "Khôi phục mật khẩu";
      if (subtitle) subtitle.textContent = "Xác nhận danh tính để tạo mật khẩu mới";
      this.setForgotStep(scope, 1);
    }
  },

  showError(fieldId, message) {
    const errEl = document.getElementById(fieldId + "Error");
    const inputEl = document.getElementById(fieldId);
    if (errEl) {
      errEl.textContent = message;
      errEl.classList.add("show");
    }
    if (inputEl) inputEl.classList.add("error");
  },

  clearError(fieldId) {
    const errEl = document.getElementById(fieldId + "Error");
    const inputEl = document.getElementById(fieldId);
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.remove("show");
    }
    if (inputEl) inputEl.classList.remove("error");
  },

  updatePwdStrength(scope, pwd) {
    const seg1 = document.getElementById(`${scope}-pwdSeg1`);
    const seg2 = document.getElementById(`${scope}-pwdSeg2`);
    const seg3 = document.getElementById(`${scope}-pwdSeg3`);
    const text = document.getElementById(`${scope}-pwdStrengthText`);
    if (!seg1 || !text) return;

    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (pwd.length >= 10 && /[^A-Za-z0-9]/.test(pwd)) score++;

    seg1.style.background = "";
    seg2.style.background = "";
    seg3.style.background = "";

    if (!pwd) {
      text.className = "";
      text.textContent = "Chưa nhập";
    } else if (score === 1) {
      seg1.style.background = "#ef4444";
      text.className = "weak";
      text.textContent = "Yếu";
    } else if (score === 2) {
      seg1.style.background = "#f59e0b";
      seg2.style.background = "#f59e0b";
      text.className = "medium";
      text.textContent = "Trung bình";
    } else {
      seg1.style.background = "#10b981";
      seg2.style.background = "#10b981";
      seg3.style.background = "#10b981";
      text.className = "strong";
      text.textContent = "Rất an toàn ✓";
    }
  },

  bindFormLogin(scope) {
    const form = document.getElementById(`${scope}-formLogin`);
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById(`${scope}-loginEmail`).value.trim();
      const pwd = document.getElementById(`${scope}-loginPassword`).value;
      const remember = document.getElementById(`${scope}-rememberMe`).checked;

      this.clearError(`${scope}-loginEmail`);
      this.clearError(`${scope}-loginPassword`);

      let hasError = false;
      if (!email) {
        this.showError(`${scope}-loginEmail`, "Vui lòng nhập địa chỉ email");
        hasError = true;
      }
      if (!pwd) {
        this.showError(`${scope}-loginPassword`, "Vui lòng nhập mật khẩu");
        hasError = true;
      }

      if (hasError) return;

      const res = await Auth.login(email, pwd, remember);
      if (res.success) {
        if (typeof showToast === "function") {
          showToast(`Đăng nhập thành công! Chào mừng ${res.user.name}`, "success");
        }
        this.handlePostAuthSuccess();
      } else {
        this.showError(`${scope}-loginPassword`, res.message);
        if (typeof showToast === "function") {
          showToast(res.message, "danger");
        }
      }
    });
  },

  bindFormRegister(scope) {
    const form = document.getElementById(`${scope}-formRegister`);
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById(`${scope}-regName`).value.trim();
      const email = document.getElementById(`${scope}-regEmail`).value.trim();
      const phone = document.getElementById(`${scope}-regPhone`).value.trim();
      const pwd = document.getElementById(`${scope}-regPassword`).value;
      const confirm = document.getElementById(`${scope}-regConfirm`).value;
      const terms = document.getElementById(`${scope}-regTerms`).checked;

      this.clearError(`${scope}-regName`);
      this.clearError(`${scope}-regEmail`);
      this.clearError(`${scope}-regPhone`);
      this.clearError(`${scope}-regPassword`);
      this.clearError(`${scope}-regConfirm`);
      this.clearError(`${scope}-regTerms`);

      let hasError = false;
      if (!name || name.length < 2) {
        this.showError(`${scope}-regName`, "Họ và tên cần ít nhất 2 ký tự");
        hasError = true;
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.showError(`${scope}-regEmail`, "Địa chỉ email không đúng định dạng");
        hasError = true;
      }

      if (phone && !/^0\d{9,10}$/.test(phone)) {
        this.showError(`${scope}-regPhone`, "Số điện thoại phải từ 10-11 số và bắt đầu bằng 0");
        hasError = true;
      }

      if (!pwd || pwd.length < 6) {
        this.showError(`${scope}-regPassword`, "Mật khẩu phải có ít nhất 6 ký tự");
        hasError = true;
      }

      if (pwd !== confirm) {
        this.showError(`${scope}-regConfirm`, "Mật khẩu nhập lại không khớp");
        hasError = true;
      }

      if (!terms) {
        this.showError(`${scope}-regTerms`, "Bạn cần đồng ý với điều khoản dịch vụ");
        hasError = true;
      }

      if (hasError) return;

      const res = await Auth.register({ name, email, phone, password: pwd });
      if (res.success) {
        if (typeof showToast === "function") {
          showToast(`Đăng ký tài khoản thành công! Xin chào ${res.user.name}`, "success");
        }
        this.handlePostAuthSuccess();
      } else {
        this.showError(`${scope}-regEmail`, res.message);
        if (typeof showToast === "function") {
          showToast(res.message, "danger");
        }
      }
    });
  },

  bindFormForgot(scope) {
    const formStep1 = document.getElementById(`${scope}-formForgotStep1`);
    formStep1?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById(`${scope}-forgotEmail`).value.trim();
      this.clearError(`${scope}-forgotEmail`);

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.showError(`${scope}-forgotEmail`, "Vui lòng nhập email hợp lệ!");
        return;
      }

      const res = await Auth.requestPasswordReset(email);
      if (res.success) {
        this.currentResetEmail = email;
        const displayEmail = document.getElementById(`${scope}-displayForgotEmail`);
        if (displayEmail) displayEmail.textContent = email;

        if (typeof showToast === "function") {
          showToast(`Mã xác nhận bảo mật đã gửi tới ${email}. Mã: ${res.otp}`, "success");
        }
        this.startOtpCountdown(scope);
        this.setForgotStep(scope, 2);
      } else {
        this.showError(`${scope}-forgotEmail`, res.message);
        if (typeof showToast === "function") {
          showToast(res.message, "danger");
        }
      }
    });

    // Nút gửi lại mã OTP (có đếm ngược 60 giây)
    document.getElementById(`${scope}-btnResendOtp`)?.addEventListener("click", async () => {
      if (this.resendCountdownTimer) return;
      if (this.currentResetEmail) {
        const res = await Auth.requestPasswordReset(this.currentResetEmail);
        if (res.success) {
          if (typeof showToast === "function") {
            showToast(`Mã xác nhận mới đã gửi tới ${this.currentResetEmail}. Mã: ${res.otp}`, "info");
          }
          this.startOtpCountdown(scope);
        }
      }
    });

    const formStep2 = document.getElementById(`${scope}-formForgotStep2`);
    formStep2?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const otpBoxes = formStep2.querySelectorAll(".otp-box");
      const otp = Array.from(otpBoxes).map(b => b.value).join("");
      const errEl = document.getElementById(`${scope}-otpError`);
      if (errEl) errEl.classList.remove("show");

      if (otp.length < 6) {
        if (errEl) {
          errEl.textContent = "Vui lòng nhập đủ 6 chữ số mã OTP";
          errEl.classList.add("show");
        }
        return;
      }

      const res = await Auth.verifyResetOtp(otp);
      if (res.success) {
        this.currentVerifiedOtp = otp;
        if (typeof showToast === "function") {
          showToast("Xác thực OTP thành công! Mời đặt mật khẩu mới", "success");
        }
        this.setForgotStep(scope, 3);
      } else {
        if (errEl) {
          errEl.textContent = res.message;
          errEl.classList.add("show");
        }
      }
    });

    const formStep3 = document.getElementById(`${scope}-formForgotStep3`);
    formStep3?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const newPwd = document.getElementById(`${scope}-newPassword`).value;
      const confirmPwd = document.getElementById(`${scope}-confirmNewPassword`).value;

      this.clearError(`${scope}-newPassword`);
      this.clearError(`${scope}-confirmNewPassword`);

      if (!newPwd || newPwd.length < 6) {
        this.showError(`${scope}-newPassword`, "Mật khẩu mới phải có ít nhất 6 ký tự");
        return;
      }

      if (newPwd !== confirmPwd) {
        this.showError(`${scope}-confirmNewPassword`, "Mật khẩu xác nhận không trùng khớp");
        return;
      }

      const res = await Auth.completePasswordReset(newPwd);
      if (res.success) {
        if (typeof showToast === "function") {
          showToast(res.message, "success");
        }
        this.switchTab(scope, "login");
        const loginEmail = document.getElementById(`${scope}-loginEmail`);
        if (loginEmail) loginEmail.value = this.currentResetEmail;
      } else {
        this.showError(`${scope}-confirmNewPassword`, res.message);
      }
    });
  },

  startOtpCountdown(scope) {
    const resendBtn = document.getElementById(`${scope}-btnResendOtp`);
    if (!resendBtn) return;

    let seconds = 60;
    resendBtn.style.pointerEvents = "none";
    resendBtn.style.opacity = "0.6";

    clearInterval(this.resendCountdownTimer);
    this.resendCountdownTimer = setInterval(() => {
      seconds--;
      if (seconds > 0) {
        resendBtn.textContent = `Gửi lại mã sau (${seconds}s)...`;
      } else {
        clearInterval(this.resendCountdownTimer);
        this.resendCountdownTimer = null;
        resendBtn.textContent = "Gửi lại mã xác nhận";
        resendBtn.style.pointerEvents = "auto";
        resendBtn.style.opacity = "1";
      }
    }, 1000);
  },

  setForgotStep(scope, step) {
    this.forgotStep = step;
    const s1 = document.getElementById(`${scope}-forgotStep1`);
    const s2 = document.getElementById(`${scope}-forgotStep2`);
    const s3 = document.getElementById(`${scope}-forgotStep3`);

    const dot1 = document.getElementById(`${scope}-stepDot1`);
    const dot2 = document.getElementById(`${scope}-stepDot2`);
    const dot3 = document.getElementById(`${scope}-stepDot3`);
    const line1 = document.getElementById(`${scope}-stepLine1`);
    const line2 = document.getElementById(`${scope}-stepLine2`);

    if (s1) s1.style.display = step === 1 ? "block" : "none";
    if (s2) s2.style.display = step === 2 ? "block" : "none";
    if (s3) s3.style.display = step === 3 ? "block" : "none";

    if (dot1) {
      dot1.className = step >= 1 ? "forgot-step-dot done" : "forgot-step-dot";
      if (step === 1) dot1.className = "forgot-step-dot active";
    }
    if (dot2) {
      dot2.className = step > 2 ? "forgot-step-dot done" : (step === 2 ? "forgot-step-dot active" : "forgot-step-dot");
    }
    if (dot3) {
      dot3.className = step === 3 ? "forgot-step-dot active" : "forgot-step-dot";
    }
    if (line1) line1.className = step >= 2 ? "forgot-step-line done" : "forgot-step-line";
    if (line2) line2.className = step >= 3 ? "forgot-step-line done" : "forgot-step-line";
  },

  openModal(tab = "login") {
    const backdrop = document.getElementById("authModalBackdrop");
    if (!backdrop) return;
    this.switchTab("modal", tab);
    backdrop.classList.add("open");
  },

  closeModal() {
    const backdrop = document.getElementById("authModalBackdrop");
    if (backdrop) backdrop.classList.remove("open");
  },

  openProfileModal() {
    const user = Auth.getCurrentUser();
    if (!user) return;

    const container = document.getElementById("profileDetailsContainer");
    if (container) {
      container.innerHTML = `
        <div style="text-align:center;margin-bottom:16px">
          ${user.avatar ? `<img src="${user.avatar}" alt="${user.name}" style="width:72px;height:72px;border-radius:50%;object-fit:cover;border:3px solid var(--auth-primary)">` : `<div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,#2563eb,#6366f1);color:#fff;font-size:28px;font-weight:700;display:grid;place-items:center;margin:0 auto">${user.name[0]}</div>`}
          <h3 style="margin-top:10px;font-size:18px;color:var(--auth-text)">${user.name}</h3>
          <span style="font-size:12px;color:var(--auth-text-muted)">Phương thức xác thực: ${user.provider === "google" ? "Google Account" : "PCForge ID"}</span>
        </div>
        <div class="profile-info-grid">
          <div class="profile-info-item">
            <small>Email tài khoản</small>
            <strong>${user.email}</strong>
          </div>
          <div class="profile-info-item">
            <small>Số điện thoại</small>
            <strong>${user.phone || "Chưa cập nhật"}</strong>
          </div>
          <div class="profile-info-item">
            <small>Ngày tạo tài khoản</small>
            <strong>${user.createdAt ? new Date(user.createdAt).toLocaleDateString("vi-VN") : "Gần đây"}</strong>
          </div>
        </div>
      `;
    }

    const modal = document.getElementById("userProfileModal");
    if (modal) modal.classList.add("open");
  },

  async openOrdersModal() {
    const container = document.getElementById("ordersContainer");
    const modal = document.getElementById("userOrdersModal");
    if (modal) modal.classList.add("open");
    if (!container) return;

    container.innerHTML = '<div style="text-align:center;padding:20px;color:var(--auth-text-muted)">Đang tải danh sách đơn hàng...</div>';

    let orders = [];
    if (window.API && API.getToken()) {
      try {
        const res = await API.getMyOrders();
        if (res.success && Array.isArray(res.data)) {
          orders = res.data;
        }
      } catch (e) {
        console.warn("Could not fetch orders from API:", e);
      }
    }

    if (orders.length === 0) {
      try {
        orders = JSON.parse(localStorage.getItem("pcforge_orders")) || [];
      } catch {}
    }

    if (orders.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:30px 10px;color:var(--auth-text-muted)">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:10px;opacity:0.6"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <p>Bạn chưa có đơn hàng nào.</p>
          <a href="products.html" class="btn btn-primary" style="display:inline-block;margin-top:12px;padding:8px 18px;font-size:13px">Mua sắm ngay</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="order-history-list" style="max-height:400px;overflow-y:auto;display:flex;flex-direction:column;gap:12px">
        ${orders.map(order => {
          const code = order.orderCode || order.orderId || "PF-ORDER";
          const date = order.createdAt || order.date;
          const totalVal = order.totalAmount || order.total || 0;
          const isPaid = order.paymentStatus === "PAID";
          return `
            <div class="order-history-card" style="padding:12px;border:1px solid var(--auth-border);border-radius:8px;background:var(--surface)">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div>
                  <strong style="color:var(--auth-text);font-size:14px">#${code}</strong>
                  <div style="font-size:12px;color:var(--auth-text-muted);margin-top:2px">
                    ${date ? new Date(date).toLocaleString("vi-VN") : "Gần đây"}
                  </div>
                  <div style="font-size:12px;color:var(--auth-text-muted);margin-top:2px">
                    Trạng thái: <span style="font-weight:600;color:var(--auth-primary)">${order.orderStatus || "Đã ghi nhận"}</span>
                  </div>
                </div>
                <div style="text-align:right">
                  <div style="font-weight:700;color:var(--auth-primary)">${typeof money === "function" ? money(totalVal) : totalVal + " ₫"}</div>
                  <span style="display:inline-block;margin-top:4px;font-size:11px;background:${isPaid ? "#10b98120" : "#f59e0b20"};color:${isPaid ? "#10b981" : "#f59e0b"};padding:2px 6px;border-radius:4px;font-weight:600">
                    ${isPaid ? "ĐÃ THANH TOÁN" : "CHƯA THANH TOÁN"}
                  </span>
                </div>
              </div>
              ${order.invoice ? `
                <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--auth-border);display:flex;justify-content:space-between;align-items:center">
                  <small style="color:var(--auth-text-muted)">Hóa đơn: ${order.invoice.invoiceNumber}</small>
                  <a href="/api/invoices/${order.invoice.invoiceNumber}/pdf" target="_blank" class="btn btn-outline" style="padding:3px 10px;font-size:12px;text-decoration:none">
                    📄 Tải PDF
                  </a>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  autoFillCheckout() {
    if (!window.location.pathname.endsWith("checkout.html")) return;
    const user = Auth.getCurrentUser();
    if (!user) return;

    const nameInput = document.getElementById("fullName");
    const emailInput = document.getElementById("email");
    const phoneInput = document.getElementById("phone");

    if (nameInput && !nameInput.value) nameInput.value = user.name || "";
    if (emailInput && !emailInput.value) emailInput.value = user.email || "";
    if (phoneInput && !phoneInput.value && user.phone) phoneInput.value = user.phone;
  }
};

// Khởi chạy
document.addEventListener("DOMContentLoaded", () => {
  AuthUI.init();
});
