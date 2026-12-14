"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
const prisma_1 = require("../config/prisma");
function formatProduct(p) {
    const reviews = p.reviews || [];
    const reviewsCount = reviews.length;
    const rating = reviewsCount > 0
        ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviewsCount).toFixed(1))
        : 5.0;
    return {
        id: p.id,
        categoryId: p.categoryId,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        price: p.price,
        oldPrice: p.oldPrice,
        stock: p.stock,
        image: p.image,
        description: p.description,
        isNew: p.isNew,
        isHot: p.isHot,
        isSale: Boolean(p.oldPrice && p.oldPrice > p.price),
        isActive: p.isActive,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        // Flattened ProductSpec fields for frontend compatibility (PC Builder, 3D Viewer)
        socket: p.spec?.socket ?? null,
        ramType: p.spec?.ramType ?? null,
        formFactor: p.spec?.formFactor ?? null,
        storageType: p.spec?.storageType ?? null,
        powerConsumption: p.spec?.powerConsumption ?? 0,
        wattage: p.spec?.wattage ?? null,
        recommendedPSU: p.spec?.recommendedPSU ?? null,
        gpuLength: p.spec?.gpuLength ?? null,
        gpuSupport: p.spec?.gpuSupport ?? null,
        spec: p.spec || null,
        // Derived review summary
        rating,
        reviewsCount,
        category: p.category?.name,
        categorySlug: p.category?.slug,
        categoryIcon: p.category?.iconUrl
    };
}
class ProductService {
    static async getProducts(filters) {
        const where = { isActive: true };
        if (filters.q) {
            where.OR = [
                { name: { contains: filters.q } },
                { brand: { contains: filters.q } },
                { description: { contains: filters.q } }
            ];
        }
        if (filters.category && filters.category !== "all") {
            where.category = {
                name: { equals: filters.category }
            };
        }
        if (filters.brand && filters.brand !== "all") {
            where.brand = { equals: filters.brand };
        }
        if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
            where.price = {};
            if (filters.minPrice !== undefined)
                where.price.gte = filters.minPrice;
            if (filters.maxPrice !== undefined)
                where.price.lte = filters.maxPrice;
        }
        if (filters.filter === "new")
            where.isNew = true;
        if (filters.filter === "hot")
            where.isHot = true;
        if (filters.filter === "sale")
            where.oldPrice = { not: null };
        let orderBy = { id: "asc" };
        switch (filters.sort) {
            case "priceAsc":
                orderBy = { price: "asc" };
                break;
            case "priceDesc":
                orderBy = { price: "desc" };
                break;
            case "new":
                orderBy = { isNew: "desc" };
                break;
            default:
                orderBy = { id: "asc" };
        }
        const [products, total] = await Promise.all([
            prisma_1.prisma.product.findMany({
                where,
                orderBy,
                take: filters.limit,
                skip: filters.offset,
                include: {
                    category: { select: { name: true, slug: true, iconUrl: true } },
                    spec: true,
                    reviews: { select: { rating: true } }
                }
            }),
            prisma_1.prisma.product.count({ where })
        ]);
        let formatted = products.map(formatProduct);
        if (filters.filter === "sale") {
            formatted = formatted.filter(p => p.isSale);
        }
        if (filters.sort === "rating") {
            formatted.sort((a, b) => b.rating - a.rating);
        }
        return { products: formatted, total: filters.filter === "sale" ? formatted.length : total };
    }
    static async getProductById(id) {
        const product = await prisma_1.prisma.product.findUnique({
            where: { id },
            include: {
                category: { select: { name: true, slug: true, iconUrl: true } },
                spec: true,
                reviews: {
                    include: {
                        customer: { select: { id: true, fullName: true, avatarUrl: true } }
                    },
                    orderBy: { createdAt: "desc" }
                }
            }
        });
        if (!product || !product.isActive) {
            return null;
        }
        return {
            ...formatProduct(product),
            reviews: product.reviews
        };
    }
    static async getCategories() {
        const categories = await prisma_1.prisma.category.findMany({
            include: {
                _count: {
                    select: { products: { where: { isActive: true } } }
                }
            },
            orderBy: { name: "asc" }
        });
        return categories.map(c => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            iconUrl: c.iconUrl,
            description: c.description,
            productCount: c._count.products
        }));
    }
    static async getBrands() {
        const brands = await prisma_1.prisma.product.findMany({
            where: { isActive: true },
            select: { brand: true },
            distinct: ["brand"]
        });
        return brands.map(b => b.brand).sort();
    }
}
exports.ProductService = ProductService;
