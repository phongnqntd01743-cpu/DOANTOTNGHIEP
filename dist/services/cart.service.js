"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartService = void 0;
const prisma_1 = require("../config/prisma");
class CartService {
    static async validateAndCalculateCart(items) {
        if (!Array.isArray(items) || items.length === 0) {
            return {
                items: [],
                subtotal: 0,
                shippingFee: 0,
                total: 0,
                hasIssues: false,
                issues: []
            };
        }
        const productIds = items.map(i => i.id);
        const products = await prisma_1.prisma.product.findMany({
            where: {
                id: { in: productIds },
                isActive: true
            },
            include: {
                category: { select: { name: true } }
            }
        });
        const productMap = new Map(products.map(p => [p.id, p]));
        const validatedItems = [];
        const issues = [];
        let subtotal = 0;
        for (const input of items) {
            const product = productMap.get(input.id);
            if (!product) {
                issues.push(`Sản phẩm mã #${input.id} không còn tồn tại hoặc đã ngừng kinh doanh.`);
                continue;
            }
            const requestedQty = Math.max(1, Math.floor(input.quantity));
            let finalQty = requestedQty;
            if (product.stock <= 0) {
                issues.push(`Sản phẩm "${product.name}" hiện đã hết hàng.`);
                continue;
            }
            else if (requestedQty > product.stock) {
                finalQty = product.stock;
                issues.push(`Sản phẩm "${product.name}" chỉ còn ${product.stock} trong kho. Đã tự động điều chỉnh số lượng.`);
            }
            const lineTotal = product.price * finalQty;
            subtotal += lineTotal;
            validatedItems.push({
                id: product.id,
                name: product.name,
                brand: product.brand,
                category: product.category.name,
                image: product.image,
                price: product.price,
                stock: product.stock,
                quantity: finalQty,
                lineTotal
            });
        }
        const shippingFee = subtotal >= 1000000 || subtotal === 0 ? 0 : 30000;
        const total = subtotal + shippingFee;
        return {
            items: validatedItems,
            subtotal,
            shippingFee,
            total,
            hasIssues: issues.length > 0,
            issues
        };
    }
    static async getCustomerCart(customerId) {
        const rows = await prisma_1.prisma.cartItem.findMany({
            where: { customerId },
            include: {
                product: {
                    include: { category: { select: { name: true } } }
                }
            },
            orderBy: { updatedAt: "desc" }
        });
        return rows.map(r => ({
            id: r.productId,
            quantity: r.quantity,
            name: r.product.name,
            price: r.product.price,
            stock: r.product.stock,
            image: r.product.image,
            category: r.product.category.name
        }));
    }
    static async syncCustomerCart(customerId, items) {
        await prisma_1.prisma.$transaction(async (tx) => {
            await tx.cartItem.deleteMany({ where: { customerId } });
            for (const item of items) {
                if (item.quantity > 0) {
                    await tx.cartItem.upsert({
                        where: { customerId_productId: { customerId, productId: item.id } },
                        update: { quantity: Math.floor(item.quantity) },
                        create: { customerId, productId: item.id, quantity: Math.floor(item.quantity) }
                    });
                }
            }
        });
        return this.getCustomerCart(customerId);
    }
}
exports.CartService = CartService;
