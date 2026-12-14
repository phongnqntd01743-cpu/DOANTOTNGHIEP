import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { OrderService } from "../services/order.service";
import { prisma } from "../config/prisma";
import { validateBody } from "../middleware/errorHandler";
import { optionalAuth, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

const verifyPaymentSchema = z.object({
  orderCode: z.string().min(1, "Mã đơn hàng không được để trống"),
  transactionRef: z.string().optional()
});

router.post("/verify", optionalAuth, validateBody(verifyPaymentSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { orderCode, transactionRef } = req.body;
    const actor = req.user
      ? req.user.userType === "STAFF"
        ? { actorType: "STAFF" as const, staffId: req.user.userId }
        : { actorType: "CUSTOMER" as const, customerId: req.user.userId }
      : { actorType: "SYSTEM" as const };

    const result = await OrderService.verifyPayment(orderCode, transactionRef, actor);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/status/:orderCode", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await prisma.order.findUnique({
      where: { orderCode: String(req.params.orderCode) },
      select: {
        orderCode: true,
        orderStatus: true,
        paymentStatus: true,
        totalAmount: true,
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { paymentMethod: true, status: true }
        },
        invoice: {
          select: { id: true, invoiceNumber: true, pdfPath: true }
        }
      }
    });

    if (!order) {
      res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
      return;
    }

    res.json({
      success: true,
      data: {
        orderCode: order.orderCode,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.payments[0]?.paymentMethod || null,
        totalAmount: order.totalAmount,
        invoice: order.invoice
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
