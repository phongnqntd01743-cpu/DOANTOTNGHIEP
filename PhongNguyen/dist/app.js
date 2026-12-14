"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const path_1 = __importDefault(require("path"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const product_routes_1 = __importDefault(require("./routes/product.routes"));
const cart_routes_1 = __importDefault(require("./routes/cart.routes"));
const order_routes_1 = __importDefault(require("./routes/order.routes"));
const payment_routes_1 = __importDefault(require("./routes/payment.routes"));
const invoice_routes_1 = __importDefault(require("./routes/invoice.routes"));
const pos_routes_1 = __importDefault(require("./routes/pos.routes"));
const admin_routes_1 = __importDefault(require("./routes/admin.routes"));
const errorHandler_1 = require("./middleware/errorHandler");
exports.app = (0, express_1.default)();
// Global Middlewares
exports.app.use((0, cors_1.default)({
    origin: true,
    credentials: true
}));
exports.app.use((0, cookie_parser_1.default)());
exports.app.use(express_1.default.json());
exports.app.use(express_1.default.urlencoded({ extended: true }));
// Serve Invoices & Public Assets
exports.app.use(express_1.default.static(path_1.default.join(process.cwd(), "public")));
// Serve Existing Frontend Root (HTML, CSS, JS, Assets) natively
exports.app.use(express_1.default.static(process.cwd()));
// API Route Mounts
exports.app.use("/api/auth", auth_routes_1.default);
exports.app.use("/api", product_routes_1.default);
exports.app.use("/api/cart", cart_routes_1.default);
exports.app.use("/api/orders", order_routes_1.default);
exports.app.use("/api/payments", payment_routes_1.default);
exports.app.use("/api/invoices", invoice_routes_1.default);
exports.app.use("/api/pos", pos_routes_1.default);
exports.app.use("/api/admin", admin_routes_1.default);
// API Health Check
exports.app.get("/api/health", (req, res) => {
    res.json({
        status: "online",
        system: "PCForge Hybrid Commerce & POS Engine",
        version: "2.0.0",
        timestamp: new Date().toISOString()
    });
});
// Centralized Error Handler
exports.app.use(errorHandler_1.errorHandler);
