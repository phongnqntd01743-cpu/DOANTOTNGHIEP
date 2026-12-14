/**
 * Khởi tạo lại CSDL từ prisma/schema.sql (ERD mới) rồi seed dữ liệu mẫu.
 * Dùng: npm run db:reset
 */
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const root = process.cwd();
const dbFile = path.join(root, "prisma", "dev.db");

for (const f of [dbFile, dbFile + "-journal"]) {
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

console.log("→ Tạo CSDL mới từ prisma/schema.sql ...");
execSync("npx prisma db execute --file prisma/schema.sql --schema prisma/schema.prisma", { stdio: "inherit" });

console.log("→ Sinh Prisma Client ...");
execSync("npx prisma generate", { stdio: "inherit" });

console.log("→ Seed dữ liệu mẫu ...");
execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });

console.log("✓ Hoàn tất khởi tạo CSDL theo ERD mới.");
