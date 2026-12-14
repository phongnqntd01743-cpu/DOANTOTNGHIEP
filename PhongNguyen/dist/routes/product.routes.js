"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const product_service_1 = require("../services/product.service");
const inventory_service_1 = require("../services/inventory.service");
const auth_1 = require("../middleware/auth");
const errorHandler_1 = require("../middleware/errorHandler");
const prisma_1 = require("../config/prisma");
const router = (0, express_1.Router)();
router.get("/products", async (req, res, next) => {
    try {
        const filters = {
            q: req.query.q,
            category: req.query.category,
            brand: req.query.brand,
            minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
            maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
            filter: req.query.filter,
            sort: req.query.sort,
            limit: req.query.limit ? Number(req.query.limit) : undefined,
            offset: req.query.offset ? Number(req.query.offset) : undefined
        };
        const result = await product_service_1.ProductService.getProducts(filters);
        res.json({ success: true, data: result.products, total: result.total });
    }
    catch (error) {
        next(error);
    }
});
router.get("/products/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            res.status(400).json({ success: false, message: "Mã sản phẩm không hợp lệ." });
            return;
        }
        const product = await product_service_1.ProductService.getProductById(id);
        if (!product) {
            res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm." });
            return;
        }
        res.json({ success: true, data: product });
    }
    catch (error) {
        next(error);
    }
});
router.get("/categories", async (req, res, next) => {
    try {
        const categories = await product_service_1.ProductService.getCategories();
        res.json({ success: true, data: categories });
    }
    catch (error) {
        next(error);
    }
});
router.get("/brands", async (req, res, next) => {
    try {
        const brands = await product_service_1.ProductService.getBrands();
        res.json({ success: true, data: brands });
    }
    catch (error) {
        next(error);
    }
});
const createProductSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    categoryName: zod_1.z.string().min(1),
    brand: zod_1.z.string().min(1),
    price: zod_1.z.number().int().nonnegative(),
    oldPrice: zod_1.z.number().int().optional().nullable(),
    stock: zod_1.z.number().int().nonnegative(),
    image: zod_1.z.string(),
    description: zod_1.z.string(),
    socket: zod_1.z.string().optional(),
    ramType: zod_1.z.string().optional(),
    powerConsumption: zod_1.z.number().int().optional(),
    recommendedPSU: zod_1.z.number().int().optional(),
    gpuLength: zod_1.z.number().int().optional(),
    gpuSupport: zod_1.z.number().int().optional(),
    formFactor: zod_1.z.string().optional(),
    wattage: zod_1.z.number().int().optional(),
    storageType: zod_1.z.string().optional()
});
router.post("/products", auth_1.authenticate, (0, auth_1.requireRole)("ADMIN"), (0, errorHandler_1.validateBody)(createProductSchema), async (req, res, next) => {
    try {
        const body = req.body;
        const slugCat = body.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        let category = await prisma_1.prisma.category.findFirst({
            where: { OR: [{ slug: slugCat }, { name: body.categoryName }] }
        });
        if (!category) {
            category = await prisma_1.prisma.category.create({
                data: { name: body.categoryName, slug: slugCat }
            });
        }
        const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();
        const product = await prisma_1.prisma.$transaction(async (tx) => {
            const created = await tx.product.create({
                data: {
                    name: body.name,
                    slug,
                    categoryId: category.id,
                    brand: body.brand,
                    price: Math.round(body.price),
                    oldPrice: body.oldPrice ? Math.round(body.oldPrice) : null,
                    stock: 0,
                    image: body.image,
                    description: body.description,
                    spec: {
                        create: {
                            socket: body.socket ?? null,
                            ramType: body.ramType ?? null,
                            formFactor: body.formFactor ?? null,
                            storageType: body.storageType ?? null,
                            powerConsumption: body.powerConsumption ?? 0,
                            wattage: body.wattage ?? null,
                            recommendedPSU: body.recommendedPSU ?? null,
                            gpuLength: body.gpuLength ?? null,
                            gpuSupport: body.gpuSupport ?? null
                        }
                    }
                }
            });
            if (body.stock > 0) {
                await tx.inventoryTransaction.create({
                    data: {
                        productId: created.id,
                        createdByStaffId: req.user.userId,
                        type: "IMPORT",
                        quantityChange: body.stock,
                        stockAfter: body.stock,
                        reason: "Nhập kho khi tạo sản phẩm mới"
                    }
                });
            }
            return tx.product.findUnique({ where: { id: created.id }, include: { spec: true } });
        });
        res.status(201).json({ success: true, message: "Thêm sản phẩm thành công!", data: product });
    }
    catch (error) {
        next(error);
    }
});
router.put("/products/:id", auth_1.authenticate, (0, auth_1.requireRole)("ADMIN"), async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const { socket, ramType, formFactor, storageType, powerConsumption, wattage, recommendedPSU, gpuLength, gpuSupport, stock, ...productFields } = req.body;
        const specData = {};
        if (socket !== undefined)
            specData.socket = socket;
        if (ramType !== undefined)
            specData.ramType = ramType;
        if (formFactor !== undefined)
            specData.formFactor = formFactor;
        if (storageType !== undefined)
            specData.storageType = storageType;
        if (powerConsumption !== undefined)
            specData.powerConsumption = powerConsumption;
        if (wattage !== undefined)
            specData.wattage = wattage;
        if (recommendedPSU !== undefined)
            specData.recommendedPSU = recommendedPSU;
        if (gpuLength !== undefined)
            specData.gpuLength = gpuLength;
        if (gpuSupport !== undefined)
            specData.gpuSupport = gpuSupport;
        const updated = await prisma_1.prisma.product.update({
            where: { id },
            data: {
                ...productFields,
                ...(Object.keys(specData).length > 0
                    ? { spec: { upsert: { create: specData, update: specData } } }
                    : {})
            },
            include: { spec: true }
        });
        if (typeof stock === "number" && stock >= 0 && stock !== updated.stock) {
            await inventory_service_1.InventoryService.adjustStock({
                productId: id,
                newStock: stock,
                reason: "Cập nhật tồn kho từ trang quản trị sản phẩm",
                staffId: req.user.userId
            });
        }
        res.json({ success: true, message: "Cập nhật sản phẩm thành công!", data: updated });
    }
    catch (error) {
        next(error);
    }
});
const reviewSchema = zod_1.z.object({
    rating: zod_1.z.number().int().min(1).max(5),
    comment: zod_1.z.string().optional()
});
router.post("/products/:id/reviews", auth_1.authenticate, (0, auth_1.requireRole)("CUSTOMER"), (0, errorHandler_1.validateBody)(reviewSchema), async (req, res, next) => {
    try {
        const productId = Number(req.params.id);
        const review = await prisma_1.prisma.productReview.upsert({
            where: { productId_customerId: { productId, customerId: req.user.userId } },
            update: { rating: req.body.rating, comment: req.body.comment ?? null },
            create: { productId, customerId: req.user.userId, rating: req.body.rating, comment: req.body.comment ?? null }
        });
        res.status(201).json({ success: true, message: "Cảm ơn bạn đã đánh giá sản phẩm!", data: review });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
