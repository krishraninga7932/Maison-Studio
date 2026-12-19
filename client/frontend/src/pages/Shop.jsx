import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import {
  SlidersHorizontal,
  X,
  Search,
  RotateCcw,
  Check,
  Columns2,
  Columns3,
  Columns4,
  Rows2,
  Grid2X2,
  Heart,
  ShoppingBag,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Ruler,
  Leaf,
  Truck,
  RefreshCw,
  ShieldCheck,
  HelpCircle,
} from "lucide-react";

const PAGE_SIZE = 50;
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

const compareSizes = (a = "", b = "") => {
  const cleanA = String(a).trim();
  const cleanB = String(b).trim();
  const upperA = cleanA.toUpperCase();
  const upperB = cleanB.toUpperCase();

  const idxA = SIZE_ORDER.indexOf(upperA);
  const idxB = SIZE_ORDER.indexOf(upperB);
  if (idxA !== -1 && idxB !== -1) return idxA - idxB;
  if (idxA !== -1) return -1;
  if (idxB !== -1) return 1;

  const matchA = cleanA.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z"]*)/);
  const matchB = cleanB.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z"]*)/);

  if (matchA && matchB) {
    const unitA = matchA[2].toLowerCase();
    const unitB = matchB[2].toLowerCase();
    if (unitA !== unitB) return unitA.localeCompare(unitB);

    const numDiff = parseFloat(matchA[1]) - parseFloat(matchB[1]);
    if (numDiff !== 0) return numDiff;
  } else if (matchA) {
    return -1;
  } else if (matchB) {
    return 1;
  }

  return cleanA.localeCompare(cleanB, undefined, {
    numeric: true,
    sensitivity: "base",
  });
};

// Base color families for automatic grouping (zero extra work for Admin)
const COLOR_FAMILIES = {
  Black: { name: "Black", code: "#141414", isLight: false, order: 1 },
  White: { name: "White", code: "#FFFFFF", isLight: true, order: 2 },
  Grey: { name: "Grey", code: "#B8B8B8", isLight: true, order: 3 },
  Beige: { name: "Beige", code: "#D6C7B2", isLight: true, order: 4 },
  Brown: { name: "Brown", code: "#7B4B2A", isLight: false, order: 5 },
  Blue: { name: "Blue", code: "#1F5AA6", isLight: false, order: 6 },
  Green: { name: "Green", code: "#4E6446", isLight: false, order: 7 },
  Red: { name: "Red", code: "#B8292F", isLight: false, order: 8 },
  Pink: { name: "Pink", code: "#F1C6D3", isLight: true, order: 9 },
  Purple: { name: "Purple", code: "#6D4C82", isLight: false, order: 10 },
  Yellow: { name: "Yellow", code: "#E5B82A", isLight: true, order: 11 },
  Orange: { name: "Orange", code: "#D97828", isLight: false, order: 12 },
  Gold: { name: "Gold", code: "#D4AF37", isLight: true, order: 13 },
  Silver: { name: "Silver", code: "#C8C8C8", isLight: true, order: 14 },
  Multi: {
    name: "Multi",
    code: "conic-gradient(#D97828 0deg 90deg, #4E6446 90deg 180deg, #1F5AA6 180deg 270deg, #F1C6D3 270deg 360deg)",
    isLight: false,
    order: 15,
  },
};

const BASE_WORD_TO_FAMILY = {
  black: "Black",
  white: "White",
  grey: "Grey",
  gray: "Grey",
  beige: "Beige",
  cream: "Beige",
  brown: "Brown",
  tan: "Brown",
  blue: "Blue",
  navy: "Blue",
  green: "Green",
  olive: "Green",
  red: "Red",
  pink: "Pink",
  purple: "Purple",
  violet: "Purple",
  yellow: "Yellow",
  orange: "Orange",
  gold: "Gold",
  silver: "Silver",
  multi: "Multi",
};

const SHADE_KEYWORDS = [
  {
    family: "Multi",
    words: [
      "multi",
      "stripe",
      "plaid",
      "gingham",
      "check",
      "floral",
      "camo",
      "tie-dye",
      "leopard",
      "tortoise",
      "print",
    ],
  },
  { family: "Gold", words: ["rose gold", "gold", "brass", "gilded"] },
  {
    family: "Silver",
    words: ["silver", "rhodium", "platinum", "chrome", "sterling"],
  },
  {
    family: "Brown",
    words: [
      "brown",
      "espresso",
      "chocolate",
      "mocha",
      "butterscotch",
      "cognac",
      "chestnut",
      "camel",
      "caramel",
      "walnut",
      "mahogany",
      "cocoa",
      "coffee",
      "cinnamon",
      "taupe",
      "saddle",
      "toffee",
      "bronze",
      "tobacco",
      "pecan",
      "hazelnut",
      "umber",
      "sienna",
      "truffle",
      "bark",
      "russet",
      "acorn",
      "fawn",
      "tan",
    ],
  },
  {
    family: "Blue",
    words: [
      "blue",
      "navy",
      "cobalt",
      "denim",
      "indigo",
      "cerulean",
      "sapphire",
      "azure",
      "midnight",
      "marine",
      "periwinkle",
      "sky",
      "ocean",
      "teal",
    ],
  },
  {
    family: "Green",
    words: [
      "green",
      "emerald",
      "olive",
      "sage",
      "forest",
      "moss",
      "pine",
      "mint",
      "jade",
      "hunter",
      "fern",
      "pistachio",
      "cypress",
      "evergreen",
      "seafoam",
      "lime",
      "avocado",
    ],
  },
  {
    family: "Red",
    words: [
      "red",
      "burgundy",
      "wine",
      "maroon",
      "crimson",
      "cherry",
      "scarlet",
      "ruby",
      "oxblood",
      "claret",
      "brick",
      "garnet",
      "merlot",
      "bordeaux",
      "berry",
      "cardinal",
    ],
  },
  {
    family: "Pink",
    words: [
      "pink",
      "blush",
      "rose",
      "coral",
      "salmon",
      "magenta",
      "fuchsia",
      "mauve",
      "raspberry",
      "peony",
      "petal",
      "flamingo",
    ],
  },
  {
    family: "Purple",
    words: [
      "purple",
      "violet",
      "lavender",
      "lilac",
      "plum",
      "aubergine",
      "eggplant",
      "grape",
      "amethyst",
      "orchid",
      "mulberry",
      "raisin",
      "iris",
    ],
  },
  {
    family: "Orange",
    words: [
      "orange",
      "terracotta",
      "rust",
      "copper",
      "peach",
      "apricot",
      "tangerine",
      "pumpkin",
      "persimmon",
      "ginger",
      "spice",
    ],
  },
  {
    family: "Yellow",
    words: [
      "yellow",
      "mustard",
      "ochre",
      "lemon",
      "marigold",
      "honey",
      "canary",
      "saffron",
      "sunflower",
      "butter",
      "amber",
    ],
  },
  {
    family: "Beige",
    words: [
      "beige",
      "cream",
      "oatmeal",
      "sand",
      "khaki",
      "biscuit",
      "champagne",
      "natural",
      "flax",
      "ecru",
      "parchment",
      "bone",
      "wheat",
      "putty",
      "dune",
      "stone",
    ],
  },
  {
    family: "White",
    words: ["white", "ivory", "snow", "chalk", "alabaster", "pearl", "milk"],
  },
  {
    family: "Black",
    words: ["black", "onyx", "noir", "obsidian", "jet", "ebony", "pitch"],
  },
  {
    family: "Grey",
    words: [
      "grey",
      "gray",
      "charcoal",
      "slate",
      "ash",
      "pewter",
      "gunmetal",
      "smoke",
      "graphite",
    ],
  },
];

const hexToHsl = (hex = "") => {
  const cleaned = String(hex).trim().replace(/^#/, "");
  const fullHex =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(fullHex)) return null;

  const r = parseInt(fullHex.slice(0, 2), 16) / 255;
  const g = parseInt(fullHex.slice(2, 4), 16) / 255;
  const b = parseInt(fullHex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      default:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }

  return { h, s: s * 100, l: l * 100 };
};

const getColorFamily = (colorName = "", hexCode = "") => {
  const normalized = String(colorName || "")
    .trim()
    .toLowerCase();

  // 1. Check last word first (e.g. "Slate Blue" -> Blue, "Charcoal Black" -> Black, "Taupe Brown" -> Brown)
  if (normalized) {
    const words = normalized.split(/[^a-z]+/).filter(Boolean);
    const lastWord = words[words.length - 1];
    if (lastWord && BASE_WORD_TO_FAMILY[lastWord]) {
      return COLOR_FAMILIES[BASE_WORD_TO_FAMILY[lastWord]];
    }

    // 2. Match known fashion shade keywords
    for (const entry of SHADE_KEYWORDS) {
      for (const kw of entry.words) {
        const regex = new RegExp(`\\b${kw.replace(/\s+/g, "\\s+")}\\b`, "i");
        if (regex.test(normalized)) {
          return COLOR_FAMILIES[entry.family];
        }
      }
    }
  }

  // 3. Automatic Hex -> HSL math fallback for any custom/creative color name
  const hsl = hexToHsl(hexCode);
  if (hsl) {
    const { h, s, l } = hsl;

    if (l <= 15 || (s <= 14 && l <= 20)) return COLOR_FAMILIES.Black;
    if (l >= 91 && s <= 22) return COLOR_FAMILIES.White;
    if (s <= 12) return COLOR_FAMILIES.Grey;

    // Warm neutrals & browns
    if (h >= 12 && h <= 52) {
      if (l >= 66 && s <= 50) return COLOR_FAMILIES.Beige;
      if (l < 55 || (h <= 42 && s < 55 && l < 66)) return COLOR_FAMILIES.Brown;
      if (h < 38) return COLOR_FAMILIES.Orange;
      return COLOR_FAMILIES.Yellow;
    }

    if (h < 12 || h >= 345) {
      if (l >= 70) return COLOR_FAMILIES.Pink;
      if (s <= 32 && l < 42) return COLOR_FAMILIES.Brown;
      return COLOR_FAMILIES.Red;
    }

    if (h > 52 && h < 70) {
      if (l < 38 && s < 48) return COLOR_FAMILIES.Green;
      return COLOR_FAMILIES.Yellow;
    }

    if (h >= 70 && h < 168) return COLOR_FAMILIES.Green;
    if (h >= 168 && h < 258) return COLOR_FAMILIES.Blue;
    if (h >= 258 && h < 312) return COLOR_FAMILIES.Purple;

    if (h >= 312 && h < 345) {
      if (l < 32) {
        return h < 328 ? COLOR_FAMILIES.Purple : COLOR_FAMILIES.Red;
      }
      return COLOR_FAMILIES.Pink;
    }
  }

  return COLOR_FAMILIES.Grey;
};

const variantMatchesColorFilter = (variant, wantedListLower = []) => {
  if (!wantedListLower.length) return true;
  const rawName = (variant?.color || "").trim().toLowerCase();
  const familyName = getColorFamily(
    variant?.color,
    variant?.colorCode,
  ).name.toLowerCase();

  return (
    wantedListLower.includes(familyName) ||
    (rawName && wantedListLower.includes(rawName))
  );
};

const SORT_OPTIONS = [
  { value: "", label: "Featured & New" },
  { value: "newest", label: "Newest Arrivals" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "title_asc", label: "Name: A to Z" },
  { value: "title_desc", label: "Name: Z to A" },
];

const SHOP_FAQS = [
  {
    id: "sizing",
    icon: Ruler,
    tag: "Fit & Proportions",
    question:
      "How do Maison Studio silhouettes fit compared to standard sizing?",
    answer:
      "Every garment is drafted on our in-house atelier blocks with clean shoulder alignment and comfortable movement ease. Choose your regular size for our intended tailored drape, or size up once if you prefer a more relaxed layered silhouette.",
  },
  {
    id: "fabrics",
    icon: Leaf,
    tag: "Material Provenance",
    question: "Will natural linen and cotton garments shrink after washing?",
    answer:
      "No. Every bolt of Belgian flax and long-staple cotton is enzyme-washed and pre-shrunk before pattern cutting, ensuring the length, collar roll, and seam tension stay true wash after wash.",
  },
  {
    id: "dispatch",
    icon: Truck,
    tag: "Studio Dispatch",
    question: "How quickly are orders dispatched and delivered across India?",
    answer:
      "All ready-to-wear editions pass a 14-point hand inspection and leave our studio within 48 hours. Metro deliveries typically arrive within 2–4 business days with live tracking updates.",
  },
  {
    id: "exchanges",
    icon: RefreshCw,
    tag: "Size Assurance",
    question: "Can I exchange a piece if I need a different size or pigment?",
    answer:
      "Yes—unworn garments with original studio tags intact can be exchanged within 7 days of delivery. Doorstep reverse pickup is arranged directly for a seamless size or color swap.",
  },
  {
    id: "batches",
    icon: ShieldCheck,
    tag: "Limited Editions",
    question: "Why are certain sizes or colors produced in limited quantities?",
    answer:
      "We tailor each style in numbered small-batch runs of 40 to 60 pieces to eliminate mass-market excess and preserve dye-lot consistency. Once a seasonal weave sells through, it is archived.",
  },
];

const getRefId = (val) => {
  if (!val) return "";
  return typeof val === "object" ? String(val._id) : String(val);
};

const isShopAllName = (name = "") => /^shop\s*all\b/i.test(name.trim());

const parseCsvParam = (raw) =>
  raw
    ? raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

const getVariantPriceInfo = (variant, fallbackProduct) => {
  const regular = Number(variant?.price ?? fallbackProduct?.price ?? 0);
  const discount =
    variant?.discountPrice !== undefined && variant?.discountPrice !== null
      ? Number(variant.discountPrice)
      : fallbackProduct?.discountPrice
        ? Number(fallbackProduct.discountPrice)
        : 0;

  const hasDiscount = discount > 0 && discount < regular;
  const finalPrice = hasDiscount ? discount : regular;
  const discountPercent = hasDiscount
    ? Math.round(((regular - discount) / regular) * 100)
    : 0;

  return { regular, finalPrice, hasDiscount, discountPercent };
};

const getProductMinPrice = (item) => {
  if (Array.isArray(item?.variants) && item.variants.length > 0) {
    const prices = item.variants
      .map((v) => getVariantPriceInfo(v, item).finalPrice)
      .filter((p) => p > 0);
    if (prices.length > 0) return Math.min(...prices);
  }
  return getVariantPriceInfo(null, item).finalPrice;
};

// Editorial Product Card — Hover Size Overlay + Squarish ADD Button + Emerald Green Added State
const EditorialProductCard = ({
  product,
  onAddToCart,
  activeColorFilters = [],
}) => {
  const variants = Array.isArray(product.variants) ? product.variants : [];

  const colorGroups = useMemo(() => {
    const map = new Map();
    variants.forEach((v) => {
      const name = (v.color || "").trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!map.has(key)) {
        const varImgs = Array.isArray(v.images)
          ? v.images.map((i) => i?.url).filter(Boolean)
          : v.image?.url
            ? [v.image.url]
            : [];
        map.set(key, {
          name,
          code: v.colorCode || "#1F201F",
          images: varImgs,
        });
      }
    });
    return Array.from(map.values());
  }, [variants]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const activeColorFilterKey = activeColorFilters.join(",").toLowerCase();

  // Auto-select matching color swatch on card when user filters by a Color Family (e.g. Brown)
  useEffect(() => {
    if (!activeColorFilterKey || colorGroups.length === 0) return;
    const wanted = activeColorFilterKey.split(",").filter(Boolean);
    const matchIdx = colorGroups.findIndex((clr) =>
      variantMatchesColorFilter({ color: clr.name, colorCode: clr.code }, wanted),
    );
    if (matchIdx !== -1) {
      setSelectedColorIdx(matchIdx);
    }
  }, [activeColorFilterKey, colorGroups]);

  const activeColorGroup = colorGroups[selectedColorIdx] || null;

  const availableSizeVariants = useMemo(() => {
    const matching = activeColorGroup
      ? variants.filter(
          (v) =>
            (v.color || "").trim().toLowerCase() ===
            activeColorGroup.name.toLowerCase(),
        )
      : variants;

    const seen = new Set();
    const list = [];

    matching.forEach((v) => {
      const rawSize = (v.size || "").trim();
      if (!rawSize) return;
      const key = rawSize.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push({
          sizeLabel: rawSize,
          variant: v,
          inStock: v.stock === undefined || Number(v.stock) > 0,
        });
      }
    });

    return list.sort((a, b) => compareSizes(a.sizeLabel, b.sizeLabel));
  }, [variants, activeColorGroup]);

  useEffect(() => {
    if (availableSizeVariants.length === 0) {
      setSelectedSize("");
      return;
    }
    const stillValid = availableSizeVariants.some(
      (s) => s.sizeLabel.toLowerCase() === selectedSize.toLowerCase(),
    );
    if (!stillValid) {
      const firstInStock =
        availableSizeVariants.find((s) => s.inStock) ||
        availableSizeVariants[0];
      setSelectedSize(firstInStock.sizeLabel);
    }
  }, [availableSizeVariants]);

  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;

    if (activeColorGroup && selectedSize) {
      const exact = variants.find(
        (v) =>
          (v.color || "").trim().toLowerCase() ===
            activeColorGroup.name.toLowerCase() &&
          (v.size || "").trim().toLowerCase() === selectedSize.toLowerCase(),
      );
      if (exact) return exact;
    }

    if (selectedSize) {
      const bySize = variants.find(
        (v) =>
          (v.size || "").trim().toLowerCase() === selectedSize.toLowerCase(),
      );
      if (bySize) return bySize;
    }

    if (activeColorGroup) {
      const byColor = variants.find(
        (v) =>
          (v.color || "").trim().toLowerCase() ===
          activeColorGroup.name.toLowerCase(),
      );
      if (byColor) return byColor;
    }

    return variants[0];
  }, [variants, activeColorGroup, selectedSize]);

  const fallbackImages = useMemo(
    () => (product.images || []).map((i) => i?.url).filter(Boolean),
    [product.images],
  );

  const displayImages =
    activeColorGroup?.images?.length > 0
      ? activeColorGroup.images
      : fallbackImages;

  const primaryImg = displayImages[0] || "";
  const hoverImg = displayImages[1] || "";

  const { regular, finalPrice, hasDiscount, discountPercent } =
    getVariantPriceInfo(activeVariant, product);

  const isOutOfStock =
    activeVariant &&
    activeVariant.stock !== undefined &&
    Number(activeVariant.stock) <= 0;

  const handleAddToCartClick = async () => {
    if (isOutOfStock) return;

    if (typeof onAddToCart === "function") {
      onAddToCart(product, activeVariant, 1);
    } else {
      try {
        await axios.post(
          "http://localhost:5000/api/cart/add",
          {
            productId: product._id,
            variantId: activeVariant?._id,
            color: activeVariant?.color || "",
            size: activeVariant?.size || selectedSize || "",
            quantity: 1,
          },
          { withCredentials: true },
        );
      } catch {
        try {
          const existing = JSON.parse(
            localStorage.getItem("maison_cart") || "[]",
          );
          const key = `${product._id}-${
            activeVariant?._id || selectedSize || "default"
          }`;
          const foundIdx = existing.findIndex((i) => i.key === key);
          if (foundIdx > -1) {
            existing[foundIdx].quantity += 1;
          } else {
            existing.push({
              key,
              productId: product._id,
              variantId: activeVariant?._id || null,
              name: product.name,
              image: primaryImg,
              color: activeVariant?.color || "",
              size: activeVariant?.size || selectedSize || "",
              price: finalPrice,
              quantity: 1,
            });
          }
          localStorage.setItem("maison_cart", JSON.stringify(existing));
        } catch (storageErr) {
          console.error("Local cart fallback error:", storageErr);
        }
      }
      window.dispatchEvent(new Event("cartUpdated"));
    }

    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1500);
  };

  return (
    <article className="group flex min-w-0 flex-col justify-between">
      <div>
        {/* Portrait Image Frame with Hover Size Overlay */}
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#F3EDE4] sm:rounded-2xl">
          <Link to={`/product/${product._id}`} className="block h-full w-full">
            {primaryImg ? (
              <>
                <img
                  src={primaryImg}
                  alt={product.name}
                  loading="lazy"
                  className={`h-full w-full object-cover object-top transition-all duration-500 ${
                    hoverImg ? "group-hover:opacity-0" : "group-hover:scale-105"
                  }`}
                />
                {hoverImg && (
                  <img
                    src={hoverImg}
                    alt={`${product.name} alternate view`}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
                  />
                )}
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[11px] font-medium tracking-widest text-[#626560] uppercase">
                Maison
              </div>
            )}
          </Link>

          {/* Top-Left Badge */}
          {(hasDiscount || product.isNewArrival) && (
            <span
              className={`pointer-events-none absolute top-2 left-2 rounded-md px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] uppercase sm:top-3 sm:left-3 sm:text-[10px] ${
                hasDiscount
                  ? "bg-[#72271D] text-[#FAF6F0]"
                  : "bg-[#1F201F] text-[#FAF6F0]"
              }`}
            >
              {hasDiscount ? `-${discountPercent}%` : "New"}
            </span>
          )}

          {/* Top-Right Wishlist Button */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIsWishlisted((prev) => !prev);
            }}
            aria-label="Save to wishlist"
            className={`absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition sm:top-3 sm:right-3 sm:h-8 sm:w-8 ${
              isWishlisted
                ? "bg-[#72271D] text-[#FAF6F0]"
                : "bg-[#FAF6F0]/85 text-[#1F201F] hover:bg-[#72271D] hover:text-[#FAF6F0]"
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${isWishlisted ? "fill-current" : ""}`}
            />
          </button>

          {/* Hover Floating Variant Overlay on Card Image */}
          {availableSizeVariants.length > 0 && (
            <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 translate-y-2 opacity-0 transition-all duration-300 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 sm:inset-x-3 sm:bottom-3">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#B4AB99]/50 bg-[#FAF6F0]/95 px-2.5 py-2 shadow-[0_10px_28px_rgba(31,32,31,0.14)] backdrop-blur-md sm:px-3.5 sm:py-2.5">
                <span className="min-w-0 flex-1 truncate text-[9px] font-bold tracking-[0.14em] text-[#626560] uppercase sm:text-[10px]">
                  {activeColorGroup?.name || product.category?.name || "Sizes"}
                </span>

                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                  {availableSizeVariants.map((szObj) => {
                    const isSelected =
                      selectedSize.toLowerCase() ===
                      szObj.sizeLabel.toLowerCase();
                    return (
                      <button
                        key={szObj.sizeLabel}
                        type="button"
                        disabled={!szObj.inStock}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedSize(szObj.sizeLabel);
                        }}
                        className={`min-w-[24px] cursor-pointer rounded-md px-1.5 py-1 text-center text-[10px] font-bold transition sm:min-w-[28px] sm:px-2 sm:text-[11px] ${
                          !szObj.inStock
                            ? "cursor-not-allowed bg-[#F3EDE4]/50 text-[#626560]/40 line-through"
                            : isSelected
                              ? "bg-[#1F201F] text-[#FAF6F0]"
                              : "bg-[#F3EDE4] text-[#1F201F] hover:bg-[#72271D] hover:text-[#FAF6F0]"
                        }`}
                      >
                        {szObj.sizeLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clean Below-Image Info */}
        <div className="mt-2.5 flex min-w-0 flex-col gap-1 px-0.5 sm:mt-3">
          {/* Category + Color Dots Row */}
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[9px] font-semibold tracking-[0.16em] text-[#626560] uppercase sm:text-[10px]">
              {product.category?.name || "Atelier"}
            </p>

            {colorGroups.length > 0 && (
              <div className="flex shrink-0 items-center gap-1">
                {colorGroups.slice(0, 4).map((clr, idx) => (
                  <button
                    key={clr.name}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    title={clr.name}
                    aria-label={clr.name}
                    style={{ backgroundColor: clr.code }}
                    className={`h-2.5 w-2.5 cursor-pointer rounded-full border transition sm:h-3 sm:w-3 ${
                      selectedColorIdx === idx
                        ? "scale-110 border-[#72271D] ring-1 ring-[#72271D]"
                        : "border-[#1F201F]/30 hover:scale-105"
                    }`}
                  />
                ))}
                {colorGroups.length > 4 && (
                  <span className="text-[9px] font-semibold text-[#626560]">
                    +{colorGroups.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Product Title */}
          <Link
            to={`/product/${product._id}`}
            className="truncate font-serif text-[13px] leading-snug font-semibold text-[#1F201F] transition hover:text-[#72271D] sm:text-base"
          >
            {product.name}
          </Link>

          {/* Price + Squarish ADD Button (Emerald Green on Added) */}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-1.5">
              <span className="text-xs font-bold text-[#1F201F] sm:text-sm">
                ₹{finalPrice.toLocaleString("en-IN")}
              </span>
              {hasDiscount && (
                <span className="text-[10px] text-[#626560] line-through sm:text-xs">
                  ₹{regular.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCartClick}
              className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase transition-colors duration-200 sm:px-3.5 sm:py-2 sm:text-[11px] ${
                isOutOfStock
                  ? "cursor-not-allowed bg-[#F3EDE4] text-[#626560]"
                  : addedFeedback
                    ? "bg-emerald-700 text-[#FAF6F0]"
                    : "bg-[#1F201F] text-[#FAF6F0] hover:bg-[#72271D]"
              }`}
            >
              {isOutOfStock ? (
                <span>Sold</span>
              ) : addedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Add</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

const Shop = ({ onAddToCart }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL search params as single source of truth
  const activeCategory = searchParams.get("category") || "";
  const activeSubCategory = searchParams.get("subCategory") || "";
  const isNewArrival = searchParams.get("newArrival") === "true";
  const isBestSeller = searchParams.get("bestSeller") === "true";
  const isFeatured = searchParams.get("featured") === "true";
  const isOnSale = searchParams.get("onSale") === "true";
  const activeSearch = searchParams.get("search") || "";
  const activeColorParam = searchParams.get("color") || "";
  const activeSizeParam = searchParams.get("size") || "";
  const activeMinPrice = searchParams.get("minPrice") || "";
  const activeMaxPrice = searchParams.get("maxPrice") || "";
  const activeSort = searchParams.get("sort") || "";

  const activeColors = useMemo(
    () => parseCsvParam(activeColorParam),
    [activeColorParam],
  );
  const activeSizes = useMemo(
    () => parseCsvParam(activeSizeParam),
    [activeSizeParam],
  );

  // Banner & Catalog States
  const [allBanners, setAllBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [metadataLoaded, setMetadataLoaded] = useState(false);
  const [currentBannerSlide, setCurrentBannerSlide] = useState(0);
  const shopBannerSwiperRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [allCatalogProducts, setAllCatalogProducts] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);

  // Persisted Mobile Grid (1 or 2, default 2) & Desktop Grid (2, 3, or 4, default 4)
  const [mobileCols, setMobileCols] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("maison_shop_mobile_cols"));
      return saved === 1 || saved === 2 ? saved : 2;
    } catch {
      return 2;
    }
  });

  const [desktopCols, setDesktopCols] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("maison_shop_desktop_cols"));
      return [2, 3, 4].includes(saved) ? saved : 4;
    } catch {
      return 4;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("maison_shop_mobile_cols", String(mobileCols));
    } catch {
      // Ignore storage errors
    }
  }, [mobileCols]);

  useEffect(() => {
    try {
      localStorage.setItem("maison_shop_desktop_cols", String(desktopCols));
    } catch {
      // Ignore storage errors
    }
  }, [desktopCols]);

  // Manual 50-item batch count
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Single-open FAQ Accordion state
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Unified Slide-Over Filter Sidebar State + Collapsible Dropdowns
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [openFilterSections, setOpenFilterSections] = useState({
    size: true,
    color: true,
    price: false,
    curated: false,
  });

  const toggleFilterSection = (sectionKey) => {
    setOpenFilterSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  // Draft states for instant debounced typing without losing focus
  const [searchInput, setSearchInput] = useState(activeSearch);
  const [minPriceDraft, setMinPriceDraft] = useState(activeMinPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(activeMaxPrice);

  const searchFocusedRef = useRef(false);
  const priceFocusedRef = useRef(false);

  useEffect(() => {
    if (!searchFocusedRef.current) {
      setSearchInput(activeSearch);
    }
  }, [activeSearch]);

  useEffect(() => {
    if (!priceFocusedRef.current) {
      setMinPriceDraft(activeMinPrice);
      setMaxPriceDraft(activeMaxPrice);
    }
  }, [activeMinPrice, activeMaxPrice]);

  useEffect(() => {
    document.body.style.overflow = filterDrawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [filterDrawerOpen]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    activeCategory,
    activeSubCategory,
    isNewArrival,
    isBestSeller,
    isFeatured,
    isOnSale,
    activeSearch,
    activeColorParam,
    activeSizeParam,
    activeMinPrice,
    activeMaxPrice,
    activeSort,
  ]);

  const updateFilters = (updates) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(updates).forEach(([key, val]) => {
          if (
            val === undefined ||
            val === null ||
            val === "" ||
            val === false
          ) {
            next.delete(key);
          } else {
            next.set(key, String(val));
          }
        });
        return next;
      },
      { replace: true },
    );
  };

  const toggleSizeSelection = (sizeVal) => {
    const exists = activeSizes.some(
      (s) => s.toLowerCase() === sizeVal.toLowerCase(),
    );
    const updated = exists
      ? activeSizes.filter((s) => s.toLowerCase() !== sizeVal.toLowerCase())
      : [...activeSizes, sizeVal];
    updateFilters({ size: updated.join(",") });
  };

  const toggleColorSelection = (colorVal) => {
    const exists = activeColors.some(
      (c) => c.toLowerCase() === colorVal.toLowerCase(),
    );
    const updated = exists
      ? activeColors.filter((c) => c.toLowerCase() !== colorVal.toLowerCase())
      : [...activeColors, colorVal];
    updateFilters({ color: updated.join(",") });
  };

  // Silent debounced search update
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === activeSearch) return;

    const timer = setTimeout(() => {
      updateFilters({ search: trimmed });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Silent debounced min/max price update
  useEffect(() => {
    const cleanMin = String(minPriceDraft ?? "").trim();
    const cleanMax = String(maxPriceDraft ?? "").trim();
    if (cleanMin === activeMinPrice && cleanMax === activeMaxPrice) return;

    const timer = setTimeout(() => {
      updateFilters({ minPrice: cleanMin, maxPrice: cleanMax });
    }, 300);

    return () => clearTimeout(timer);
  }, [minPriceDraft, maxPriceDraft]);

  const clearAttributeFilters = () => {
    searchFocusedRef.current = false;
    priceFocusedRef.current = false;
    setSearchInput("");
    setMinPriceDraft("");
    setMaxPriceDraft("");
    if (activeCategory) {
      setSearchParams({ category: activeCategory }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  // 1. FETCH BANNERS + CATEGORIES + CATALOG METADATA
  useEffect(() => {
    let ignore = false;

    const loadBannersAndMetadata = async () => {
      setBannersLoading(true);
      try {
        const [bannerRes, catRes, allProdRes] = await Promise.all([
          axios.get("http://localhost:5000/api/banners", {
            params: { activeOnly: true },
          }),
          axios.get("http://localhost:5000/api/categories"),
          axios.get("http://localhost:5000/api/products", {
            params: { activeOnly: true },
          }),
        ]);

        if (!ignore) {
          setAllBanners(bannerRes.data.banners || []);

          const activeCats = (catRes.data.categories || [])
            .filter((c) => c.isActive !== false)
            .sort((a, b) => {
              const diff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
              if (diff !== 0) return diff;
              return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
            });

          setCategories(activeCats);
          setAllCatalogProducts(allProdRes.data.products || []);
        }
      } catch (err) {
        console.error("Shop banners & metadata error:", err);
        if (!ignore) {
          setAllBanners([]);
        }
      } finally {
        if (!ignore) {
          setBannersLoading(false);
          setMetadataLoaded(true);
        }
      }
    };

    loadBannersAndMetadata();
    return () => {
      ignore = true;
    };
  }, []);

  // Category tree: Main -> Headings -> Subcategories
  const categoryTree = useMemo(() => {
    const mains = categories.filter((c) => !getRefId(c.parentCategory));
    return mains.map((main) => {
      const mainId = String(main._id);
      const children = categories.filter(
        (c) => getRefId(c.parentCategory) === mainId,
      );

      const headings = children
        .filter((c) => c.categoryType === "heading")
        .map((h) => {
          const allItems = children.filter(
            (sub) =>
              sub.categoryType !== "heading" &&
              getRefId(sub.headingCategory) === String(h._id),
          );
          const shopAllEntry =
            allItems.find((sub) => isShopAllName(sub.name)) || null;
          const realItems = allItems.filter((sub) => !isShopAllName(sub.name));

          return {
            ...h,
            items: allItems,
            realItems,
            shopAllEntry,
          };
        });

      const directLinks = children.filter(
        (c) => c.categoryType !== "heading" && !getRefId(c.headingCategory),
      );

      return { ...main, headings, directLinks };
    });
  }, [categories]);

  const matchedSubCat = useMemo(() => {
    if (!activeSubCategory) return null;
    return (
      categories.find(
        (c) =>
          c.slug === activeSubCategory ||
          String(c._id) === String(activeSubCategory),
      ) || null
    );
  }, [categories, activeSubCategory]);

  const matchedMainCat = useMemo(() => {
    if (activeCategory) {
      return (
        categoryTree.find(
          (c) =>
            c.slug === activeCategory ||
            String(c._id) === String(activeCategory),
        ) || null
      );
    }
    if (matchedSubCat?.parentCategory) {
      const parentId = getRefId(matchedSubCat.parentCategory);
      return categoryTree.find((c) => String(c._id) === parentId) || null;
    }
    return null;
  }, [categoryTree, activeCategory, matchedSubCat]);

  // Detect if the active subCategory is a heading's "Shop All" link (e.g. Baby Girl -> Shop All)
  const isShopAllSubCat = useMemo(
    () => Boolean(matchedSubCat && isShopAllName(matchedSubCat.name)),
    [matchedSubCat],
  );

  // Only show Size filter when a specific subcategory (e.g. Belts, Loafers, Sweaters) is selected
  const isSpecificSubCategory = Boolean(matchedSubCat && !isShopAllSubCat);

  // Find which heading group (e.g. BABY GIRL / BABY BOY / BABY & KIDS HOME) the active subCategory belongs to
  const activeHeading = useMemo(() => {
    if (!matchedSubCat || !matchedMainCat) return null;
    const headingId = getRefId(matchedSubCat.headingCategory);
    if (!headingId) return null;
    return (
      matchedMainCat.headings.find((h) => String(h._id) === headingId) || null
    );
  }, [matchedSubCat, matchedMainCat]);

  // All subcategory IDs under that heading when user clicks its "Shop All" link
  const shopAllHeadingSubIds = useMemo(() => {
    if (!isShopAllSubCat || !activeHeading) return [];
    return activeHeading.items.map((sub) => String(sub._id));
  }, [isShopAllSubCat, activeHeading]);

  const shopAllHeadingSubIdsKey = shopAllHeadingSubIds.join(",");

  // Match Admin banners by exact placement & category (supports Desktop Image, Mobile Image & Solid #1F201F BG)
  const activePageBanners = useMemo(() => {
    const activeOnly = allBanners.filter(
      (b) =>
        b.isActive !== false &&
        (b.placement || "").trim().toLowerCase() !== "home_hero",
    );
    if (activeOnly.length === 0) return [];

    // 1. Subcategory-specific banner first
    if (matchedSubCat) {
      const subId = String(matchedSubCat._id);
      const subBanners = activeOnly.filter(
        (b) => b.placement === "category" && getRefId(b.category) === subId,
      );
      if (subBanners.length > 0) return subBanners;
    }

    // 2. Heading-specific banner if viewing a heading's Shop All
    if (isShopAllSubCat && activeHeading) {
      const headId = String(activeHeading._id);
      const headBanners = activeOnly.filter(
        (b) => b.placement === "category" && getRefId(b.category) === headId,
      );
      if (headBanners.length > 0) return headBanners;
    }

    // 3. Main Category banners (e.g. Men: 2 banners, Women: 3 banners)
    if (matchedMainCat) {
      const mainId = String(matchedMainCat._id);
      return activeOnly.filter(
        (b) => b.placement === "category" && getRefId(b.category) === mainId,
      );
    }

    // 4. Dedicated curated pages
    if (isNewArrival) {
      return activeOnly.filter((b) => b.placement === "new_arrivals");
    }
    if (isBestSeller) {
      return activeOnly.filter((b) => b.placement === "best_sellers");
    }
    if (isOnSale) {
      return activeOnly.filter((b) => b.placement === "on_sale");
    }

    // 5. Shop All page
    return activeOnly.filter((b) => b.placement === "shop_all");
  }, [
    allBanners,
    matchedMainCat,
    matchedSubCat,
    isShopAllSubCat,
    activeHeading,
    isNewArrival,
    isBestSeller,
    isOnSale,
  ]);

  useEffect(() => {
    setCurrentBannerSlide(0);
  }, [activeCategory, activeSubCategory, activePageBanners.length]);

  // Subcategory strip:
  // - If viewing inside a heading (e.g. Baby Girl -> Shop All or Baby Girl -> Pajamas): show that section's own subcategories cleanly
  // - Otherwise (e.g. /shop?category=kids): show all real subcategories of the collection (disambiguating duplicate names like "Pajamas · Baby Girl")
  const collectionSubCategories = useMemo(() => {
    if (!matchedMainCat) return [];

    if (activeHeading) {
      return activeHeading.realItems.map((sub) => ({
        ...sub,
        displayLabel: sub.name,
      }));
    }

    const fromHeadings = matchedMainCat.headings.flatMap((h) =>
      h.realItems.map((sub) => ({
        ...sub,
        headingName: h.name,
      })),
    );
    const directReal = (matchedMainCat.directLinks || [])
      .filter((sub) => !isShopAllName(sub.name))
      .map((sub) => ({ ...sub, headingName: "" }));

    const combined = [...fromHeadings, ...directReal];

    // Count duplicate names across headings so "Pajamas" under Baby Girl & Baby Boy stay distinct
    const nameCounts = combined.reduce((acc, sub) => {
      const key = (sub.name || "").trim().toLowerCase();
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const seenIds = new Set();
    return combined
      .filter((sub) => {
        const id = String(sub._id);
        if (seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      })
      .map((sub) => {
        const key = (sub.name || "").trim().toLowerCase();
        const isDuplicate = nameCounts[key] > 1 && sub.headingName;
        return {
          ...sub,
          displayLabel: isDuplicate
            ? `${sub.name} · ${sub.headingName}`
            : sub.name,
        };
      });
  }, [matchedMainCat, activeHeading]);

  // Scope sidebar facets strictly to the active category / heading / subcategory / curated view
  const scopedFacetProducts = useMemo(() => {
    const headingSubIdSet = new Set(shopAllHeadingSubIds);

    return allCatalogProducts.filter((prod) => {
      if (prod.isActive === false) return false;

      if (isShopAllSubCat && activeHeading) {
        if (!headingSubIdSet.has(getRefId(prod.subCategory))) return false;
      } else if (matchedSubCat) {
        if (getRefId(prod.subCategory) !== String(matchedSubCat._id)) {
          return false;
        }
      } else if (matchedMainCat) {
        if (getRefId(prod.category) !== String(matchedMainCat._id)) {
          return false;
        }
      } else if (activeCategory) {
        const catSlug = (prod.category?.slug || "").toLowerCase();
        const catId = getRefId(prod.category);
        if (
          catSlug !== activeCategory.toLowerCase() &&
          catId !== activeCategory
        ) {
          return false;
        }
      }

      if (isNewArrival && !prod.isNewArrival) return false;
      if (isBestSeller && !prod.isBestSeller) return false;
      if (isFeatured && !prod.isFeatured) return false;
      if (isOnSale) {
        const vars = Array.isArray(prod.variants) ? prod.variants : [];
        const hasDiscount =
          vars.length > 0
            ? vars.some((v) => getVariantPriceInfo(v, prod).hasDiscount)
            : getVariantPriceInfo(null, prod).hasDiscount;
        if (!hasDiscount) return false;
      }

      return true;
    });
  }, [
    allCatalogProducts,
    isShopAllSubCat,
    activeHeading,
    shopAllHeadingSubIds,
    matchedSubCat,
    matchedMainCat,
    activeCategory,
    isNewArrival,
    isBestSeller,
    isFeatured,
    isOnSale,
  ]);

  // Auto-grouped base Color Families, subcategory-scoped Sizes, and Price Bounds
  const { availableColors, availableSizes, priceBounds } = useMemo(() => {
    const familyMap = new Map();
    const sizeMap = new Map();
    let minVal = Infinity;
    let maxVal = 0;

    scopedFacetProducts.forEach((prod) => {
      const price = getProductMinPrice(prod);
      if (price > 0) {
        if (price < minVal) minVal = price;
        if (price > maxVal) maxVal = price;
      }

      (prod.variants || []).forEach((v) => {
        const cleanColor = (v.color || "").trim();
        if (cleanColor || v.colorCode) {
          const family = getColorFamily(cleanColor, v.colorCode);
          if (!familyMap.has(family.name)) {
            familyMap.set(family.name, {
              ...family,
              shades: new Set(),
            });
          }
          if (cleanColor) {
            familyMap.get(family.name).shades.add(cleanColor);
          }
        }

        // Only collect sizes when viewing a specific subcategory (prevents mixing shirts/shoes/watches on "All" pages)
        if (isSpecificSubCategory) {
          const rawSize = (v.size || "").trim();
          if (rawSize) {
            const sizeKey = rawSize.toUpperCase();
            if (!sizeMap.has(sizeKey)) {
              sizeMap.set(sizeKey, rawSize);
            }
          }
        }
      });
    });

    // Keep currently active color filters visible so the user can uncheck them
    activeColors.forEach((clrName) => {
      const familyMatch = Object.values(COLOR_FAMILIES).find(
        (f) => f.name.toLowerCase() === clrName.toLowerCase(),
      );
      const resolved = familyMatch || getColorFamily(clrName, "");
      if (!familyMap.has(resolved.name)) {
        familyMap.set(resolved.name, {
          ...resolved,
          shades: new Set([clrName]),
        });
      }
    });

    if (isSpecificSubCategory) {
      activeSizes.forEach((sz) => {
        const key = sz.toUpperCase();
        if (!sizeMap.has(key)) {
          sizeMap.set(key, sz);
        }
      });
    }

    const sortedColors = Array.from(familyMap.values())
      .map((f) => ({
        ...f,
        shades: Array.from(f.shades),
      }))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

    const sortedSizes = Array.from(sizeMap.values()).sort(compareSizes);

    return {
      availableColors: sortedColors,
      availableSizes: sortedSizes,
      priceBounds: {
        min: Number.isFinite(minVal) ? minVal : 0,
        max: maxVal,
      },
    };
  }, [scopedFacetProducts, isSpecificSubCategory, activeColors, activeSizes]);

  const getColorCodeByName = (name) => {
    const key = String(name || "").toLowerCase();
    const family = Object.values(COLOR_FAMILIES).find(
      (f) => f.name.toLowerCase() === key,
    );
    if (family?.code) return family.code;

    const found = availableColors.find((c) => c.name.toLowerCase() === key);
    if (found?.code) return found.code;

    for (const prod of allCatalogProducts) {
      const match = (prod.variants || []).find(
        (v) => (v.color || "").trim().toLowerCase() === key,
      );
      if (match?.colorCode) return match.colorCode;
    }
    return "#1F201F";
  };

  // Fetch & multi-filter garments silently
  // When clicking a section's "Shop All" link, fetches ALL sibling subcategories under that heading!
  useEffect(() => {
    if (activeSubCategory && !metadataLoaded) return;

    let cancelled = false;

    const fetchFilteredProducts = async () => {
      try {
        const params = { activeOnly: true };
        const effectiveCat = activeCategory || matchedMainCat?.slug || "";
        if (effectiveCat) params.category = effectiveCat;

        // Only send subCategory directly when it is NOT a heading's "Shop All" link
        if (activeSubCategory && !isShopAllSubCat) {
          params.subCategory = activeSubCategory;
        }

        if (isNewArrival) params.newArrival = "true";
        if (isBestSeller) params.bestSeller = "true";
        if (isFeatured) params.featured = "true";
        if (isOnSale) params.onSale = "true";
        if (activeSearch) params.search = activeSearch;
        if (activeMinPrice) params.minPrice = activeMinPrice;
        if (activeMaxPrice) params.maxPrice = activeMaxPrice;

        const res = await axios.get("http://localhost:5000/api/products", {
          params,
        });

        let list = [...(res.data.products || [])];

        // Heading "Shop All" filter: include all products belonging to that heading's subcategories
        if (isShopAllSubCat && shopAllHeadingSubIds.length > 0) {
          list = list.filter((prod) =>
            shopAllHeadingSubIds.includes(getRefId(prod.subCategory)),
          );
        }

        // Auto Color Family matching (e.g. selecting "Brown" matches Light Butterscotch, Espresso, Chocolate, etc.)
        if (activeColors.length > 0) {
          const wantedColors = activeColors.map((c) => c.toLowerCase());
          list = list.filter((prod) =>
            (prod.variants || []).some((v) =>
              variantMatchesColorFilter(v, wantedColors),
            ),
          );
        }

        if (activeSizes.length > 0) {
          const wantedSizes = activeSizes.map((s) => s.toLowerCase());
          list = list.filter((prod) =>
            (prod.variants || []).some((v) =>
              wantedSizes.includes((v.size || "").trim().toLowerCase()),
            ),
          );
        }

        if (activeSort === "newest") {
          list.sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
          );
        } else if (activeSort === "price_asc") {
          list.sort((a, b) => getProductMinPrice(a) - getProductMinPrice(b));
        } else if (activeSort === "price_desc") {
          list.sort((a, b) => getProductMinPrice(b) - getProductMinPrice(a));
        } else if (activeSort === "title_asc") {
          list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        } else if (activeSort === "title_desc") {
          list.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
        }

        if (!cancelled) {
          setProducts(list);
          setInitialLoading(false);
        }
      } catch (err) {
        console.error("Shop products fetch error:", err);
        if (!cancelled) {
          setInitialLoading(false);
        }
      }
    };

    fetchFilteredProducts();
    return () => {
      cancelled = true;
    };
  }, [
    metadataLoaded,
    activeCategory,
    matchedMainCat?.slug,
    activeSubCategory,
    isShopAllSubCat,
    shopAllHeadingSubIdsKey,
    isNewArrival,
    isBestSeller,
    isFeatured,
    isOnSale,
    activeSearch,
    activeColorParam,
    activeSizeParam,
    activeMinPrice,
    activeMaxPrice,
    activeSort,
  ]);

  // Manual 50-item batch slicing
  const totalItems = products.length;
  const displayedProducts = useMemo(
    () => products.slice(0, visibleCount),
    [products, visibleCount],
  );
  const remainingItemsCount = Math.max(
    0,
    totalItems - displayedProducts.length,
  );

  // Mobile (1 or 2, default 2) + Desktop (2, 3, or 4, default 4)
  const gridClass = useMemo(() => {
    const mobilePart = mobileCols === 1 ? "grid-cols-1" : "grid-cols-2";
    const desktopPart =
      desktopCols === 2
        ? "lg:grid-cols-2"
        : desktopCols === 3
          ? "lg:grid-cols-3"
          : "lg:grid-cols-4";
    return `${mobilePart} sm:grid-cols-2 ${desktopPart}`;
  }, [mobileCols, desktopCols]);

  // Clean display name for active subcategory (shows Heading name like "Baby Girl" when clicking "Shop All")
  const activeSubDisplayName = useMemo(() => {
    if (!matchedSubCat) return "";
    if (isShopAllSubCat) {
      return activeHeading?.name || "";
    }
    return matchedSubCat.name;
  }, [matchedSubCat, isShopAllSubCat, activeHeading]);

  // Default header title & subtitle (used when no admin banner exists for this slot)
  const defaultHeaderTitle = useMemo(() => {
    if (matchedMainCat && activeSubDisplayName) {
      return `${matchedMainCat.name} · ${activeSubDisplayName}`;
    }
    if (matchedMainCat) return matchedMainCat.name;
    if (activeSubDisplayName) return activeSubDisplayName;
    if (isNewArrival) return "New Arrivals";
    if (isBestSeller) return "Best Sellers";
    if (isFeatured) return "Featured Edits";
    if (isOnSale) return "Studio Archive Sale";
    if (activeSearch) return `Search: “${activeSearch}”`;
    return "Maison Studio Edit";
  }, [
    matchedMainCat,
    activeSubDisplayName,
    isNewArrival,
    isBestSeller,
    isFeatured,
    isOnSale,
    activeSearch,
  ]);

  const defaultHeaderSubtitle = useMemo(() => {
    if (isShopAllSubCat && activeHeading?.description) {
      return activeHeading.description;
    }
    if (matchedSubCat?.description) return matchedSubCat.description;
    if (matchedMainCat?.description) return matchedMainCat.description;
    return "Small-batch natural weaves drafted in-house with quiet architectural structure.";
  }, [isShopAllSubCat, activeHeading, matchedSubCat, matchedMainCat]);

  // Active chips for attribute/subcategory filters
  const activeChips = useMemo(() => {
    const list = [];
    if (activeSubDisplayName) {
      list.push({
        key: "sub",
        label: activeSubDisplayName,
        onRemove: () => updateFilters({ subCategory: "", size: "" }),
      });
    }
    if (isNewArrival) {
      list.push({
        key: "new",
        label: "New Arrivals",
        onRemove: () => updateFilters({ newArrival: false }),
      });
    }
    if (isBestSeller) {
      list.push({
        key: "best",
        label: "Best Sellers",
        onRemove: () => updateFilters({ bestSeller: false }),
      });
    }
    if (isFeatured) {
      list.push({
        key: "feat",
        label: "Featured",
        onRemove: () => updateFilters({ featured: false }),
      });
    }
    if (isOnSale) {
      list.push({
        key: "sale",
        label: "On Sale",
        onRemove: () => updateFilters({ onSale: false }),
      });
    }
    activeColors.forEach((clrName) => {
      list.push({
        key: `color-${clrName}`,
        colorCode: getColorCodeByName(clrName),
        colorName: clrName,
        onRemove: () => toggleColorSelection(clrName),
      });
    });
    activeSizes.forEach((sz) => {
      list.push({
        key: `size-${sz}`,
        label: `Size: ${sz}`,
        onRemove: () => toggleSizeSelection(sz),
      });
    });
    if (activeMinPrice || activeMaxPrice) {
      const lbl =
        activeMinPrice && activeMaxPrice
          ? `₹${Number(activeMinPrice).toLocaleString("en-IN")} – ₹${Number(
              activeMaxPrice,
            ).toLocaleString("en-IN")}`
          : activeMinPrice
            ? `From ₹${Number(activeMinPrice).toLocaleString("en-IN")}`
            : `Up to ₹${Number(activeMaxPrice).toLocaleString("en-IN")}`;
      list.push({
        key: "price",
        label: lbl,
        onRemove: () => {
          priceFocusedRef.current = false;
          setMinPriceDraft("");
          setMaxPriceDraft("");
          updateFilters({ minPrice: "", maxPrice: "" });
        },
      });
    }
    if (activeSearch) {
      list.push({
        key: "q",
        label: `“${activeSearch}”`,
        onRemove: () => {
          searchFocusedRef.current = false;
          setSearchInput("");
          updateFilters({ search: "" });
        },
      });
    }
    return list;
  }, [
    activeSubDisplayName,
    isNewArrival,
    isBestSeller,
    isFeatured,
    isOnSale,
    activeColors,
    activeSizes,
    activeMinPrice,
    activeMaxPrice,
    activeSearch,
    availableColors,
  ]);

  const curatedOptions = [
    { key: "newArrival", label: "New Arrivals", active: isNewArrival },
    { key: "bestSeller", label: "Best Sellers", active: isBestSeller },
    { key: "featured", label: "Featured", active: isFeatured },
    { key: "onSale", label: "On Sale", active: isOnSale },
  ];

  const activeCuratedCount = curatedOptions.filter((o) => o.active).length;

  const handleToggleFaq = (idx) => {
    setOpenFaqIdx((prev) => (prev === idx ? -1 : idx));
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] pt-16 text-[#1F201F] sm:pt-20">
      {/* TOP BANNER AREA */}
      {bannersLoading ? (
        <section className="border-b border-[#B4AB99]/35 bg-[#F3EDE4] py-10 sm:py-14">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="h-3 w-36 animate-pulse rounded bg-[#B4AB99]/35" />
            <div className="mt-4 h-10 w-72 animate-pulse rounded bg-[#B4AB99]/35 sm:h-12 sm:w-96" />
          </div>
        </section>
      ) : activePageBanners.length > 0 ? (
        <section className="relative h-[54vh] min-h-[400px] max-h-[620px] w-full overflow-hidden bg-[#1F201F] sm:h-[62vh]">
          <Swiper
            key={`${activeCategory}-${activeSubCategory}-${activePageBanners.length}`}
            modules={[Autoplay, EffectFade]}
            effect="fade"
            fadeEffect={{ crossFade: true }}
            loop={activePageBanners.length > 1}
            speed={900}
            autoplay={
              activePageBanners.length > 1
                ? { delay: 5500, disableOnInteraction: false }
                : false
            }
            onSwiper={(swiper) => {
              shopBannerSwiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => {
              setCurrentBannerSlide(swiper.realIndex);
            }}
            className="h-full w-full"
          >
            {activePageBanners.map((banner, index) => {
              const isActive = index === currentBannerSlide;
              const hasPrimaryBtn =
                banner.primaryButtonText && banner.primaryButtonLink;
              const hasSecondaryBtn =
                banner.secondaryButtonText && banner.secondaryButtonLink;
              const desktopImg = banner.image?.url || "";
              const mobileImg = banner.mobileImage?.url || "";

              return (
                <SwiperSlide
                  key={banner._id}
                  className="relative h-full w-full bg-[#1F201F]"
                >
                  {desktopImg ? (
                    <>
                      <picture className="absolute inset-0 block h-full w-full">
                        {mobileImg && (
                          <source
                            media="(max-width: 767px)"
                            srcSet={mobileImg}
                          />
                        )}
                        <img
                          src={desktopImg}
                          alt={banner.title || defaultHeaderTitle}
                          loading="eager"
                          style={{
                            transform: isActive ? "scale(1.06)" : "scale(1)",
                            transition: "transform 6500ms ease-out",
                            willChange: "transform",
                          }}
                          className="h-full w-full object-cover object-center"
                        />
                      </picture>
                      <div className="absolute inset-0 bg-gradient-to-r from-[#1F201F]/90 via-[#1F201F]/58 to-[#1F201F]/20" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1F201F]/70 via-transparent to-transparent" />
                    </>
                  ) : mobileImg ? (
                    <>
                      <img
                        src={mobileImg}
                        alt={banner.title || defaultHeaderTitle}
                        loading="eager"
                        style={{
                          transform: isActive ? "scale(1.06)" : "scale(1)",
                          transition: "transform 6500ms ease-out",
                          willChange: "transform",
                        }}
                        className="absolute inset-0 h-full w-full object-cover object-center md:hidden"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#1F201F]/90 via-[#1F201F]/58 to-[#1F201F]/20 md:hidden" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1F201F]/70 via-transparent to-transparent md:hidden" />
                    </>
                  ) : null}

                  <div className="relative z-10 mx-auto flex h-full max-w-[1320px] items-center px-4 pb-12 sm:px-6 sm:pb-0 lg:px-8">
                    <div
                      className={`max-w-2xl transition-all duration-700 ease-out ${
                        isActive
                          ? "translate-y-0 opacity-100"
                          : "translate-y-5 opacity-0"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        {banner.badge && (
                          <span className="inline-flex items-center gap-2 rounded-full border border-[#B4AB99]/40 bg-[#1F201F]/80 px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#FAF6F0] uppercase sm:px-4 sm:text-[11px]">
                            <Sparkles className="h-3.5 w-3.5 text-[#B4AB99]" />
                            {banner.badge}
                          </span>
                        )}
                        {activePageBanners.length > 1 && (
                          <span className="text-xs font-semibold tracking-[0.22em] text-[#B4AB99]">
                            0{index + 1} / 0{activePageBanners.length}
                          </span>
                        )}
                      </div>

                      {banner.title && (
                        <h1 className="mt-4 font-serif text-3xl leading-[1.08] font-bold tracking-tight text-[#FAF6F0] sm:mt-5 sm:text-5xl lg:text-6xl">
                          {banner.title}
                        </h1>
                      )}

                      {banner.description && (
                        <p className="mt-3 max-w-lg text-xs leading-relaxed text-[#FAF6F0]/85 sm:mt-4 sm:text-sm">
                          {banner.description}
                        </p>
                      )}

                      {(hasPrimaryBtn || hasSecondaryBtn) && (
                        <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-4">
                          {hasPrimaryBtn && (
                            <Link
                              to={banner.primaryButtonLink}
                              className="inline-flex items-center gap-2 rounded-xl bg-[#72271D] px-5 py-3 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition duration-300 hover:bg-[#5A1E16] sm:px-7 sm:py-3.5"
                            >
                              <span>{banner.primaryButtonText}</span>
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          )}

                          {hasSecondaryBtn && (
                            <Link
                              to={banner.secondaryButtonLink}
                              className="inline-flex items-center gap-2 rounded-xl border border-[#FAF6F0]/45 bg-[#1F201F]/45 px-5 py-3 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition duration-300 hover:bg-[#FAF6F0] hover:text-[#1F201F] sm:px-6 sm:py-3.5"
                            >
                              <span>{banner.secondaryButtonText}</span>
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>

          {activePageBanners.length > 1 && (
            <>
              <div className="absolute right-4 bottom-5 z-20 flex items-center gap-2 sm:right-10 sm:bottom-8 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => shopBannerSwiperRef.current?.slidePrev()}
                  aria-label="Previous banner"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/75 text-[#FAF6F0] transition hover:border-[#FAF6F0] hover:bg-[#72271D] sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => shopBannerSwiperRef.current?.slideNext()}
                  aria-label="Next banner"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/75 text-[#FAF6F0] transition hover:border-[#FAF6F0] hover:bg-[#72271D] sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              </div>

              <div className="absolute bottom-7 left-4 z-20 flex items-center gap-2 sm:bottom-9 sm:left-10 sm:gap-2.5">
                {activePageBanners.map((b, idx) => (
                  <button
                    key={b._id}
                    type="button"
                    onClick={() =>
                      shopBannerSwiperRef.current?.slideToLoop(idx)
                    }
                    aria-label={`Go to banner ${idx + 1}`}
                    className="relative h-1.5 w-9 cursor-pointer overflow-hidden rounded-full bg-[#FAF6F0]/25 sm:w-12"
                  >
                    {idx === currentBannerSlide && (
                      <span
                        key={currentBannerSlide}
                        className="animate-hero-progress absolute inset-y-0 left-0 rounded-full bg-[#FAF6F0]"
                      />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        /* Default Fallback Editorial Header */
        <section className="border-b border-[#B4AB99]/35 bg-[#F3EDE4] py-8 sm:py-12">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-2 text-[11px] font-medium text-[#626560]"
              >
                <Link to="/" className="transition hover:text-[#72271D]">
                  Home
                </Link>
                <span>/</span>
                <Link to="/shop" className="transition hover:text-[#72271D]">
                  Shop
                </Link>
                {matchedMainCat && (
                  <>
                    <span>/</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateFilters({
                          category: matchedMainCat.slug,
                          subCategory: "",
                          size: "",
                        })
                      }
                      className="cursor-pointer font-semibold text-[#72271D] transition hover:underline"
                    >
                      {matchedMainCat.name}
                    </button>
                  </>
                )}
                {activeHeading && !isShopAllSubCat && (
                  <>
                    <span>/</span>
                    {activeHeading.shopAllEntry ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateFilters({
                            category: matchedMainCat.slug,
                            subCategory: activeHeading.shopAllEntry.slug,
                            size: "",
                          })
                        }
                        className="cursor-pointer transition hover:text-[#72271D]"
                      >
                        {activeHeading.name}
                      </button>
                    ) : (
                      <span>{activeHeading.name}</span>
                    )}
                  </>
                )}
                {activeSubDisplayName && (
                  <>
                    <span>/</span>
                    <span className="font-semibold text-[#1F201F]">
                      {activeSubDisplayName}
                    </span>
                  </>
                )}
              </nav>

              <span className="text-[11px] font-semibold tracking-[0.18em] text-[#1F201F] uppercase">
                {initialLoading
                  ? "Loading..."
                  : `${totalItems} ${totalItems === 1 ? "Piece" : "Pieces"}`}
              </span>
            </div>

            <h1 className="mt-2.5 font-serif text-3xl font-bold text-[#1F201F] sm:text-5xl">
              {defaultHeaderTitle}
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#626560] sm:text-sm">
              {defaultHeaderSubtitle}
            </p>
          </div>
        </section>
      )}

      {/* Main Catalog Workspace */}
      <section className="mx-auto max-w-[1320px] px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Compact Breadcrumb + Piece Count Bar when Admin Banner is Active */}
        {!bannersLoading && activePageBanners.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#626560]">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2">
              <Link to="/" className="transition hover:text-[#72271D]">
                Home
              </Link>
              <span>/</span>
              <Link to="/shop" className="transition hover:text-[#72271D]">
                Shop
              </Link>
              {matchedMainCat && (
                <>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateFilters({
                        category: matchedMainCat.slug,
                        subCategory: "",
                        size: "",
                      })
                    }
                    className="cursor-pointer font-semibold text-[#72271D] hover:underline"
                  >
                    {matchedMainCat.name}
                  </button>
                </>
              )}
              {activeHeading && !isShopAllSubCat && (
                <>
                  <span>/</span>
                  {activeHeading.shopAllEntry ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateFilters({
                          category: matchedMainCat.slug,
                          subCategory: activeHeading.shopAllEntry.slug,
                          size: "",
                        })
                      }
                      className="cursor-pointer transition hover:text-[#72271D]"
                    >
                      {activeHeading.name}
                    </button>
                  ) : (
                    <span>{activeHeading.name}</span>
                  )}
                </>
              )}
              {activeSubDisplayName && (
                <>
                  <span>/</span>
                  <span className="font-semibold text-[#1F201F]">
                    {activeSubDisplayName}
                  </span>
                </>
              )}
            </nav>

            <span className="font-semibold tracking-[0.18em] text-[#1F201F] uppercase">
              {initialLoading
                ? "Loading..."
                : `${totalItems} ${totalItems === 1 ? "Piece" : "Pieces"}`}
            </span>
          </div>
        )}

        {/* Dynamic Subcategory Bar (Context-aware for both Main Collection & Section Shop All) */}
        {matchedMainCat && collectionSubCategories.length > 0 && (
          <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
            {activeHeading && activeHeading.shopAllEntry ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    updateFilters({
                      category: matchedMainCat.slug,
                      subCategory: "",
                      size: "",
                    })
                  }
                  className="shrink-0 cursor-pointer rounded-full border border-[#B4AB99]/70 bg-transparent px-4 py-2 text-xs font-semibold text-[#626560] transition hover:border-[#72271D] hover:bg-[#F3EDE4]/60 hover:text-[#72271D]"
                >
                  All {matchedMainCat.name}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateFilters({
                      category: matchedMainCat.slug,
                      subCategory: activeHeading.shopAllEntry.slug,
                      size: "",
                    })
                  }
                  className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isShopAllSubCat
                      ? "bg-[#72271D] text-[#FAF6F0]"
                      : "border border-[#B4AB99]/70 bg-transparent text-[#1F201F] hover:border-[#72271D] hover:bg-[#F3EDE4]/60 hover:text-[#72271D]"
                  }`}
                >
                  All {activeHeading.name}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  updateFilters({
                    category: matchedMainCat.slug,
                    subCategory: "",
                    size: "",
                  })
                }
                className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                  !activeSubCategory
                    ? "bg-[#72271D] text-[#FAF6F0]"
                    : "border border-[#B4AB99]/70 bg-transparent text-[#1F201F] hover:border-[#72271D] hover:bg-[#F3EDE4]/60 hover:text-[#72271D]"
                }`}
              >
                All {matchedMainCat.name}
              </button>
            )}

            {collectionSubCategories.map((sub) => {
              const isSubActive =
                !isShopAllSubCat &&
                matchedSubCat &&
                String(matchedSubCat._id) === String(sub._id);
              return (
                <button
                  key={sub._id}
                  type="button"
                  onClick={() =>
                    updateFilters({
                      category: matchedMainCat.slug,
                      subCategory: isSubActive
                        ? activeHeading?.shopAllEntry?.slug || ""
                        : sub.slug,
                      size: "",
                    })
                  }
                  className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                    isSubActive
                      ? "bg-[#72271D] text-[#FAF6F0]"
                      : "border border-[#B4AB99]/70 bg-transparent text-[#1F201F] hover:border-[#72271D] hover:bg-[#F3EDE4]/60 hover:text-[#72271D]"
                  }`}
                >
                  {sub.displayLabel || sub.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Unified Control Bar */}
        <div className="flex flex-col justify-between gap-3 border-y border-[#B4AB99]/35 py-3.5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1F201F] px-4 py-2 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#72271D]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeChips.length > 0 && (
                <span className="rounded-full bg-[#72271D] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF6F0]">
                  {activeChips.length}
                </span>
              )}
            </button>

            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                title={chip.colorName || chip.label}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1F201F]/30 bg-transparent px-2.5 py-1 text-[11px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#F3EDE4]/60 hover:text-[#72271D]"
              >
                {chip.colorCode ? (
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-[#1F201F]/30"
                    style={{ background: chip.colorCode }}
                    aria-label={chip.colorName}
                  />
                ) : (
                  <span>{chip.label}</span>
                )}
                <X className="h-3 w-3" />
              </button>
            ))}

            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAttributeFilters}
                className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-1 text-[11px] font-semibold text-[#72271D] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Right Controls: Mobile (1/2) & Desktop (2/3/4) Grid + Sort */}
          <div className="flex items-center justify-between gap-2.5 sm:justify-end">
            <div className="flex items-center gap-1 rounded-xl border border-[#B4AB99]/70 bg-transparent p-1 sm:hidden">
              <button
                type="button"
                onClick={() => setMobileCols(1)}
                aria-label="1 column"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
                  mobileCols === 1
                    ? "bg-[#1F201F] text-[#FAF6F0]"
                    : "text-[#626560] hover:text-[#1F201F]"
                }`}
              >
                <Rows2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMobileCols(2)}
                aria-label="2 columns"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
                  mobileCols === 2
                    ? "bg-[#1F201F] text-[#FAF6F0]"
                    : "text-[#626560] hover:text-[#1F201F]"
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden items-center gap-1 rounded-xl border border-[#B4AB99]/70 bg-transparent p-1 lg:flex">
              {[
                { cols: 2, icon: Columns2, title: "2 per row" },
                { cols: 3, icon: Columns3, title: "3 per row" },
                { cols: 4, icon: Columns4, title: "4 per row" },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = desktopCols === opt.cols;
                return (
                  <button
                    key={opt.cols}
                    type="button"
                    onClick={() => setDesktopCols(opt.cols)}
                    title={opt.title}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition ${
                      active
                        ? "bg-[#1F201F] text-[#FAF6F0]"
                        : "text-[#626560] hover:bg-[#F3EDE4]/70 hover:text-[#1F201F]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Sort garments"
              value={activeSort}
              onChange={(e) => updateFilters({ sort: e.target.value })}
              className="cursor-pointer rounded-xl border border-[#B4AB99]/70 bg-transparent px-3 py-2 text-xs font-semibold text-[#1F201F] outline-none transition hover:border-[#1F201F] focus:border-[#1F201F]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-[#FAF6F0] text-[#1F201F]"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Full-Width Product Grid */}
        <div className="mt-7">
          {initialLoading ? (
            <div
              className={`grid gap-x-3 gap-y-6 sm:gap-x-6 sm:gap-y-9 ${gridClass}`}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="space-y-2.5">
                  <div className="aspect-[3/4] animate-pulse rounded-xl bg-[#F3EDE4] sm:rounded-2xl" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-[#F3EDE4]" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-[#F3EDE4]" />
                </div>
              ))}
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#B4AB99]/45 bg-[#F3EDE4]/45 px-6 py-16 text-center">
              <h2 className="font-serif text-3xl font-bold text-[#1F201F]">
                No garments match these filters
              </h2>
              <p className="mx-auto mt-2 max-w-md text-xs text-[#626560]">
                Try broadening your price range, color, or size selection.
              </p>
              <button
                type="button"
                onClick={clearAttributeFilters}
                className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#72271D] px-6 py-3 text-xs font-semibold text-[#FAF6F0] uppercase transition hover:bg-[#5A1E16]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-10 ${gridClass}`}
              >
                {displayedProducts.map((product) => (
                  <EditorialProductCard
                    key={product._id}
                    product={product}
                    onAddToCart={onAddToCart}
                    activeColorFilters={activeColors}
                  />
                ))}
              </div>

              {/* Manual Load More */}
              {totalItems > PAGE_SIZE && remainingItemsCount > 0 && (
                <div className="mt-14 flex flex-col items-center justify-center gap-3 border-t border-[#B4AB99]/40 pt-8 text-center">
                  <p className="text-xs text-[#626560]">
                    Showing{" "}
                    <strong className="text-[#1F201F]">
                      {displayedProducts.length}
                    </strong>{" "}
                    of <strong className="text-[#1F201F]">{totalItems}</strong>{" "}
                    pieces
                  </p>

                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1F201F] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition-colors duration-200 hover:bg-[#72271D]"
                  >
                    <span>
                      Load More ({Math.min(PAGE_SIZE, remainingItemsCount)} of{" "}
                      {remainingItemsCount} left)
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ATELIER FAQ SECTION */}
      <section className="mt-10 border-t border-[#B4AB99]/40 bg-[#F3EDE4] py-16 sm:py-24">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:sticky lg:top-28 lg:col-span-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#B4AB99]/70 bg-[#FAF6F0] px-3.5 py-1.5 text-[10px] font-bold tracking-[0.22em] text-[#72271D] uppercase">
                <HelpCircle className="h-3.5 w-3.5" />
                Atelier Assistance
              </span>

              <h2 className="mt-4 font-serif text-3xl leading-[1.08] font-bold text-[#1F201F] sm:text-5xl">
                Questions Before You Choose.
              </h2>

              <p className="mt-3.5 max-w-md text-xs leading-relaxed text-[#626560] sm:text-sm">
                Everything you need to know about our natural weaves,
                small-batch sizing blocks, 48-hour dispatch, and doorstep
                exchanges.
              </p>

              <div className="mt-7 rounded-2xl border border-[#B4AB99]/55 bg-[#FAF6F0] p-5">
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#72271D] uppercase">
                  Need Personal Fit Guidance?
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#626560]">
                  Write to our studio tailors at{" "}
                  <a
                    href="mailto:atelier@maisonstudio.in"
                    className="font-semibold text-[#1F201F] underline decoration-[#72271D] underline-offset-4 hover:text-[#72271D]"
                  >
                    atelier@maisonstudio.in
                  </a>{" "}
                  with your height and chest measurements for a direct block
                  recommendation.
                </p>
              </div>
            </div>

            <div className="space-y-3.5 lg:col-span-7">
              {SHOP_FAQS.map((faq, idx) => {
                const Icon = faq.icon;
                const isOpen = openFaqIdx === idx;

                return (
                  <div
                    key={faq.id}
                    className={`overflow-hidden rounded-2xl border transition-colors duration-300 ${
                      isOpen
                        ? "border-[#72271D]/65 bg-[#FAF6F0] shadow-[0_12px_30px_rgba(31,32,31,0.06)]"
                        : "border-[#B4AB99]/55 bg-[#FAF6F0]/70 hover:border-[#1F201F]/40"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                    >
                      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors duration-300 ${
                            isOpen
                              ? "border-[#72271D] bg-[#72271D] text-[#FAF6F0]"
                              : "border-[#B4AB99]/60 bg-[#F3EDE4] text-[#1F201F]"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>

                        <div className="min-w-0">
                          <p className="text-[9px] font-bold tracking-[0.2em] text-[#72271D] uppercase sm:text-[10px]">
                            {faq.tag}
                          </p>
                          <h3 className="mt-0.5 font-serif text-base leading-snug font-bold text-[#1F201F] sm:text-xl">
                            {faq.question}
                          </h3>
                        </div>
                      </div>

                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? "rotate-180 border-[#1F201F] bg-[#1F201F] text-[#FAF6F0]"
                            : "border-[#B4AB99]/70 bg-transparent text-[#1F201F]"
                        }`}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <div className="border-t border-[#B4AB99]/30 px-5 pt-3.5 pb-5 pl-[4.25rem] text-xs leading-relaxed text-[#626560] sm:px-6 sm:pb-6 sm:pl-[4.75rem] sm:text-sm">
                          {faq.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Unified Slide-Over Filter Sidebar */}
      <div
        ref={(el) => {
          if (el) el.inert = !filterDrawerOpen;
        }}
        className={`fixed inset-0 z-50 flex justify-end ${
          filterDrawerOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div
          onClick={() => setFilterDrawerOpen(false)}
          className={`absolute inset-0 bg-[#1F201F]/55 transition-opacity duration-300 ease-out ${
            filterDrawerOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          className={`relative flex h-[100dvh] w-[88vw] max-w-[390px] flex-col overflow-x-hidden border-l border-[#B4AB99]/40 bg-[#FAF6F0] shadow-2xl will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            filterDrawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Sidebar Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#B4AB99]/35 bg-[#F3EDE4] px-6 py-4">
            <div className="min-w-0 pr-2">
              <p className="text-[10px] font-bold tracking-[0.22em] text-[#72271D] uppercase">
                Maison Studio
              </p>
              <h2 className="truncate font-serif text-xl font-bold text-[#1F201F]">
                Refine Catalog
              </h2>
              <p className="truncate text-[11px] text-[#626560]">
                {defaultHeaderTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(false)}
              aria-label="Close filters"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-transparent text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Sidebar Body (vertical scroll only, zero horizontal scrollbar) */}
          <div className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-6 py-5">
            {/* Instant Search */}
            <div className="pb-5">
              <label className="block text-[10px] font-bold tracking-[0.22em] text-[#1F201F] uppercase">
                Search Pieces
              </label>
              <div className="relative mt-2.5">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#626560]" />
                <input
                  type="text"
                  value={searchInput}
                  onFocus={() => {
                    searchFocusedRef.current = true;
                  }}
                  onBlur={() => {
                    searchFocusedRef.current = false;
                  }}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Linen, sweater, coat..."
                  className="w-full rounded-xl border border-[#B4AB99]/70 bg-[#F3EDE4]/55 py-2.5 pr-8 pl-9 text-xs text-[#1F201F] placeholder-[#626560]/75 outline-none transition focus:border-[#1F201F] focus:bg-[#FAF6F0]"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      updateFilters({ search: "" });
                    }}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#626560] hover:text-[#1F201F]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Collapsible SIZE Dropdown — Only shown on specific subcategories (e.g. Belts, Sweaters, Loafers) */}
            {isSpecificSubCategory && availableSizes.length > 0 && (
              <div className="border-t border-[#B4AB99]/35 py-4">
                <button
                  type="button"
                  onClick={() => toggleFilterSection("size")}
                  aria-expanded={openFilterSections.size}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                >
                  <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                    <span>Size</span>
                    {activeSizes.length > 0 && (
                      <span className="rounded-full bg-[#72271D] px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                        {activeSizes.length}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#1F201F] transition-transform duration-200 ${
                      openFilterSections.size ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openFilterSections.size && (
                  <div className="mt-3.5 min-w-0">
                    {activeSizes.length > 0 && (
                      <div className="mb-2.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => updateFilters({ size: "" })}
                          className="cursor-pointer text-[10px] font-semibold text-[#72271D] hover:underline"
                        >
                          Clear ({activeSizes.length})
                        </button>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {availableSizes.map((sz) => {
                        const selected = activeSizes.some(
                          (s) => s.toLowerCase() === sz.toLowerCase(),
                        );
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => toggleSizeSelection(sz)}
                            className={`max-w-full min-w-[42px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold break-words transition ${
                              selected
                                ? "border-[#1F201F] bg-[#1F201F] text-[#FAF6F0]"
                                : "border-[#B4AB99]/70 bg-transparent text-[#1F201F] hover:border-[#72271D] hover:bg-[#F3EDE4]/60"
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Collapsible COLOR Dropdown (Auto-Grouped Color Families + Maison Tooltip Style) */}
            {availableColors.length > 0 && (
              <div className="border-t border-[#B4AB99]/35 py-4">
                <button
                  type="button"
                  onClick={() => toggleFilterSection("color")}
                  aria-expanded={openFilterSections.color}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
                >
                  <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                    <span>Color</span>
                    {activeColors.length > 0 && (
                      <span className="rounded-full bg-[#72271D] px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                        {activeColors.length}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#1F201F] transition-transform duration-200 ${
                      openFilterSections.color ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openFilterSections.color && (
                  <div className="mt-3 min-w-0">
                    {activeColors.length > 0 && (
                      <div className="mb-2.5 flex items-center justify-end gap-1.5">
                        {activeColors.map((clrName) => (
                          <span
                            key={clrName}
                            title={clrName}
                            style={{
                              background: getColorCodeByName(clrName),
                            }}
                            className="h-3.5 w-3.5 rounded-full border border-[#1F201F]/35"
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() => updateFilters({ color: "" })}
                          className="ml-1 cursor-pointer text-[10px] font-semibold text-[#72271D] hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3.5 pt-2 pb-1">
                      {availableColors.map((clr) => {
                        const selected = activeColors.some(
                          (c) => c.toLowerCase() === clr.name.toLowerCase(),
                        );
                        const shadesTooltip =
                          clr.shades?.length > 0
                            ? `${clr.name} (${clr.shades.join(", ")})`
                            : clr.name;

                        return (
                          <div key={clr.name} className="group/swatch relative">
                            <button
                              type="button"
                              onClick={() => toggleColorSelection(clr.name)}
                              title={shadesTooltip}
                              aria-label={clr.name}
                              style={{ background: clr.code }}
                              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition ${
                                selected
                                  ? "scale-110 border-[#72271D] ring-2 ring-[#72271D]/35 ring-offset-2 ring-offset-[#FAF6F0]"
                                  : "border-[#1F201F]/30 hover:scale-105"
                              }`}
                            >
                              {selected && (
                                <Check
                                  className={`h-3.5 w-3.5 stroke-3 ${
                                    clr.isLight
                                      ? "text-[#1F201F]"
                                      : "text-[#FAF6F0] drop-shadow"
                                  }`}
                                />
                              )}
                            </button>

                            {/* Maison Studio Hover Tooltip */}
                            <span className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 rounded-md bg-[#1F201F] px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-[#FAF6F0] opacity-0 shadow-sm transition-opacity duration-150 group-hover/swatch:opacity-100">
                              {clr.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Collapsible PRICE RANGE Dropdown */}
            <div className="border-t border-[#B4AB99]/35 py-4">
              <button
                type="button"
                onClick={() => toggleFilterSection("price")}
                aria-expanded={openFilterSections.price}
                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
              >
                <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                  <span>Price Range (₹)</span>
                  {(activeMinPrice || activeMaxPrice) && (
                    <span className="rounded-full bg-[#72271D] px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                      Active
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#1F201F] transition-transform duration-200 ${
                    openFilterSections.price ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openFilterSections.price && (
                <div className="mt-3.5 min-w-0">
                  {priceBounds.max > 0 && (
                    <p className="mb-2 text-[10px] text-[#626560]">
                      Available: ₹{priceBounds.min.toLocaleString("en-IN")} – ₹
                      {priceBounds.max.toLocaleString("en-IN")}
                    </p>
                  )}
                  <div className="flex items-center gap-2.5">
                    <input
                      type="number"
                      min="0"
                      value={minPriceDraft}
                      onFocus={() => {
                        priceFocusedRef.current = true;
                      }}
                      onBlur={() => {
                        priceFocusedRef.current = false;
                      }}
                      onChange={(e) => setMinPriceDraft(e.target.value)}
                      placeholder={
                        priceBounds.min ? `Min ₹${priceBounds.min}` : "Min ₹"
                      }
                      className="min-w-0 w-full rounded-xl border border-[#B4AB99]/70 bg-[#F3EDE4]/55 px-3 py-2.5 text-xs text-[#1F201F] placeholder-[#626560]/75 outline-none transition focus:border-[#1F201F] focus:bg-[#FAF6F0]"
                    />
                    <span className="shrink-0 text-xs text-[#626560]">–</span>
                    <input
                      type="number"
                      min="0"
                      value={maxPriceDraft}
                      onFocus={() => {
                        priceFocusedRef.current = true;
                      }}
                      onBlur={() => {
                        priceFocusedRef.current = false;
                      }}
                      onChange={(e) => setMaxPriceDraft(e.target.value)}
                      placeholder={
                        priceBounds.max ? `Max ₹${priceBounds.max}` : "Max ₹"
                      }
                      className="min-w-0 w-full rounded-xl border border-[#B4AB99]/70 bg-[#F3EDE4]/55 px-3 py-2.5 text-xs text-[#1F201F] placeholder-[#626560]/75 outline-none transition focus:border-[#1F201F] focus:bg-[#FAF6F0]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible CURATED EDITS Dropdown */}
            <div className="border-t border-[#B4AB99]/35 py-4">
              <button
                type="button"
                onClick={() => toggleFilterSection("curated")}
                aria-expanded={openFilterSections.curated}
                className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
              >
                <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                  <span>Curated Edits</span>
                  {activeCuratedCount > 0 && (
                    <span className="rounded-full bg-[#72271D] px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                      {activeCuratedCount}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#1F201F] transition-transform duration-200 ${
                    openFilterSections.curated ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openFilterSections.curated && (
                <div className="mt-3.5 grid grid-cols-2 gap-2">
                  {curatedOptions.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        updateFilters({ [item.key]: !item.active })
                      }
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        item.active
                          ? "border-[#72271D] bg-[#72271D] text-[#FAF6F0]"
                          : "border-[#B4AB99]/70 bg-transparent text-[#1F201F] hover:border-[#72271D] hover:bg-[#F3EDE4]/60"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Footer */}
          <div className="flex shrink-0 items-center gap-3 border-t border-[#B4AB99]/35 bg-[#F3EDE4] p-5">
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAttributeFilters}
                className="flex-1 cursor-pointer rounded-xl border border-[#1F201F]/40 bg-transparent py-3 text-xs font-semibold text-[#1F201F] transition hover:border-[#1F201F] hover:bg-[#FAF6F0]/60"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setFilterDrawerOpen(false)}
              className="flex-1 cursor-pointer rounded-xl bg-[#72271D] py-3 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]"
            >
              Show {totalItems} Pieces
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Shop;
