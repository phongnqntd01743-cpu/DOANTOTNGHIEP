"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const prisma_1 = require("../config/prisma");
/**
 * Quản lý tồn kho theo ERD mới:
 * Bảng InventoryTransaction có 2 trigger SQLite:
 * - inv_check: kiểm tra stockAfter == Product.stock + quantityChange
 * - inv_apply: tự động UPDATE Product.stock = stockAfter
 * Vì vậy KHÔNG update Product.stock trực tiếp; chỉ cần tạo InventoryTransaction hợp lệ.
 */
class InventoryService {
    static async deductStock(items, orderId, reason, staffId, tx) {
        const db = tx || prisma_1.prisma;
        for (const item of items) {
            const product = await db.product.findUnique({
                where: { id: item.productId }
            });
            if (!product || !product.isActive) {
                throw { status: 400, message: `Sản phẩm mã #${item.productId} không tồn tại hoặc đã ngừng kinh doanh.` };
            }
            if (product.stock < item.quantity) {
                throw {
                    status: 400,
                    message: `Sản phẩm "${product.name}" không đủ số lượng trong kho (còn ${product.stock}, yêu cầu ${item.quantity}).`
                };
            }
            const quantityChange = -item.quantity;
            const stockAfter = product.stock + quantityChange;
            await db.inventoryTransaction.create({
                data: {
                    productId: item.productId,
                    orderId,
                    createdByStaffId: staffId || null,
                    type: "SALE",
                    quantityChange,
                    stockAfter,
                    reason
                }
            });
        }
    }
    static async restoreStock(items, orderId, reason, staffId, tx) {
        const db = tx || prisma_1.prisma;
        for (const item of items) {
            const product = await db.product.findUnique({
                where: { id: item.productId }
            });
            if (!product)
                continue;
            const quantityChange = item.quantity;
            const stockAfter = product.stock + quantityChange;
            await db.inventoryTransaction.create({
                data: {
                    productId: item.productId,
                    orderId,
                    createdByStaffId: staffId || null,
                    type: "RETURN",
                    quantityChange,
                    stockAfter,
                    reason
                }
            });
        }
    }
    static async adjustStock(data) {
        return prisma_1.prisma.$transaction(async (tx) => {
            const product = await tx.product.findUnique({
                where: { id: data.productId }
            });
            if (!product) {
                throw { status: 404, message: "Không tìm thấy sản phẩm." };
            }
            const diff = data.newStock - product.stock;
            if (diff === 0) {
                return product;
            }
            const type = diff > 0 && /nhập|import/i.test(data.reason) ? "IMPORT" : "ADJUST";
            await tx.inventoryTransaction.create({
                data: {
                    productId: data.productId,
                    createdByStaffId: data.staffId,
                    type,
                    quantityChange: diff,
                    stockAfter: data.newStock,
                    reason: data.reason || "Điều chỉnh tồn kho thủ công"
                }
            });
            return tx.product.findUnique({ where: { id: data.productId } });
        });
    }
    static async getTransactionHistory(productId, limit = 50) {
        const logs = await prisma_1.prisma.inventoryTransaction.findMany({
            where: productId ? { productId } : undefined,
            orderBy: { createdAt: "desc" },
            take: limit,
            include: {
                product: { select: { id: true, name: true, image: true, brand: true } },
                order: { select: { orderCode: true } },
                createdByStaff: { select: { id: true, fullName: true, role: true, employeeCode: true } }
            }
        });
        return logs.map(log => ({
            ...log,
            stockBefore: log.stockAfter - log.quantityChange,
            referenceId: log.order?.orderCode ?? null,
            createdByUser: log.createdByStaff
        }));
    }
}
exports.InventoryService = InventoryService;
