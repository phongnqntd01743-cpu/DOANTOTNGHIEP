import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";

import authRoutes from "./routes/auth.routes";
import productRoutes from "./routes/product.routes";
import cartRoutes from "./routes/cart.routes";
import orderRoutes from "./routes/order.routes";
import paymentRoutes from "./routes/payment.routes";
import invoiceRoutes from "./routes/invoice.routes";
import posRoutes from "./routes/pos.routes";
import adminRoutes from "./routes/admin.routes";
import { errorHandler } from "./middleware/errorHandler";

export const app = express();

// Global Middlewares
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Invoices & Public Assets
app.use(express.static(path.join(process.cwd(), "public")));

// Serve Existing Frontend Root (HTML, CSS, JS, Assets) natively
app.use(express.static(process.cwd()));

// API Route Mounts
app.use("/api/auth", authRoutes);
app.use("/api", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/pos", posRoutes);
app.use("/api/admin", adminRoutes);

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    system: "PCForge Hybrid Commerce & POS Engine",
    version: "2.0.0",
    timestamp: new Date().toISOString()
  });
});

// Centralized Error Handler
app.use(errorHandler);

