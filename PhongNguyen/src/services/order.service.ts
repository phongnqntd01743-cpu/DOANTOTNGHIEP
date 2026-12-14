import { prisma } from "../config/prisma";
import { CartService, CartInputItem } from "./cart.service";
import { InventoryService } from "./inventory.service";
import { VietQRService } from "./vietqr.service";
import { InvoiceService } from "./invoice.service";
import { EmailService } from "./email.service";

export interface CreateOrderInput {
  items: CartInputItem[];
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress?: string;
  city?: string;
  orderNotes?: string;
  paymentMethod: "COD" | "VIETQR" | "CASH" | "EWALLET";
  customerId?: string;
  channel?: "ONLINE" | "POS";
  staffId?: string;
  amountTendered?: number;
}

export interface StatusActor {
  actorType: "CUSTOMER" | "STAFF" | "SYSTEM";
  staffId?: string;
  customerId?: string;
}

function formatOrder(order: any) {
  if (!order) return null;
  const primaryPayment = Array.isArray(order.payments) ? order.payments[0] : order.payment || null;
  const items = (order.items || []).map((i: any) => ({
    ...i,
    lineTotal: i.lineTotal ?? i.unitPrice * i.quantity
  }));
  return {
    ...order,
    items,
    payment: primaryPayment,
    paymentMethod: primaryPayment?.paymentMethod || order.paymentMethod || null
  };
}

export class OrderService {
  static async createOrder(input: CreateOrderInput) {
    const cart = await CartService.validateAndCalculateCart(input.items);

    if (cart.items.length === 0) {
      throw { status: 400, message: "Giỏ hàng rỗng hoặc các sản phẩm đã chọn không còn khả dụng." };
    }

    if (cart.hasIssues) {
      throw { status: 400, message: cart.issues.join(". ") };
    }

    const channel = input.channel || "ONLINE";
    if (channel === "POS" && !input.staffId) {
      throw { status: 400, message: "Đơn hàng POS bắt buộc phải có thông tin nhân viên thực hiện." };
    }
    if (channel === "ONLINE" && !input.customerPhone?.trim()) {
      throw { status: 400, message: "Đơn hàng trực tuyến bắt buộc phải có số điện thoại nhận hàng." };
    }

    const orderCode = "PF" + Date.now().toString().slice(-8) + Math.floor(Math.random() * 10);

    const result = await prisma.$transaction(async (tx) => {
      let orderStatus = "PENDING_CONFIRMATION";
      let paymentStatus = "UNPAID";

      if (channel === "POS" && input.paymentMethod === "CASH") {
        orderStatus = "COMPLETED";
        paymentStatus = "PAID";
      } else if (input.paymentMethod === "VIETQR") {
        paymentStatus = "PENDING";
      }

      const actor: { actorType: string; changedByStaffId?: string; changedByCustomerId?: string } =
        channel === "POS" && input.staffId
          ? { actorType: "STAFF", changedByStaffId: input.staffId }
          : input.customerId
            ? { actorType: "CUSTOMER", changedByCustomerId: input.customerId }
            : { actorType: "SYSTEM" };

      const shippingFee = channel === "POS" ? 0 : cart.shippingFee;
      const totalAmount = cart.subtotal + shippingFee;

      // 1. Tạo Order + OrderItem + OrderStatusHistory trước để có order.id cho InventoryTransaction
      const order = await tx.order.create({
        data: {
          orderCode,
          channel,
          customerId: input.customerId || null,
          staffId: input.staffId || null,
          customerName: input.customerName.trim(),
          customerPhone: input.customerPhone?.trim() || null,
          customerEmail: input.customerEmail?.trim() || null,
          shippingAddress: input.shippingAddress?.trim() || null,
          city: input.city?.trim() || null,
          orderNotes: input.orderNotes?.trim() || null,
          subtotal: cart.subtotal,
          shippingFee,
          discountAmount: 0,
          totalAmount,
          orderStatus,
          paymentStatus,
          items: {
            create: cart.items.map(i => ({
              productId: i.id,
              productName: i.name,
              unitPrice: i.price,
              quantity: i.quantity
            }))
          },
          statusHistory: {
            create: {
              toStatus: orderStatus,
              actorType: actor.actorType,
              changedByStaffId: actor.changedByStaffId || null,
              changedByCustomerId: actor.changedByCustomerId || null,
              reason: channel === "POS" ? "Giao dịch trực tiếp tại quầy" : "Khách hàng đặt hàng trực tuyến"
            }
          }
        },
        include: { items: true }
      });

      // 2. Ghi phiếu xuất kho (trigger inv_check & inv_apply sẽ kiểm tra và trừ Product.stock)
      await InventoryService.deductStock(
        cart.items.map(i => ({ productId: i.id, quantity: i.quantity })),
        order.id,
        channel === "POS" ? "Xuất bán tại quầy (POS)" : "Xuất bán đơn hàng trực tuyến",
        input.staffId,
        tx
      );

      // 3. Tạo VietQR nếu cần
      let qrData: any = null;
      let qrPayloadString: string | null = null;
      if (input.paymentMethod === "VIETQR") {
        qrData = VietQRService.generateQr({
          amount: order.totalAmount,
          orderCode: order.orderCode
        });
        qrPayloadString = qrData.qrUrl;
      }

      // 4. Tạo bản ghi Payment
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          amount: order.totalAmount,
          paymentMethod: input.paymentMethod,
          status: paymentStatus === "PAID" ? "PAID" : "PENDING",
          paymentReference: order.orderCode,
          qrPayload: qrPayloadString,
          paidAt: paymentStatus === "PAID" ? new Date() : null,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      });

      return {
        order: formatOrder({ ...order, payments: [payment] }),
        qrData
      };
    });

    // 5. Hậu xử lý: Hóa đơn & Email
    if (result.order.paymentStatus === "PAID") {
      try {
        const invoice = await InvoiceService.generateInvoice(result.order.id);
        await EmailService.sendPaymentSuccess(result.order, invoice.invoiceNumber);
      } catch (e) {
        console.warn("Invoice / Email generation deferred:", e);
      }
    } else {
      EmailService.sendOrderConfirmation(result.order).catch(() => {});
    }

    return result;
  }

  static async verifyPayment(orderCode: string, transactionRef?: string, actor?: StatusActor) {
    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: { items: true, payments: { orderBy: { createdAt: "desc" } } }
    });

    if (!order) {
      throw { status: 404, message: "Không tìm thấy đơn hàng." };
    }

    if (order.paymentStatus === "PAID") {
      return { success: true, message: "Đơn hàng này đã được xác nhận thanh toán trước đó.", order: formatOrder(order) };
    }

    const payment = order.payments[0];
    if (!payment) {
      throw { status: 400, message: "Đơn hàng chưa có yêu cầu thanh toán." };
    }

    const resolvedActor: StatusActor = actor || { actorType: "SYSTEM" };
    const nextOrderStatus = order.orderStatus === "PENDING_CONFIRMATION" ? "CONFIRMED" : order.orderStatus;

    const updated = await prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          orderStatus: nextOrderStatus,
          statusHistory: {
            create: {
              fromStatus: order.orderStatus,
              toStatus: nextOrderStatus,
              actorType: resolvedActor.actorType,
              changedByStaffId: resolvedActor.actorType === "STAFF" ? resolvedActor.staffId : null,
              changedByCustomerId: resolvedActor.actorType === "CUSTOMER" ? resolvedActor.customerId : null,
              reason: `Xác nhận thanh toán thành công (Mã GD: ${transactionRef || "VIETQR_VERIFIED"})`
            }
          }
        },
        include: { items: true }
      });

      const paidPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          paidAt: new Date(),
          transactions: {
            create: {
              transactionRef: transactionRef || `TXN_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
              amount: order.totalAmount,
              status: "SUCCESS"
            }
          }
        }
      });

      return formatOrder({ ...ord, payments: [paidPayment] });
    });

    const invoice = await InvoiceService.generateInvoice(updated.id);
    EmailService.sendPaymentSuccess(updated, invoice.invoiceNumber).catch(() => {});

    return { success: true, message: "Thanh toán thành công!", order: updated, invoice };
  }

  static async updateOrderStatus(
    orderId: string,
    newStatus: string,
    actor: StatusActor = { actorType: "SYSTEM" },
    reason?: string
  ) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: { orderBy: { createdAt: "desc" } } }
    });

    if (!order) {
      throw { status: 404, message: "Không tìm thấy đơn hàng." };
    }

    const validStatuses = [
      "PENDING_CONFIRMATION",
      "CONFIRMED",
      "PROCESSING",
      "READY_TO_SHIP",
      "SHIPPING",
      "DELIVERED",
      "COMPLETED",
      "CANCELLED"
    ];

    if (!validStatuses.includes(newStatus)) {
      throw { status: 400, message: `Trạng thái "${newStatus}" không hợp lệ.` };
    }

    if (order.orderStatus === "COMPLETED" && newStatus !== "COMPLETED") {
      throw { status: 400, message: "Đơn hàng đã hoàn thành, không thể chuyển đổi trạng thái khác." };
    }

    if (order.orderStatus === "CANCELLED") {
      throw { status: 400, message: "Đơn hàng đã hủy, không thể thay đổi trạng thái." };
    }

    return prisma.$transaction(async (tx) => {
      if (newStatus === "CANCELLED" && order.orderStatus !== "CANCELLED") {
        await InventoryService.restoreStock(
          order.items.map(i => ({ productId: i.productId, quantity: i.quantity })),
          order.id,
          reason || "Hoàn kho do hủy đơn hàng",
          actor.actorType === "STAFF" ? actor.staffId : undefined,
          tx
        );
      }

      let paymentStatus = order.paymentStatus;
      const primaryPayment = order.payments[0];
      if (primaryPayment?.paymentMethod === "COD" && (newStatus === "DELIVERED" || newStatus === "COMPLETED") && order.paymentStatus !== "PAID") {
        paymentStatus = "PAID";
        await tx.payment.update({
          where: { id: primaryPayment.id },
          data: { status: "PAID", paidAt: new Date() }
        });
      }

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: newStatus,
          paymentStatus,
          statusHistory: {
            create: {
              fromStatus: order.orderStatus,
              toStatus: newStatus,
              actorType: actor.actorType,
              changedByStaffId: actor.actorType === "STAFF" ? actor.staffId : null,
              changedByCustomerId: actor.actorType === "CUSTOMER" ? actor.customerId : null,
              reason: reason || "Cập nhật tiến độ đơn hàng"
            }
          }
        },
        include: { items: true, statusHistory: true, invoice: true, payments: { orderBy: { createdAt: "desc" } } }
      });

      return formatOrder(updated);
    });
  }

  static async getOrders(filter: {
    channel?: string;
    orderStatus?: string;
    paymentStatus?: string;
    customerId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const where: any = {};

    if (filter.channel) where.channel = filter.channel;
    if (filter.orderStatus) where.orderStatus = filter.orderStatus;
    if (filter.paymentStatus) where.paymentStatus = filter.paymentStatus;
    if (filter.customerId) where.customerId = filter.customerId;

    if (filter.search) {
      where.OR = [
        { orderCode: { contains: filter.search } },
        { customerName: { contains: filter.search } },
        { customerPhone: { contains: filter.search } },
        { customerEmail: { contains: filter.search } }
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: filter.limit || 50,
        skip: filter.offset || 0,
        include: {
          items: true,
          invoice: { select: { id: true, invoiceNumber: true, pdfPath: true } },
          payments: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { paymentMethod: true, status: true, paidAt: true, qrPayload: true }
          }
        }
      }),
      prisma.order.count({ where })
    ]);

    return { orders: orders.map(formatOrder), total };
  }

  static async getOrderById(idOrCode: string) {
    const order = await prisma.order.findFirst({
      where: { OR: [{ id: idOrCode }, { orderCode: idOrCode }] },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
        invoice: true,
        payments: { orderBy: { createdAt: "desc" } }
      }
    });
    return formatOrder(order);
  }
}
