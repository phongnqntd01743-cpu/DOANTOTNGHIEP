"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VietQRService = void 0;
const env_1 = require("../config/env");
class VietQRService {
    /**
     * Generates a verifiable VietQR payment payload & image URL
     */
    static generateQr(data) {
        const bankId = env_1.ENV.VIETQR_BANK_ID;
        const accountNo = env_1.ENV.VIETQR_ACCOUNT_NO;
        const accountName = encodeURIComponent(env_1.ENV.VIETQR_ACCOUNT_NAME);
        const amount = Math.round(data.amount);
        const addInfo = encodeURIComponent(data.orderCode);
        const template = env_1.ENV.VIETQR_TEMPLATE;
        const qrUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-${template}.png?amount=${amount}&addInfo=${addInfo}&accountName=${accountName}`;
        const getBankName = (id) => {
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
            accountName: env_1.ENV.VIETQR_ACCOUNT_NAME,
            amount,
            orderCode: data.orderCode,
            qrUrl,
            staticQrUrl: "/assets/images/qr-techcombank.jpg",
            transferSyntax: data.orderCode
        };
    }
}
exports.VietQRService = VietQRService;
