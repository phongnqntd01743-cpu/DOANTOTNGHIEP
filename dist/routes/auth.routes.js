"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const zod_1 = require("zod");
const google_auth_library_1 = require("google-auth-library");
const auth_service_1 = require("../services/auth.service");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const registerSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, "Họ và tên cần ít nhất 2 ký tự"),
    email: zod_1.z.string().email("Địa chỉ email không hợp lệ"),
    phone: zod_1.z.string().optional(),
    password: zod_1.z.string().min(6, "Mật khẩu cần ít nhất 6 ký tự")
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email("Địa chỉ email không hợp lệ"),
    password: zod_1.z.string().min(1, "Vui lòng nhập mật khẩu")
});
const googleLoginSchema = zod_1.z.object({
    credential: zod_1.z.string().optional(),
    code: zod_1.z.string().optional(),
    name: zod_1.z.string().optional(),
    email: zod_1.z.string().email("Email không hợp lệ").optional(),
    avatar: zod_1.z.string().optional(),
    googleId: zod_1.z.string().optional()
});
const resetRequestSchema = zod_1.z.object({
    email: zod_1.z.string().email("Địa chỉ email không hợp lệ")
});
const resetVerifySchema = zod_1.z.object({
    email: zod_1.z.string().email("Địa chỉ email không hợp lệ"),
    otp: zod_1.z.string().length(6, "Mã OTP phải có đúng 6 chữ số")
});
const resetCompleteSchema = zod_1.z.object({
    email: zod_1.z.string().email("Địa chỉ email không hợp lệ"),
    otp: zod_1.z.string().length(6, "Mã OTP phải có đúng 6 chữ số"),
    newPassword: zod_1.z.string().min(6, "Mật khẩu mới cần ít nhất 6 ký tự")
});
router.post("/register", (0, errorHandler_1.validateBody)(registerSchema), async (req, res, next) => {
    try {
        const result = await auth_service_1.AuthService.register(req.body);
        res.cookie("access_token", result.accessToken, { httpOnly: true, maxAge: 3600000 });
        res.cookie("refresh_token", result.refreshToken, { httpOnly: true, maxAge: 7 * 86400000 });
        res.status(201).json({
            success: true,
            message: `Đăng ký thành công! Xin chào ${result.user.fullName}`,
            data: result
        });
    }
    catch (error) {
        next(error);
    }
});
router.post("/login", (0, errorHandler_1.validateBody)(loginSchema), async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const result = await auth_service_1.AuthService.login(email, password);
        res.cookie("access_token", result.accessToken, { httpOnly: true, maxAge: 3600000 });
        res.cookie("refresh_token", result.refreshToken, { httpOnly: true, maxAge: 7 * 86400000 });
        res.json({
            success: true,
            message: `Đăng nhập thành công! Chào mừng ${result.user.fullName}`,
            data: result
        });
    }
    catch (error) {
        next(error);
    }
});
router.post("/google", (0, errorHandler_1.validateBody)(googleLoginSchema), async (req, res, next) => {
    try {
        const result = await auth_service_1.AuthService.loginWithGoogle(req.body);
        const isProduction = process.env.NODE_ENV === "production";
        res.cookie("access_token", result.accessToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 15 * 60 * 1000
        });
        res.cookie("refresh_token", result.refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });
        res.json({
            success: true,
            message: `Đăng nhập Google thành công! Xin chào ${result.user.fullName}`,
            data: result
        });
    }
    catch (error) {
        next(error);
    }
});
router.get("/config", (req, res) => {
    res.json({
        success: true,
        data: {
            googleClientId: process.env.GOOGLE_CLIENT_ID || "",
            isGoogleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim().length > 10)
        }
    });
});
router.post("/google/config", (req, res) => {
    const { clientId, clientSecret } = req.body;
    if (!clientId || typeof clientId !== "string" || clientId.trim().length < 5) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng nhập Google Client ID hợp lệ (thường kết thúc bằng .apps.googleusercontent.com)."
        });
    }
    const cleanClientId = clientId.trim();
    const cleanClientSecret = (clientSecret || "").trim();
    process.env.GOOGLE_CLIENT_ID = cleanClientId;
    if (cleanClientSecret) {
        process.env.GOOGLE_CLIENT_SECRET = cleanClientSecret;
    }
    try {
        const envPath = path_1.default.join(process.cwd(), ".env");
        if (fs_1.default.existsSync(envPath)) {
            let content = fs_1.default.readFileSync(envPath, "utf-8");
            if (content.includes("GOOGLE_CLIENT_ID=")) {
                content = content.replace(/GOOGLE_CLIENT_ID=.*/g, `GOOGLE_CLIENT_ID="${cleanClientId}"`);
            }
            else {
                content += `\nGOOGLE_CLIENT_ID="${cleanClientId}"`;
            }
            if (cleanClientSecret) {
                if (content.includes("GOOGLE_CLIENT_SECRET=")) {
                    content = content.replace(/GOOGLE_CLIENT_SECRET=.*/g, `GOOGLE_CLIENT_SECRET="${cleanClientSecret}"`);
                }
                else {
                    content += `\nGOOGLE_CLIENT_SECRET="${cleanClientSecret}"`;
                }
            }
            fs_1.default.writeFileSync(envPath, content, "utf-8");
        }
    }
    catch (err) {
        console.warn("Không thể lưu cấu hình vào file .env:", err);
    }
    res.json({
        success: true,
        message: "Đã lưu Google Client ID thành công! Bây giờ bạn có thể kết nối với tài khoản Google thật.",
        data: {
            googleClientId: cleanClientId,
            isGoogleConfigured: true
        }
    });
});
router.get("/google/url", (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
        return res.status(400).json({
            success: false,
            message: "GOOGLE_CLIENT_ID chưa được cấu hình trong biến môi trường (.env)."
        });
    }
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get("host")}/api/auth/google/callback`;
    const state = Math.random().toString(36).substring(2) + Date.now().toString(36);
    res.cookie("oauth_state", state, { httpOnly: true, maxAge: 10 * 60 * 1000, sameSite: "lax" });
    const client = new google_auth_library_1.OAuth2Client(clientId, process.env.GOOGLE_CLIENT_SECRET, redirectUri);
    const authUrl = client.generateAuthUrl({
        access_type: "offline",
        scope: ["openid", "profile", "email"],
        state: state,
        prompt: "select_account"
    });
    res.json({ success: true, url: authUrl });
});
router.get("/google/callback", async (req, res) => {
    try {
        const code = req.query.code;
        const state = req.query.state;
        const storedState = req.cookies?.oauth_state;
        if (!code) {
            return res.redirect("/auth.html?error=google_cancelled");
        }
        if (storedState && state && state !== storedState) {
            return res.redirect("/auth.html?error=csrf_detected");
        }
        res.clearCookie("oauth_state");
        const result = await auth_service_1.AuthService.loginWithGoogle({ code });
        const isProduction = process.env.NODE_ENV === "production";
        res.cookie("access_token", result.accessToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 15 * 60 * 1000
        });
        res.cookie("refresh_token", result.refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });
        res.redirect(`/auth.html?auth_success=1&token=${encodeURIComponent(result.accessToken)}`);
    }
    catch (err) {
        const message = encodeURIComponent(err.message || "Xác thực Google thất bại");
        res.redirect(`/auth.html?error=${message}`);
    }
});
router.post("/refresh", async (req, res, next) => {
    try {
        const token = req.cookies.refresh_token || req.body.refreshToken;
        if (!token) {
            res.status(401).json({ success: false, message: "Không tìm thấy refresh token." });
            return;
        }
        const result = await auth_service_1.AuthService.refreshTokens(token);
        res.cookie("access_token", result.accessToken, { httpOnly: true, maxAge: 3600000 });
        res.cookie("refresh_token", result.refreshToken, { httpOnly: true, maxAge: 7 * 86400000 });
        res.json({ success: true, data: result });
    }
    catch (error) {
        next(error);
    }
});
router.post("/logout", async (req, res, next) => {
    try {
        const token = req.cookies.refresh_token || req.body.refreshToken;
        await auth_service_1.AuthService.logout(token);
        res.clearCookie("access_token");
        res.clearCookie("refresh_token");
        res.json({ success: true, message: "Đăng xuất thành công." });
    }
    catch (error) {
        next(error);
    }
});
router.post("/forgot-password", (0, errorHandler_1.validateBody)(resetRequestSchema), async (req, res, next) => {
    try {
        const result = await auth_service_1.AuthService.requestPasswordReset(req.body.email);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
router.post("/verify-otp", (0, errorHandler_1.validateBody)(resetVerifySchema), async (req, res, next) => {
    try {
        const result = await auth_service_1.AuthService.verifyOtp(req.body.email, req.body.otp);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
router.post("/reset-password", (0, errorHandler_1.validateBody)(resetCompleteSchema), async (req, res, next) => {
    try {
        const { email, otp, newPassword } = req.body;
        const result = await auth_service_1.AuthService.completePasswordReset(email, otp, newPassword);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
router.get("/me", auth_1.authenticate, async (req, res, next) => {
    try {
        const user = await auth_service_1.AuthService.getMe(req.user.userId, req.user.userType);
        res.json({ success: true, data: user });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
