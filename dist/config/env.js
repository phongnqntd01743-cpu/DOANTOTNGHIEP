"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ENV = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.ENV = {
    PORT: Number(process.env.PORT) || 4000,
    NODE_ENV: process.env.NODE_ENV || "development",
    DATABASE_URL: process.env.DATABASE_URL || "file:./dev.db",
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "pcforge_jwt_access_secret_dev_key_2026_secured",
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "pcforge_jwt_refresh_secret_dev_key_2026_secured",
    JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    VIETQR_BANK_ID: process.env.VIETQR_BANK_ID || "970407",
    VIETQR_ACCOUNT_NO: process.env.VIETQR_ACCOUNT_NO || "19076272908017",
    VIETQR_ACCOUNT_NAME: process.env.VIETQR_ACCOUNT_NAME || "NGUYEN QUOC NHAT PHONG",
    VIETQR_TEMPLATE: process.env.VIETQR_TEMPLATE || "compact",
    SMTP_HOST: process.env.SMTP_HOST || "smtp.ethereal.email",
    SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
    SMTP_USER: process.env.SMTP_USER || "",
    SMTP_PASS: process.env.SMTP_PASS || "",
    SMTP_FROM: process.env.SMTP_FROM || "PCForge <orders@pcforge.vn>"
};
