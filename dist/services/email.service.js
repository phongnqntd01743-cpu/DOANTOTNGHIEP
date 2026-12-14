"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
class EmailService {
    static transporter = null;
    static getTransporter() {
        if (!this.transporter) {
            if (env_1.ENV.SMTP_USER && env_1.ENV.SMTP_PASS) {
                this.transporter = nodemailer_1.default.createTransport({
                    host: env_1.ENV.SMTP_HOST,
                    port: env_1.ENV.SMTP_PORT,
                    secure: env_1.ENV.SMTP_PORT === 465,
                    auth: {
                        user: env_1.ENV.SMTP_USER,
                        pass: env_1.ENV.SMTP_PASS
                    }
                });
            }
            else {
                this.transporter = nodemailer_1.default.createTransport({
                    host: "smtp.ethereal.email",
                    port: 587,
                    secure: false
                });
            }
        }
        return this.transporter;
    }
    static async sendMail(options) {
        if (!options.to)
            return { success: false, error: "No recipient email" };
        try {
            const transporter = this.getTransporter();
            await transporter.sendMail({
                from: env_1.ENV.SMTP_FROM,
                to: options.to,
                subject: options.subject,
                html: options.html,
                attachments: options.attachments
            });
            return { success: true };
        }
        catch (error) {
            console.warn(`[EmailService Warning] Email dispatch to ${options.to} deferred or simulated:`, error.message);
            return { success: false, error: error.message };
        }
    }
    static async sendOrderConfirmation(order) {
        if (!order.customerEmail)
            return { success: false };
        const paymentMethod = order.paymentMethod || order.payments?.[0]?.paymentMethod || "COD";
        const itemsHtml = (order.items || []).map((i) => {
            const lineTotal = i.lineTotal ?? i.unitPrice * i.quantity;
            return `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eee">${i.productName}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${new Intl.NumberFormat("vi-VN").format(i.unitPrice)} ₫</td>
        <td style="padding:8px;border-bottom:1px solid #eee;text-align:right"><strong>${new Intl.NumberFormat("vi-VN").format(lineTotal)} ₫</strong></td>
      </tr>
    `;
        }).join("");
        const html = `
      <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff">
        <div style="text-align:center;margin-bottom:20px">
          <h2 style="color:#2563eb;margin:0">PCForge - Xác nhận đơn hàng #${order.orderCode}</h2>
          <p style="color:#64748b;font-size:14px;margin-top:4px">Cảm ơn bạn đã tin tưởng và mua sắm tại PCForge!</p>
        </div>
        <p>Kính gửi <strong>${order.customerName}</strong>,</p>
        <p>Đơn hàng của bạn đã được ghi nhận trên hệ thống với thông tin chi tiết như sau:</p>
        
        <div style="background:#f8fafc;padding:14px;border-radius:8px;margin-bottom:20px;font-size:14px">
          <div><strong>Mã đơn hàng:</strong> ${order.orderCode}</div>
          <div><strong>Ngày đặt:</strong> ${new Date(order.createdAt).toLocaleString("vi-VN")}</div>
          <div><strong>Phương thức thanh toán:</strong> ${paymentMethod}</div>
          <div><strong>Địa chỉ nhận hàng:</strong> ${order.shippingAddress || "Tại cửa hàng"}${order.city ? ", " + order.city : ""}</div>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px">
          <thead>
            <tr style="background:#f1f5f9;color:#334155">
              <th style="padding:8px;text-align:left">Linh kiện</th>
              <th style="padding:8px;text-align:center">SL</th>
              <th style="padding:8px;text-align:right">Đơn giá</th>
              <th style="padding:8px;text-align:right">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="padding:8px;text-align:right">Tạm tính:</td>
              <td style="padding:8px;text-align:right"><strong>${new Intl.NumberFormat("vi-VN").format(order.subtotal)} ₫</strong></td>
            </tr>
            <tr>
              <td colspan="3" style="padding:8px;text-align:right">Phí vận chuyển:</td>
              <td style="padding:8px;text-align:right"><strong>${order.shippingFee ? new Intl.NumberFormat("vi-VN").format(order.shippingFee) + " ₫" : "Miễn phí"}</strong></td>
            </tr>
            <tr style="font-size:16px;color:#2563eb">
              <td colspan="3" style="padding:10px;text-align:right;font-weight:bold">Tổng cộng:</td>
              <td style="padding:10px;text-align:right;font-weight:bold">${new Intl.NumberFormat("vi-VN").format(order.totalAmount)} ₫</td>
            </tr>
          </tfoot>
        </table>

        <div style="border-top:1px solid #eee;padding-top:16px;text-align:center;font-size:13px;color:#94a3b8">
          Mọi thắc mắc vui lòng liên hệ hotline 1900 6868 hoặc email support@pcforge.vn.<br>
          © 2026 PCForge Vietnam. All rights reserved.
        </div>
      </div>
    `;
        return this.sendMail({
            to: order.customerEmail,
            subject: `[PCForge] Xác nhận đơn hàng thành công #${order.orderCode}`,
            html,
            template: "ORDER_CONFIRMATION"
        });
    }
    static async sendPaymentSuccess(order, invoiceNumber) {
        if (!order.customerEmail)
            return { success: false };
        const html = `
      <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff">
        <div style="text-align:center;margin-bottom:20px">
          <span style="font-size:36px;color:#10b981">✓</span>
          <h2 style="color:#10b981;margin:8px 0 0">Thanh toán thành công #${order.orderCode}</h2>
          <p style="color:#64748b;font-size:14px;margin-top:4px">Hệ thống đã xác nhận thanh toán đủ cho đơn hàng của bạn.</p>
        </div>
        <p>Kính gửi <strong>${order.customerName}</strong>,</p>
        <p>Chúng tôi đã nhận được thanh toán số tiền <strong>${new Intl.NumberFormat("vi-VN").format(order.totalAmount)} ₫</strong> cho đơn hàng <strong>#${order.orderCode}</strong>.</p>
        ${invoiceNumber ? `<p>Mã hóa đơn điện tử đính kèm: <strong>${invoiceNumber}</strong></p>` : ""}
        <p>Đơn hàng đang được bộ phận kỹ thuật đóng gói và bàn giao cho đơn vị vận chuyển sớm nhất.</p>
        <div style="border-top:1px solid #eee;padding-top:16px;text-align:center;font-size:13px;color:#94a3b8">
          Cảm ơn bạn đã lựa chọn PCForge.<br>
          Hotline: 1900 6868 | Website: pcforge.local
        </div>
      </div>
    `;
        return this.sendMail({
            to: order.customerEmail,
            subject: `[PCForge] Xác nhận thanh toán thành công đơn hàng #${order.orderCode}`,
            html,
            template: "PAYMENT_SUCCESS"
        });
    }
}
exports.EmailService = EmailService;
