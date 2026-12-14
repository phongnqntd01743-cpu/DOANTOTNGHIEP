import { Router, Response, NextFunction } from "express";
import { z } from "zod";
import { OrderService } from "../services/order.service";
import { authenticate, optionalAuth, requireRole, isCustomer, isStaff, AuthenticatedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/errorHandler";

const router = Router();

const createOrderSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      quantity: z.number().int().positive()
    })
  ).min(1, "Giỏ hàng phải có ít nhất 1 sản phẩm"),
  customerName: z.string().min(2, "Họ và tên cần ít nhất 2 ký tự"),
  customerPhone: z.string().min(9, "Số điện thoại không hợp lệ"),
  customerEmail: z.string().email("Địa chỉ email không hợp lệ"),
  shippingAddress: z.string().min(5, "Địa chỉ nhận hàng cần ít nhất 5 ký tự"),
  city: z.string().optional(),
  orderNotes: z.string().optional(),
  paymentMethod: z.enum(["COD", "VIETQR", "CASH", "EWALLET"])
});

const updateStatusSchema = z.object({
  status: z.string().min(1),
  reason: z.string().optional()
});

router.post("/", optionalAuth, validateBody(createOrderSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const customerId = isCustomer(req.user) ? req.user!.userId : undefined;
    const staffId = isStaff(req.user) ? req.user!.userId : undefined;

    const result = await OrderService.createOrder({
      ...req.body,
      customerId,
      staffId,
      channel: "ONLINE"
    });

    res.status(201).json({
      success: true,
      message: "Đặt hàng thành công!",
      data: {
        order: result.order,
        qrData: result.qrData
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/", authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const filterCustomerId = user.role === "CUSTOMER" ? user.userId : undefined;

    const result = await OrderService.getOrders({
      customerId: filterCustomerId,
      channel: req.query.channel as string,
      orderStatus: req.query.orderStatus as string,
      paymentStatus: req.query.paymentStatus as string,
      search: req.query.search as string,
      limit: req.query.limit ? Number(req.query.limit) : 50,
      offset: req.query.offset ? Number(req.query.offset) : 0
    });

    res.json({ success: true, data: result.orders, total: result.total });
  } catch (error) {
    next(error);
  }
});

router.get("/:idOrCode", optionalAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const order = await OrderService.getOrderById(String(req.params.idOrCode));
    if (!order) {
      res.status(404).json({ success: false, message: "Không tìm thấy thông tin đơn hàng." });
      return;
    }

    if (req.user && req.user.role === "CUSTOMER" && order.customerId && order.customerId !== req.user.userId) {
      res.status(403).json({ success: false, message: "Bạn không có quyền truy cập đơn hàng này." });
      return;
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", authenticate, requireRole("ADMIN", "STAFF"), validateBody(updateStatusSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const updated = await OrderService.updateOrderStatus(
      String(req.params.id),
      req.body.status,
      { actorType: "STAFF", staffId: req.user!.userId },
      req.body.reason
    );
    res.json({ success: true, message: "Cập nhật trạng thái đơn hàng thành công!", data: updated });
  } catch (error) {
    next(error);
  }
});

router.post("/:id/cancel", authenticate, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const order = await OrderService.getOrderById(String(req.params.id));
    if (!order) {
      res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
      return;
    }

    if (req.user!.role === "CUSTOMER" && order.customerId !== req.user!.userId) {
      res.status(403).json({ success: false, message: "Bạn không có quyền hủy đơn hàng này." });
      return;
    }

    if (!["PENDING_CONFIRMATION", "CONFIRMED"].includes(order.orderStatus)) {
      res.status(400).json({
        success: false,
        message: `Đơn hàng đang ở trạng thái "${order.orderStatus}", không thể tự hủy. Vui lòng liên hệ hỗ trợ!`
      });
      return;
    }

    const actor = isStaff(req.user)
      ? { actorType: "STAFF" as const, staffId: req.user!.userId }
      : { actorType: "CUSTOMER" as const, customerId: req.user!.userId };

    const updated = await OrderService.updateOrderStatus(
      order.id,
      "CANCELLED",
      actor,
      "Khách hàng yêu cầu hủy đơn hàng"
    );

    res.json({ success: true, message: "Đã hủy đơn hàng và hoàn trả linh kiện vào kho thành công.", data: updated });
  } catch (error) {
    next(error);
  }
});

export default router;
