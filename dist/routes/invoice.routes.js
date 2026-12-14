"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../config/prisma");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get("/:idOrNumber", auth_1.authenticate, async (req, res, next) => {
    try {
        const param = String(req.params.idOrNumber);
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: {
                OR: [{ id: param }, { invoiceNumber: param }]
            },
            include: {
                order: {
                    include: {
                        items: true,
                        payments: { orderBy: { createdAt: "desc" }, take: 1 }
                    }
                }
            }
        });
        if (!invoice) {
            res.status(404).json({ success: false, message: "Không tìm thấy hóa đơn." });
            return;
        }
        if (req.user.role === "CUSTOMER" && invoice.order?.customerId !== req.user.userId) {
            res.status(403).json({ success: false, message: "Bạn không có quyền xem hóa đơn này." });
            return;
        }
        res.json({
            success: true,
            data: {
                ...invoice,
                customerName: invoice.buyerName,
                customerAddress: invoice.buyerAddress,
                customerEmail: invoice.order?.customerEmail || "",
                customerPhone: invoice.order?.customerPhone || "",
                subtotal: invoice.order?.subtotal ?? invoice.totalAmount,
                discountAmount: invoice.order?.discountAmount ?? 0,
                paymentMethod: invoice.order?.payments?.[0]?.paymentMethod || "COD",
                items: (invoice.order?.items || []).map(i => ({
                    id: i.id,
                    itemName: i.productName,
                    unitPrice: i.unitPrice,
                    quantity: i.quantity,
                    lineTotal: i.unitPrice * i.quantity
                }))
            }
        });
    }
    catch (error) {
        next(error);
    }
});
router.get("/:idOrNumber/pdf", auth_1.authenticate, async (req, res, next) => {
    try {
        const param = String(req.params.idOrNumber);
        const invoice = await prisma_1.prisma.invoice.findFirst({
            where: {
                OR: [{ id: param }, { invoiceNumber: param }]
            },
            include: {
                order: { select: { customerId: true } }
            }
        });
        if (!invoice || !invoice.pdfPath) {
            res.status(404).json({ success: false, message: "Tệp hóa đơn PDF không tồn tại." });
            return;
        }
        if (req.user.role === "CUSTOMER" && invoice.order?.customerId !== req.user.userId) {
            res.status(403).json({ success: false, message: "Bạn không có quyền tải hóa đơn này." });
            return;
        }
        const fullPath = path_1.default.join(process.cwd(), "public", invoice.pdfPath);
        if (!fs_1.default.existsSync(fullPath)) {
            res.status(404).json({ success: false, message: "Tệp PDF không tồn tại trên hệ thống lưu trữ." });
            return;
        }
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="${invoice.invoiceNumber}.pdf"`);
        fs_1.default.createReadStream(fullPath).pipe(res);
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
