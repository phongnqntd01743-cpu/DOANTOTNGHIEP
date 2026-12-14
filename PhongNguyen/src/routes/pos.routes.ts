import { Router, Response, NextFunction } from "express";
import { z } from "zod";
import { OrderService } from "../services/order.service";
import { authenticate, requireRole, AuthenticatedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/errorHandler";
import { prisma } from "../config/prisma";

const router = Router();

const createPosOrderSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      quantity: z.number().int().positive()
    })
  ).min(1, "Vui lòng chọn ít nhất 1 linh kiện vào hóa đơn"),
  customerName: z.string().default("Khách mua tại quầy"),
  customerPhone: z.string().default("Tại quầy"),
  customerEmail: z.string().default("pos@pcforge.local"),
  paymentMethod: z.enum(["CASH", "VIETQR"]),
  amountTendered: z.number().optional()
});

router.post("/orders", authenticate, requireRole("STAFF", "ADMIN"), validateBody(createPosOrderSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const body = req.body;
    let changeAmount = 0;

    const result = await OrderService.createOrder({
      items: body.items,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      customerEmail: body.customerEmail,
      shippingAddress: "Nhận trực tiếp tại showroom PCForge",
      city: "Đà Nẵng",
      paymentMethod: body.paymentMethod,
      channel: "POS",
      staffId: req.user!.userId
    });

    if (body.paymentMethod === "CASH" && body.amountTendered) {
      if (body.amountTendered < result.order.totalAmount) {
        res.status(400).json({
          success: false,
          message: `Số tiền khách đưa (${body.amountTendered}) không đủ thanh toán tổng hóa đơn (${result.order.totalAmount}).`
        });
        return;
      }
      changeAmount = body.amountTendered - result.order.totalAmount;
    }

    const invoice = await prisma.invoice.findUnique({
      where: { orderId: result.order.id }
    });

    res.status(201).json({
      success: true,
      message: "Tạo đơn hàng POS thành công!",
      data: {
        order: result.order,
        qrData: result.qrData,
        invoice,
        amountTendered: body.amountTendered || result.order.totalAmount,
        changeAmount
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/summary", authenticate, requireRole("STAFF", "ADMIN"), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const orders = await prisma.order.findMany({
      where: {
        channel: "POS",
        createdAt: { gte: startOfDay },
        paymentStatus: "PAID"
      },
      include: {
        payments: { orderBy: { createdAt: "desc" }, take: 1, select: { paymentMethod: true } }
      }
    });

    const totalSales = orders.reduce((s, o) => s + o.totalAmount, 0);
    const cashTotal = orders.filter(o => o.payments[0]?.paymentMethod === "CASH").reduce((s, o) => s + o.totalAmount, 0);
    const qrTotal = orders.filter(o => o.payments[0]?.paymentMethod === "VIETQR").reduce((s, o) => s + o.totalAmount, 0);

    res.json({
      success: true,
      data: {
        orderCount: orders.length,
        totalSales,
        cashTotal,
        qrTotal
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
