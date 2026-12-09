import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ChevronDown,
  ChevronRight,
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";

const getProductDefaultPrice = (item) => {
  const firstVar = item?.variants?.[0];
  const reg = Number(firstVar?.price ?? item?.price ?? 0);
  const disc =
    firstVar?.discountPrice !== undefined && firstVar?.discountPrice !== null
      ? Number(firstVar.discountPrice)
      : item?.discountPrice
        ? Number(item.discountPrice)
        : null;
  return disc && disc > 0 && disc < reg ? disc : reg;
};

const getProductPreviewImage = (item) => {
  const firstVarWithImg = item?.variants?.find(
    (v) => (Array.isArray(v.images) && v.images[0]?.url) || v.image?.url,
  );
  return (
    firstVarWithImg?.images?.[0]?.url ||
    firstVarWithImg?.image?.url ||
    item?.images?.[0]?.url ||
    ""
  );
};

const getRefId = (val) => {
  if (!val) return null;
  return typeof val === "object" ? String(val._id) : String(val);
};

const Navbar = ({
  cartCount = 0,
  wishlistCount = 0,
  onOpenCart,
  onOpenWishlist,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [openDesktopMenuId, setOpenDesktopMenuId] = useState(null);
  const [renderedDesktopMenuId, setRenderedDesktopMenuId] = useState(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileDeptId, setExpandedMobileDeptId] = useState(null);
  const [expandedMobileHeadingId, setExpandedMobileHeadingId] = useState(null);

  // Live API Search States
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Scroll & Transparency States
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  const navRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const clearContentTimeoutRef = useRef(null);
  const searchInputRef = useRef(null);
  const lastScrollYRef = useRef(0);

  const isDropdownOpen = Boolean(openDesktopMenuId);

  const isOverHeroBanner =
    location.pathname === "/" &&
    !isScrolled &&
    !isDropdownOpen &&
    !searchOpen &&
    !mobileMenuOpen;

  useEffect(() => {
    let ignore = false;

    const fetchNavCategories = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/categories");
        if (!ignore) {
          const active = (res.data.categories || []).filter(
            (c) => c.isActive !== false,
          );
          setCategories(active);
        }
      } catch (err) {
        console.error("Navbar categories fetch error:", err);
      }
    };

    fetchNavCategories();
    return () => {
      ignore = true;
    };
  }, []);

  // Smooth hide on down-scroll & smooth reveal on reverse scroll
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const prevY = lastScrollYRef.current;
      const delta = currentY - prevY;

      setIsScrolled(currentY > 36);

      if (isDropdownOpen || searchOpen || mobileMenuOpen || currentY <= 90) {
        setIsHidden(false);
      } else if (delta > 6) {
        setIsHidden(true);
      } else if (delta < -6) {
        setIsHidden(false);
      }

      lastScrollYRef.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isDropdownOpen, searchOpen, mobileMenuOpen]);

  // Reset menus on route change
  useEffect(() => {
    setOpenDesktopMenuId(null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setIsHidden(false);
  }, [location.pathname, location.search]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        triggerSmoothDropdownClose();
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      if (clearContentTimeoutRef.current)
        clearTimeout(clearContentTimeoutRef.current);
    };
  }, []);

  // Auto-focus search input
  useEffect(() => {
    if (searchOpen) {
      setIsHidden(false);
      triggerSmoothDropdownClose();
      setTimeout(() => searchInputRef.current?.focus(), 90);
    } else {
      const resetTimer = setTimeout(() => setSearchResults([]), 320);
      return () => clearTimeout(resetTimer);
    }
  }, [searchOpen]);

  // Live Product API Fetch while typing
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!searchOpen || !trimmed) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);

    const timer = setTimeout(async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/products", {
          params: {
            search: trimmed,
            activeOnly: true,
          },
        });
        if (!cancelled) {
          setSearchResults((res.data.products || []).slice(0, 6));
        }
      } catch (err) {
        console.error("Live search API error:", err);
        if (!cancelled) {
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, searchOpen]);

  const cancelAllTimers = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (clearContentTimeoutRef.current) {
      clearTimeout(clearContentTimeoutRef.current);
      clearContentTimeoutRef.current = null;
    }
  };

  const triggerSmoothDropdownClose = () => {
    setOpenDesktopMenuId(null);
    if (clearContentTimeoutRef.current) {
      clearTimeout(clearContentTimeoutRef.current);
    }
    clearContentTimeoutRef.current = setTimeout(() => {
      setRenderedDesktopMenuId(null);
    }, 360);
  };

  const handleMouseEnterDept = (dept) => {
    cancelAllTimers();
    setIsHidden(false);
    setSearchOpen(false);
    setOpenDesktopMenuId(dept._id);
    setRenderedDesktopMenuId(dept._id);
  };

  const handleCloseDropdownSmoothly = () => {
    cancelAllTimers();
    triggerSmoothDropdownClose();
  };

  const handleMouseLeaveNav = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = setTimeout(() => {
      triggerSmoothDropdownClose();
    }, 160);
  };

  // Build 100% Dynamic Header Tree from Category API
  const headerMainCategories = categories.filter(
    (c) => !getRefId(c.parentCategory) && c.showInHeader !== false,
  );

  const departmentItems = headerMainCategories.map((mainCat) => {
    const mainId = String(mainCat._id);
    const deptChildren = categories.filter(
      (c) => getRefId(c.parentCategory) === mainId,
    );

    const headingColumns = deptChildren
      .filter((c) => c.categoryType === "heading")
      .map((headingDoc) => {
        const subItems = deptChildren.filter(
          (sub) =>
            sub.categoryType !== "heading" &&
            getRefId(sub.headingCategory) === String(headingDoc._id),
        );

        return {
          _id: String(headingDoc._id),
          heading: headingDoc.name,
          slug: headingDoc.slug,
          items: subItems,
        };
      });

    const directSubCategories = deptChildren.filter(
      (c) => c.categoryType !== "heading" && !getRefId(c.headingCategory),
    );

    const bannerImageUrl = (mainCat?.promoBanner?.imageUrl || "").trim();
    const bannerTitle = (mainCat?.promoBanner?.title || "").trim();
    const bannerLink = (mainCat?.promoBanner?.link || "").trim();

    const promoBanner = {
      imageUrl: bannerImageUrl,
      title: bannerTitle,
      link: bannerLink || `/shop?category=${mainCat.slug}`,
    };

    const hasLinks =
      headingColumns.length > 0 || directSubCategories.length > 0;

    // Separate Curated section links (normal clean links, placed before promo image)
    const curatedLinks = [
      {
        key: "newArrival",
        label: "New Arrivals",
        to: `/shop?category=${mainCat.slug}&newArrival=true`,
      },
      {
        key: "bestSeller",
        label: "Best Sellers",
        to: `/shop?category=${mainCat.slug}&bestSeller=true`,
      },
      {
        key: "featured",
        label: "Featured Edits",
        to: `/shop?category=${mainCat.slug}&featured=true`,
      },
    ];

    return {
      _id: mainId,
      label: mainCat.name,
      slug: mainCat.slug,
      headingColumns,
      directSubCategories,
      curatedLinks,
      promoBanner,
      hasLinks,
    };
  });

  const activeDropdownDept = departmentItems.find(
    (d) => d._id === (openDesktopMenuId || renderedDesktopMenuId),
  );

  const hasPromoBanner = Boolean(activeDropdownDept?.promoBanner?.imageUrl);
  const totalColumnBlocks = activeDropdownDept
    ? activeDropdownDept.headingColumns.length +
      (activeDropdownDept.directSubCategories.length > 0 ? 1 : 0)
    : 0;

  const handleWishlistTrigger = () => {
    if (onOpenWishlist) {
      onOpenWishlist();
    } else {
      navigate("/wishlist");
    }
  };

  const handleCartTrigger = () => {
    if (onOpenCart) {
      onOpenCart();
    } else {
      navigate("/cart");
    }
  };

  const headerBarClass = isOverHeroBanner
    ? "bg-gradient-to-b from-black/50 via-black/15 to-transparent text-[#FAF6F0]"
    : "bg-[#2B1210]/92 text-[#FAF6F0] backdrop-blur-xl shadow-[0_12px_36px_rgba(43,18,16,0.28)]";

  return (
    <header
      ref={navRef}
      onMouseLeave={handleMouseLeaveNav}
      className={`fixed top-0 right-0 left-0 z-40 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isHidden ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      {/* Main Full-Width Top Bar */}
      <div
        className={`relative z-20 transition-all duration-500 ease-out ${headerBarClass}`}
      >
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
          {/* Left: Mobile Trigger + Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E2C08D]/30 bg-[#FAF6F0]/5 text-[#FAF6F0] transition duration-300 hover:border-[#E2C08D] hover:text-[#E2C08D] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <Link
              to="/"
              onMouseEnter={handleCloseDropdownSmoothly}
              className="group inline-flex cursor-pointer items-center gap-2.5 select-none"
            >
              <span className="font-serif text-xl font-bold tracking-[0.06em] text-[#FAF6F0] uppercase sm:text-2xl">
                Maison
              </span>
              <span className="h-4 w-px bg-[#E2C08D]/45 transition-colors duration-300 group-hover:bg-[#E2C08D]" />
              <span className="text-[10px] font-semibold tracking-[0.28em] text-[#E2C08D] uppercase transition-colors duration-300 group-hover:text-[#FAF6F0] sm:text-[11px]">
                Studio
              </span>
            </Link>
          </div>

          {/* Center: 1. New Arrivals -> 2. Dropdown Categories -> 3. On Sale */}
          <nav
            aria-label="Primary navigation"
            className="hidden h-full lg:block"
          >
            <ul className="flex h-full items-center gap-7">
              {/* FIRST: New Arrivals */}
              <li
                onMouseEnter={handleCloseDropdownSmoothly}
                className="relative flex h-full cursor-pointer items-center"
              >
                <Link
                  to="/shop?newArrival=true"
                  className="flex h-full cursor-pointer items-center text-[11px] font-semibold tracking-[0.2em] text-[#FAF6F0]/88 uppercase transition-colors duration-300 hover:text-[#E2C08D]"
                >
                  <span>New Arrivals</span>
                </Link>
              </li>

              {/* MIDDLE: All Dynamic Dropdown Categories */}
              {departmentItems.map((dept) => {
                const isOpen = openDesktopMenuId === dept._id;
                return (
                  <li
                    key={dept._id}
                    onMouseEnter={() => handleMouseEnterDept(dept)}
                    onClick={() => {
                      handleCloseDropdownSmoothly();
                      navigate(`/shop?category=${dept.slug}`);
                    }}
                    className="group/link relative flex h-full cursor-pointer items-center"
                  >
                    <button
                      type="button"
                      className={`relative inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors duration-300 ${
                        isOpen
                          ? "text-[#E2C08D]"
                          : "text-[#FAF6F0]/88 hover:text-[#E2C08D]"
                      }`}
                    >
                      <span>{dept.label}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-300 ${
                          isOpen ? "rotate-180 text-[#E2C08D]" : "opacity-75"
                        }`}
                      />
                      <span
                        className={`absolute -bottom-1.5 left-0 h-[1.5px] bg-[#E2C08D] transition-all duration-300 ease-out ${
                          isOpen ? "w-full" : "w-0 group-hover/link:w-full"
                        }`}
                      />
                    </button>
                  </li>
                );
              })}

              {/* LAST: On Sale */}
              <li
                onMouseEnter={handleCloseDropdownSmoothly}
                className="relative flex h-full cursor-pointer items-center"
              >
                <Link
                  to="/shop?onSale=true"
                  className="flex h-full cursor-pointer items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-[#E2C08D] uppercase transition-colors duration-300 hover:text-[#FAF6F0]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E2C08D]" />
                  <span>On Sale</span>
                </Link>
              </li>
            </ul>
          </nav>

          {/* Right: Search, Wishlist Icon + Badge, Bag Icon + Badge */}
          <div
            onMouseEnter={handleCloseDropdownSmoothly}
            className="flex items-center gap-2 sm:gap-2.5"
          >
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search garments"
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition duration-300 ${
                searchOpen
                  ? "border-[#E2C08D] bg-[#E2C08D] text-[#2B1210]"
                  : "border-[#E2C08D]/30 bg-[#FAF6F0]/6 text-[#FAF6F0] hover:border-[#E2C08D] hover:text-[#E2C08D]"
              }`}
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleWishlistTrigger}
              aria-label="Wishlist"
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E2C08D]/30 bg-[#FAF6F0]/6 text-[#FAF6F0] transition duration-300 hover:scale-105 hover:border-[#E2C08D] hover:text-[#E2C08D]"
            >
              <Heart className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E2C08D] px-1 font-sans text-[9px] font-bold text-[#2B1210] shadow-xs">
                {wishlistCount}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCartTrigger}
              aria-label="Shopping bag"
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#FAF6F0] text-[#2B1210] transition duration-300 hover:scale-105 hover:bg-[#E2C08D]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E2C08D] px-1 font-sans text-[9px] font-bold text-[#2B1210] ring-2 ring-[#2B1210]">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Smooth Live Search Drawer */}
      <div
        aria-hidden={!searchOpen}
        className={`absolute top-full right-0 left-0 z-10 grid transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          searchOpen
            ? "pointer-events-auto grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden border-t border-[#E2C08D]/15 bg-[#240F0D]/96 text-[#FAF6F0] shadow-[0_24px_60px_rgba(20,8,7,0.4)] backdrop-blur-2xl">
          <div className="mx-auto max-w-[1320px] px-4 py-5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 border-b border-[#E2C08D]/30 pb-3">
              <Search className="h-4 w-4 shrink-0 text-[#E2C08D]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Start typing to search garments live..."
                className="w-full bg-transparent text-sm text-[#FAF6F0] placeholder-[#FAF6F0]/55 outline-none sm:text-base"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="cursor-pointer text-[10px] font-semibold tracking-[0.18em] text-[#E2C08D] uppercase transition hover:text-[#FAF6F0]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="cursor-pointer rounded-full p-1.5 text-[#E2C08D] transition hover:bg-[#FAF6F0]/10 hover:text-[#FAF6F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {searchQuery.trim() !== "" && (
              <div className="mt-5">
                <div className="mb-3.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.22em] text-[#E2C08D] uppercase">
                  <span>
                    {searchLoading
                      ? "Searching studio catalog..."
                      : `${searchResults.length} Matching ${
                          searchResults.length === 1 ? "Piece" : "Pieces"
                        }`}
                  </span>
                  {searchResults.length > 0 && (
                    <Link
                      to={`/shop?search=${encodeURIComponent(
                        searchQuery.trim(),
                      )}`}
                      className="inline-flex cursor-pointer items-center gap-1 text-[#FAF6F0] transition hover:text-[#E2C08D]"
                    >
                      <span>All Results</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>

                {!searchLoading && searchResults.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2C08D]/20 bg-[#FAF6F0]/5 px-5 py-6 text-center text-xs text-[#FAF6F0]/75">
                    No garments found for &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                ) : (
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {searchResults.map((prod) => {
                      const imgUrl = getProductPreviewImage(prod);
                      const priceVal = getProductDefaultPrice(prod);

                      return (
                        <li key={prod._id} className="cursor-pointer">
                          <Link
                            to={`/product/${prod._id}`}
                            className="group/res flex cursor-pointer items-center gap-3.5 rounded-2xl border border-[#E2C08D]/20 bg-[#FAF6F0]/5 p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-[#E2C08D]/60 hover:bg-[#FAF6F0]/10"
                          >
                            <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FAF6F0]/10">
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={prod.name}
                                  className="h-full w-full object-cover transition duration-500 group-hover/res:scale-105"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-[#E2C08D]">
                                  MS
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-[9px] font-semibold tracking-[0.2em] text-[#E2C08D] uppercase">
                                {prod.category?.name || "Studio Edit"}
                              </p>
                              <h4 className="truncate font-serif text-base font-bold text-[#FAF6F0]">
                                {prod.name}
                              </h4>
                              <p className="mt-0.5 font-sans text-xs font-semibold text-[#FAF6F0]/80">
                                ₹{priceVal.toLocaleString("en-IN")}
                              </p>
                            </div>

                            <ArrowRight className="mr-1.5 h-4 w-4 shrink-0 text-[#E2C08D] transition duration-300 group-hover/res:translate-x-1 group-hover/res:text-[#FAF6F0]" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MEGA MENU: [1] Category Headings & Links -> [2] Separate Curated Section -> [3] Promo Banner Image */}
      <div
        aria-hidden={!isDropdownOpen}
        onMouseEnter={cancelAllTimers}
        className={`absolute top-full right-0 left-0 z-10 hidden grid transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] lg:grid ${
          isDropdownOpen && activeDropdownDept
            ? "pointer-events-auto grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="max-h-[calc(100vh-5.25rem)] overflow-y-auto border-t border-[#E2C08D]/15 bg-[#240F0D]/96 text-[#FAF6F0] shadow-[0_28px_65px_rgba(20,8,7,0.45)] backdrop-blur-2xl">
          {activeDropdownDept && (
            <div className="mx-auto grid max-w-[1320px] grid-cols-12 items-start gap-8 px-8 py-9">
              {/* 1. Left Columns: Dynamic Headings & Subcategory Links */}
              {activeDropdownDept.hasLinks && (
                <div
                  className={`${
                    hasPromoBanner ? "col-span-7" : "col-span-9"
                  } gap-x-8 ${
                    hasPromoBanner
                      ? totalColumnBlocks >= 3
                        ? "columns-2 xl:columns-3"
                        : "columns-2"
                      : totalColumnBlocks >= 4
                        ? "columns-2 md:columns-3 lg:columns-4"
                        : totalColumnBlocks === 3
                          ? "columns-2 md:columns-3"
                          : "columns-2"
                  }`}
                >
                  {/* Heading Columns (categoryType === "heading") */}
                  {activeDropdownDept.headingColumns.map((col) => (
                    <div key={col._id} className="mb-8 break-inside-avoid">
                      <p className="text-[11px] font-bold tracking-[0.22em] text-[#E2C08D] uppercase">
                        {col.heading}
                      </p>

                      {col.items.length > 0 && (
                        <ul className="mt-3.5 space-y-2.5">
                          {col.items.map((sub) => (
                            <li key={sub._id} className="cursor-pointer">
                              <Link
                                to={`/shop?category=${activeDropdownDept.slug}&subCategory=${sub.slug}`}
                                className="block cursor-pointer text-[13.5px] leading-snug text-[#FAF6F0]/82 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0]"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}

                  {/* Unassigned Direct Subcategories -> Normal Clickable Links */}
                  {activeDropdownDept.directSubCategories.length > 0 && (
                    <div className="mb-8 break-inside-avoid">
                      <ul className="space-y-2.5">
                        {activeDropdownDept.directSubCategories.map((sub) => (
                          <li key={sub._id} className="cursor-pointer">
                            <Link
                              to={`/shop?category=${activeDropdownDept.slug}&subCategory=${sub.slug}`}
                              className="block cursor-pointer text-[13.5px] leading-snug text-[#FAF6F0]/82 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0]"
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* 2. Separate Curated Section (Normal Links, Placed Right Before Promo Image) */}
              <div
                className={`${
                  activeDropdownDept.hasLinks
                    ? hasPromoBanner
                      ? "col-span-2 border-l border-[#E2C08D]/18 pl-6"
                      : "col-span-3 border-l border-[#E2C08D]/18 pl-8"
                    : "col-span-4"
                }`}
              >
                <p className="text-[11px] font-bold tracking-[0.22em] text-[#E2C08D] uppercase">
                  Curated
                </p>

                <ul className="mt-3.5 space-y-2.5">
                  {activeDropdownDept.curatedLinks.map((item) => (
                    <li key={item.key} className="cursor-pointer">
                      <Link
                        to={item.to}
                        className={`block cursor-pointer text-[13.5px] leading-snug transition-all duration-200 hover:translate-x-1 ${
                          item.isSale
                            ? "font-medium text-[#E2C08D] hover:text-[#FAF6F0]"
                            : "text-[#FAF6F0]/82 hover:text-[#FAF6F0]"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 3. Right Column: Main Category Promo Banner — sirf tabhi aayega jab imageUrl add ho */}
              {hasPromoBanner && (
                <div
                  className={`sticky top-0 ${
                    activeDropdownDept.hasLinks
                      ? "col-span-3"
                      : "col-span-4 col-start-9"
                  }`}
                >
                  <Link
                    to={activeDropdownDept.promoBanner.link}
                    className="group/img relative block aspect-[4/4.4] w-full cursor-pointer overflow-hidden rounded-2xl border border-[#E2C08D]/25 bg-[#FAF6F0]/5"
                  >
                    <img
                      src={activeDropdownDept.promoBanner.imageUrl}
                      alt={
                        activeDropdownDept.promoBanner.title ||
                        activeDropdownDept.label
                      }
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover/img:scale-105"
                    />

                    {activeDropdownDept.promoBanner.title && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#240F0D]/90 via-[#240F0D]/40 to-transparent px-4 py-3.5">
                        <p className="text-[9px] font-semibold tracking-[0.22em] text-[#E2C08D] uppercase">
                          {activeDropdownDept.label}
                        </p>
                        <p className="truncate font-serif text-base font-bold text-[#FAF6F0]">
                          {activeDropdownDept.promoBanner.title}
                        </p>
                      </div>
                    )}
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Smooth Dynamic Mobile Drawer: 1. New Arrivals -> 2. Categories -> 3. On Sale */}
      <div
        aria-hidden={!mobileMenuOpen}
        className={`absolute top-full right-0 left-0 z-10 grid transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden ${
          mobileMenuOpen
            ? "pointer-events-auto grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="max-h-[80vh] overflow-y-auto border-t border-[#E2C08D]/15 bg-[#240F0D]/98 px-4 text-[#FAF6F0] backdrop-blur-2xl">
          <ul className="space-y-2 py-5">
            {/* FIRST: New Arrivals */}
            <li className="cursor-pointer">
              <Link
                to="/shop?newArrival=true"
                className="block cursor-pointer rounded-2xl border border-[#E2C08D]/20 bg-[#FAF6F0]/5 px-4 py-3 text-xs font-bold tracking-[0.18em] text-[#FAF6F0] uppercase"
              >
                New Arrivals
              </Link>
            </li>

            {/* MIDDLE: Dynamic Categories */}
            {departmentItems.map((dept) => {
              const isExpanded = expandedMobileDeptId === dept._id;
              return (
                <li
                  key={dept._id}
                  className="cursor-pointer rounded-2xl border border-[#E2C08D]/20 bg-[#FAF6F0]/5"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMobileDeptId(isExpanded ? null : dept._id)
                    }
                    className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-bold tracking-[0.18em] text-[#FAF6F0] uppercase"
                  >
                    <span>{dept.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-300 ${
                        isExpanded ? "rotate-180 text-[#E2C08D]" : ""
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 border-t border-[#E2C08D]/15 px-4 py-3.5 text-xs">
                      {/* Heading Groups */}
                      {dept.headingColumns.map((col) => {
                        const isColOpen = expandedMobileHeadingId === col._id;
                        return (
                          <div key={col._id}>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMobileHeadingId(
                                  isColOpen ? null : col._id,
                                )
                              }
                              className="flex w-full cursor-pointer items-center justify-between py-1 text-left text-[11px] font-bold tracking-[0.16em] text-[#E2C08D] uppercase"
                            >
                              <span>{col.heading}</span>
                              <ChevronRight
                                className={`h-3.5 w-3.5 transition-transform ${
                                  isColOpen ? "rotate-90" : ""
                                }`}
                              />
                            </button>

                            {isColOpen && col.items.length > 0 && (
                              <ul className="mt-1.5 space-y-2 border-l border-[#E2C08D]/25 pl-3">
                                {col.items.map((sub) => (
                                  <li key={sub._id} className="cursor-pointer">
                                    <Link
                                      to={`/shop?category=${dept.slug}&subCategory=${sub.slug}`}
                                      className="block cursor-pointer py-0.5 text-[#FAF6F0]/80 hover:text-[#FAF6F0]"
                                    >
                                      {sub.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}

                      {/* Direct Unassigned Subcategories */}
                      {dept.directSubCategories.length > 0 && (
                        <ul className="space-y-2">
                          {dept.directSubCategories.map((sub) => (
                            <li key={sub._id} className="cursor-pointer">
                              <Link
                                to={`/shop?category=${dept.slug}&subCategory=${sub.slug}`}
                                className="block cursor-pointer py-0.5 text-[#FAF6F0]/80 hover:text-[#FAF6F0]"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Separate Curated Section */}
                      <div className="border-t border-[#E2C08D]/15 pt-2.5">
                        <p className="text-[10px] font-bold tracking-[0.18em] text-[#E2C08D] uppercase">
                          Curated
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {dept.curatedLinks.map((item) => (
                            <li key={item.key} className="cursor-pointer">
                              <Link
                                to={item.to}
                                className={`block cursor-pointer py-0.5 ${
                                  item.isSale
                                    ? "font-medium text-[#E2C08D]"
                                    : "text-[#FAF6F0]/80 hover:text-[#FAF6F0]"
                                }`}
                              >
                                {item.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}

            {/* LAST: On Sale */}
            <li className="cursor-pointer">
              <Link
                to="/shop?onSale=true"
                className="block cursor-pointer rounded-2xl border border-[#E2C08D]/35 bg-[#E2C08D]/15 px-4 py-3 text-xs font-bold tracking-[0.18em] text-[#E2C08D] uppercase"
              >
                On Sale
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
