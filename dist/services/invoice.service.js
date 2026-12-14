"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceService = void 0;
const pdfkit_1 = __importDefault(require("pdfkit"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../config/prisma");
function formatInvoice(inv, order) {
    if (!inv)
        return null;
    const paymentMethod = order?.payments?.[0]?.paymentMethod || "COD";
    const items = (order?.items || []).map((i) => ({
        id: i.id,
        itemName: i.productName,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.unitPrice * i.quantity
    }));
    return {
        ...inv,
        customerName: inv.buyerName,
        customerAddress: inv.buyerAddress,
        customerEmail: order?.customerEmail || "",
        customerPhone: order?.customerPhone || "",
        subtotal: order?.subtotal ?? inv.totalAmount,
        discountAmount: order?.discountAmount ?? 0,
        paymentMethod,
        items
    };
}
class InvoiceService {
    static ensureInvoiceDir() {
        const dir = path_1.default.join(process.cwd(), "public", "invoices");
        if (!fs_1.default.existsSync(dir)) {
            fs_1.default.mkdirSync(dir, { recursive: true });
        }
        return dir;
    }
    static async generateInvoice(orderId) {
        const order = await prisma_1.prisma.order.findUnique({
            where: { id: orderId },
            include: {
                items: true,
                payments: { orderBy: { createdAt: "desc" }, take: 1 }
            }
        });
        if (!order) {
            throw { status: 404, message: "Không tìm thấy đơn hàng để xuất hóa đơn." };
        }
        const existing = await prisma_1.prisma.invoice.findUnique({ where: { orderId } });
        if (existing) {
            return formatInvoice(existing, order);
        }
        const count = await prisma_1.prisma.invoice.count();
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const invoiceNumber = `INV-${dateStr}-${String(count + 1).padStart(4, "0")}`;
        const invoiceDir = this.ensureInvoiceDir();
        const fileName = `${invoiceNumber}.pdf`;
        const filePath = path_1.default.join(invoiceDir, fileName);
        const buyerAddress = [order.shippingAddress, order.city].filter(Boolean).join(", ") || "Tại showroom PCForge";
        const created = await prisma_1.prisma.invoice.create({
            data: {
                invoiceNumber,
                orderId: order.id,
                buyerName: order.customerName,
                buyerAddress,
                taxAmount: 0,
                totalAmount: order.totalAmount,
                pdfPath: `/invoices/${fileName}`
            }
        });
        const formatted = formatInvoice(created, order);
        await this.renderPdf(formatted, order, filePath);
        return formatted;
    }
    static renderPdf(invoice, order, outputPath) {
        return new Promise((resolve, reject) => {
            const doc = new pdfkit_1.default({ margin: 40, size: "A4" });
            const stream = fs_1.default.createWriteStream(outputPath);
            doc.pipe(stream);
            doc.fontSize(22).fillColor("#2563eb").text("PCForge");
            doc.fontSize(10).fillColor("#64748b").text("Nen tang Mua sam Linh kien & PC Builder Chuyen nghiep");
            doc.text("Hotline: 1900 6868 | Email: support@pcforge.vn | Da Nang, Viet Nam");
            doc.moveDown(1);
            doc.strokeColor("#e2e8f0").lineWidth(1).moveTo(40, doc.y).lineTo(555, doc.y).stroke();
            doc.moveDown(1);
            doc.fontSize(16).fillColor("#0f172a").text("HOA DON BAN HANG (SALES INVOICE)", { align: "center" });
            doc.moveDown(0.5);
            const yTop = doc.y;
            doc.fontSize(10).fillColor("#334155");
            doc.text(`So hoa don: ${invoice.invoiceNumber}`, 40, yTop);
            doc.text(`Ma don hang: #${order.orderCode}`, 40, yTop + 15);
            doc.text(`Ngay xuat: ${new Date(invoice.issuedAt).toLocaleString("vi-VN")}`, 40, yTop + 30);
            doc.text(`Phuong thuc: ${invoice.paymentMethod}`, 40, yTop + 45);
            doc.text(`Khach hang: ${invoice.customerName}`, 320, yTop);
            doc.text(`Dien thoai: ${invoice.customerPhone || "—"}`, 320, yTop + 15);
            doc.text(`Email: ${invoice.customerEmail || "—"}`, 320, yTop + 30);
            doc.text(`Dia chi: ${invoice.customerAddress || "—"}`, 320, yTop + 45, { width: 235 });
            doc.moveDown(4);
            const tableTop = doc.y + 10;
            doc.rect(40, tableTop, 515, 22).fill("#f1f5f9");
            doc.fillColor("#0f172a").fontSize(10);
            doc.text("STT", 45, tableTop + 6, { width: 30 });
            doc.text("Ten Linh Kien", 80, tableTop + 6, { width: 250 });
            doc.text("SL", 340, tableTop + 6, { width: 30, align: "center" });
            doc.text("Don Gia (VND)", 380, tableTop + 6, { width: 85, align: "right" });
            doc.text("Thanh Tien (VND)", 470, tableTop + 6, { width: 80, align: "right" });
            let currentY = tableTop + 24;
            (invoice.items || []).forEach((item, idx) => {
                doc.fillColor("#334155").fontSize(9);
                doc.text(String(idx + 1), 45, currentY + 4, { width: 30 });
                doc.text(item.itemName, 80, currentY + 4, { width: 250 });
                doc.text(String(item.quantity), 340, currentY + 4, { width: 30, align: "center" });
                doc.text(new Intl.NumberFormat("vi-VN").format(item.unitPrice), 380, currentY + 4, { width: 85, align: "right" });
                doc.text(new Intl.NumberFormat("vi-VN").format(item.lineTotal), 470, currentY + 4, { width: 80, align: "right" });
                currentY += 20;
                doc.strokeColor("#f1f5f9").lineWidth(0.5).moveTo(40, currentY).lineTo(555, currentY).stroke();
            });
            currentY += 10;
            doc.fontSize(10).fillColor("#334155");
            doc.text("Tam tinh:", 350, currentY, { width: 100, align: "right" });
            doc.text(new Intl.NumberFormat("vi-VN").format(invoice.subtotal) + " VND", 460, currentY, { width: 90, align: "right" });
            currentY += 16;
            doc.text("Giam gia:", 350, currentY, { width: 100, align: "right" });
            doc.text(new Intl.NumberFormat("vi-VN").format(invoice.discountAmount) + " VND", 460, currentY, { width: 90, align: "right" });
            currentY += 18;
            doc.fontSize(12).fillColor("#2563eb");
            doc.text("Tong thanh toan:", 330, currentY, { width: 120, align: "right" });
            doc.text(new Intl.NumberFormat("vi-VN").format(invoice.totalAmount) + " VND", 460, currentY, { width: 90, align: "right" });
            doc.moveDown(4);
            doc.fontSize(9).fillColor("#94a3b8").text("Cam on quy khach da mua hang tai PCForge! Bao hanh chinh hang theo seri nha san xuat.", { align: "center" });
            doc.end();
            stream.on("finish", resolve);
            stream.on("error", reject);
        });
    }
}
exports.InvoiceService = InvoiceService;
