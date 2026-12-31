export interface ProductTier {
  minQuantity: number;
  unitPrice: number;
}

export interface ProductOption {
  id: string;
  label: string;
  sku: string;
  price: number;
  stockQuantity: number;
  tiers: ProductTier[];
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  brand: string;
  shortDescription: string;
  description: string;
  badge?: string;
  accentTone: string;
  image?: string;
  isFeatured: boolean;
  specs: Array<{ label: string; value: string }>;
  options: ProductOption[];
}

export interface CatalogCategoryItem {
  slug: string;
  name: string;
  subtitle: string;
  tag: string;
}

export interface CatalogBundle {
  id: string;
  slug: string;
  name: string;
  bundleType: string;
  description: string;
  regularValue: number;
  price: number;
  idealFor: string;
  items: Array<{ name: string; quantity: string }>;
}

export const CATALOG_CATEGORIES: CatalogCategoryItem[] = [
  {
    slug: "paper-books",
    name: "Paper & exercise books",
    subtitle: "Double A 80gsm reams, 40 & 60-leaf books, executive notepads",
    tag: "Most ordered",
  },
  {
    slug: "writing",
    name: "Pens, markers & highlighters",
    subtitle: "Ballpoint packs, whiteboard markers, fine-liners & refills",
    tag: "Packs of 12",
  },
  {
    slug: "desk-tools",
    name: "Staplers, files & desk tools",
    subtitle: "Heavy-duty staplers, arch files, binders, erasers & scissors",
    tag: "Office ready",
  },
  {
    slug: "print-ink",
    name: "Printers, ink & toner",
    subtitle: "Original HP & Canon cartridges, laser toners, photo paper",
    tag: "Bulk tiers",
  },
];

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    id: "double-a-a4",
    slug: "double-a-a4-paper",
    name: "Double A A4 Copy Paper",
    categorySlug: "paper-books",
    categoryName: "Paper & exercise books",
    brand: "Double A",
    shortDescription: "Bright white 80gsm copy paper engineered for jam-free printing.",
    description:
      "Premium 80gsm bright white A4 paper designed for crisp double-sided laser printing, photocopying, and official school/office documentation. High smoothness reduces toner usage and prevents paper jams.",
    badge: "Bestseller",
    accentTone: "from-[#EDE6D8] to-[#F7F3EA]",
    image: "/images/prod-a4-paper.jpg",
    isFeatured: true,
    specs: [
      { label: "Weight", value: "80 gsm" },
      { label: "Size", value: "A4 (210 × 297 mm)" },
      { label: "Sheets per ream", value: "500 sheets" },
      { label: "Compatibility", value: "Laser, Inkjet & Copier" },
    ],
    options: [
      {
        id: "double-a-ream",
        label: "Ream (500 sheets)",
        sku: "DM-PAP-080-RM",
        price: 9200,
        stockQuantity: 4,
        tiers: [
          { minQuantity: 5, unitPrice: 8600 },
          { minQuantity: 10, unitPrice: 8300 },
        ],
      },
      {
        id: "double-a-box",
        label: "Box (5 reams)",
        sku: "DM-PAP-080-BX",
        price: 43000,
        stockQuantity: 12,
        tiers: [
          { minQuantity: 3, unitPrice: 41500 },
          { minQuantity: 6, unitPrice: 40000 },
        ],
      },
    ],
  },
  {
    id: "bic-cristal-pens",
    slug: "bic-cristal-pens",
    name: "Bic Cristal Office Pens",
    categorySlug: "writing",
    categoryName: "Pens, markers & highlighters",
    brand: "Bic",
    shortDescription: "Smooth medium-point ballpoint pens in classic blue and black.",
    description:
      "Reliable everyday ballpoint pens with a clear hexagonal barrel and precision tungsten-carbide ball tip. Trusted across Nigerian classrooms, exam halls, and executive offices.",
    badge: "School staple",
    accentTone: "from-[#E6E4EE] to-[#F3F2F8]",
    image: "/images/prod-bic-pens.jpg",
    isFeatured: true,
    specs: [
      { label: "Tip size", value: "1.0 mm Medium" },
      { label: "Ink type", value: "Oil-based smooth ink" },
      { label: "Barrel", value: "Clear hexagonal" },
    ],
    options: [
      {
        id: "bic-blue-12",
        label: "Pack of 12 · Blue",
        sku: "DM-PEN-012-BL",
        price: 3600,
        stockQuantity: 34,
        tiers: [
          { minQuantity: 5, unitPrice: 3400 },
          { minQuantity: 10, unitPrice: 3200 },
        ],
      },
      {
        id: "bic-black-12",
        label: "Pack of 12 · Black",
        sku: "DM-PEN-012-BK",
        price: 3600,
        stockQuantity: 28,
        tiers: [
          { minQuantity: 5, unitPrice: 3400 },
          { minQuantity: 10, unitPrice: 3200 },
        ],
      },
      {
        id: "bic-box-50",
        label: "Office Box (50 pens)",
        sku: "DM-PEN-050-BX",
        price: 13200,
        stockQuantity: 14,
        tiers: [{ minQuantity: 4, unitPrice: 12400 }],
      },
    ],
  },
  {
    id: "hp-85a-toner",
    slug: "hp-85a-black-toner",
    name: "HP 85A Black LaserJet Toner",
    categorySlug: "print-ink",
    categoryName: "Printers, ink & toner",
    brand: "HP",
    shortDescription: "Original CE285A black toner cartridge for sharp monochrome prints.",
    description:
      "Genuine HP 85A (CE285A) black LaserJet toner cartridge engineered for consistent page yield and sharp business text. Ideal for school admin offices and corporate print rooms.",
    badge: "Original",
    accentTone: "from-[#F2E3D9] to-[#FAF3EE]",
    isFeatured: true,
    specs: [
      { label: "Model", value: "CE285A (85A)" },
      { label: "Color", value: "Black" },
      { label: "Approx. yield", value: "1,600 pages" },
    ],
    options: [
      {
        id: "hp-85a-unit",
        label: "Single cartridge",
        sku: "DM-TON-085-UN",
        price: 48500,
        stockQuantity: 2,
        tiers: [{ minQuantity: 3, unitPrice: 45000 }],
      },
    ],
  },
  {
    id: "exercise-40-leaf",
    slug: "40-leaf-exercise-books",
    name: "40-Leaf Exercise Books",
    categorySlug: "paper-books",
    categoryName: "Paper & exercise books",
    brand: "Deskmate",
    shortDescription: "Durable ruled exercise books with thick matte covers.",
    description:
      "Cleanly ruled 40-leaf exercise books crafted with smooth cream-white paper that resists ink bleed-through. Built to hold up across an entire school term.",
    accentTone: "from-[#ECE7DD] to-[#F8F5EE]",
    image: "/images/prod-exercise-books.jpg",
    isFeatured: true,
    specs: [
      { label: "Leaves", value: "40 leaves (80 pages)" },
      { label: "Ruling", value: "Wide ruled with margin" },
      { label: "Cover", value: "Matte card stock" },
    ],
    options: [
      {
        id: "exb-40-pack",
        label: "Pack of 20 · Ruled",
        sku: "DM-EXB-040-PK",
        price: 7800,
        stockQuantity: 5,
        tiers: [
          { minQuantity: 5, unitPrice: 7100 },
          { minQuantity: 10, unitPrice: 6800 },
        ],
      },
    ],
  },
  {
    id: "whiteboard-markers",
    slug: "whiteboard-markers-set",
    name: "Whiteboard Markers Set",
    categorySlug: "writing",
    categoryName: "Pens, markers & highlighters",
    brand: "Schneider",
    shortDescription: "Low-odor dry-erase chisel-tip markers in vivid assorted colors.",
    description:
      "High-visibility dry-erase whiteboard markers that wipe cleanly without ghosting. Ideal for lecture halls, classrooms, and executive meeting rooms.",
    accentTone: "from-[#E7E9ED] to-[#F4F5F7]",
    isFeatured: true,
    specs: [
      { label: "Tip shape", value: "Chisel (2–5 mm)" },
      { label: "Odor", value: "Low-odor, xylene-free" },
      { label: "Colors", value: "Black, Blue, Red, Green" },
    ],
    options: [
      {
        id: "mrk-12-assorted",
        label: "Pack of 12 · Assorted",
        sku: "DM-MRK-012-AS",
        price: 6500,
        stockQuantity: 3,
        tiers: [{ minQuantity: 6, unitPrice: 5900 }],
      },
      {
        id: "mrk-12-black",
        label: "Pack of 12 · Black",
        sku: "DM-MRK-012-BK",
        price: 6500,
        stockQuantity: 9,
        tiers: [{ minQuantity: 6, unitPrice: 5900 }],
      },
    ],
  },
  {
    id: "kangaroo-stapler",
    slug: "heavy-duty-desk-stapler",
    name: "Heavy-Duty Desk Stapler",
    categorySlug: "desk-tools",
    categoryName: "Staplers, files & desk tools",
    brand: "Kangaro",
    shortDescription: "All-metal desktop stapler with 1,000 bundled staples.",
    description:
      "Precision steel desktop stapler capable of binding up to 40 sheets effortlessly. Includes a non-slip rubber base and one starter box of 24/6 staples.",
    accentTone: "from-[#EFE8DF] to-[#FAF6EE]",
    image: "/images/prod-stapler.jpg",
    isFeatured: true,
    specs: [
      { label: "Capacity", value: "Up to 40 sheets" },
      { label: "Staple size", value: "24/6 & 26/6" },
      { label: "Construction", value: "All-metal chassis" },
    ],
    options: [
      {
        id: "stp-unit",
        label: "Unit + 1,000 staples",
        sku: "DM-STP-010-UN",
        price: 5400,
        stockQuantity: 16,
        tiers: [{ minQuantity: 5, unitPrice: 4900 }],
      },
    ],
  },
  {
    id: "exercise-60-leaf",
    slug: "60-leaf-exercise-books",
    name: "60-Leaf Exercise Books",
    categorySlug: "paper-books",
    categoryName: "Paper & exercise books",
    brand: "Deskmate",
    shortDescription: "Expanded 60-leaf ruled books for senior secondary subjects.",
    description:
      "Extra-capacity 60-leaf ruled exercise books with stitched binding to keep pages flat and secure all semester.",
    accentTone: "from-[#E8E4DC] to-[#F5F2EB]",
    image: "/images/prod-exercise-books.jpg",
    isFeatured: false,
    specs: [
      { label: "Leaves", value: "60 leaves (120 pages)" },
      { label: "Binding", value: "Thread-stitched" },
    ],
    options: [
      {
        id: "exb-60-pack",
        label: "Pack of 20 · Ruled",
        sku: "DM-EXB-060-PK",
        price: 10800,
        stockQuantity: 19,
        tiers: [{ minQuantity: 5, unitPrice: 9900 }],
      },
    ],
  },
  {
    id: "lever-arch-files",
    slug: "lever-arch-files-a4",
    name: "Lever Arch Files (A4)",
    categorySlug: "desk-tools",
    categoryName: "Staplers, files & desk tools",
    brand: "Esselte",
    shortDescription: "Sturdy laminated A4 spine files with metal compressor bar.",
    description:
      "Executive-grade lever arch files designed for neat long-term document storage in finance, HR, and school registry offices.",
    accentTone: "from-[#E4E3EC] to-[#F2F1F6]",
    isFeatured: false,
    specs: [
      { label: "Size", value: "A4 (75 mm spine)" },
      { label: "Finish", value: "Laminated Ink / Black" },
    ],
    options: [
      {
        id: "fil-5-pack",
        label: "Pack of 5 · Ink/Black",
        sku: "DM-FIL-005-PK",
        price: 16500,
        stockQuantity: 11,
        tiers: [{ minQuantity: 3, unitPrice: 15200 }],
      },
    ],
  },
];

export const CATALOG_BUNDLES: CatalogBundle[] = [
  {
    id: "office-starter-pack",
    slug: "office-starter-pack",
    name: "Executive Office Starter Pack",
    bundleType: "office",
    description:
      "Everything a 5–10 person Lagos office needs for a full month: A4 paper box, smooth pens, whiteboard markers, desk stapler, and arch files.",
    regularValue: 78100,
    price: 72500,
    idealFor: "Startups, SMEs & admin teams",
    items: [
      { name: "Double A A4 Copy Paper (Box of 5 reams)", quantity: "1 box" },
      { name: "Bic Cristal Office Pens (Pack of 12)", quantity: "2 packs" },
      { name: "Whiteboard Markers Set (Pack of 12)", quantity: "1 pack" },
      { name: "Heavy-Duty Desk Stapler + staples", quantity: "1 unit" },
      { name: "Lever Arch Files A4 (Pack of 5)", quantity: "1 pack" },
    ],
  },
  {
    id: "back-to-school-term-pack",
    slug: "back-to-school-term-pack",
    name: "Back-to-School Term Pack",
    bundleType: "school",
    description:
      "Curated term supply kit combining 40 & 60-leaf exercise books, classic blue Bic pens, and dry-erase markers at a bundle discount.",
    regularValue: 28700,
    price: 27800,
    idealFor: "Students, parents & school stores",
    items: [
      { name: "40-Leaf Exercise Books (Pack of 20)", quantity: "1 pack" },
      { name: "60-Leaf Exercise Books (Pack of 20)", quantity: "1 pack" },
      { name: "Bic Cristal Office Pens (Pack of 12)", quantity: "1 pack" },
      { name: "Whiteboard Markers Set (Pack of 12)", quantity: "1 pack" },
    ],
  },
  {
    id: "teachers-classroom-kit",
    slug: "teachers-classroom-kit",
    name: "Teacher's Classroom Supply Kit",
    bundleType: "school",
    description:
      "Keep every classroom prepared with extra markers, exam pens, ruled notebooks, and a reliable desk stapler.",
    regularValue: 37300,
    price: 34500,
    idealFor: "Schools, departments & educators",
    items: [
      { name: "Whiteboard Markers Set (Pack of 12)", quantity: "2 packs" },
      { name: "Bic Cristal Office Pens (Pack of 12 · Blue)", quantity: "2 packs" },
      { name: "Double A A4 Copy Paper (Ream)", quantity: "1 ream" },
      { name: "Heavy-Duty Desk Stapler + staples", quantity: "1 unit" },
    ],
  },
];

export function getEffectiveUnitPrice(
  basePrice: number,
  tiers: ProductTier[],
  quantity: number
): number {
  const matched = [...tiers]
    .sort((a, b) => b.minQuantity - a.minQuantity)
    .find((tier) => quantity >= tier.minQuantity);

  return matched ? matched.unitPrice : basePrice;
}
