import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const categoriesData = [
  { name: "CPU", slug: "cpu", iconUrl: "assets/images/icons/cpu.png", description: "Bộ vi xử lý trung tâm hiệu năng cao" },
  { name: "GPU", slug: "gpu", iconUrl: "assets/images/icons/gpu.png", description: "Card đồ họa gaming và đồ họa chuyên nghiệp" },
  { name: "RAM", slug: "ram", iconUrl: "assets/images/icons/ram.png", description: "Bộ nhớ trong DDR4 / DDR5 tốc độ cao" },
  { name: "Mainboard", slug: "mainboard", iconUrl: "assets/images/icons/mainboard.png", description: "Bo mạch chủ Intel và AMD" },
  { name: "SSD", slug: "ssd", iconUrl: "assets/images/icons/ssd.png", description: "Ổ cứng thể rắn NVMe tốc độ cao" },
  { name: "HDD", slug: "hdd", iconUrl: "assets/images/icons/hdd.png", description: "Ổ cứng lưu trữ dung lượng lớn" },
  { name: "PSU", slug: "psu", iconUrl: "assets/images/icons/psu.png", description: "Nguồn máy tính chuẩn 80 Plus" },
  { name: "Case", slug: "case", iconUrl: "assets/images/icons/case.png", description: "Vỏ thùng máy PC cao cấp và luồng khí tối ưu" },
  { name: "Cooler", slug: "cooler", iconUrl: "assets/images/icons/cooler.png", description: "Tản nhiệt khí và tản nhiệt nước AIO ARGB" },
  { name: "Monitor", slug: "monitor", iconUrl: "assets/images/icons/monitor.png", description: "Màn hình gaming tần số quét cao" },
  { name: "Keyboard", slug: "keyboard", iconUrl: "assets/images/icons/keyboard.png", description: "Bàn phím cơ gaming chuyên nghiệp" },
  { name: "Mouse", slug: "mouse", iconUrl: "assets/images/icons/mouse.png", description: "Chuột gaming không dây và có dây" },
  { name: "Headset", slug: "headset", iconUrl: "assets/images/icons/headset.png", description: "Tai nghe gaming âm thanh vòm sống động" }
];

type SeedProduct = {
  id: number; name: string; category: string; brand: string; price: number; oldPrice: number;
  image: string; description: string; stock: number; isNew: boolean; isHot: boolean; isSale: boolean;
  socket?: string; ramType?: string; formFactor?: string; storageType?: string;
  powerConsumption?: number; wattage?: number; recommendedPSU?: number; gpuLength?: number; gpuSupport?: number;
};

const productsData: SeedProduct[] = [
  { id: 1, name: "AMD Ryzen 7 7800X3D", category: "CPU", brand: "AMD", price: 8990000, oldPrice: 10990000, image: "assets/images/products/amd-ryzen-7-7800x3d.png", description: "CPU gaming 8 nhân 16 luồng, nền tảng AM5 hàng đầu cho game thủ.", stock: 18, isNew: true, isHot: false, isSale: false, socket: "AM5", ramType: "DDR5", powerConsumption: 120, recommendedPSU: 650 },
  { id: 2, name: "AMD Ryzen 5 7600", category: "CPU", brand: "AMD", price: 5290000, oldPrice: 5790000, image: "assets/images/products/amd-ryzen-5-7600.png", description: "CPU 6 nhân 12 luồng cân bằng gaming và công việc, socket AM5.", stock: 25, isNew: false, isHot: false, isSale: false, socket: "AM5", ramType: "DDR5", powerConsumption: 65, recommendedPSU: 550 },
  { id: 3, name: "Intel Core i5-13400F", category: "CPU", brand: "Intel", price: 4190000, oldPrice: 4590000, image: "assets/images/products/intel-core-i5-13400f.png", description: "CPU gaming phổ thông 10 nhân 16 luồng socket LGA1700.", stock: 20, isNew: false, isHot: true, isSale: true, socket: "LGA1700", ramType: "DDR4", powerConsumption: 148, recommendedPSU: 650 },
  { id: 4, name: "NVIDIA RTX 4070 SUPER", category: "GPU", brand: "ASUS", price: 16990000, oldPrice: 19990000, image: "assets/images/products/asus-rtx-4070-super.png", description: "GPU ASUS Dual RTX 4070 SUPER 12GB GDDR6X hiệu năng cao 1440p/4K.", stock: 8, isNew: true, isHot: false, isSale: false, powerConsumption: 220, recommendedPSU: 650, gpuLength: 310 },
  { id: 5, name: "NVIDIA RTX 5070", category: "GPU", brand: "MSI", price: 18990000, oldPrice: 19990000, image: "assets/images/products/msi-rtx-5070.png", description: "GPU MSI GeForce RTX 5070 thế hệ mới với 12GB GDDR7 cực mạnh.", stock: 7, isNew: false, isHot: false, isSale: false, powerConsumption: 250, recommendedPSU: 650, gpuLength: 320 },
  { id: 6, name: "NVIDIA RTX 4060 Ti Ventus", category: "GPU", brand: "MSI", price: 10990000, oldPrice: 11990000, image: "assets/images/products/msi-rtx-4060-ti-ventus.png", description: "GPU MSI GeForce RTX 4060 Ti Ventus 2X nhỏ gọn cho gaming FHD/2K.", stock: 12, isNew: false, isHot: true, isSale: true, powerConsumption: 160, recommendedPSU: 550, gpuLength: 305 },
  { id: 7, name: "Corsair Vengeance DDR5 32GB", category: "RAM", brand: "Corsair", price: 2890000, oldPrice: 3490000, image: "assets/images/products/corsair-vengeance-ddr5-32gb.png", description: "Bộ nhớ Corsair Vengeance DDR5 32GB (2x16GB) tốc độ cao 5600MHz.", stock: 40, isNew: true, isHot: false, isSale: false, ramType: "DDR5", powerConsumption: 10 },
  { id: 8, name: "Kingston Fury Beast DDR4 16GB", category: "RAM", brand: "Kingston", price: 990000, oldPrice: 1190000, image: "assets/images/products/kingston-fury-beast-ddr4-16gb.png", description: "RAM Kingston Fury Beast DDR4 16GB 3200MHz ổn định cho hệ thống phổ thông.", stock: 35, isNew: false, isHot: false, isSale: true, ramType: "DDR4", powerConsumption: 8 },
  { id: 9, name: "MSI B650M Gaming Plus", category: "Mainboard", brand: "MSI", price: 4290000, oldPrice: 4990000, image: "assets/images/products/msi-b650m-gaming-plus.png", description: "Mainboard MSI B650M Gaming Plus WIFI socket AM5, hỗ trợ RAM DDR5.", stock: 15, isNew: true, isHot: false, isSale: true, socket: "AM5", ramType: "DDR5", formFactor: "mATX", powerConsumption: 50 },
  { id: 10, name: "ASUS PRIME B760M-A", category: "Mainboard", brand: "ASUS", price: 3390000, oldPrice: 3690000, image: "assets/images/products/asus-prime-b760m-a.png", description: "Mainboard ASUS PRIME B760M-A D4 socket LGA1700 cho Intel Gen 12/13/14.", stock: 19, isNew: false, isHot: false, isSale: false, socket: "LGA1700", ramType: "DDR4", formFactor: "mATX", powerConsumption: 50 },
  { id: 11, name: "Samsung 990 EVO 1TB", category: "SSD", brand: "Samsung", price: 2190000, oldPrice: 2590000, image: "assets/images/products/samsung-990-evo-1tb.png", description: "SSD Samsung 990 EVO 1TB PCIe 4.0/5.0 NVMe M.2 tốc độ đọc 5000MB/s.", stock: 31, isNew: false, isHot: false, isSale: true, storageType: "NVMe", powerConsumption: 8 },
  { id: 12, name: "WD Blue SN580 2TB", category: "SSD", brand: "WD", price: 3290000, oldPrice: 3790000, image: "assets/images/products/wd-blue-sn580-2tb.png", description: "SSD WD Blue SN580 2TB PCIe Gen4 NVMe dung lượng lớn, phù hợp gaming.", stock: 24, isNew: false, isHot: false, isSale: false, storageType: "NVMe", powerConsumption: 8 },
  { id: 13, name: "DeepCool PK750D 750W", category: "PSU", brand: "DeepCool", price: 1690000, oldPrice: 1890000, image: "assets/images/products/deepcool-pk750d-750w.png", description: "Nguồn DeepCool PK750D 750W 80 Plus Bronze tải ổn định cấu hình gaming.", stock: 21, isNew: false, isHot: false, isSale: true, wattage: 750, powerConsumption: 0 },
  { id: 14, name: "Corsair RM850e 850W", category: "PSU", brand: "Corsair", price: 2890000, oldPrice: 3190000, image: "assets/images/products/corsair-rm850e-850w.png", description: "Nguồn Full Modular Corsair RM850e 850W 80 Plus Gold ATX 3.0 PCIe 5.0.", stock: 11, isNew: false, isHot: false, isSale: false, wattage: 850, powerConsumption: 0 },
  { id: 15, name: "DeepCool CH370", category: "Case", brand: "DeepCool", price: 1490000, oldPrice: 1690000, image: "assets/images/products/deepcool-ch370.png", description: "Vỏ case DeepCool CH370 Micro-ATX nhỏ gọn, kính cường lực, GPU 320mm.", stock: 17, isNew: false, isHot: false, isSale: true, formFactor: "mATX", gpuSupport: 320, powerConsumption: 0 },
  { id: 16, name: "NZXT H5 Flow", category: "Case", brand: "NZXT", price: 2190000, oldPrice: 2490000, image: "assets/images/products/nzxt-h5-flow.png", description: "Vỏ case NZXT H5 Flow ATX Mid-Tower luồng khí tối ưu, GPU support 365mm.", stock: 10, isNew: false, isHot: false, isSale: false, formFactor: "ATX", gpuSupport: 365, powerConsumption: 0 },
  { id: 17, name: "DeepCool AK620", category: "Cooler", brand: "DeepCool", price: 1490000, oldPrice: 1690000, image: "assets/images/products/deepcool-ak620.png", description: "Tản nhiệt khí DeepCool AK620 Dual-Tower 6 ống đồng tản nhiệt tối ưu.", stock: 16, isNew: false, isHot: true, isSale: true, powerConsumption: 10 },
  { id: 18, name: "DeepCool LS520 SE 240", category: "Cooler", brand: "DeepCool", price: 1890000, oldPrice: 2190000, image: "assets/images/products/deepcool-ls520-se-240.png", description: "Tản nhiệt nước AIO DeepCool LS520 SE 240mm ARGB làm mát hiệu suất cao.", stock: 13, isNew: false, isHot: false, isSale: false, powerConsumption: 15 },
  { id: 19, name: "Kingston NV2 1TB", category: "SSD", brand: "Kingston", price: 1590000, oldPrice: 1790000, image: "assets/images/products/kingston-nv2-1tb.png", description: "SSD Kingston NV2 1TB PCIe 4.0 NVMe M.2 2280 tốc độ cao, giá tối ưu.", stock: 30, isNew: false, isHot: true, isSale: true, storageType: "NVMe", powerConsumption: 7 },
  { id: 20, name: "AOC 25G3ZM 24.5 240Hz", category: "Monitor", brand: "AOC", price: 3990000, oldPrice: 4590000, image: "assets/images/products/aoc-25g3zm.png", description: "Màn hình gaming AOC 25G3ZM 24.5 inch FHD 240Hz 0.5ms FreeSync Premium.", stock: 14, isNew: false, isHot: false, isSale: false, powerConsumption: 35 },
  { id: 21, name: "Keychron C3 Pro", category: "Keyboard", brand: "Keychron", price: 1390000, oldPrice: 1590000, image: "assets/images/products/keychron-c3-pro.png", description: "Bàn phím cơ Keychron C3 Pro TKL QMK/VIA Gasket mount switch đỏ êm ái.", stock: 22, isNew: false, isHot: false, isSale: true, powerConsumption: 5 },
  { id: 22, name: "Logitech G304", category: "Mouse", brand: "Logitech", price: 790000, oldPrice: 990000, image: "assets/images/products/logitech-g304.png", description: "Chuột không dây gaming Logitech G304 Lightspeed cảm biến HERO 12K.", stock: 32, isNew: false, isHot: false, isSale: true, powerConsumption: 3 },
  { id: 23, name: "HyperX Cloud III", category: "Headset", brand: "HyperX", price: 1990000, oldPrice: 2290000, image: "assets/images/products/hyperx-cloud-iii.png", description: "Tai nghe gaming HyperX Cloud III âm thanh DTS Spatial Audio đệm mút siêu êm.", stock: 18, isNew: false, isHot: false, isSale: false, powerConsumption: 3 },
  { id: 24, name: "Seagate Barracuda 2TB", category: "HDD", brand: "Seagate", price: 1590000, oldPrice: 1790000, image: "assets/images/products/seagate-barracuda-2tb.png", description: "Ổ cứng HDD Seagate BarraCuda 2TB 3.5 inch 7200RPM 256MB Cache lưu trữ lớn.", stock: 20, isNew: false, isHot: false, isSale: true, storageType: "HDD", powerConsumption: 8 }
];

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function main() {
  console.log("Seeding database theo ERD mới...");

  // 1. Category
  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, iconUrl: cat.iconUrl, description: cat.description },
      create: cat
    });
    categoryMap.set(cat.name, record.id);
  }
  console.log(`✓ ${categoriesData.length} danh mục.`);

  // 2. Staff (ADMIN | STAFF)
  const admin = await prisma.staff.upsert({
    where: { email: "admin@pcforge.vn" },
    update: {},
    create: {
      employeeCode: "ADM-001",
      email: "admin@pcforge.vn",
      passwordHash: await bcrypt.hash("Admin@123456", 10),
      fullName: "Quản Trị Viên Hệ Thống",
      phone: "0900000001",
      role: "ADMIN"
    }
  });
  await prisma.staff.upsert({
    where: { email: "staff@pcforge.vn" },
    update: {},
    create: {
      employeeCode: "EMP-001",
      email: "staff@pcforge.vn",
      passwordHash: await bcrypt.hash("Staff@123456", 10),
      fullName: "Nguyễn Văn Thu Ngân",
      phone: "0900000002",
      role: "STAFF"
    }
  });
  console.log("✓ Tài khoản nhân viên (Staff).");

  // 3. Product + ProductSpec + tồn kho ban đầu qua InventoryTransaction (IMPORT)
  for (const p of productsData) {
    const categoryId = categoryMap.get(p.category)!;
    const exists = await prisma.product.findUnique({ where: { id: p.id } });
    if (exists) continue;

    await prisma.product.create({
      data: {
        id: p.id,
        categoryId,
        name: p.name,
        slug: `${slugify(p.name)}-${p.id}`,
        brand: p.brand,
        price: p.price,
        // Theo ERD mới không còn cột isSale: sản phẩm "khuyến mãi" = có oldPrice > price
        oldPrice: p.isSale ? p.oldPrice : null,
        stock: 0,
        image: p.image,
        description: p.description,
        isNew: p.isNew,
        isHot: p.isHot,
        spec: {
          create: {
            socket: p.socket ?? null,
            ramType: p.ramType ?? null,
            formFactor: p.formFactor ?? null,
            storageType: p.storageType ?? null,
            powerConsumption: p.powerConsumption ?? null,
            wattage: p.wattage ?? null,
            recommendedPSU: p.recommendedPSU ?? null,
            gpuLength: p.gpuLength ?? null,
            gpuSupport: p.gpuSupport ?? null
          }
        }
      }
    });

    if (p.stock > 0) {
      // Trigger inv_apply sẽ tự cập nhật Product.stock = stockAfter
      await prisma.inventoryTransaction.create({
        data: {
          productId: p.id,
          createdByStaffId: admin.id,
          type: "IMPORT",
          quantityChange: p.stock,
          stockAfter: p.stock,
          reason: "Nhập kho ban đầu"
        }
      });
    }
  }
  console.log(`✓ ${productsData.length} sản phẩm + thông số kỹ thuật + phiếu nhập kho.`);

  // 4. Customer
  const customer = await prisma.customer.upsert({
    where: { email: "customer@pcforge.vn" },
    update: {},
    create: {
      email: "customer@pcforge.vn",
      passwordHash: await bcrypt.hash("Customer@123456", 10),
      fullName: "Trần Minh Quân",
      phone: "0905123456",
      defaultShippingAddress: "123 Nguyễn Văn Linh, Hải Châu, Đà Nẵng",
      emailVerifiedAt: new Date()
    }
  });
  console.log("✓ Tài khoản khách hàng.");

  // 5. Đánh giá mẫu
  const reviews = [
    { productId: 1, rating: 5, comment: "CPU chơi game cực mượt, nhiệt độ ổn định." },
    { productId: 4, rating: 5, comment: "Card chạy 2K max setting rất ngon." },
    { productId: 22, rating: 4, comment: "Chuột nhẹ, pin trâu, giá hợp lý." }
  ];
  for (const r of reviews) {
    await prisma.productReview.upsert({
      where: { productId_customerId: { productId: r.productId, customerId: customer.id } },
      update: {},
      create: { ...r, customerId: customer.id }
    });
  }
  console.log("✓ Đánh giá sản phẩm mẫu.");

  console.log("\nTài khoản demo:");
  console.log("   - ADMIN:    admin@pcforge.vn    / Admin@123456");
  console.log("   - STAFF:    staff@pcforge.vn    / Staff@123456");
  console.log("   - CUSTOMER: customer@pcforge.vn / Customer@123456");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
