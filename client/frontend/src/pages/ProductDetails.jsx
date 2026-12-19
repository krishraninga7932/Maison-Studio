import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Heart,
  Leaf,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from "lucide-react";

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

const getRefId = (val) => {
  if (!val) return "";
  return typeof val === "object" ? String(val._id) : String(val);
};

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

const getProductMinPriceInfo = (item) => {
  if (Array.isArray(item?.variants) && item.variants.length > 0) {
    let best = getVariantPriceInfo(item.variants[0], item);
    item.variants.forEach((v) => {
      const info = getVariantPriceInfo(v, item);
      if (
        info.finalPrice > 0 &&
        (best.finalPrice <= 0 || info.finalPrice < best.finalPrice)
      ) {
        best = info;
      }
    });
    return best;
  }
  return getVariantPriceInfo(null, item);
};

const getProductCardImages = (item) => {
  const firstVar = item?.variants?.[0];
  const varImgs = Array.isArray(firstVar?.images)
    ? firstVar.images.map((i) => i?.url).filter(Boolean)
    : firstVar?.image?.url
      ? [firstVar.image.url]
      : [];
  if (varImgs.length > 0) return varImgs;
  return (item?.images || []).map((i) => i?.url).filter(Boolean);
};

const formatDeliveryRange = (minDays, maxDays) => {
  const fmt = (daysAhead) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };
  return `${fmt(minDays)} – ${fmt(maxDays)}`;
};

const MiniEditorialCard = ({ item }) => {
  const imgs = getProductCardImages(item);
  const primaryImg = imgs[0] || "";
  const hoverImg = imgs[1] || "";
  const { regular, finalPrice, hasDiscount, discountPercent } =
    getProductMinPriceInfo(item);

  return (
    <Link to={`/product/${item._id}`} className="group block min-w-0">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#F3EDE4]">
        {primaryImg ? (
          <>
            <img
              src={primaryImg}
              alt={item.name}
              loading="lazy"
              className={`h-full w-full object-cover object-top transition-all duration-500 ${
                hoverImg ? "group-hover:opacity-0" : "group-hover:scale-105"
              }`}
            />
            {hoverImg && (
              <img
                src={hoverImg}
                alt={`${item.name} alternate view`}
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

        {(hasDiscount || item.isNewArrival) && (
          <span
            className={`absolute top-2.5 left-2.5 rounded px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] uppercase ${
              hasDiscount
                ? "bg-[#72271D] text-[#FAF6F0]"
                : "bg-[#1F201F] text-[#FAF6F0]"
            }`}
          >
            {hasDiscount ? `-${discountPercent}%` : "New"}
          </span>
        )}
      </div>

      <div className="mt-2.5 px-0.5">
        <p className="truncate text-[9px] font-semibold tracking-[0.16em] text-[#626560] uppercase">
          {item.subCategory?.name || item.category?.name || "Atelier"}
        </p>
        <h3 className="mt-0.5 truncate font-serif text-sm font-semibold text-[#1F201F] transition group-hover:text-[#72271D] sm:text-base">
          {item.name}
        </h3>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-xs font-bold text-[#1F201F] sm:text-sm">
            ₹{finalPrice.toLocaleString("en-IN")}
          </span>
          {hasDiscount && (
            <span className="text-[10px] text-[#626560] line-through">
              ₹{regular.toLocaleString("en-IN")}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

const ProductDetails = ({ onAddToCart, onBuyNow }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Variant & Order States
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [pairingAddedId, setPairingAddedId] = useState("");

  // Editorial Stage & Lightbox States
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(-1);
  const touchStartXRef = useRef(null);

  // Smooth Accordion & Sticky Quick-Buy Bar
  const [openSection, setOpenSection] = useState("details");
  const [showStickyBar, setShowStickyBar] = useState(false);
  const primaryCtaRef = useRef(null);

  // Pincode Delivery & COD Check
  const [pincode, setPincode] = useState("");
  const [deliveryResult, setDeliveryResult] = useState(null);

  // Scroll to top & fetch product + catalog when route ID changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    let ignore = false;

    const loadProductData = async () => {
      setLoading(true);
      setNotFound(false);
      setSelectedColorIdx(0);
      setSelectedSize("");
      setQuantity(1);
      setActiveImageIdx(0);
      setLightboxIdx(-1);
      setOpenSection("details");

      try {
        const [prodRes, allRes] = await Promise.all([
          axios.get(`http://localhost:5000/api/products/${id}`),
          axios.get("http://localhost:5000/api/products", {
            params: { activeOnly: true },
          }),
        ]);

        const fetchedProduct = prodRes.data?.product || prodRes.data || null;

        if (!ignore) {
          if (!fetchedProduct || !fetchedProduct._id) {
            setNotFound(true);
            setProduct(null);
          } else {
            setProduct(fetchedProduct);
            setCatalogProducts(allRes.data?.products || []);
          }
        }
      } catch (err) {
        console.error("Product details fetch error:", err);
        if (!ignore) {
          setNotFound(true);
          setProduct(null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    if (id) loadProductData();
    return () => {
      ignore = true;
    };
  }, [id]);

  // Lock body scroll when lightbox is open
  useEffect(() => {
    document.body.style.overflow = lightboxIdx >= 0 ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightboxIdx]);

  // Sticky bottom bar observer
  useEffect(() => {
    const target = primaryCtaRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [product, loading]);

  const variants = Array.isArray(product?.variants) ? product.variants : [];

  // Group variants by unique color (preserving hex + variant images)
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

  const activeColorGroup = colorGroups[selectedColorIdx] || null;

  // Sizes available for active color, sorted cleanly with compareSizes
  const availableSizeVariants = useMemo(() => {
    const matching = activeColorGroup
      ? variants.filter(
          (v) =>
            (v.color || "").trim().toLowerCase() ===
            activeColorGroup.name.toLowerCase()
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
        const stockNum =
          v.stock !== undefined && v.stock !== null ? Number(v.stock) : null;
        list.push({
          sizeLabel: rawSize,
          variant: v,
          stock: stockNum,
          inStock: stockNum === null || stockNum > 0,
        });
      }
    });

    return list.sort((a, b) => compareSizes(a.sizeLabel, b.sizeLabel));
  }, [variants, activeColorGroup]);

  // Keep selectedSize valid whenever color changes
  useEffect(() => {
    if (availableSizeVariants.length === 0) {
      setSelectedSize("");
      return;
    }
    const stillValid = availableSizeVariants.some(
      (s) => s.sizeLabel.toLowerCase() === selectedSize.toLowerCase()
    );
    if (!stillValid) {
      const firstInStock =
        availableSizeVariants.find((s) => s.inStock) ||
        availableSizeVariants[0];
      setSelectedSize(firstInStock.sizeLabel);
    }
  }, [availableSizeVariants]);

  // Resolve active variant
  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;

    if (activeColorGroup && selectedSize) {
      const exact = variants.find(
        (v) =>
          (v.color || "").trim().toLowerCase() ===
            activeColorGroup.name.toLowerCase() &&
          (v.size || "").trim().toLowerCase() === selectedSize.toLowerCase()
      );
      if (exact) return exact;
    }

    if (selectedSize) {
      const bySize = variants.find(
        (v) =>
          (v.size || "").trim().toLowerCase() === selectedSize.toLowerCase()
      );
      if (bySize) return bySize;
    }

    if (activeColorGroup) {
      const byColor = variants.find(
        (v) =>
          (v.color || "").trim().toLowerCase() ===
          activeColorGroup.name.toLowerCase()
      );
      if (byColor) return byColor;
    }

    return variants[0];
  }, [variants, activeColorGroup, selectedSize]);

  // Clamp quantity to available stock
  const maxStock = useMemo(() => {
    const raw =
      activeVariant?.stock !== undefined && activeVariant?.stock !== null
        ? Number(activeVariant.stock)
        : product?.stock !== undefined && product?.stock !== null
          ? Number(product.stock)
          : 10;
    return Math.max(0, raw);
  }, [activeVariant, product]);

  useEffect(() => {
    if (maxStock > 0 && quantity > maxStock) {
      setQuantity(maxStock);
    }
  }, [maxStock, quantity]);

  // Gallery images for active color (fallback to product images)
  const galleryImages = useMemo(() => {
    if (activeColorGroup?.images?.length > 0) {
      return activeColorGroup.images;
    }
    return (product?.images || []).map((i) => i?.url).filter(Boolean);
  }, [activeColorGroup, product]);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [selectedColorIdx]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (lightboxIdx < 0) return;
    const handleKey = (e) => {
      if (e.key === "Escape") setLightboxIdx(-1);
      if (e.key === "ArrowRight") {
        setLightboxIdx((prev) => (prev + 1) % galleryImages.length);
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx(
          (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIdx, galleryImages.length]);

  // Mobile touch swipe handlers
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || galleryImages.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const diff = touchStartXRef.current - endX;
    touchStartXRef.current = null;

    if (Math.abs(diff) < 35) return;
    if (diff > 0) {
      setActiveImageIdx((prev) => (prev + 1) % galleryImages.length);
    } else {
      setActiveImageIdx(
        (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
      );
    }
  };

  const { regular, finalPrice, hasDiscount, discountPercent } =
    getVariantPriceInfo(activeVariant, product);

  const isOutOfStock = maxStock <= 0;
  const isLowStock = maxStock > 0 && maxStock <= 5;
  const activeSku = activeVariant?.sku || product?.sku || "";

  // Complete the Edit (Complementary items from different subcategories in same main category)
  const completeTheEditProducts = useMemo(() => {
    if (!product || catalogProducts.length === 0) return [];
    const currentId = String(product._id);
    const mainCatId = getRefId(product.category);
    const subCatId = getRefId(product.subCategory);

    const sameMainDiffSub = catalogProducts.filter(
      (p) =>
        String(p._id) !== currentId &&
        p.isActive !== false &&
        mainCatId &&
        getRefId(p.category) === mainCatId &&
        getRefId(p.subCategory) !== subCatId
    );

    if (sameMainDiffSub.length >= 2) return sameMainDiffSub.slice(0, 3);

    const otherFeatured = catalogProducts.filter(
      (p) =>
        String(p._id) !== currentId &&
        p.isActive !== false &&
        getRefId(p.subCategory) !== subCatId
    );
    return otherFeatured.slice(0, 3);
  }, [product, catalogProducts]);

  // You May Also Like (Same subcategory first, then same main category)
  const relatedProducts = useMemo(() => {
    if (!product || catalogProducts.length === 0) return [];
    const currentId = String(product._id);
    const mainCatId = getRefId(product.category);
    const subCatId = getRefId(product.subCategory);

    const sameSub = catalogProducts.filter(
      (p) =>
        String(p._id) !== currentId &&
        p.isActive !== false &&
        subCatId &&
        getRefId(p.subCategory) === subCatId
    );

    const sameMain = catalogProducts.filter(
      (p) =>
        String(p._id) !== currentId &&
        p.isActive !== false &&
        mainCatId &&
        getRefId(p.category) === mainCatId &&
        !sameSub.some((s) => String(s._id) === String(p._id))
    );

    const combined = [...sameSub, ...sameMain];
    if (combined.length >= 4) return combined.slice(0, 4);

    const fallback = catalogProducts.filter(
      (p) =>
        String(p._id) !== currentId &&
        p.isActive !== false &&
        !combined.some((c) => String(c._id) === String(p._id))
    );

    return [...combined, ...fallback].slice(0, 4);
  }, [product, catalogProducts]);

  const buildOrderItemPayload = (targetProduct, targetVariant, qty = 1) => {
    const imgs = getProductCardImages(targetProduct);
    const varImgs = Array.isArray(targetVariant?.images)
      ? targetVariant.images.map((i) => i?.url).filter(Boolean)
      : targetVariant?.image?.url
        ? [targetVariant.image.url]
        : [];
    const imgUrl = varImgs[0] || imgs[0] || "";
    const priceInfo = getVariantPriceInfo(targetVariant, targetProduct);

    return {
      key: `${targetProduct._id}-${
        targetVariant?._id || targetVariant?.size || "default"
      }`,
      productId: targetProduct._id,
      variantId: targetVariant?._id || null,
      sku: targetVariant?.sku || targetProduct?.sku || "",
      name: targetProduct.name,
      image: imgUrl,
      color: targetVariant?.color || "",
      colorCode: targetVariant?.colorCode || "",
      size: targetVariant?.size || "",
      price: priceInfo.finalPrice,
      mrp: priceInfo.regular,
      quantity: qty,
    };
  };

  const dispatchCartAdd = async (targetProduct, targetVariant, qty = 1) => {
    const payload = buildOrderItemPayload(targetProduct, targetVariant, qty);

    if (typeof onAddToCart === "function") {
      onAddToCart(targetProduct, targetVariant, qty);
      return payload;
    }

    try {
      await axios.post(
        "http://localhost:5000/api/cart/add",
        {
          productId: payload.productId,
          variantId: payload.variantId,
          color: payload.color,
          size: payload.size,
          quantity: payload.quantity,
        },
        { withCredentials: true }
      );
    } catch {
      try {
        const existing = JSON.parse(
          localStorage.getItem("maison_cart") || "[]"
        );
        const foundIdx = existing.findIndex((i) => i.key === payload.key);
        if (foundIdx > -1) {
          existing[foundIdx].quantity += qty;
        } else {
          existing.push(payload);
        }
        localStorage.setItem("maison_cart", JSON.stringify(existing));
      } catch (storageErr) {
        console.error("Local cart fallback error:", storageErr);
      }
    }

    window.dispatchEvent(new Event("cartUpdated"));
    return payload;
  };

  const handlePrimaryAddToBag = async () => {
    if (!product || isOutOfStock) return;
    await dispatchCartAdd(product, activeVariant, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  // Checkout / Payment Gateway Ready Buy Now Handler
  const handleBuyNow = async () => {
    if (!product || isOutOfStock) return;
    const buyNowItem = buildOrderItemPayload(product, activeVariant, quantity);

    if (typeof onBuyNow === "function") {
      onBuyNow(product, activeVariant, quantity, buyNowItem);
      return;
    }

    try {
      sessionStorage.setItem("maison_buy_now", JSON.stringify(buyNowItem));
    } catch {
      // Ignore storage errors
    }

    navigate("/checkout", { state: { buyNowItem } });
  };

  const handleQuickAddPairing = async (pairItem) => {
    const firstInStockVar =
      (pairItem.variants || []).find(
        (v) => v.stock === undefined || Number(v.stock) > 0
      ) ||
      pairItem.variants?.[0] ||
      null;
    await dispatchCartAdd(pairItem, firstInStockVar, 1);
    setPairingAddedId(pairItem._id);
    setTimeout(() => setPairingAddedId(""), 1500);
  };

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const cleaned = pincode.replace(/\D/g, "");
    if (!/^[1-9]\d{5}$/.test(cleaned)) {
      setDeliveryResult({
        valid: false,
        message: "Please enter a valid 6-digit Indian pincode.",
      });
      return;
    }

    const firstDigit = cleaned[0];
    const isExpressZone = ["3", "4", "1", "5"].includes(firstDigit);
    const range = isExpressZone
      ? formatDeliveryRange(2, 4)
      : formatDeliveryRange(4, 6);

    setDeliveryResult({
      valid: true,
      pincode: cleaned,
      range,
      shippingText: isExpressZone
        ? "Free Express Prepaid Shipping · COD Available"
        : "Free Tracked Shipping · COD Available",
    });
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product?.name || "Maison Studio",
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const toggleAccordion = (key) => {
    setOpenSection((prev) => (prev === key ? "" : key));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] pt-20 pb-20">
        <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="h-3.5 w-48 animate-pulse rounded bg-[#F3EDE4]" />
          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="flex gap-4 lg:col-span-7">
              <div className="hidden w-20 space-y-3 lg:block">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="aspect-[3/4] animate-pulse rounded-lg bg-[#F3EDE4]"
                  />
                ))}
              </div>
              <div className="aspect-[3/4] flex-1 animate-pulse rounded-lg bg-[#F3EDE4]" />
            </div>
            <div className="space-y-4 lg:col-span-5">
              <div className="h-8 w-3/4 animate-pulse rounded bg-[#F3EDE4]" />
              <div className="h-6 w-1/3 animate-pulse rounded bg-[#F3EDE4]" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-[#F3EDE4]" />
              <div className="h-12 w-full animate-pulse rounded-lg bg-[#F3EDE4]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-[#FAF6F0] px-4 pt-24 pb-20 text-[#1F201F]">
        <div className="max-w-md rounded-2xl border border-[#B4AB99]/50 bg-[#F3EDE4]/70 p-10 text-center">
          <p className="text-[10px] font-bold tracking-[0.22em] text-[#72271D] uppercase">
            Maison Archive
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold">
            Piece Not Found
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#626560]">
            This edition may have sold through or moved to our seasonal archive.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1F201F] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition hover:bg-[#72271D]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Shop</span>
          </Link>
        </div>
      </div>
    );
  }

  const mainCategory =
    typeof product.category === "object" ? product.category : null;
  const subCategory =
    typeof product.subCategory === "object" ? product.subCategory : null;

  const accordionItems = [
    {
      key: "details",
      title: "Product Details",
      content: (
        <div className="space-y-2.5">
          <p>
            {product.description ||
              "Drafted on Maison Studio in-house blocks with balanced proportion, clean internal seams, and lasting everyday structure."}
          </p>
          {Array.isArray(product.highlights) &&
            product.highlights.length > 0 && (
              <ul className="list-disc space-y-1 pl-4 text-[#1F201F]">
                {product.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
          {activeSku && (
            <p className="pt-1 text-[11px] text-[#626560]">
              <span className="font-semibold text-[#1F201F]">SKU:</span>{" "}
              {activeSku}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "care",
      title: "Material & Care",
      content: (
        <div className="space-y-2">
          {(product.fabric || product.material) && (
            <p>
              <strong className="text-[#1F201F]">Composition:</strong>{" "}
              {product.fabric || product.material}
            </p>
          )}
          <p>
            {product.careInstructions ||
              "Cold gentle wash with mild detergent. Dry flat in shade and warm steam iron on reverse to preserve natural fiber drape and pigment depth."}
          </p>
        </div>
      ),
    },
    {
      key: "orders",
      title: "Shipping, Payment & Exchanges",
      content: (
        <ul className="space-y-1.5">
          <li>
            • Dispatched from our studio within 48 hours with live order
            tracking.
          </li>
          <li>
            • Secure online checkout via UPI, Credit/Debit Cards, NetBanking, or
            Cash on Delivery.
          </li>
          <li>
            • Unworn pieces with original tags intact qualify for 7-day doorstep
            exchange or return.
          </li>
        </ul>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6F0] pt-16 text-[#1F201F] sm:pt-20">
      {/* Top Breadcrumb Bar */}
      <div className="border-b border-[#B4AB99]/30 bg-[#F3EDE4]/55">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#626560]"
          >
            <Link to="/" className="transition hover:text-[#72271D]">
              Home
            </Link>
            <span>/</span>
            <Link to="/shop" className="transition hover:text-[#72271D]">
              Shop
            </Link>
            {mainCategory?.name && (
              <>
                <span>/</span>
                <Link
                  to={`/shop?category=${mainCategory.slug || mainCategory._id}`}
                  className="transition hover:text-[#72271D]"
                >
                  {mainCategory.name}
                </Link>
              </>
            )}
            {subCategory?.name && (
              <>
                <span>/</span>
                <Link
                  to={`/shop?${
                    mainCategory?.slug ? `category=${mainCategory.slug}&` : ""
                  }subCategory=${subCategory.slug || subCategory._id}`}
                  className="transition hover:text-[#72271D]"
                >
                  {subCategory.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="max-w-[180px] truncate font-semibold text-[#1F201F] sm:max-w-xs">
              {product.name}
            </span>
          </nav>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#626560] transition hover:text-[#72271D]"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span className="text-emerald-700">Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Product Section */}
      <section className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14">
          {/* LEFT 58% — EDITORIAL STAGE + VERTICAL FILMSTRIP (Full 3:4 Proportions, Subtle rounded-lg, Top-Right Heart Only) */}
          <div className="lg:sticky lg:top-24 lg:col-span-7">
            <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-start lg:gap-4">
              {/* Filmstrip Rail (Horizontal on Mobile, Sleek Vertical on Desktop) */}
              {galleryImages.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1 lg:max-h-[680px] lg:w-[88px] lg:shrink-0 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0">
                  {galleryImages.map((url, idx) => {
                    const isActive = idx === activeImageIdx;
                    return (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        onMouseEnter={() => setActiveImageIdx(idx)}
                        aria-label={`View image ${idx + 1}`}
                        className={`relative aspect-[3/4] w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all duration-300 lg:w-full ${
                          isActive
                            ? "border-[#72271D] opacity-100 ring-1 ring-[#72271D]/30"
                            : "border-transparent opacity-55 hover:border-[#B4AB99] hover:opacity-90"
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${product.name} thumbnail ${idx + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover object-top"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Main Editorial Portrait Stage */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="group relative aspect-[3/4] w-full flex-1 overflow-hidden rounded-lg bg-[#F3EDE4] lg:aspect-[4/4.85]"
              >
                {galleryImages.length > 0 ? (
                  <>
                    {galleryImages.map((url, idx) => {
                      const isCurrent = idx === activeImageIdx;
                      return (
                        <img
                          key={`${url}-${idx}`}
                          src={url}
                          alt={`${product.name} view ${idx + 1}`}
                          loading={idx === 0 ? "eager" : "lazy"}
                          onClick={() => setLightboxIdx(idx)}
                          className={`absolute inset-0 h-full w-full cursor-zoom-in object-cover object-top transition-all duration-500 ease-out ${
                            isCurrent
                              ? "z-10 scale-100 opacity-100 group-hover:scale-[1.02]"
                              : "pointer-events-none z-0 scale-[1.03] opacity-0"
                          }`}
                        />
                      );
                    })}

                    {/* Top-Right Favourite Heart Icon Only (Zero Other Text/Badge Clutter) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsWishlisted((prev) => !prev);
                      }}
                      aria-label="Save to wishlist"
                      className={`absolute top-3.5 right-3.5 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition duration-200 ${
                        isWishlisted
                          ? "bg-[#72271D] text-[#FAF6F0]"
                          : "bg-[#FAF6F0]/90 text-[#1F201F] backdrop-blur-xs hover:bg-[#72271D] hover:text-[#FAF6F0]"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`}
                      />
                    </button>

                    {/* Minimal Hover Arrows (Only when multiple images exist) */}
                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveImageIdx(
                              (prev) =>
                                (prev - 1 + galleryImages.length) %
                                galleryImages.length
                            );
                          }}
                          aria-label="Previous image"
                          className="absolute top-1/2 left-3 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#FAF6F0]/85 text-[#1F201F] opacity-0 backdrop-blur-xs transition-all duration-200 group-hover:opacity-100 hover:bg-[#1F201F] hover:text-[#FAF6F0]"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveImageIdx(
                              (prev) => (prev + 1) % galleryImages.length
                            );
                          }}
                          aria-label="Next image"
                          className="absolute top-1/2 right-3 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#FAF6F0]/85 text-[#1F201F] opacity-0 backdrop-blur-xs transition-all duration-200 group-hover:opacity-100 hover:bg-[#1F201F] hover:text-[#FAF6F0]"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>

                        {/* Thin Architectural Progress Bar at Bottom Edge */}
                        <div className="pointer-events-none absolute inset-x-4 bottom-3 z-20 flex gap-1.5">
                          {galleryImages.map((_, idx) => (
                            <span
                              key={idx}
                              className={`h-0.5 flex-1 rounded-full transition-all duration-300 ${
                                idx === activeImageIdx
                                  ? "bg-[#FAF6F0]"
                                  : "bg-[#FAF6F0]/35"
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-semibold tracking-[0.2em] text-[#626560] uppercase">
                    Maison Studio
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT 42% — Frameless Editorial Buy Column (Default #FAF6F0 BG, Order & Payment Gateway Ready) */}
          <div className="lg:col-span-5 lg:pl-2">
            {/* Category + Real Stock Line */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <p className="text-[10px] font-bold tracking-[0.24em] text-[#72271D] uppercase">
                  {subCategory?.name || mainCategory?.name || "Maison Atelier"}
                </p>
                {product.isNewArrival && (
                  <>
                    <span className="text-[#B4AB99]">·</span>
                    <span className="text-[10px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                      New Edition
                    </span>
                  </>
                )}
              </div>

              {isOutOfStock ? (
                <span className="text-[11px] font-bold tracking-wider text-[#626560] uppercase">
                  Sold Out
                </span>
              ) : isLowStock ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#72271D]">
                  <Sparkles className="h-3 w-3" />
                  Only {maxStock} left
                  {selectedSize ? ` in ${selectedSize}` : ""}
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-emerald-800">
                  ● In Stock
                </span>
              )}
            </div>

            {/* Product Title */}
            <h1 className="mt-2.5 font-serif text-3xl leading-[1.1] font-bold text-[#1F201F] sm:text-4xl lg:text-[42px]">
              {product.name}
            </h1>

            {/* Price & Tax Block */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3 border-b border-[#B4AB99]/40 pb-5">
              <span className="font-serif text-3xl font-bold text-[#1F201F]">
                ₹{finalPrice.toLocaleString("en-IN")}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-sm text-[#626560] line-through">
                    ₹{regular.toLocaleString("en-IN")}
                  </span>
                  <span className="rounded bg-[#72271D]/12 px-2 py-0.5 text-[11px] font-bold text-[#72271D]">
                    {discountPercent}% OFF
                  </span>
                </>
              )}
              <span className="w-full text-[11px] text-[#626560]">
                MRP inclusive of all taxes · Free Pan-India delivery
              </span>
            </div>

            {/* Color Selector */}
            {colorGroups.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-[0.16em] text-[#626560] uppercase">
                    Color:{" "}
                    <strong className="text-[#1F201F]">
                      {activeColorGroup?.name}
                    </strong>
                  </span>
                  {colorGroups.length > 1 && (
                    <span className="text-[11px] text-[#626560]">
                      {colorGroups.length} Shades
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  {colorGroups.map((clr, idx) => {
                    const isSelected = idx === selectedColorIdx;
                    const thumbUrl = clr.images?.[0] || "";

                    return thumbUrl ? (
                      <button
                        key={clr.name}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        title={clr.name}
                        aria-label={clr.name}
                        className={`relative h-14 w-11 cursor-pointer overflow-hidden rounded-md border-2 transition ${
                          isSelected
                            ? "border-[#72271D] ring-2 ring-[#72271D]/25 ring-offset-2 ring-offset-[#FAF6F0]"
                            : "border-[#B4AB99]/60 opacity-80 hover:border-[#1F201F] hover:opacity-100"
                        }`}
                      >
                        <img
                          src={thumbUrl}
                          alt={clr.name}
                          className="h-full w-full object-cover object-top"
                        />
                        <span
                          style={{ backgroundColor: clr.code }}
                          className="absolute right-1 bottom-1 h-2.5 w-2.5 rounded-full border border-[#FAF6F0]"
                        />
                      </button>
                    ) : (
                      <button
                        key={clr.name}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        title={clr.name}
                        aria-label={clr.name}
                        style={{ backgroundColor: clr.code }}
                        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                          isSelected
                            ? "scale-110 border-[#72271D] ring-2 ring-[#72271D]/30 ring-offset-2 ring-offset-[#FAF6F0]"
                            : "border-[#1F201F]/30 hover:scale-105"
                        }`}
                      >
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-[#FAF6F0] drop-shadow" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {availableSizeVariants.length > 0 && (
              <div className="mt-6">
                <span className="text-[11px] font-bold tracking-[0.16em] text-[#626560] uppercase">
                  Size:{" "}
                  <strong className="text-[#1F201F]">{selectedSize}</strong>
                </span>

                <div className="mt-3 flex flex-wrap gap-2">
                  {availableSizeVariants.map((szObj) => {
                    const isSelected =
                      selectedSize.toLowerCase() ===
                      szObj.sizeLabel.toLowerCase();
                    return (
                      <button
                        key={szObj.sizeLabel}
                        type="button"
                        disabled={!szObj.inStock}
                        onClick={() => setSelectedSize(szObj.sizeLabel)}
                        className={`min-w-[48px] cursor-pointer rounded-lg border px-3.5 py-2.5 text-xs font-bold transition ${
                          !szObj.inStock
                            ? "cursor-not-allowed border-[#B4AB99]/35 bg-transparent text-[#626560]/40 line-through"
                            : isSelected
                              ? "border-[#1F201F] bg-[#1F201F] text-[#FAF6F0]"
                              : "border-[#B4AB99]/75 bg-transparent text-[#1F201F] hover:border-[#72271D] hover:bg-[#F3EDE4]/70"
                        }`}
                      >
                        {szObj.sizeLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Real Fit / Material Quick Tags (Shown only if present in DB) */}
            {(product.fit || product.fabric || product.material) && (
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[#B4AB99]/35 pt-4 text-xs text-[#626560]">
                {product.fit && (
                  <span>
                    <strong className="text-[#1F201F]">Fit:</strong>{" "}
                    {product.fit}
                  </span>
                )}
                {(product.fabric || product.material) && (
                  <span>
                    <strong className="text-[#1F201F]">Fabric:</strong>{" "}
                    {product.fabric || product.material}
                  </span>
                )}
              </div>
            )}

            {/* Order & Checkout Ready Action Stack (Observed for Sticky Bottom Bar) */}
            <div ref={primaryCtaRef} className="mt-7 space-y-2.5">
              {/* Row 1: Quantity + Add to Bag */}
              <div className="flex items-stretch gap-2.5">
                <div className="flex items-center rounded-lg border border-[#B4AB99]/75 bg-transparent">
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-12 w-10 cursor-pointer items-center justify-center text-[#1F201F] transition hover:text-[#72271D] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold text-[#1F201F]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity >= maxStock}
                    onClick={() =>
                      setQuantity((q) => Math.min(maxStock, q + 1))
                    }
                    aria-label="Increase quantity"
                    className="flex h-12 w-10 cursor-pointer items-center justify-center text-[#1F201F] transition hover:text-[#72271D] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handlePrimaryAddToBag}
                  className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-xs font-bold tracking-[0.16em] uppercase transition-colors duration-200 ${
                    isOutOfStock
                      ? "cursor-not-allowed bg-[#F3EDE4] text-[#626560]"
                      : addedFeedback
                        ? "bg-emerald-700 text-[#FAF6F0]"
                        : "bg-[#1F201F] text-[#FAF6F0] hover:bg-[#333533]"
                  }`}
                >
                  {isOutOfStock ? (
                    <span>Currently Sold Out</span>
                  ) : addedFeedback ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      <span>
                        Add to Bag · ₹
                        {(finalPrice * quantity).toLocaleString("en-IN")}
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* Row 2: Direct Buy Now (Checkout & Payment Gateway Ready) */}
              {!isOutOfStock && (
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#72271D] px-5 py-3.5 text-xs font-bold tracking-[0.16em] text-[#FAF6F0] uppercase transition-colors duration-200 hover:bg-[#5A1E16]"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Buy Now · Fast Checkout</span>
                </button>
              )}
            </div>

            {/* Payment Gateway & Order Readiness Micro-Strip (Frameless Editorial Style) */}
            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#B4AB99]/35 py-3.5 text-center text-[10px] font-semibold text-[#626560]">
              <div className="flex flex-col items-center gap-1">
                <CreditCard className="h-3.5 w-3.5 text-[#72271D]" />
                <span>UPI · Cards · COD</span>
              </div>
              <div className="flex flex-col items-center gap-1 border-x border-[#B4AB99]/35 px-1">
                <PackageCheck className="h-3.5 w-3.5 text-[#72271D]" />
                <span>48h Dispatch</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RefreshCw className="h-3.5 w-3.5 text-[#72271D]" />
                <span>7-Day Exchange</span>
              </div>
            </div>

            {/* Live Indian Pincode Delivery & COD Estimator */}
            <div className="mt-6">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                <MapPin className="h-3.5 w-3.5 text-[#72271D]" />
                <span>Check Delivery & COD Availability</span>
              </p>

              <form
                onSubmit={handleCheckPincode}
                className="mt-2.5 flex items-center gap-3 border-b border-[#B4AB99]/70 pb-2 transition focus-within:border-[#72271D]"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => {
                    setPincode(e.target.value.replace(/\D/g, ""));
                    if (deliveryResult) setDeliveryResult(null);
                  }}
                  placeholder="Enter 6-digit pincode (e.g. 395009)"
                  className="min-w-0 flex-1 bg-transparent py-1 text-xs font-semibold text-[#1F201F] placeholder-[#626560]/75 outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 cursor-pointer text-[11px] font-bold tracking-[0.16em] text-[#72271D] uppercase transition hover:text-[#1F201F]"
                >
                  Check →
                </button>
              </form>

              {deliveryResult && (
                <div
                  className={`mt-2.5 text-xs ${
                    deliveryResult.valid
                      ? "text-[#1F201F]"
                      : "font-semibold text-[#72271D]"
                  }`}
                >
                  {deliveryResult.valid ? (
                    <div className="space-y-0.5">
                      <p className="font-semibold text-emerald-800">
                        Estimated delivery to {deliveryResult.pincode}:{" "}
                        {deliveryResult.range}
                      </p>
                      <p className="text-[11px] text-[#626560]">
                        {deliveryResult.shippingText}
                      </p>
                    </div>
                  ) : (
                    <p>{deliveryResult.message}</p>
                  )}
                </div>
              )}
            </div>

            {/* Silky Smooth Animated Atelier Accordions */}
            <div className="mt-7 divide-y divide-[#B4AB99]/40 border-y border-[#B4AB99]/40">
              {accordionItems.map((acc) => {
                const isOpen = openSection === acc.key;
                return (
                  <div key={acc.key} className="py-4">
                    <button
                      type="button"
                      onClick={() => toggleAccordion(acc.key)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                    >
                      <span className="text-[11px] font-bold tracking-[0.18em] text-[#1F201F] uppercase">
                        {acc.title}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#626560] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? "rotate-180 text-[#72271D]" : ""
                        }`}
                      />
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <div className="pt-3 pb-0.5 text-xs leading-relaxed text-[#626560]">
                          {acc.content}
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

      {/* Atelier Craft Assurance Strip */}
      <section className="mt-10 border-y border-[#B4AB99]/35 bg-[#F3EDE4]">
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 divide-y divide-[#B4AB99]/35 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5 py-6 sm:px-6 sm:first:pl-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FAF6F0] text-[#72271D]">
              <Leaf className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-[#1F201F] uppercase">
                Small-Batch Craft
              </p>
              <p className="mt-0.5 text-[11px] text-[#626560]">
                Pre-washed natural weaves drafted in numbered runs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 py-6 sm:px-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FAF6F0] text-[#72271D]">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-[#1F201F] uppercase">
                100% Secure Checkout
              </p>
              <p className="mt-0.5 text-[11px] text-[#626560]">
                Encrypted UPI, Card, NetBanking &amp; doorstep COD
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 py-6 sm:px-6 sm:last:pr-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FAF6F0] text-[#72271D]">
              <RefreshCw className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-[0.12em] text-[#1F201F] uppercase">
                7-Day Easy Exchange
              </p>
              <p className="mt-0.5 text-[11px] text-[#626560]">
                Seamless doorstep pickup for size or shade swaps
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Complete The Edit (Cross-Category Pairing Section) */}
      {completeTheEditProducts.length > 0 && (
        <section className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="rounded-2xl border border-[#B4AB99]/45 bg-[#1F201F] p-6 text-[#FAF6F0] sm:p-10">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-[10px] font-bold tracking-[0.24em] text-[#B4AB99] uppercase">
                  Styled Together
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-bold sm:text-4xl">
                  Complete The Edit
                </h2>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-[#B4AB99]">
                Complementary pieces selected from our live studio catalog to
                pair seamlessly with {product.name}.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
              {completeTheEditProducts.map((pairItem) => {
                const imgs = getProductCardImages(pairItem);
                const { finalPrice: pairPrice } =
                  getProductMinPriceInfo(pairItem);
                const isAdded = pairingAddedId === pairItem._id;

                return (
                  <div
                    key={pairItem._id}
                    className="flex items-center gap-4 rounded-xl border border-white/12 bg-white/[0.04] p-3.5 transition hover:border-white/30"
                  >
                    <Link
                      to={`/product/${pairItem._id}`}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-md bg-[#F3EDE4]"
                    >
                      {imgs[0] && (
                        <img
                          src={imgs[0]}
                          alt={pairItem.name}
                          loading="lazy"
                          className="h-full w-full object-cover object-top"
                        />
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[9px] font-bold tracking-[0.18em] text-[#B4AB99] uppercase">
                        {pairItem.subCategory?.name ||
                          pairItem.category?.name ||
                          "Atelier"}
                      </p>
                      <Link
                        to={`/product/${pairItem._id}`}
                        className="mt-0.5 block truncate font-serif text-base font-bold text-[#FAF6F0] hover:text-[#B4AB99]"
                      >
                        {pairItem.name}
                      </Link>
                      <p className="mt-1 text-xs font-semibold text-[#FAF6F0]/85">
                        ₹{pairPrice.toLocaleString("en-IN")}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleQuickAddPairing(pairItem)}
                        className={`mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] uppercase transition ${
                          isAdded
                            ? "bg-emerald-700 text-[#FAF6F0]"
                            : "bg-[#72271D] text-[#FAF6F0] hover:bg-[#5A1E16]"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            <span>Quick Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* You May Also Like */}
      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-[1360px] px-4 pt-4 pb-24 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 border-b border-[#B4AB99]/35 pb-5">
            <div>
              <p className="text-[10px] font-bold tracking-[0.24em] text-[#72271D] uppercase">
                Curated Recommendations
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#1F201F] sm:text-4xl">
                You May Also Like
              </h2>
            </div>

            <Link
              to={
                mainCategory?.slug
                  ? `/shop?category=${mainCategory.slug}`
                  : "/shop"
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-[#72271D] uppercase hover:underline"
            >
              <span>View More</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <MiniEditorialCard key={item._id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Quick-Buy Bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[#1F201F]/95 text-[#FAF6F0] shadow-[0_-12px_32px_rgba(31,32,31,0.22)] backdrop-blur-md transition-transform duration-300 ease-out ${
          showStickyBar ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {galleryImages[0] && (
              <img
                src={galleryImages[0]}
                alt={product.name}
                className="h-11 w-9 shrink-0 rounded-md object-cover object-top"
              />
            )}
            <div className="min-w-0">
              <p className="truncate font-serif text-sm font-bold text-[#FAF6F0] sm:text-base">
                {product.name}
              </p>
              <p className="truncate text-[11px] text-[#B4AB99]">
                {[
                  activeColorGroup?.name,
                  selectedSize ? `Size ${selectedSize}` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                · ₹{finalPrice.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handlePrimaryAddToBag}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold tracking-[0.14em] uppercase transition sm:px-5 ${
                isOutOfStock
                  ? "cursor-not-allowed bg-white/15 text-[#B4AB99]"
                  : addedFeedback
                    ? "bg-emerald-700 text-[#FAF6F0]"
                    : "border border-white/25 bg-transparent text-[#FAF6F0] hover:border-[#FAF6F0] hover:bg-white/10"
              }`}
            >
              {isOutOfStock ? (
                <span>Sold Out</span>
              ) : addedFeedback ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>Add to Bag</span>
                </>
              )}
            </button>

            {!isOutOfStock && (
              <button
                type="button"
                onClick={handleBuyNow}
                className="hidden cursor-pointer items-center gap-1.5 rounded-lg bg-[#72271D] px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-[#FAF6F0] uppercase transition hover:bg-[#5A1E16] sm:inline-flex"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Buy Now</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full-Screen Zoom Lightbox */}
      {lightboxIdx >= 0 && galleryImages[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F201F]/95 p-4 backdrop-blur-xs"
          onClick={() => setLightboxIdx(-1)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(-1)}
            aria-label="Close zoom view"
            className="absolute top-5 right-5 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#1F201F]/70 text-[#FAF6F0] transition hover:bg-[#72271D]"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative flex max-h-[90vh] max-w-4xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={galleryImages[lightboxIdx]}
              alt={`${product.name} view ${lightboxIdx + 1}`}
              className="max-h-[86vh] w-auto rounded-lg object-contain shadow-2xl"
            />
          </div>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(
                    (prev) =>
                      (prev - 1 + galleryImages.length) % galleryImages.length
                  );
                }}
                aria-label="Previous image"
                className="absolute top-1/2 left-4 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#1F201F]/75 text-[#FAF6F0] transition hover:bg-[#72271D] sm:left-8"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((prev) => (prev + 1) % galleryImages.length);
                }}
                aria-label="Next image"
                className="absolute top-1/2 right-4 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#1F201F]/75 text-[#FAF6F0] transition hover:bg-[#72271D] sm:right-8"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductDetails;
