import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { CartService } from "../services/cart.service";
import { validateBody } from "../middleware/errorHandler";
import { authenticate, requireRole, AuthenticatedRequest } from "../middleware/auth";

const router = Router();

const validateCartSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      quantity: z.number().int().positive()
    })
  )
});

router.post("/validate", validateBody(validateCartSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await CartService.validateAndCalculateCart(req.body.items);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.get("/", authenticate, requireRole("CUSTOMER"), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const items = await CartService.getCustomerCart(req.user!.userId);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
});

router.put("/", authenticate, requireRole("CUSTOMER"), validateBody(validateCartSchema), async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const items = await CartService.syncCustomerCart(req.user!.userId, req.body.items);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
});

export default router;
