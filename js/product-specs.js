/**
 * Bảng thông số kỹ thuật chi tiết của từng linh kiện (theo id sản phẩm).
 * Các thông số dùng để kiểm tra tương thích (socket, ramType, formFactor, storageType,
 * powerConsumption, wattage, recommendedPSU, gpuLength, gpuSupport) nằm trong bảng
 * ProductSpec của CSDL và được ghép tự động – KHÔNG lặp lại ở đây.
 *
 * Cấu trúc: { [productId]: [ [tênNhóm, [[nhãn, giáTrị], ...]], ... ] }
 */
const PRODUCT_SPECS = {
  // ============================== CPU ==============================
  1: [
    ["Hiệu năng", [
      ["Số nhân / luồng", "8 nhân / 16 luồng"],
      ["Xung nhịp cơ bản", "4.2 GHz"],
      ["Xung nhịp tối đa (Boost)", "5.0 GHz"],
      ["Bộ nhớ đệm L2", "8 MB"],
      ["Bộ nhớ đệm L3", "96 MB (AMD 3D V-Cache)"],
      ["Kiến trúc", "Zen 4"],
      ["Tiến trình", "TSMC 5nm"]
    ]],
    ["Bộ nhớ & Kết nối", [
      ["Tốc độ RAM hỗ trợ", "DDR5-5200 (chính thức), hỗ trợ AMD EXPO"],
      ["Số kênh bộ nhớ", "2 kênh (Dual-channel)"],
      ["Chuẩn PCIe", "PCIe 5.0"]
    ]],
    ["Khác", [
      ["Đồ họa tích hợp", "AMD Radeon Graphics (2 CU)"],
      ["Mở khóa ép xung", "Có (PBO, Curve Optimizer)"],
      ["Tản nhiệt kèm theo", "Không"]
    ]]
  ],
  2: [
    ["Hiệu năng", [
      ["Số nhân / luồng", "6 nhân / 12 luồng"],
      ["Xung nhịp cơ bản", "3.8 GHz"],
      ["Xung nhịp tối đa (Boost)", "5.1 GHz"],
      ["Bộ nhớ đệm L2", "6 MB"],
      ["Bộ nhớ đệm L3", "32 MB"],
      ["Kiến trúc", "Zen 4"],
      ["Tiến trình", "TSMC 5nm"]
    ]],
    ["Bộ nhớ & Kết nối", [
      ["Tốc độ RAM hỗ trợ", "DDR5-5200 (chính thức), hỗ trợ AMD EXPO"],
      ["Số kênh bộ nhớ", "2 kênh (Dual-channel)"],
      ["Chuẩn PCIe", "PCIe 5.0"]
    ]],
    ["Khác", [
      ["Đồ họa tích hợp", "AMD Radeon Graphics (2 CU)"],
      ["Mở khóa ép xung", "Có"],
      ["Tản nhiệt kèm theo", "AMD Wraith Stealth"]
    ]]
  ],
  3: [
    ["Hiệu năng", [
      ["Số nhân / luồng", "10 nhân (6P + 4E) / 16 luồng"],
      ["Xung P-core (cơ bản / tối đa)", "2.5 GHz / 4.6 GHz"],
      ["Xung E-core (cơ bản / tối đa)", "1.8 GHz / 3.3 GHz"],
      ["Bộ nhớ đệm L2", "9.5 MB"],
      ["Bộ nhớ đệm L3 (Intel Smart Cache)", "20 MB"],
      ["Kiến trúc", "Raptor Lake"],
      ["Tiến trình", "Intel 7"]
    ]],
    ["Điện năng", [
      ["Công suất cơ bản (PBP)", "65W"],
      ["Công suất Turbo tối đa (MTP)", "148W"]
    ]],
    ["Bộ nhớ & Kết nối", [
      ["Tốc độ RAM hỗ trợ", "DDR5-4800 / DDR4-3200"],
      ["Dung lượng RAM tối đa", "192 GB"],
      ["Chuẩn PCIe", "PCIe 5.0 & 4.0 (20 lane)"]
    ]],
    ["Khác", [
      ["Đồ họa tích hợp", "Không (dòng F – cần card đồ họa rời)"],
      ["Mở khóa ép xung", "Không"],
      ["Tản nhiệt kèm theo", "Intel Laminar RM1"]
    ]]
  ],

  // ============================== GPU ==============================
  4: [
    ["Nhân đồ họa", [
      ["GPU", "NVIDIA GeForce RTX 4070 SUPER (AD104)"],
      ["Kiến trúc", "Ada Lovelace"],
      ["Số nhân CUDA", "7,168"],
      ["Xung nhịp Boost", "2,475 MHz (OC mode 2,550 MHz)"],
      ["Công nghệ", "Ray Tracing thế hệ 3, DLSS 3 Frame Generation, NVIDIA Reflex"]
    ]],
    ["Bộ nhớ", [
      ["Dung lượng VRAM", "12 GB GDDR6X"],
      ["Giao tiếp bộ nhớ", "192-bit"],
      ["Tốc độ bộ nhớ", "21 Gbps"]
    ]],
    ["Kết nối", [
      ["Chuẩn giao tiếp", "PCI Express 4.0 x16"],
      ["Cổng xuất hình", "1x HDMI 2.1a, 3x DisplayPort 1.4a"],
      ["Màn hình tối đa", "4"],
      ["Đầu cấp nguồn", "1x 8-pin"]
    ]],
    ["Thiết kế", [
      ["Tản nhiệt", "2 quạt Axial-tech, thiết kế 2.5 slot"]
    ]]
  ],
  5: [
    ["Nhân đồ họa", [
      ["GPU", "NVIDIA GeForce RTX 5070 (GB205)"],
      ["Kiến trúc", "Blackwell"],
      ["Số nhân CUDA", "6,144"],
      ["Xung nhịp Boost", "2,512 MHz"],
      ["Công nghệ", "Ray Tracing thế hệ 4, DLSS 4 Multi Frame Generation, NVIDIA Reflex 2"]
    ]],
    ["Bộ nhớ", [
      ["Dung lượng VRAM", "12 GB GDDR7"],
      ["Giao tiếp bộ nhớ", "192-bit"],
      ["Tốc độ bộ nhớ", "28 Gbps"]
    ]],
    ["Kết nối", [
      ["Chuẩn giao tiếp", "PCI Express 5.0 x16"],
      ["Cổng xuất hình", "1x HDMI 2.1b, 3x DisplayPort 2.1b"],
      ["Màn hình tối đa", "4"],
      ["Đầu cấp nguồn", "1x 16-pin (12V-2x6)"]
    ]]
  ],
  6: [
    ["Nhân đồ họa", [
      ["GPU", "NVIDIA GeForce RTX 4060 Ti (AD106)"],
      ["Kiến trúc", "Ada Lovelace"],
      ["Số nhân CUDA", "4,352"],
      ["Xung nhịp Boost", "2,535 MHz"],
      ["Công nghệ", "Ray Tracing thế hệ 3, DLSS 3 Frame Generation, NVIDIA Reflex"]
    ]],
    ["Bộ nhớ", [
      ["Dung lượng VRAM", "8 GB GDDR6"],
      ["Giao tiếp bộ nhớ", "128-bit"],
      ["Tốc độ bộ nhớ", "18 Gbps"]
    ]],
    ["Kết nối", [
      ["Chuẩn giao tiếp", "PCI Express 4.0 x8"],
      ["Cổng xuất hình", "1x HDMI 2.1a, 3x DisplayPort 1.4a"],
      ["Màn hình tối đa", "4"],
      ["Đầu cấp nguồn", "1x 8-pin"]
    ]],
    ["Thiết kế", [
      ["Tản nhiệt", "2 quạt TORX Fan 4.0, thiết kế 2 slot"]
    ]]
  ],

  // ============================== RAM ==============================
  7: [
    ["Thông số bộ nhớ", [
      ["Dung lượng", "32 GB (Kit 2 x 16 GB)"],
      ["Bus (tốc độ)", "5600 MT/s"],
      ["Độ trễ (Timing)", "CL36 (36-36-36-76)"],
      ["Điện áp", "1.25V"],
      ["Hồ sơ ép xung", "Intel XMP 3.0"]
    ]],
    ["Thiết kế", [
      ["Dạng module", "DIMM 288-pin"],
      ["Tản nhiệt", "Nhôm (Low-profile)"],
      ["Đèn LED", "Không"]
    ]]
  ],
  8: [
    ["Thông số bộ nhớ", [
      ["Dung lượng", "16 GB (1 x 16 GB)"],
      ["Bus (tốc độ)", "3200 MT/s"],
      ["Độ trễ (Timing)", "CL16"],
      ["Điện áp", "1.35V"],
      ["Hồ sơ ép xung", "Intel XMP 2.0 / Plug N Play"]
    ]],
    ["Thiết kế", [
      ["Dạng module", "DIMM 288-pin"],
      ["Tản nhiệt", "Nhôm Low-profile"],
      ["Đèn LED", "Không"]
    ]]
  ],

  // ============================ MAINBOARD ==========================
  9: [
    ["Nền tảng", [
      ["Chipset", "AMD B650"],
      ["CPU hỗ trợ", "AMD Ryzen 7000 / 8000 / 9000 Series"]
    ]],
    ["Bộ nhớ", [
      ["Số khe RAM", "4 khe DIMM"],
      ["Dung lượng tối đa", "192 GB"],
      ["Tốc độ hỗ trợ", "Lên đến DDR5-7200+ (OC)"]
    ]],
    ["Mở rộng & Lưu trữ", [
      ["Khe PCIe x16", "1x PCIe 4.0 x16"],
      ["Khe M.2", "2x M.2 PCIe 4.0 x4"],
      ["Cổng SATA", "4x SATA 6Gb/s"]
    ]],
    ["Kết nối", [
      ["Mạng LAN", "Realtek 2.5Gbps"],
      ["Wi-Fi / Bluetooth", "Wi-Fi 6E / Bluetooth 5.3"],
      ["Kích thước", "244 x 244 mm"]
    ]]
  ],
  10: [
    ["Nền tảng", [
      ["Chipset", "Intel B760"],
      ["CPU hỗ trợ", "Intel Core thế hệ 12 / 13 / 14"]
    ]],
    ["Bộ nhớ", [
      ["Số khe RAM", "4 khe DIMM"],
      ["Dung lượng tối đa", "128 GB"],
      ["Tốc độ hỗ trợ", "Lên đến DDR4-5333 (OC)"]
    ]],
    ["Mở rộng & Lưu trữ", [
      ["Khe PCIe x16", "1x PCIe 4.0 x16"],
      ["Khe M.2", "2x M.2 PCIe 4.0 x4"],
      ["Cổng SATA", "4x SATA 6Gb/s"]
    ]],
    ["Kết nối", [
      ["Mạng LAN", "Realtek 2.5Gbps"],
      ["Wi-Fi / Bluetooth", "Không"],
      ["Xuất hình onboard", "HDMI, DisplayPort, D-Sub"]
    ]]
  ],

  // ============================== SSD ==============================
  11: [
    ["Hiệu năng", [
      ["Dung lượng", "1 TB"],
      ["Tốc độ đọc tuần tự", "Lên đến 5,000 MB/s"],
      ["Tốc độ ghi tuần tự", "Lên đến 4,200 MB/s"]
    ]],
    ["Thông số", [
      ["Chuẩn kết nối chi tiết", "PCIe 4.0 x4 / PCIe 5.0 x2, NVMe 2.0"],
      ["Kích thước", "M.2 2280"],
      ["Loại NAND", "Samsung V-NAND TLC"],
      ["Bộ nhớ đệm", "Host Memory Buffer (HMB)"],
      ["Độ bền ghi (TBW)", "600 TB"],
      ["Bảo hành", "5 năm"]
    ]]
  ],
  12: [
    ["Hiệu năng", [
      ["Dung lượng", "2 TB"],
      ["Tốc độ đọc tuần tự", "Lên đến 4,150 MB/s"],
      ["Tốc độ ghi tuần tự", "Lên đến 4,150 MB/s"]
    ]],
    ["Thông số", [
      ["Chuẩn kết nối chi tiết", "PCIe 4.0 x4, NVMe"],
      ["Kích thước", "M.2 2280"],
      ["Loại NAND", "3D TLC NAND"],
      ["Độ bền ghi (TBW)", "900 TB"],
      ["Bảo hành", "5 năm"]
    ]]
  ],
  19: [
    ["Hiệu năng", [
      ["Dung lượng", "1 TB"],
      ["Tốc độ đọc tuần tự", "Lên đến 3,500 MB/s"],
      ["Tốc độ ghi tuần tự", "Lên đến 2,100 MB/s"]
    ]],
    ["Thông số", [
      ["Chuẩn kết nối chi tiết", "PCIe 4.0 x4, NVMe"],
      ["Kích thước", "M.2 2280"],
      ["Độ bền ghi (TBW)", "320 TB"],
      ["Bảo hành", "3 năm"]
    ]]
  ],

  // ============================== HDD ==============================
  24: [
    ["Thông số", [
      ["Dung lượng", "2 TB"],
      ["Kích thước", "3.5 inch"],
      ["Giao tiếp", "SATA III 6Gb/s"],
      ["Tốc độ vòng quay", "7200 RPM"],
      ["Bộ nhớ đệm (Cache)", "256 MB"],
      ["Tốc độ truyền tối đa", "Lên đến 220 MB/s"]
    ]]
  ],

  // ============================== PSU ==============================
  13: [
    ["Thông số điện", [
      ["Chứng nhận hiệu suất", "80 Plus Bronze"],
      ["Chuẩn", "ATX 12V"],
      ["Điện áp đầu vào", "100–240V AC"],
      ["Bảo vệ", "OVP, UVP, OPP, SCP, OTP"]
    ]],
    ["Thiết kế", [
      ["Kiểu dây", "Dây liền (Non-modular)"],
      ["Quạt làm mát", "120 mm"],
      ["Đầu cấp nguồn GPU", "4x PCIe 6+2 pin"]
    ]]
  ],
  14: [
    ["Thông số điện", [
      ["Chứng nhận hiệu suất", "80 Plus Gold"],
      ["Chuẩn", "ATX 3.0, PCIe 5.0"],
      ["Đầu cấp nguồn GPU", "1x 12VHPWR (600W) + PCIe 6+2 pin"],
      ["Điện áp đầu vào", "100–240V AC"]
    ]],
    ["Thiết kế", [
      ["Kiểu dây", "Full Modular"],
      ["Quạt làm mát", "120 mm Fluid Dynamic Bearing"],
      ["Chế độ quạt", "Zero RPM khi tải thấp"],
      ["Bảo hành", "7 năm"]
    ]]
  ],

  // ============================== CASE =============================
  15: [
    ["Kích thước & Hỗ trợ", [
      ["Loại case", "Micro Tower"],
      ["Chiều cao tản CPU tối đa", "167 mm"],
      ["Radiator hỗ trợ", "Trước tối đa 360 mm, trên tối đa 240 mm"]
    ]],
    ["Thiết kế", [
      ["Mặt hông", "Kính cường lực"],
      ["Quạt kèm theo", "1x 120 mm (phía sau)"],
      ["Cổng I/O", "USB 3.0, USB 2.0, Audio"]
    ]]
  ],
  16: [
    ["Kích thước & Hỗ trợ", [
      ["Loại case", "ATX Mid-Tower"],
      ["Chiều cao tản CPU tối đa", "165 mm"],
      ["Radiator hỗ trợ", "Trước tối đa 280 mm, trên tối đa 240 mm"]
    ]],
    ["Thiết kế", [
      ["Mặt hông", "Kính cường lực"],
      ["Mặt trước", "Lưới thoáng khí (Mesh)"],
      ["Quạt kèm theo", "2x 120 mm"],
      ["Cổng I/O", "1x USB-C 3.2 Gen1, 1x USB-A 3.2 Gen1, Audio"]
    ]]
  ],

  // ============================= COOLER ============================
  17: [
    ["Thông số", [
      ["Loại tản nhiệt", "Tản khí Dual-Tower"],
      ["Ống dẫn nhiệt", "6 ống đồng Ø6 mm"],
      ["Quạt", "2x FK120 – 120 mm, 500–1850 RPM"],
      ["Khả năng tản nhiệt (TDP)", "260W"],
      ["Chiều cao", "160 mm"]
    ]],
    ["Tương thích", [
      ["Socket hỗ trợ", "Intel LGA1700 / 1200 / 115x, AMD AM5 / AM4"]
    ]]
  ],
  18: [
    ["Thông số", [
      ["Loại tản nhiệt", "Tản nước AIO 240 mm"],
      ["Quạt", "2x FC120 ARGB – 120 mm, 500–2250 RPM"],
      ["Tốc độ bơm", "3100 RPM"],
      ["Kích thước radiator", "282 x 120 x 27 mm"],
      ["Đèn LED", "ARGB"]
    ]],
    ["Tương thích", [
      ["Socket hỗ trợ", "Intel LGA1700 / 1200 / 115x, AMD AM5 / AM4"]
    ]]
  ],

  // ============================ MONITOR ============================
  20: [
    ["Hiển thị", [
      ["Kích thước", "24.5 inch"],
      ["Độ phân giải", "1920 x 1080 (Full HD)"],
      ["Tấm nền", "VA"],
      ["Tần số quét", "240 Hz"],
      ["Thời gian phản hồi", "0.5 ms (MPRT)"],
      ["Độ sáng", "300 nits"],
      ["Độ tương phản", "3000:1"]
    ]],
    ["Tính năng & Kết nối", [
      ["Đồng bộ hình ảnh", "AMD FreeSync Premium"],
      ["Cổng kết nối", "2x HDMI 2.0, 1x DisplayPort 1.4"]
    ]]
  ],

  // ============================ KEYBOARD ===========================
  21: [
    ["Thông số", [
      ["Layout", "TKL (87 phím)"],
      ["Switch", "Keychron Super Red (Linear)"],
      ["Kết nối", "Có dây USB Type-C"],
      ["Firmware", "QMK / VIA (tùy chỉnh phím)"],
      ["Kiểu lắp", "Gasket mount"],
      ["Keycap", "ABS Double-shot"],
      ["Đèn nền", "LED (RGB hoặc đỏ tùy phiên bản)"]
    ]]
  ],

  // ============================== MOUSE ============================
  22: [
    ["Thông số", [
      ["Cảm biến", "HERO 12K"],
      ["Độ phân giải (DPI)", "200 – 12,000 DPI"],
      ["Kết nối", "Không dây LIGHTSPEED 2.4 GHz (độ trễ 1 ms)"],
      ["Số nút", "6 nút lập trình được"],
      ["Trọng lượng", "99 g"],
      ["Pin", "1x AA – lên đến 250 giờ"]
    ]]
  ],

  // ============================= HEADSET ===========================
  23: [
    ["Âm thanh", [
      ["Driver", "53 mm, đặt nghiêng"],
      ["Dải tần", "10 Hz – 21 kHz"],
      ["Âm thanh vòm", "DTS Headphone:X Spatial Audio"]
    ]],
    ["Micro & Kết nối", [
      ["Micro", "10 mm, tháo rời, khử ồn"],
      ["Kết nối", "3.5 mm, USB-C, USB-A"],
      ["Trọng lượng", "~310 g"]
    ]]
  ]
};

/** Trả về các nhóm thông số chi tiết của sản phẩm */
function getProductSpecGroups(p) {
  return PRODUCT_SPECS[p.id] || [];
}
