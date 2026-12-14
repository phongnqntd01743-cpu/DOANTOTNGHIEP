"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.REFRESH_TTL_MS = void 0;
exports.generateAccessToken = generateAccessToken;
exports.generateRefreshToken = generateRefreshToken;
exports.verifyAccessToken = verifyAccessToken;
exports.verifyRefreshToken = verifyRefreshToken;
exports.hashToken = hashToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../config/env");
exports.REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
function generateAccessToken(payload) {
    return jsonwebtoken_1.default.sign(payload, env_1.ENV.JWT_ACCESS_SECRET, { expiresIn: "1h" });
}
function generateRefreshToken(payload) {
    return jsonwebtoken_1.default.sign({ ...payload, jti: crypto_1.default.randomBytes(12).toString("hex") }, env_1.ENV.JWT_REFRESH_SECRET, { expiresIn: "7d" });
}
function verifyAccessToken(token) {
    try {
        const p = jsonwebtoken_1.default.verify(token, env_1.ENV.JWT_ACCESS_SECRET);
        return p.userType ? p : null; // token cũ (trước ERD mới) không có userType → buộc đăng nhập lại
    }
    catch {
        return null;
    }
}
function verifyRefreshToken(token) {
    try {
        return jsonwebtoken_1.default.verify(token, env_1.ENV.JWT_REFRESH_SECRET);
    }
    catch {
        return null;
    }
}
/** Băm SHA-256 – CSDL chỉ lưu tokenHash, không lưu token gốc */
function hashToken(token) {
    return crypto_1.default.createHash("sha256").update(token).digest("hex");
}
