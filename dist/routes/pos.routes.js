"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const order_service_1 = require("../services/order.service");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const prisma_1 = require("../config/prisma");
const router = (0, express_1.Router)();
const createPosOrderSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        id: zod_1.z.number().int().positive(),
        quantity: zod_1.z.number().int().positive()
    })).min(1, "Vui lòng chọn ít nhất 1 linh kiện vào hóa đơn"),
    customerName: zod_1.z.string().default("Khách mua tại quầy"),
    customerPhone: zod_1.z.string().default("Tại quầy"),
    customerEmail: zod_1.z.string().default("pos@pcforge.local"),
    paymentMethod: zod_1.z.enum(["CASH", "VIETQR"]),
    amountTendered: zod_1.z.number().optional()
});
router.post("/orders", auth_1.authenticate, (0, auth_1.requireRole)("STAFF", "ADMIN"), (0, errorHandler_1.validateBody)(createPosOrderSchema), async (req, res, next) => {
    try {
        const body = req.body;
        let changeAmount = 0;
        const result = await order_service_1.OrderService.createOrder({
            items: body.items,
            customerName: body.customerName,
            customerPhone: body.customerPhone,
            customerEmail: body.customerEmail,
            shippingAddress: "Nhận trực tiếp tại showroom PCForge",
            city: "Đà Nẵng",
            paymentMethod: body.paymentMethod,
            channel: "POS",
            staffId: req.user.userId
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
        const invoice = await prisma_1.prisma.invoice.findUnique({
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
    }
    catch (error) {
        next(error);
    }
});
router.get("/summary", auth_1.authenticate, (0, auth_1.requireRole)("STAFF", "ADMIN"), async (req, res, next) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const orders = await prisma_1.prisma.order.findMany({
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
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
