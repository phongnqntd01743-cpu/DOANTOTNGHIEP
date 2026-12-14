"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("../config/prisma");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const inventory_service_1 = require("../services/inventory.service");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate, (0, auth_1.requireRole)("ADMIN"));
router.get("/dashboard", async (req, res, next) => {
    try {
        const [totalOrders, paidOrders, onlineOrdersCount, posOrdersCount, totalProducts, lowStockProducts, totalCustomers] = await Promise.all([
            prisma_1.prisma.order.count(),
            prisma_1.prisma.order.findMany({ where: { paymentStatus: "PAID" }, select: { totalAmount: true } }),
            prisma_1.prisma.order.count({ where: { channel: "ONLINE" } }),
            prisma_1.prisma.order.count({ where: { channel: "POS" } }),
            prisma_1.prisma.product.count({ where: { isActive: true } }),
            prisma_1.prisma.product.findMany({ where: { stock: { lte: 10 }, isActive: true }, select: { id: true, name: true, stock: true, brand: true } }),
            prisma_1.prisma.customer.count()
        ]);
        const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
        const recentOrdersRaw = await prisma_1.prisma.order.findMany({
            take: 8,
            orderBy: { createdAt: "desc" },
            include: {
                items: true,
                invoice: { select: { invoiceNumber: true } },
                payments: { orderBy: { createdAt: "desc" }, take: 1, select: { paymentMethod: true } }
            }
        });
        const recentOrders = recentOrdersRaw.map(o => ({
            ...o,
            paymentMethod: o.payments[0]?.paymentMethod || null
        }));
        res.json({
            success: true,
            data: {
                totalRevenue,
                totalOrders,
                onlineOrdersCount,
                posOrdersCount,
                totalProducts,
                totalCustomers,
                lowStockCount: lowStockProducts.length,
                lowStockProducts,
                recentOrders
            }
        });
    }
    catch (error) {
        next(error);
    }
});
const adjustStockSchema = zod_1.z.object({
    productId: zod_1.z.number().int().positive(),
    newStock: zod_1.z.number().int().nonnegative(),
    reason: zod_1.z.string().min(2, "Vui lòng nhập lý do điều chỉnh kho")
});
router.patch("/inventory", (0, errorHandler_1.validateBody)(adjustStockSchema), async (req, res, next) => {
    try {
        const { productId, newStock, reason } = req.body;
        const result = await inventory_service_1.InventoryService.adjustStock({
            productId,
            newStock,
            reason,
            staffId: req.user.userId
        });
        await prisma_1.prisma.auditLog.create({
            data: {
                staffId: req.user.userId,
                action: "ADJUST_STOCK",
                entityType: "Product",
                entityId: String(productId),
                details: JSON.stringify({ newStock, reason })
            }
        });
        res.json({
            success: true,
            message: `Đã cập nhật tồn kho linh kiện thành ${newStock}.`,
            data: result
        });
    }
    catch (error) {
        next(error);
    }
});
router.get("/inventory/logs", async (req, res, next) => {
    try {
        const productId = req.query.productId ? Number(req.query.productId) : undefined;
        const logs = await inventory_service_1.InventoryService.getTransactionHistory(productId);
        res.json({ success: true, data: logs });
    }
    catch (error) {
        next(error);
    }
});
router.get("/employees", async (req, res, next) => {
    try {
        const staffList = await prisma_1.prisma.staff.findMany({
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                employeeCode: true,
                email: true,
                fullName: true,
                phone: true,
                role: true,
                isActive: true,
                lastLoginAt: true,
                createdAt: true
            }
        });
        const formatted = staffList.map(s => ({
            id: s.id,
            employeeCode: s.employeeCode,
            department: s.role === "ADMIN" ? "Quản trị hệ thống" : "Bán hàng tại quầy (POS)",
            user: {
                id: s.id,
                email: s.email,
                fullName: s.fullName,
                phone: s.phone,
                role: s.role,
                isActive: s.isActive,
                createdAt: s.createdAt
            }
        }));
        res.json({ success: true, data: formatted });
    }
    catch (error) {
        next(error);
    }
});
const createEmployeeSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    fullName: zod_1.z.string().min(2),
    phone: zod_1.z.string().optional(),
    password: zod_1.z.string().min(6),
    role: zod_1.z.enum(["STAFF", "ADMIN"]).default("STAFF")
});
router.post("/employees", (0, errorHandler_1.validateBody)(createEmployeeSchema), async (req, res, next) => {
    try {
        const { email, fullName, phone, password, role } = req.body;
        const trimmedEmail = email.trim().toLowerCase();
        const [existingStaff, existingCustomer] = await Promise.all([
            prisma_1.prisma.staff.findUnique({ where: { email: trimmedEmail } }),
            prisma_1.prisma.customer.findUnique({ where: { email: trimmedEmail } })
        ]);
        if (existingStaff || existingCustomer) {
            res.status(400).json({ success: false, message: "Email này đã được sử dụng." });
            return;
        }
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const count = await prisma_1.prisma.staff.count();
        const prefix = role === "ADMIN" ? "ADM" : "EMP";
        const employeeCode = `${prefix}-${String(count + 1).padStart(3, "0")}`;
        const staff = await prisma_1.prisma.staff.create({
            data: {
                employeeCode,
                email: trimmedEmail,
                passwordHash,
                fullName: fullName.trim(),
                phone: phone?.trim() || null,
                role
            }
        });
        await prisma_1.prisma.auditLog.create({
            data: {
                staffId: req.user.userId,
                action: "CREATE_STAFF",
                entityType: "Staff",
                entityId: staff.id,
                details: JSON.stringify({ employeeCode, email: staff.email, role })
            }
        });
        res.status(201).json({
            success: true,
            message: `Tạo tài khoản nhân viên ${employeeCode} thành công!`,
            data: {
                id: staff.id,
                employeeCode: staff.employeeCode,
                email: staff.email,
                fullName: staff.fullName,
                role: staff.role
            }
        });
    }
    catch (error) {
        next(error);
    }
});
router.patch("/users/:id/status", async (req, res, next) => {
    try {
        const { isActive } = req.body;
        if (typeof isActive !== "boolean") {
            res.status(400).json({ success: false, message: "Trường isActive phải là boolean." });
            return;
        }
        const targetId = String(req.params.id);
        if (targetId === req.user.userId) {
            res.status(400).json({ success: false, message: "Không thể tự vô hiệu hóa tài khoản của chính mình." });
            return;
        }
        const staff = await prisma_1.prisma.staff.findUnique({ where: { id: targetId } });
        const updated = staff
            ? await prisma_1.prisma.staff.update({
                where: { id: targetId },
                data: { isActive },
                select: { id: true, email: true, fullName: true, isActive: true }
            })
            : await prisma_1.prisma.customer.update({
                where: { id: targetId },
                data: { isActive },
                select: { id: true, email: true, fullName: true, isActive: true }
            });
        await prisma_1.prisma.auditLog.create({
            data: {
                staffId: req.user.userId,
                action: isActive ? "ACTIVATE_USER" : "DEACTIVATE_USER",
                entityType: staff ? "Staff" : "Customer",
                entityId: targetId
            }
        });
        res.json({
            success: true,
            message: `Đã ${isActive ? "kích hoạt" : "vô hiệu hóa"} tài khoản thành công.`,
            data: updated
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
