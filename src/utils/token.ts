import jwt from "jsonwebtoken";
import crypto from "crypto";
import { ENV } from "../config/env";

/** Loại tài khoản tương ứng 2 bảng độc lập trong ERD: Customer & Staff */
export type UserType = "CUSTOMER" | "STAFF";

/** role: CUSTOMER (bảng Customer) | STAFF | ADMIN (bảng Staff.role) */
export interface TokenPayload {
  userId: string;
  userType: UserType;
  email: string;
  role: string;
  fullName: string;
}

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ENV.JWT_ACCESS_SECRET, { expiresIn: "1h" });
}

export function generateRefreshToken(payload: { userId: string; userType: UserType }): string {
  return jwt.sign(
    { ...payload, jti: crypto.randomBytes(12).toString("hex") },
    ENV.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const p = jwt.verify(token, ENV.JWT_ACCESS_SECRET) as TokenPayload;
    return p.userType ? p : null; // token cũ (trước ERD mới) không có userType → buộc đăng nhập lại
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): { userId: string; userType: UserType } | null {
  try {
    return jwt.verify(token, ENV.JWT_REFRESH_SECRET) as { userId: string; userType: UserType };
  } catch {
    return null;
  }
}

/** Băm SHA-256 – CSDL chỉ lưu tokenHash, không lưu token gốc */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
