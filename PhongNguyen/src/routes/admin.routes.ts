import { Router, Response, NextFunction } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma";
import { authenticate, requireRole, AuthenticatedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/errorHandler";
import { InventoryService } from "../services/inventory.service";

const router = Router();

router.use(authenticate, requireRole("ADMIN"));

router.get("/dashboard", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const [
      totalOrders,
      paidOrders,
      onlineOrdersCount,
      posOrdersCount,
      totalProducts,
      lowStockProducts,
      totalCustomers
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.findMany({ where: { paymentStatus: "PAID" }, select: { totalAmount: true } }),
      prisma.order.count({ where: { channel: "ONLINE" } }),
      prisma.order.count({ where: { channel: "POS" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.findMany({ where: { stock: { lte: 10 }, isActive: true }, select: { id: true, name: true, stock: true, brand: true } }),
      prisma.customer.count()
    ]);

    const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);

    const recentOrdersRaw = await prisma.order.findMany({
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
  } catch (error) {
    next(error);
  }
});

const adjustStockSchema = z.object({
  productId: z.number().int().positive(),
  newStock: z.number().int().nonnegative(),
  reason: z.string().min(2, "Vui lòng nhập lý do điều chỉnh kho")
});

router.patch("/inventory", validateBody(adjustStockSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { productId, newStock, reason } = req.body;
    const result = await InventoryService.adjustStock({
      productId,
      newStock,
      reason,
      staffId: req.user!.userId
    });

    await prisma.auditLog.create({
      data: {
        staffId: req.user!.userId,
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
  } catch (error) {
    next(error);
  }
});

router.get("/inventory/logs", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const productId = req.query.productId ? Number(req.query.productId) : undefined;
    const logs = await InventoryService.getTransactionHistory(productId);
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
});

router.get("/employees", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const staffList = await prisma.staff.findMany({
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
  } catch (error) {
    next(error);
  }
});

const createEmployeeSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  password: z.string().min(6),
  role: z.enum(["STAFF", "ADMIN"]).default("STAFF")
});

router.post("/employees", validateBody(createEmployeeSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { email, fullName, phone, password, role } = req.body;
    const trimmedEmail = email.trim().toLowerCase();

    const [existingStaff, existingCustomer] = await Promise.all([
      prisma.staff.findUnique({ where: { email: trimmedEmail } }),
      prisma.customer.findUnique({ where: { email: trimmedEmail } })
    ]);

    if (existingStaff || existingCustomer) {
      res.status(400).json({ success: false, message: "Email này đã được sử dụng." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const count = await prisma.staff.count();
    const prefix = role === "ADMIN" ? "ADM" : "EMP";
    const employeeCode = `${prefix}-${String(count + 1).padStart(3, "0")}`;

    const staff = await prisma.staff.create({
      data: {
        employeeCode,
        email: trimmedEmail,
        passwordHash,
        fullName: fullName.trim(),
        phone: phone?.trim() || null,
        role
      }
    });

    await prisma.auditLog.create({
      data: {
        staffId: req.user!.userId,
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
  } catch (error) {
    next(error);
  }
});

router.patch("/users/:id/status", async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== "boolean") {
      res.status(400).json({ success: false, message: "Trường isActive phải là boolean." });
      return;
    }

    const targetId = String(req.params.id);
    if (targetId === req.user!.userId) {
      res.status(400).json({ success: false, message: "Không thể tự vô hiệu hóa tài khoản của chính mình." });
      return;
    }

    const staff = await prisma.staff.findUnique({ where: { id: targetId } });
    const updated = staff
      ? await prisma.staff.update({
          where: { id: targetId },
          data: { isActive },
          select: { id: true, email: true, fullName: true, isActive: true }
        })
      : await prisma.customer.update({
          where: { id: targetId },
          data: { isActive },
          select: { id: true, email: true, fullName: true, isActive: true }
        });

    await prisma.auditLog.create({
      data: {
        staffId: req.user!.userId,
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
  } catch (error) {
    next(error);
  }
});

export default router;
