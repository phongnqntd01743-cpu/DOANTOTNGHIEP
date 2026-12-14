"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = validateBody;
exports.validateQuery = validateQuery;
exports.errorHandler = errorHandler;
const zod_1 = require("zod");
function validateBody(schema) {
    return (req, res, next) => {
        try {
            req.body = schema.parse(req.body);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const issues = error.issues.map(i => ({ field: i.path.join("."), message: i.message }));
                res.status(400).json({
                    success: false,
                    message: issues[0]?.message || "Dữ liệu không hợp lệ",
                    errors: issues
                });
                return;
            }
            res.status(400).json({ success: false, message: "Dữ liệu gửi lên không đúng định dạng" });
        }
    };
}
function validateQuery(schema) {
    return (req, res, next) => {
        try {
            req.query = schema.parse(req.query);
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const issues = error.issues.map(i => ({ field: i.path.join("."), message: i.message }));
                res.status(400).json({
                    success: false,
                    message: issues[0]?.message || "Tham số truy vấn không hợp lệ",
                    errors: issues
                });
                return;
            }
            res.status(400).json({ success: false, message: "Tham số không hợp lệ" });
        }
    };
}
function errorHandler(err, req, res, next) {
    console.error("Unhandled Error:", err);
    const status = err.status || 500;
    const message = err.message || "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.";
    res.status(status).json({
        success: false,
        message
    });
}
