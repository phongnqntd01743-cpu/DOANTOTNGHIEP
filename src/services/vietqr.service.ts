import { ENV } from "../config/env";

export class VietQRService {
  /**
   * Generates a verifiable VietQR payment payload & image URL
   */
  static generateQr(data: {
    amount: number;
    orderCode: string;
    description?: string;
  }) {
    const bankId = ENV.VIETQR_BANK_ID;
    const accountNo = ENV.VIETQR_ACCOUNT_NO;
    const accountName = encodeURIComponent(ENV.VIETQR_ACCOUNT_NAME);
    const amount = Math.round(data.amount);
    const addInfo = encodeURIComponent(data.orderCode);
    const template = ENV.VIETQR_TEMPLATE;

    const qrUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-${template}.png?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`;

    const getBankName = (id: string) => {
      switch (id) {
        case "970407": return "Techcombank (Ngân hàng TMCP Kỹ Thương Việt Nam)";
        case "970422": return "MBBank (Ngân hàng Quân Đội)";
        case "970436": return "Vietcombank (Ngân hàng Ngoại Thương Việt Nam)";
        default: return "Techcombank";
      }
    };

    return {
      bankId,
      bankName: getBankName(bankId),
      accountNo,
      accountName: ENV.VIETQR_ACCOUNT_NAME,
      amount,
      orderCode: data.orderCode,
      qrUrl,
      staticQrUrl: "/assets/images/qr-techcombank.jpg",
      transferSyntax: data.orderCode
    };
  }
}

