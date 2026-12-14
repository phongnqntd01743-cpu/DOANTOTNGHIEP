"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const cart_service_1 = require("../services/cart.service");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const validateCartSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        id: zod_1.z.number().int().positive(),
        quantity: zod_1.z.number().int().positive()
    }))
});
router.post("/validate", (0, errorHandler_1.validateBody)(validateCartSchema), async (req, res, next) => {
    try {
        const result = await cart_service_1.CartService.validateAndCalculateCart(req.body.items);
        res.json({ success: true, data: result });
    }
    catch (error) {
        next(error);
    }
});
router.get("/", auth_1.authenticate, (0, auth_1.requireRole)("CUSTOMER"), async (req, res, next) => {
    try {
        const items = await cart_service_1.CartService.getCustomerCart(req.user.userId);
        res.json({ success: true, data: items });
    }
    catch (error) {
        next(error);
    }
});
router.put("/", auth_1.authenticate, (0, auth_1.requireRole)("CUSTOMER"), (0, errorHandler_1.validateBody)(validateCartSchema), async (req, res, next) => {
    try {
        const items = await cart_service_1.CartService.syncCustomerCart(req.user.userId, req.body.items);
        res.json({ success: true, data: items });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
