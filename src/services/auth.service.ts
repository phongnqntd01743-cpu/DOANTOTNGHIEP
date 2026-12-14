import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { prisma } from "../config/prisma";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  REFRESH_TTL_MS,
  UserType
} from "../utils/token";

type CustomerRow = {
  id: string; email: string; fullName: string; phone: string | null; avatarUrl: string | null;
  passwordHash: string | null; googleId: string | null; defaultShippingAddress: string | null;
  emailVerifiedAt: Date | null; lastLoginAt: Date | null; createdAt: Date;
};
type StaffRow = {
  id: string; email: string; fullName: string; phone: string | null; role: string; employeeCode: string;
  mustChangePassword: boolean; lastLoginAt: Date | null; createdAt: Date;
};

const OTP_TTL_MS = 10 * 60 * 1000;

/** provider được suy ra từ dữ liệu (ERD mới không còn cột provider) */
function customerProvider(c: { passwordHash: string | null; googleId: string | null }) {
  if (c.passwordHash && c.googleId) return "local+google";
  return c.googleId ? "google" : "local";
}

export function toSafeCustomer(c: CustomerRow) {
  return {
    id: c.id,
    userType: "CUSTOMER" as UserType,
    email: c.email,
    fullName: c.fullName,
    phone: c.phone,
    role: "CUSTOMER",
    avatarUrl: c.avatarUrl,
    provider: customerProvider(c),
    googleId: c.googleId,
    defaultShippingAddress: c.defaultShippingAddress,
    emailVerified: !!c.emailVerifiedAt,
    lastLogin: c.lastLoginAt,
    createdAt: c.createdAt
  };
}

export function toSafeStaff(s: StaffRow) {
  return {
    id: s.id,
    userType: "STAFF" as UserType,
    email: s.email,
    fullName: s.fullName,
    phone: s.phone,
    role: s.role, // ADMIN | STAFF
    avatarUrl: null,
    provider: "local",
    employeeCode: s.employeeCode,
    mustChangePassword: s.mustChangePassword,
    lastLogin: s.lastLoginAt,
    createdAt: s.createdAt
  };
}

export class AuthService {
  /** Tạo access token + refresh token, lưu tokenHash vào CustomerSession / StaffSession */
  private static async issueTokens(user: { id: string; userType: UserType; email: string; role: string; fullName: string }) {
    const accessToken = generateAccessToken({
      userId: user.id,
      userType: user.userType,
      email: user.email,
      role: user.role,
      fullName: user.fullName
    });
    const refreshToken = generateRefreshToken({ userId: user.id, userType: user.userType });
    const data = { tokenHash: hashToken(refreshToken), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) };

    if (user.userType === "STAFF") {
      await prisma.staffSession.create({ data: { ...data, staffId: user.id } });
    } else {
      await prisma.customerSession.create({ data: { ...data, customerId: user.id } });
    }
    return { accessToken, refreshToken };
  }

  private static async emailTaken(email: string) {
    const [c, s] = await Promise.all([
      prisma.customer.findUnique({ where: { email } }),
      prisma.staff.findUnique({ where: { email } })
    ]);
    return !!(c || s);
  }

  // ------------------------------------------------------------------ Đăng ký (Customer)
  static async register(data: { name: string; email: string; phone?: string; password: string }) {
    const email = data.email.trim().toLowerCase();
    if (await this.emailTaken(email)) {
      throw { status: 400, message: "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác!" };
    }

    const customer = await prisma.customer.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(data.password, 10),
        fullName: data.name.trim(),
        phone: data.phone?.trim() || null,
        lastLoginAt: new Date()
      }
    });

    const user = toSafeCustomer(customer);
    const tokens = await this.issueTokens(user);
    return { user, ...tokens };
  }

  // ------------------------------------------------------------------ Đăng nhập (Staff hoặc Customer)
  static async login(email: string, password: string) {
    const trimmed = email.trim().toLowerCase();

    // 1. Ưu tiên tài khoản nhân viên
    const staff = await prisma.staff.findUnique({ where: { email: trimmed } });
    if (staff) {
      if (!staff.isActive) throw { status: 403, message: "Tài khoản nhân viên đã bị khóa. Vui lòng liên hệ quản trị viên!" };
      if (!(await bcrypt.compare(password, staff.passwordHash))) {
        throw { status: 400, message: "Mật khẩu không chính xác. Vui lòng thử lại!" };
      }
      const updated = await prisma.staff.update({ where: { id: staff.id }, data: { lastLoginAt: new Date() } });
      const user = toSafeStaff(updated);
      return { user, ...(await this.issueTokens(user)) };
    }

    // 2. Tài khoản khách hàng
    const customer = await prisma.customer.findUnique({ where: { email: trimmed } });
    if (!customer) throw { status: 400, message: "Email hoặc tài khoản không tồn tại. Vui lòng kiểm tra lại!" };
    if (!customer.isActive) throw { status: 403, message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên!" };
    if (!customer.passwordHash) {
      throw { status: 400, message: "Tài khoản này được đăng ký thông qua Google. Vui lòng bấm 'Tiếp tục với Google' để đăng nhập!" };
    }
    if (!(await bcrypt.compare(password, customer.passwordHash))) {
      throw { status: 400, message: "Mật khẩu không chính xác. Vui lòng thử lại!" };
    }
    const updated = await prisma.customer.update({ where: { id: customer.id }, data: { lastLoginAt: new Date() } });
    const user = toSafeCustomer(updated);
    return { user, ...(await this.issueTokens(user)) };
  }

  // ------------------------------------------------------------------ Google (chỉ Customer)
  static async loginWithGoogle(data: {
    credential?: string; code?: string; name?: string; email?: string; avatar?: string; googleId?: string;
  }) {
    let email = "", fullName = "", googleId = "";
    let avatarUrl: string | undefined;
    let emailVerified = false;

    const readPayload = (payload: any) => {
      email = payload.email.trim().toLowerCase();
      fullName = payload.name || payload.email.split("@")[0];
      avatarUrl = payload.picture;
      googleId = payload.sub;
      emailVerified = !!payload.email_verified;
    };

    if (data.credential) {
      const clientId = process.env.GOOGLE_CLIENT_ID;
      try {
        const ticket = await new OAuth2Client(clientId).verifyIdToken({ idToken: data.credential, audience: clientId || undefined });
        const payload = ticket.getPayload();
        if (!payload?.email) throw new Error("Google ID Token không chứa email hợp lệ.");
        readPayload(payload);
      } catch (err: any) {
        throw { status: 401, message: "Xác minh Google Token thất bại: " + (err.message || "Token không hợp lệ.") };
      }
    } else if (data.code && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
      const client = new OAuth2Client(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI || "http://localhost:4000/api/auth/google/callback"
      );
      try {
        const { tokens } = await client.getToken(data.code);
        if (!tokens.id_token) throw new Error("Không nhận được ID Token từ Google OAuth.");
        const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: process.env.GOOGLE_CLIENT_ID });
        const payload = ticket.getPayload();
        if (!payload?.email) throw new Error("Không lấy được thông tin email từ Google.");
        readPayload(payload);
      } catch (err: any) {
        throw { status: 401, message: "Xác thực mã Google OAuth thất bại: " + (err.message || "Lỗi kết nối.") };
      }
    } else {
      // Fallback cho môi trường dev/test chưa cấu hình Google Cloud
      if (!data.email) throw { status: 400, message: "Vui lòng cung cấp Google ID Token hoặc thông tin đăng nhập Google." };
      email = data.email.trim().toLowerCase();
      fullName = data.name || email.split("@")[0];
      avatarUrl = data.avatar;
      googleId = data.googleId || "gg_" + Buffer.from(email).toString("hex").slice(0, 16);
      emailVerified = true;
    }

    if (await prisma.staff.findUnique({ where: { email } })) {
      throw { status: 400, message: "Email này thuộc tài khoản nhân viên. Vui lòng đăng nhập bằng mật khẩu." };
    }

    let customer = await prisma.customer.findFirst({ where: { OR: [{ googleId }, { email }] } });
    const now = new Date();

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          email, googleId, fullName,
          avatarUrl: avatarUrl || null,
          passwordHash: null,
          emailVerifiedAt: emailVerified ? now : null,
          lastLoginAt: now
        }
      });
    } else {
      if (!customer.isActive) throw { status: 403, message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên." };
      if (!customer.googleId && !emailVerified) {
        throw {
          status: 400,
          message: "Email này đã tồn tại nhưng chưa được Google xác thực. Vui lòng đăng nhập bằng mật khẩu trước để liên kết an toàn."
        };
      }
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          googleId: customer.googleId || googleId,
          avatarUrl: avatarUrl || customer.avatarUrl,
          fullName: customer.googleId ? fullName || customer.fullName : customer.fullName,
          emailVerifiedAt: customer.emailVerifiedAt || (emailVerified ? now : null),
          lastLoginAt: now
        }
      });
    }

    const user = toSafeCustomer(customer);
    return { user, ...(await this.issueTokens(user)) };
  }

  // ------------------------------------------------------------------ Refresh / Logout
  static async refreshTokens(token: string) {
    const payload = verifyRefreshToken(token);
    if (!payload) throw { status: 401, message: "Refresh token không hợp lệ hoặc đã hết hạn." };
    const tokenHash = hashToken(token);

    if (payload.userType === "STAFF") {
      const session = await prisma.staffSession.findUnique({ where: { tokenHash }, include: { staff: true } });
      if (!session || session.revokedAt || session.expiresAt < new Date()) {
        throw { status: 401, message: "Refresh token đã bị thu hồi hoặc đã hết hạn." };
      }
      await prisma.staffSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
      if (!session.staff.isActive) throw { status: 403, message: "Tài khoản đã bị vô hiệu hóa." };
      return this.issueTokens(toSafeStaff(session.staff));
    }

    const session = await prisma.customerSession.findUnique({ where: { tokenHash }, include: { customer: true } });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw { status: 401, message: "Refresh token đã bị thu hồi hoặc đã hết hạn." };
    }
    await prisma.customerSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    if (!session.customer.isActive) throw { status: 403, message: "Tài khoản đã bị vô hiệu hóa." };
    return this.issueTokens(toSafeCustomer(session.customer));
  }

  static async logout(token?: string) {
    if (token) {
      const tokenHash = hashToken(token);
      const now = new Date();
      await Promise.all([
        prisma.customerSession.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: now } }),
        prisma.staffSession.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: now } })
      ]);
    }
    return { success: true, message: "Đăng xuất thành công." };
  }

  // ------------------------------------------------------------------ Quên mật khẩu (CustomerToken)
  private static otpHash(customerId: string, otp: string) {
    return hashToken(`RESET_PASSWORD:${customerId}:${otp.trim()}`);
  }

  static async requestPasswordReset(email: string) {
    const trimmed = email.trim().toLowerCase();
    const customer = await prisma.customer.findUnique({ where: { email: trimmed } });
    if (!customer) {
      const staff = await prisma.staff.findUnique({ where: { email: trimmed } });
      if (staff) throw { status: 400, message: "Tài khoản nhân viên vui lòng liên hệ quản trị viên để đặt lại mật khẩu." };
      throw { status: 404, message: "Không tìm thấy tài khoản nào khớp với email này trong hệ thống!" };
    }

    // Vô hiệu các mã cũ chưa dùng
    await prisma.customerToken.deleteMany({
      where: { customerId: customer.id, type: "RESET_PASSWORD", usedAt: null }
    });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await prisma.customerToken.create({
      data: {
        customerId: customer.id,
        type: "RESET_PASSWORD",
        tokenHash: this.otpHash(customer.id, otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS)
      }
    });

    return {
      success: true,
      otp, // trả về cho môi trường dev/test; production gửi qua email
      message: `Mã OTP đã được gửi đến email ${trimmed}.`
    };
  }

  private static async findValidOtp(email: string, otp: string) {
    const customer = await prisma.customer.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!customer) throw { status: 400, message: "Yêu cầu khôi phục không tồn tại hoặc đã hết hạn!" };

    const token = await prisma.customerToken.findUnique({ where: { tokenHash: this.otpHash(customer.id, otp) } });
    if (!token || token.type !== "RESET_PASSWORD" || token.customerId !== customer.id || token.usedAt) {
      throw { status: 400, message: "Mã OTP không chính xác. Vui lòng kiểm tra lại!" };
    }
    if (token.expiresAt < new Date()) {
      throw { status: 400, message: "Mã OTP đã hết hạn (quá 10 phút). Vui lòng yêu cầu mã mới!" };
    }
    return { customer, token };
  }

  static async verifyOtp(email: string, otp: string) {
    await this.findValidOtp(email, otp);
    return { success: true, message: "Xác thực OTP thành công." };
  }

  static async completePasswordReset(email: string, otp: string, newPassword: string) {
    const { customer, token } = await this.findValidOtp(email, otp);
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const now = new Date();

    await prisma.$transaction([
      prisma.customer.update({ where: { id: customer.id }, data: { passwordHash } }),
      prisma.customerToken.update({ where: { id: token.id }, data: { usedAt: now } }),
      // Đăng xuất mọi phiên cũ sau khi đổi mật khẩu
      prisma.customerSession.updateMany({ where: { customerId: customer.id, revokedAt: null }, data: { revokedAt: now } })
    ]);

    return { success: true, message: "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay với mật khẩu mới." };
  }

  // ------------------------------------------------------------------ Đổi mật khẩu (Staff & Customer)
  static async changePassword(userId: string, userType: UserType, currentPassword: string, newPassword: string) {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    if (userType === "STAFF") {
      const staff = await prisma.staff.findUnique({ where: { id: userId } });
      if (!staff || !(await bcrypt.compare(currentPassword, staff.passwordHash))) {
        throw { status: 400, message: "Mật khẩu hiện tại không chính xác." };
      }
      await prisma.staff.update({ where: { id: userId }, data: { passwordHash, mustChangePassword: false } });
    } else {
      const customer = await prisma.customer.findUnique({ where: { id: userId } });
      if (!customer) throw { status: 404, message: "Người dùng không tồn tại." };
      if (customer.passwordHash && !(await bcrypt.compare(currentPassword, customer.passwordHash))) {
        throw { status: 400, message: "Mật khẩu hiện tại không chính xác." };
      }
      await prisma.customer.update({ where: { id: userId }, data: { passwordHash } });
    }
    return { success: true, message: "Đổi mật khẩu thành công." };
  }

  // ------------------------------------------------------------------ Hồ sơ
  static async getMe(userId: string, userType: UserType) {
    if (userType === "STAFF") {
      const s = await prisma.staff.findUnique({ where: { id: userId } });
      if (!s) throw { status: 404, message: "Người dùng không tồn tại." };
      return toSafeStaff(s);
    }
    const c = await prisma.customer.findUnique({ where: { id: userId } });
    if (!c) throw { status: 404, message: "Người dùng không tồn tại." };
    return toSafeCustomer(c);
  }

  static async updateProfile(customerId: string, data: { fullName?: string; phone?: string; defaultShippingAddress?: string; avatarUrl?: string }) {
    const c = await prisma.customer.update({
      where: { id: customerId },
      data: {
        fullName: data.fullName?.trim() || undefined,
        phone: data.phone !== undefined ? data.phone.trim() || null : undefined,
        defaultShippingAddress: data.defaultShippingAddress !== undefined ? data.defaultShippingAddress.trim() || null : undefined,
        avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl || null : undefined
      }
    });
    return toSafeCustomer(c);
  }
}
