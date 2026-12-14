import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, TokenPayload } from "../utils/token";
import { prisma } from "../config/prisma";

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) return authHeader.split(" ")[1];
  if (req.cookies && req.cookies.access_token) return req.cookies.access_token;
  return undefined;
}

/** Nạp lại tài khoản từ đúng bảng (Customer / Staff) để kiểm tra isActive & role mới nhất */
async function resolveUser(payload: TokenPayload): Promise<TokenPayload | null> {
  if (payload.userType === "STAFF") {
    const s = await prisma.staff.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, fullName: true, isActive: true }
    });
    if (!s || !s.isActive) return null;
    return { userId: s.id, userType: "STAFF", email: s.email, role: s.role, fullName: s.fullName };
  }
  const c = await prisma.customer.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, fullName: true, isActive: true }
  });
  if (!c || !c.isActive) return null;
  return { userId: c.id, userType: "CUSTOMER", email: c.email, role: "CUSTOMER", fullName: c.fullName };
}

export async function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ success: false, message: "Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn." });
    return;
  }
  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({ success: false, message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại." });
    return;
  }
  const user = await resolveUser(payload);
  if (!user) {
    res.status(401).json({ success: false, message: "Tài khoản không tồn tại hoặc đã bị vô hiệu hóa." });
    return;
  }
  req.user = user;
  next();
}

export async function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const token = extractToken(req);
  if (token) {
    const payload = verifyAccessToken(token);
    if (payload) {
      const user = await resolveUser(payload);
      if (user) req.user = user;
    }
  }
  next();
}

/** requireRole("ADMIN", "STAFF", "CUSTOMER") */
export function requireRole(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Yêu cầu đăng nhập để truy cập tài nguyên này." });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Từ chối truy cập. Vai trò [${req.user.role}] không có quyền thực hiện hành động này.`
      });
      return;
    }
    next();
  };
}

export const isStaff = (u?: TokenPayload) => u?.userType === "STAFF";
export const isCustomer = (u?: TokenPayload) => u?.userType === "CUSTOMER";
