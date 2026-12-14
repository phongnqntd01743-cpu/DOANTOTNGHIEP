import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema } from "zod";

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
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

export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.query = schema.parse(req.query) as any;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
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

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): void {
  console.error("Unhandled Error:", err);
  const status = err.status || 500;
  const message = err.message || "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.";
  res.status(status).json({
    success: false,
    message
  });
}

