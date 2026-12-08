import { useState } from "react";
import { Link } from "react-router-dom";
import { Shirt, ArrowUpRight, ShoppingBag, Check } from "lucide-react";

const getVariantGallery = (variant) => {
  if (!variant) return [];
  if (Array.isArray(variant.images) && variant.images.length > 0) {
    return variant.images;
  }
  return variant.image?.url ? [variant.image] : [];
};

const ProductCard = ({ product, onAddToCart }) => {
  const variants = product.variants || [];

  // Unique color variants deduplicate karna (case-insensitive)
  const uniqueColors = [];
  const seenColors = new Set();
  for (const v of variants) {
    const key = (v.color || "").trim().toLowerCase();
    if (key && !seenColors.has(key)) {
      seenColors.add(key);
      uniqueColors.push(v);
    }
  }

  // Default mein hamesha Color #1 active rahega (taaki uski 1st = Cover aur 2nd = Hover ho)
  const [selectedColor, setSelectedColor] = useState(
    uniqueColors[0]?.color || null
  );
  const [selectedSize, setSelectedSize] = useState(null);
  const [justAdded, setJustAdded] = useState(false);

  const totalStock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);

  // Ensure effectiveColor hamesha current product ke valid color se match kare
  const effectiveColor =
    selectedColor &&
    uniqueColors.some(
      (c) => c.color.trim().toLowerCase() === selectedColor.trim().toLowerCase()
    )
      ? selectedColor
      : uniqueColors[0]?.color || null;

  const activeColorKey = effectiveColor
    ? effectiveColor.trim().toLowerCase()
    : null;

  // Currently selected color ke sabhi sizes & stock
  const sizesForDisplay = activeColorKey
    ? variants.filter(
        (v) => (v.color || "").trim().toLowerCase() === activeColorKey
      )
    : [];

  // Exact selected variant object (color + size match)
  const activeVariant =
    variants.find(
      (v) =>
        (v.color || "").trim().toLowerCase() === activeColorKey &&
        (!selectedSize || v.size === selectedSize)
    ) ||
    sizesForDisplay[0] ||
    null;

  const activeColorObj = activeColorKey
    ? uniqueColors.find(
        (v) => (v.color || "").trim().toLowerCase() === activeColorKey
      )
    : null;

  // Strictly Active Color ki gallery ko priority do (1st = Cover, 2nd = Hover)
  const selectedColorGallery = getVariantGallery(
    activeVariant || activeColorObj
  );
  const activeGallery =
    selectedColorGallery.length > 0
      ? selectedColorGallery
      : product.images || [];

  const displayPrimaryImg = activeGallery[0]?.url || "";
  const displayHoverImg = activeGallery[1]?.url || "";

  // Card hover par har color ki 1st & 2nd photos background mein preload karo
  const preloadImages = () => {
    const urls = new Set();
    if (displayHoverImg) urls.add(displayHoverImg);

    uniqueColors.forEach((v) => {
      const gal = getVariantGallery(v);
      if (gal[0]?.url) urls.add(gal[0].url);
      if (gal[1]?.url) urls.add(gal[1].url);
    });

    urls.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  };

  // Active Variant (Color + Size) ki dynamic price aur discount calculation
  const regularPrice = Number(activeVariant?.price ?? product.price ?? 0);
  const rawOfferPrice =
    activeVariant?.discountPrice !== undefined &&
    activeVariant?.discountPrice !== null
      ? activeVariant.discountPrice
      : product.discountPrice;

  const offerPrice =
    rawOfferPrice !== undefined && rawOfferPrice !== null && rawOfferPrice !== ""
      ? Number(rawOfferPrice)
      : null;

  const hasDiscount =
    offerPrice !== null && offerPrice > 0 && offerPrice < regularPrice;

  const discountPercent = hasDiscount
    ? Math.round(((regularPrice - offerPrice) / regularPrice) * 100)
    : 0;

  const activeStock = activeColorKey
    ? sizesForDisplay.reduce((sum, v) => sum + Number(v.stock || 0), 0)
    : totalStock;

  const isSelectedSizeOutOfStock =
    activeVariant && Number(activeVariant.stock || 0) === 0;
  const isAddDisabled = totalStock === 0 || isSelectedSizeOutOfStock;

  // Color swatch click -> usi color ki 1st photo Cover, 2nd photo Hover, aur link URL update
  const handleColorClick = (e, colorName) => {
    e.preventDefault();
    e.stopPropagation();

    setSelectedColor(colorName);

    const matchingSizes = variants.filter(
      (v) =>
        (v.color || "").trim().toLowerCase() === colorName.trim().toLowerCase()
    );
    const firstInStock = matchingSizes.find((v) => Number(v.stock || 0) > 0);
    setSelectedSize(firstInStock?.size || matchingSizes[0]?.size || null);
  };

  const handleSizeClick = (e, sizeVariant) => {
    e.preventDefault();
    e.stopPropagation();
    if (Number(sizeVariant.stock || 0) === 0) return;

    if (sizeVariant.color) {
      setSelectedColor(sizeVariant.color);
    }
    setSelectedSize(sizeVariant.size);
  };

  const handleAddClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAddDisabled) return;

    if (onAddToCart) {
      onAddToCart(product, activeVariant);
    }

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  // Redirect URL with active color & size so ProductDetails opens directly on selected variant
  const queryParams = new URLSearchParams();
  if (effectiveColor) queryParams.set("color", effectiveColor);
  if (selectedSize) queryParams.set("size", selectedSize);
  const productUrl = queryParams.toString()
    ? `/product/${product._id}?${queryParams.toString()}`
    : `/product/${product._id}`;

  return (
    <Link
      to={productUrl}
      state={{ selectedColor: effectiveColor, selectedSize }}
      onMouseEnter={preloadImages}
      className="group/card flex flex-col overflow-hidden rounded-2xl border border-[#B4AB99]/45 bg-white transition-all duration-300 hover:border-[#72271D]/55 hover:shadow-[0_20px_44px_rgba(31,32,31,0.09)]"
    >
      {/* Image Stage */}
      <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-[#F3EDE4]">
        {displayPrimaryImg ? (
          <>
            <img
              src={displayPrimaryImg}
              alt={
                effectiveColor
                  ? `${product.name} - ${effectiveColor}`
                  : product.name
              }
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover/card:scale-[1.03] ${
                displayHoverImg ? "group-hover/card:opacity-0" : ""
              }`}
            />
            {displayHoverImg && (
              <img
                src={displayHoverImg}
                alt={`${product.name} - ${effectiveColor || "alternate"} view`}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 group-hover/card:scale-[1.03] group-hover/card:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#626560]">
            <Shirt className="h-10 w-10" />
          </div>
        )}

        {/* Top Badges Row */}
        <div className="absolute top-3 right-3 left-3 z-10 flex items-start justify-between gap-2">
          {product.category?.name ? (
            <span className="rounded-lg bg-[#FAF6F0]/92 px-2.5 py-1 text-[10px] font-semibold tracking-[0.14em] text-[#1F201F] uppercase backdrop-blur-xs">
              {product.category.name}
            </span>
          ) : (
            <span />
          )}

          {totalStock === 0 ? (
            <span className="rounded-lg bg-[#1F201F]/90 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#FAF6F0] uppercase">
              Sold Out
            </span>
          ) : discountPercent > 0 ? (
            <span className="rounded-lg bg-[#72271D] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#FAF6F0] uppercase shadow-xs">
              -{discountPercent}%
            </span>
          ) : activeStock > 0 && activeStock <= 4 ? (
            <span className="rounded-lg bg-[#1F201F]/85 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#FAF6F0] uppercase">
              Only {activeStock} Left
            </span>
          ) : null}
        </div>

        {/* Interactive Quick-Size Selector Overlay */}
        {sizesForDisplay.length > 0 && totalStock > 0 && (
          <div className="absolute right-3 bottom-3 left-3 z-10 translate-y-3 rounded-xl border border-[#B4AB99]/45 bg-[#FAF6F0]/95 px-3 py-2.5 opacity-0 shadow-sm backdrop-blur-md transition-all duration-300 group-hover/card:translate-y-0 group-hover/card:opacity-100">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[9px] font-bold tracking-[0.16em] text-[#626560] uppercase">
                {effectiveColor ? `${effectiveColor} · Size` : "Select Size"}
              </span>

              <div className="flex flex-wrap justify-end gap-1">
                {sizesForDisplay.slice(0, 6).map((szVar, idx) => {
                  const out = Number(szVar.stock || 0) === 0;
                  const isPicked = selectedSize === szVar.size;

                  return (
                    <button
                      key={`${product._id}-sz-${idx}`}
                      type="button"
                      disabled={out}
                      onClick={(e) => handleSizeClick(e, szVar)}
                      title={
                        out
                          ? `${szVar.size} Out of Stock`
                          : `Size ${szVar.size} (${szVar.stock} available)`
                      }
                      className={`min-w-[26px] rounded-md px-1.5 py-0.5 text-[10px] font-bold transition ${
                        out
                          ? "cursor-not-allowed bg-[#F3EDE4]/50 text-[#626560]/45 line-through"
                          : isPicked
                          ? "cursor-pointer bg-[#72271D] text-[#FAF6F0]"
                          : "cursor-pointer bg-[#F3EDE4] text-[#1F201F] hover:bg-[#1F201F] hover:text-[#FAF6F0]"
                      }`}
                    >
                      {szVar.size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Details Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-serif text-xl font-bold text-[#1F201F] transition group-hover/card:text-[#72271D] sm:text-2xl">
              {product.name}
            </h3>
            <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#B4AB99] transition duration-300 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 group-hover/card:text-[#72271D]" />
          </div>

          <p className="mt-1 line-clamp-1 text-xs text-[#626560]">
            {product.description}
          </p>

          {/* Interactive Color Swatches Row */}
          {uniqueColors.length > 0 && (
            <div className="mt-3.5 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {uniqueColors.map((v, idx) => {
                  const isActive =
                    activeColorKey === (v.color || "").trim().toLowerCase();

                  return (
                    <button
                      key={`${product._id}-clr-${idx}`}
                      type="button"
                      title={v.color}
                      aria-label={`Select color ${v.color}`}
                      onClick={(e) => handleColorClick(e, v.color)}
                      className={`h-4 w-4 cursor-pointer rounded-full border transition-transform duration-200 ${
                        isActive
                          ? "scale-115 border-[#72271D] ring-2 ring-[#72271D]/35 ring-offset-1"
                          : "border-black/20 hover:scale-110"
                      }`}
                      style={{ backgroundColor: v.colorCode || "#1F201F" }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Price & Action Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-[#B4AB99]/30 pt-3.5">
          <div className="flex items-baseline gap-2">
            {hasDiscount ? (
              <>
                <span className="font-sans text-base font-bold text-[#1F201F]">
                  ₹{offerPrice.toLocaleString("en-IN")}
                </span>
                <span className="font-sans text-xs text-[#626560] line-through">
                  ₹{regularPrice.toLocaleString("en-IN")}
                </span>
              </>
            ) : (
              <span className="font-sans text-base font-bold text-[#1F201F]">
                ₹{regularPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isAddDisabled}
            onClick={handleAddClick}
            aria-label="Add to bag"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[11px] font-semibold tracking-wider uppercase transition duration-300 ${
              isAddDisabled
                ? "cursor-not-allowed bg-[#F3EDE4] text-[#626560]"
                : justAdded
                ? "cursor-pointer bg-emerald-700 text-[#FAF6F0]"
                : "cursor-pointer bg-[#1F201F] text-[#FAF6F0] hover:bg-[#72271D]"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>{totalStock === 0 ? "Out" : "Add"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;