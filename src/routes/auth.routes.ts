import { Router, Request, Response, NextFunction } from "express";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import { AuthService } from "../services/auth.service";
import { validateBody } from "../middleware/errorHandler";
import { authenticate, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, "Họ và tên cần ít nhất 2 ký tự"),
  email: z.string().email("Địa chỉ email không hợp lệ"),
  phone: z.string().optional(),
  password: z.string().min(6, "Mật khẩu cần ít nhất 6 ký tự")
});

const loginSchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu")
});

const googleLoginSchema = z.object({
  credential: z.string().optional(),
  code: z.string().optional(),
  name: z.string().optional(),
  email: z.string().email("Email không hợp lệ").optional(),
  avatar: z.string().optional(),
  googleId: z.string().optional()
});

const resetRequestSchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ")
});

const resetVerifySchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ"),
  otp: z.string().length(6, "Mã OTP phải có đúng 6 chữ số")
});

const resetCompleteSchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ"),
  otp: z.string().length(6, "Mã OTP phải có đúng 6 chữ số"),
  newPassword: z.string().min(6, "Mật khẩu mới cần ít nhất 6 ký tự")
});

router.post("/register", validateBody(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.register(req.body);
    res.cookie("access_token", result.accessToken, { httpOnly: true, maxAge: 3600000 });
    res.cookie("refresh_token", result.refreshToken, { httpOnly: true, maxAge: 7 * 86400000 });
    res.status(201).json({
      success: true,
      message: `Đăng ký thành công! Xin chào ${result.user.fullName}`,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", validateBody(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = await AuthService.login(email, password);
    res.cookie("access_token", result.accessToken, { httpOnly: true, maxAge: 3600000 });
    res.cookie("refresh_token", result.refreshToken, { httpOnly: true, maxAge: 7 * 86400000 });
    res.json({
      success: true,
      message: `Đăng nhập thành công! Chào mừng ${result.user.fullName}`,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

router.post("/google", validateBody(googleLoginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.loginWithGoogle(req.body);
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
  } catch (error) {
    next(error);
  }
});

router.get("/config", (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      googleClientId: process.env.GOOGLE_CLIENT_ID || "",
      isGoogleConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim().length > 10)
    }
  });
});

router.post("/google/config", (req: Request, res: Response) => {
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
    const envPath = path.join(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      let content = fs.readFileSync(envPath, "utf-8");
      if (content.includes("GOOGLE_CLIENT_ID=")) {
        content = content.replace(/GOOGLE_CLIENT_ID=.*/g, `GOOGLE_CLIENT_ID="${cleanClientId}"`);
      } else {
        content += `\nGOOGLE_CLIENT_ID="${cleanClientId}"`;
      }
      if (cleanClientSecret) {
        if (content.includes("GOOGLE_CLIENT_SECRET=")) {
          content = content.replace(/GOOGLE_CLIENT_SECRET=.*/g, `GOOGLE_CLIENT_SECRET="${cleanClientSecret}"`);
        } else {
          content += `\nGOOGLE_CLIENT_SECRET="${cleanClientSecret}"`;
        }
      }
      fs.writeFileSync(envPath, content, "utf-8");
    }
  } catch (err) {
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

router.get("/google/url", (req: Request, res: Response) => {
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

  const client = new OAuth2Client(clientId, process.env.GOOGLE_CLIENT_SECRET, redirectUri);
  const authUrl = client.generateAuthUrl({
    access_type: "offline",
    scope: ["openid", "profile", "email"],
    state: state,
    prompt: "select_account"
  });

  res.json({ success: true, url: authUrl });
});

router.get("/google/callback", async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;
    const state = req.query.state as string;
    const storedState = req.cookies?.oauth_state;

    if (!code) {
      return res.redirect("/auth.html?error=google_cancelled");
    }

    if (storedState && state && state !== storedState) {
      return res.redirect("/auth.html?error=csrf_detected");
    }

    res.clearCookie("oauth_state");
    const result = await AuthService.loginWithGoogle({ code });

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
  } catch (err: any) {
    const message = encodeURIComponent(err.message || "Xác thực Google thất bại");
    res.redirect(`/auth.html?error=${message}`);
  }
});

router.post("/refresh", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token || req.body.refreshToken;
    if (!token) {
      res.status(401).json({ success: false, message: "Không tìm thấy refresh token." });
      return;
    }
    const result = await AuthService.refreshTokens(token);
    res.cookie("access_token", result.accessToken, { httpOnly: true, maxAge: 3600000 });
    res.cookie("refresh_token", result.refreshToken, { httpOnly: true, maxAge: 7 * 86400000 });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token || req.body.refreshToken;
    await AuthService.logout(token);
    res.clearCookie("access_token");
    res.clearCookie("refresh_token");
    res.json({ success: true, message: "Đăng xuất thành công." });
  } catch (error) {
    next(error);
  }
});

router.post("/forgot-password", validateBody(resetRequestSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.requestPasswordReset(req.body.email);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/verify-otp", validateBody(resetVerifySchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.verifyOtp(req.body.email, req.body.otp);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/reset-password", validateBody(resetCompleteSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, otp, newPassword } = req.body;
    const result = await AuthService.completePasswordReset(email, otp, newPassword);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/me", authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = await AuthService.getMe(req.user!.userId, req.user!.userType);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
});

export default router;
