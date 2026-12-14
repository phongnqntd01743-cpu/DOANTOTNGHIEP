"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const order_service_1 = require("../services/order.service");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
const createOrderSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        id: zod_1.z.number().int().positive(),
        quantity: zod_1.z.number().int().positive()
    })).min(1, "Giỏ hàng phải có ít nhất 1 sản phẩm"),
    customerName: zod_1.z.string().min(2, "Họ và tên cần ít nhất 2 ký tự"),
    customerPhone: zod_1.z.string().min(9, "Số điện thoại không hợp lệ"),
    customerEmail: zod_1.z.string().email("Địa chỉ email không hợp lệ"),
    shippingAddress: zod_1.z.string().min(5, "Địa chỉ nhận hàng cần ít nhất 5 ký tự"),
    city: zod_1.z.string().optional(),
    orderNotes: zod_1.z.string().optional(),
    paymentMethod: zod_1.z.enum(["COD", "VIETQR", "CASH", "EWALLET"])
});
const updateStatusSchema = zod_1.z.object({
    status: zod_1.z.string().min(1),
    reason: zod_1.z.string().optional()
});
router.post("/", auth_1.optionalAuth, (0, errorHandler_1.validateBody)(createOrderSchema), async (req, res, next) => {
    try {
        const customerId = (0, auth_1.isCustomer)(req.user) ? req.user.userId : undefined;
        const staffId = (0, auth_1.isStaff)(req.user) ? req.user.userId : undefined;
        const result = await order_service_1.OrderService.createOrder({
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
    }
    catch (error) {
        next(error);
    }
});
router.get("/", auth_1.authenticate, async (req, res, next) => {
    try {
        const user = req.user;
        const filterCustomerId = user.role === "CUSTOMER" ? user.userId : undefined;
        const result = await order_service_1.OrderService.getOrders({
            customerId: filterCustomerId,
            channel: req.query.channel,
            orderStatus: req.query.orderStatus,
            paymentStatus: req.query.paymentStatus,
            search: req.query.search,
            limit: req.query.limit ? Number(req.query.limit) : 50,
            offset: req.query.offset ? Number(req.query.offset) : 0
        });
        res.json({ success: true, data: result.orders, total: result.total });
    }
    catch (error) {
        next(error);
    }
});
router.get("/:idOrCode", auth_1.optionalAuth, async (req, res, next) => {
    try {
        const order = await order_service_1.OrderService.getOrderById(String(req.params.idOrCode));
        if (!order) {
            res.status(404).json({ success: false, message: "Không tìm thấy thông tin đơn hàng." });
            return;
        }
        if (req.user && req.user.role === "CUSTOMER" && order.customerId && order.customerId !== req.user.userId) {
            res.status(403).json({ success: false, message: "Bạn không có quyền truy cập đơn hàng này." });
            return;
        }
        res.json({ success: true, data: order });
    }
    catch (error) {
        next(error);
    }
});
router.patch("/:id/status", auth_1.authenticate, (0, auth_1.requireRole)("ADMIN", "STAFF"), (0, errorHandler_1.validateBody)(updateStatusSchema), async (req, res, next) => {
    try {
        const updated = await order_service_1.OrderService.updateOrderStatus(String(req.params.id), req.body.status, { actorType: "STAFF", staffId: req.user.userId }, req.body.reason);
        res.json({ success: true, message: "Cập nhật trạng thái đơn hàng thành công!", data: updated });
    }
    catch (error) {
        next(error);
    }
});
router.post("/:id/cancel", auth_1.authenticate, async (req, res, next) => {
    try {
        const order = await order_service_1.OrderService.getOrderById(String(req.params.id));
        if (!order) {
            res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng." });
            return;
        }
        if (req.user.role === "CUSTOMER" && order.customerId !== req.user.userId) {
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
        const actor = (0, auth_1.isStaff)(req.user)
            ? { actorType: "STAFF", staffId: req.user.userId }
            : { actorType: "CUSTOMER", customerId: req.user.userId };
        const updated = await order_service_1.OrderService.updateOrderStatus(order.id, "CANCELLED", actor, "Khách hàng yêu cầu hủy đơn hàng");
        res.json({ success: true, message: "Đã hủy đơn hàng và hoàn trả linh kiện vào kho thành công.", data: updated });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
