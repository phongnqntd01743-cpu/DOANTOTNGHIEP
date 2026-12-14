"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const order_service_1 = require("../services/order.service");
const prisma_1 = require("../config/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const verifyPaymentSchema = zod_1.z.object({
    orderCode: zod_1.z.string().min(1, "Mã đơn hàng không được để trống"),
    transactionRef: zod_1.z.string().optional()
});
router.post("/verify", auth_1.optionalAuth, (0, errorHandler_1.validateBody)(verifyPaymentSchema), async (req, res, next) => {
    try {
        const { orderCode, transactionRef } = req.body;
        const actor = req.user
            ? req.user.userType === "STAFF"
                ? { actorType: "STAFF", staffId: req.user.userId }
                : { actorType: "CUSTOMER", customerId: req.user.userId }
            : { actorType: "SYSTEM" };
        const result = await order_service_1.OrderService.verifyPayment(orderCode, transactionRef, actor);
        res.json(result);
    }
    catch (error) {
        next(error);
    }
});
router.get("/status/:orderCode", async (req, res, next) => {
    try {
        const order = await prisma_1.prisma.order.findUnique({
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
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
