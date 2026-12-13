/**
 * Studio product imagery stored in /public/images/ and mapped intelligently
 * so every category and seeded backend product displays distinct, crisp photography.
 */
export const CATEGORY_SHOWCASE = [
  {
    key: "electronics",
    label: "Electronics",
    tagline: "Wireless charging & smart deskware",
    image: "/images/electronics-desk.jpg",
    accent: "#2563eb"
  },
  {
    key: "watches",
    label: "Watches",
    tagline: "Minimalist executive timepieces",
    image: "/images/watches-chrono.jpg",
    accent: "#4f46e5"
  },
  {
    key: "fashion",
    label: "Fashion",
    tagline: "Organic cotton & tailored apparel",
    image: "/images/fashion-apparel.jpg",
    accent: "#7c3aed"
  },
  {
    key: "shoes",
    label: "Shoes",
    tagline: "Eco-knit lifestyle sneakers",
    image: "/images/shoes-sneakers.jpg",
    accent: "#f97316"
  },
  {
    key: "accessories",
    label: "Accessories",
    tagline: "Cork sleeves & travel essentials",
    image: "/images/accessories-sleeve.jpg",
    accent: "#0ea5e9"
  },
  {
    key: "home",
    label: "Home Products",
    tagline: "Soy candles & hammered copperware",
    image: "/images/home-candle-copper.jpg",
    accent: "#ea580c"
  },
  {
    key: "beauty",
    label: "Beauty & Wellness",
    tagline: "Botanical spa & organic tea",
    image: "/images/beauty-wellness.jpg",
    accent: "#8b5cf6"
  },
  {
    key: "hampers",
    label: "Gift Hampers",
    tagline: "Curated corporate welcome boxes",
    image: "/images/hero-hamper.jpg",
    accent: "#1e1b4b"
  }
];

const KEYWORD_IMAGE_RULES = [
  { pattern: /wireless|charger|organizer|electronic|tech|audio|earbud/i, image: "/images/electronics-desk.jpg" },
  { pattern: /watch|chronograph|timepiece/i, image: "/images/watches-chrono.jpg" },
  { pattern: /shoe|sneaker|footwear/i, image: "/images/shoes-sneakers.jpg" },
  { pattern: /shirt|sweater|apparel|fashion|clothing|jacket/i, image: "/images/fashion-apparel.jpg" },
  { pattern: /sleeve|laptop|cork|sunglass|wallet|accessor/i, image: "/images/accessories-sleeve.jpg" },
  { pattern: /flask|bottle|tumbler|hydration|drinkware/i, image: "/images/drinkware-flask.jpg" },
  { pattern: /candle|copper|home|decor/i, image: "/images/home-candle-copper.jpg" },
  { pattern: /notebook|pen|paper|stationery|diary/i, image: "/images/stationery-notebook.jpg" },
  { pattern: /tea|honey|beauty|skin|spa|wellness|organic/i, image: "/images/beauty-wellness.jpg" },
  { pattern: /tote|jute|bag|packaging|box/i, image: "/images/packaging-tote.jpg" },
  { pattern: /hamper|kit|gift/i, image: "/images/hero-hamper.jpg" }
];

const FALLBACK_GALLERY = [
  "/images/electronics-desk.jpg",
  "/images/drinkware-flask.jpg",
  "/images/stationery-notebook.jpg",
  "/images/home-candle-copper.jpg",
  "/images/beauty-wellness.jpg",
  "/images/accessories-sleeve.jpg",
  "/images/packaging-tote.jpg",
  "/images/watches-chrono.jpg",
  "/images/fashion-apparel.jpg",
  "/images/shoes-sneakers.jpg"
];

const isPlaceholderUrl = (url) => {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /placehold\.co|via\.placeholder\.com|placeholder/i.test(trimmed);
};

const stableIndexFromString = (str = "") => {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % FALLBACK_GALLERY.length;
};

/**
 * Resolve a crisp, unique product image.
 * Honors real uploaded URLs (e.g. Cloudinary) while upgrading placeholder/empty URLs
 * to curated studio product photography matched by product name & category.
 */
export const resolveProductImage = (product = {}) => {
  const rawUrl = product.image || product.imageUrl || "";
  if (!isPlaceholderUrl(rawUrl)) {
    return rawUrl;
  }

  const descriptor = `${product.name || ""} ${product.category || ""} ${product.material || ""}`;
  for (const rule of KEYWORD_IMAGE_RULES) {
    if (rule.pattern.test(descriptor)) {
      return rule.image;
    }
  }

  return FALLBACK_GALLERY[stableIndexFromString(product.id || product.name || "")];
};

/**
 * Build a multi-angle/related gallery array for the Product Details page.
 */
export const resolveProductGallery = (product = {}) => {
  const primary = resolveProductImage(product);
  const extras = FALLBACK_GALLERY.filter((img) => img !== primary).slice(0, 3);
  return [primary, ...extras];
};

/**
 * Deterministic display metadata (original price, discount badge, rating)
 * for visual merchandising without altering backend prices.
 */
export const getProductMerchandising = (product = {}) => {
  const seed = stableIndexFromString(String(product.id || product.name || "eco"));
  const discountOptions = [15, 20, 12, 25, 18, 10, 22, 15, 30, 14];
  const ratingOptions = [4.9, 4.8, 4.7, 4.9, 4.6, 4.8, 5.0, 4.7, 4.8, 4.9];
  const reviewOptions = [142, 98, 214, 76, 189, 115, 64, 158, 83, 127];

  const price = Number(product.price) || 0;
  let compareAtPrice = Number(product.originalPrice) || 0;
  let discountPercent = discountOptions[seed];

  if (compareAtPrice > price && price > 0) {
    discountPercent = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
  } else {
    compareAtPrice = price > 0 ? Math.round(price / (1 - discountPercent / 100)) : 0;
  }

  return {
    discountPercent,
    compareAtPrice,
    rating: product.rating || ratingOptions[seed],
    reviewCount: product.reviewCount || reviewOptions[seed]
  };
};
