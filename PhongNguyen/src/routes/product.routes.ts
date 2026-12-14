import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { ProductService } from "../services/product.service";
import { InventoryService } from "../services/inventory.service";
import { authenticate, requireRole, AuthenticatedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/errorHandler";
import { prisma } from "../config/prisma";

const router = Router();

router.get("/products", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      q: req.query.q as string | undefined,
      category: req.query.category as string | undefined,
      brand: req.query.brand as string | undefined,
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      filter: req.query.filter as any,
      sort: req.query.sort as any,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      offset: req.query.offset ? Number(req.query.offset) : undefined
    };

    const result = await ProductService.getProducts(filters);
    res.json({ success: true, data: result.products, total: result.total });
  } catch (error) {
    next(error);
  }
});

router.get("/products/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ success: false, message: "Mã sản phẩm không hợp lệ." });
      return;
    }
    const product = await ProductService.getProductById(id);
    if (!product) {
      res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm." });
      return;
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
});

router.get("/categories", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await ProductService.getCategories();
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
});

router.get("/brands", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brands = await ProductService.getBrands();
    res.json({ success: true, data: brands });
  } catch (error) {
    next(error);
  }
});

const createProductSchema = z.object({
  name: z.string().min(2),
  categoryName: z.string().min(1),
  brand: z.string().min(1),
  price: z.number().int().nonnegative(),
  oldPrice: z.number().int().optional().nullable(),
  stock: z.number().int().nonnegative(),
  image: z.string(),
  description: z.string(),
  socket: z.string().optional(),
  ramType: z.string().optional(),
  powerConsumption: z.number().int().optional(),
  recommendedPSU: z.number().int().optional(),
  gpuLength: z.number().int().optional(),
  gpuSupport: z.number().int().optional(),
  formFactor: z.string().optional(),
  wattage: z.number().int().optional(),
  storageType: z.string().optional()
});

router.post("/products", authenticate, requireRole("ADMIN"), validateBody(createProductSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const body = req.body;
    const slugCat = body.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    let category = await prisma.category.findFirst({
      where: { OR: [{ slug: slugCat }, { name: body.categoryName }] }
    });

    if (!category) {
      category = await prisma.category.create({
        data: { name: body.categoryName, slug: slugCat }
      });
    }

    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: body.name,
          slug,
          categoryId: category!.id,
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
            createdByStaffId: req.user!.userId,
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
  } catch (error) {
    next(error);
  }
});

router.put("/products/:id", authenticate, requireRole("ADMIN"), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const {
      socket, ramType, formFactor, storageType, powerConsumption, wattage, recommendedPSU, gpuLength, gpuSupport,
      stock,
      ...productFields
    } = req.body;

    const specData: any = {};
    if (socket !== undefined) specData.socket = socket;
    if (ramType !== undefined) specData.ramType = ramType;
    if (formFactor !== undefined) specData.formFactor = formFactor;
    if (storageType !== undefined) specData.storageType = storageType;
    if (powerConsumption !== undefined) specData.powerConsumption = powerConsumption;
    if (wattage !== undefined) specData.wattage = wattage;
    if (recommendedPSU !== undefined) specData.recommendedPSU = recommendedPSU;
    if (gpuLength !== undefined) specData.gpuLength = gpuLength;
    if (gpuSupport !== undefined) specData.gpuSupport = gpuSupport;

    const updated = await prisma.product.update({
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
      await InventoryService.adjustStock({
        productId: id,
        newStock: stock,
        reason: "Cập nhật tồn kho từ trang quản trị sản phẩm",
        staffId: req.user!.userId
      });
    }

    res.json({ success: true, message: "Cập nhật sản phẩm thành công!", data: updated });
  } catch (error) {
    next(error);
  }
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional()
});

router.post("/products/:id/reviews", authenticate, requireRole("CUSTOMER"), validateBody(reviewSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const productId = Number(req.params.id);
    const review = await prisma.productReview.upsert({
      where: { productId_customerId: { productId, customerId: req.user!.userId } },
      update: { rating: req.body.rating, comment: req.body.comment ?? null },
      create: { productId, customerId: req.user!.userId, rating: req.body.rating, comment: req.body.comment ?? null }
    });
    res.status(201).json({ success: true, message: "Cảm ơn bạn đã đánh giá sản phẩm!", data: review });
  } catch (error) {
    next(error);
  }
});

export default router;
