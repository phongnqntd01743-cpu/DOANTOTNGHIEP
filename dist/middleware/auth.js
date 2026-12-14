"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isCustomer = exports.isStaff = void 0;
exports.authenticate = authenticate;
exports.optionalAuth = optionalAuth;
exports.requireRole = requireRole;
const token_1 = require("../utils/token");
const prisma_1 = require("../config/prisma");
function extractToken(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer "))
        return authHeader.split(" ")[1];
    if (req.cookies && req.cookies.access_token)
        return req.cookies.access_token;
    return undefined;
}
/** Nạp lại tài khoản từ đúng bảng (Customer / Staff) để kiểm tra isActive & role mới nhất */
async function resolveUser(payload) {
    if (payload.userType === "STAFF") {
        const s = await prisma_1.prisma.staff.findUnique({
            where: { id: payload.userId },
            select: { id: true, email: true, role: true, fullName: true, isActive: true }
        });
        if (!s || !s.isActive)
            return null;
        return { userId: s.id, userType: "STAFF", email: s.email, role: s.role, fullName: s.fullName };
    }
    const c = await prisma_1.prisma.customer.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, fullName: true, isActive: true }
    });
    if (!c || !c.isActive)
        return null;
    return { userId: c.id, userType: "CUSTOMER", email: c.email, role: "CUSTOMER", fullName: c.fullName };
}
async function authenticate(req, res, next) {
    const token = extractToken(req);
    if (!token) {
        res.status(401).json({ success: false, message: "Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn." });
        return;
    }
    const payload = (0, token_1.verifyAccessToken)(token);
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
async function optionalAuth(req, res, next) {
    const token = extractToken(req);
    if (token) {
        const payload = (0, token_1.verifyAccessToken)(token);
        if (payload) {
            const user = await resolveUser(payload);
            if (user)
                req.user = user;
        }
    }
    next();
}
/** requireRole("ADMIN", "STAFF", "CUSTOMER") */
function requireRole(...allowedRoles) {
    return (req, res, next) => {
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
const isStaff = (u) => u?.userType === "STAFF";
exports.isStaff = isStaff;
const isCustomer = (u) => u?.userType === "CUSTOMER";
exports.isCustomer = isCustomer;
