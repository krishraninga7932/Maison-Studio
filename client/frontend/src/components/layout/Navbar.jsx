import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ChevronDown,
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const FEATURED_DEPARTMENTS = ["Women", "Men", "Kids", "Accessories"];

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
    (v) =>
      (Array.isArray(v.images) && v.images[0]?.url) || v.image?.url
  );
  return (
    firstVarWithImg?.images?.[0]?.url ||
    firstVarWithImg?.image?.url ||
    item?.images?.[0]?.url ||
    ""
  );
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
  const [openDesktopMenu, setOpenDesktopMenu] = useState(null);
  const [hoveredSubCategory, setHoveredSubCategory] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileDept, setExpandedMobileDept] = useState(null);

  // Live API Search States (no Search button needed)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Scroll & Glass Transparency States
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  const navRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const searchInputRef = useRef(null);
  const lastScrollYRef = useRef(0);

  const isOverHeroBanner =
    location.pathname === "/" && !isScrolled && !openDesktopMenu && !searchOpen;

  useEffect(() => {
    let ignore = false;

    const fetchNavCategories = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/categories");
        if (!ignore) {
          const active = (res.data.categories || []).filter(
            (c) => c.isActive !== false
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

  // Smooth scroll hide on down & smooth slide-down reveal on reverse scroll
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const prevY = lastScrollYRef.current;
      const delta = currentY - prevY;

      setIsScrolled(currentY > 36);

      if (openDesktopMenu || searchOpen || mobileMenuOpen || currentY <= 90) {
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
  }, [openDesktopMenu, searchOpen, mobileMenuOpen]);

  // Reset menus & search on navigation change
  useEffect(() => {
    setOpenDesktopMenu(null);
    setHoveredSubCategory(null);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setIsHidden(false);
  }, [location.pathname, location.search]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDesktopMenu(null);
        setHoveredSubCategory(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Auto-focus search input when opened
  useEffect(() => {
    if (searchOpen) {
      setIsHidden(false);
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setSearchResults([]);
    }
  }, [searchOpen]);

  // Live Product API Fetch as user types in search bar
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

  const cancelCloseTimer = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleMouseEnterDept = (deptName) => {
    cancelCloseTimer();
    setIsHidden(false);
    if (openDesktopMenu !== deptName) {
      setHoveredSubCategory(null);
    }
    setOpenDesktopMenu(deptName);
  };

  // Jab user New Arrivals ya On Sale par aaye toh open dropdown turant band ho jaye
  const handleCloseDropdownImmediately = () => {
    cancelCloseTimer();
    setOpenDesktopMenu(null);
    setHoveredSubCategory(null);
  };

  const handleMouseLeaveNav = () => {
    cancelCloseTimer();
    closeTimeoutRef.current = setTimeout(() => {
      setOpenDesktopMenu(null);
      setHoveredSubCategory(null);
    }, 160);
  };

  const departmentItems = FEATURED_DEPARTMENTS.map((label) => {
    const matchedMain = categories.find(
      (c) =>
        !c.parentCategory &&
        c.name?.trim().toLowerCase() === label.toLowerCase()
    );

    const slug = matchedMain?.slug || label.toLowerCase();
    const subs = matchedMain
      ? categories.filter(
          (c) =>
            String(c.parentCategory?._id || c.parentCategory) ===
            String(matchedMain._id)
        )
      : [];

    const mainImage =
      matchedMain?.image?.url ||
      subs.find((s) => s.image?.url)?.image?.url ||
      "";

    return {
      label,
      slug,
      catId: matchedMain?._id || slug,
      mainImage,
      subCategories: subs,
    };
  });

  const activeDropdownDept = departmentItems.find(
    (d) => d.label === openDesktopMenu
  );

  // Right preview image: hovered subcategory's stored image, else main department's stored image
  const previewVisual = (() => {
    if (!activeDropdownDept) return null;
    if (hoveredSubCategory) {
      return {
        image: hoveredSubCategory.image?.url || activeDropdownDept.mainImage,
        eyebrow: `${activeDropdownDept.label} · Subcategory`,
        title: hoveredSubCategory.name,
        note:
          hoveredSubCategory.description ||
          `Curated ${hoveredSubCategory.name} edit in ${activeDropdownDept.label}.`,
      };
    }
    return {
      image: activeDropdownDept.mainImage,
      eyebrow: "Atelier Edit",
      title: activeDropdownDept.label,
      note:
        activeDropdownDept.subCategories.length > 0
          ? `${activeDropdownDept.subCategories.length} tailored silhouettes`
          : "Small-batch studio release",
    };
  })();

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

  // Crimson/Mahogany low-opacity glass when scrolled or menu open; transparent over hero banner
  const headerBarClass = isOverHeroBanner
    ? "bg-transparent border-transparent text-[#FAF6F0]"
    : "bg-[#72271D]/82 border-[#FAF6F0]/15 text-[#FAF6F0] backdrop-blur-xl shadow-[0_12px_36px_rgba(90,30,22,0.28)]";

  return (
    <>
      <style>{`
        @keyframes navSlideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes navItemFade {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-nav-panel {
          animation: navSlideDown 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-nav-item {
          opacity: 0;
          animation: navItemFade 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      <header
        ref={navRef}
        onMouseLeave={handleMouseLeaveNav}
        className={`fixed top-0 right-0 left-0 z-40 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isHidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        {/* Main Top Bar */}
        <div
          className={`border-b transition-all duration-500 ease-out ${headerBarClass}`}
        >
          <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">
            {/* Left: Mobile Menu Button + Distinctive Brand Emblem & Wordmark */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/25 bg-[#5A1E16]/45 text-[#FAF6F0] transition duration-300 hover:border-[#FAF6F0]/60 hover:bg-[#5A1E16]/75 lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>

              <Link
                to="/"
                onMouseEnter={handleCloseDropdownImmediately}
                className="group inline-flex items-center gap-2.5 text-[#FAF6F0]"
              >
                <span className="flex h-8 w-8 rotate-45 items-center justify-center rounded-lg border border-[#FAF6F0]/45 bg-[#5A1E16]/55 transition-transform duration-500 ease-out group-hover:rotate-[135deg] group-hover:border-[#FAF6F0]">
                  <span className="-rotate-45 font-serif text-xs font-bold tracking-tighter text-[#FAF6F0] transition-transform duration-500 group-hover:-rotate-[135deg]">
                    MS
                  </span>
                </span>
                <span className="flex flex-col leading-none">
                  <span className="font-serif text-xl font-bold tracking-tight sm:text-2xl">
                    Maison Studio
                  </span>
                  <span className="mt-0.5 text-[8px] font-semibold tracking-[0.28em] text-[#FAF6F0]/70 uppercase">
                    Atelier
                  </span>
                </span>
              </Link>
            </div>

            {/* Center: Main Links (Women, Men, Kids, Accessories, New Arrivals, On Sale) */}
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-7 lg:flex"
            >
              {departmentItems.map((dept) => {
                const isOpen = openDesktopMenu === dept.label;
                return (
                  <div
                    key={dept.label}
                    onMouseEnter={() => handleMouseEnterDept(dept.label)}
                    className="relative py-6"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseDropdownImmediately();
                        navigate(`/shop?category=${dept.slug}`);
                      }}
                      className={`group/link relative inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold tracking-[0.2em] uppercase transition-all duration-300 ${
                        isOpen
                          ? "text-[#FAF6F0]"
                          : "text-[#FAF6F0]/80 hover:text-[#FAF6F0]"
                      }`}
                    >
                      <span>{dept.label}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-300 ${
                          isOpen ? "rotate-180 text-[#FAF6F0]" : "opacity-75"
                        }`}
                      />
                      <span
                        className={`absolute -bottom-1.5 left-0 h-[1.5px] bg-[#FAF6F0] transition-all duration-300 ${
                          isOpen ? "w-full" : "w-0 group-hover/link:w-full"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}

              <Link
                to="/shop?newArrival=true"
                onMouseEnter={handleCloseDropdownImmediately}
                className="group/link relative py-6 text-[11px] font-semibold tracking-[0.2em] text-[#FAF6F0]/85 uppercase transition-colors duration-300 hover:text-[#FAF6F0]"
              >
                <span>New Arrivals</span>
                <span className="absolute bottom-4.5 left-0 h-[1.5px] w-0 bg-[#FAF6F0] transition-all duration-300 group-hover/link:w-full" />
              </Link>

              <Link
                to="/shop?onSale=true"
                onMouseEnter={handleCloseDropdownImmediately}
                className="group/link relative inline-flex items-center gap-1.5 py-6 text-[11px] font-semibold tracking-[0.2em] text-[#FAF6F0] uppercase transition-opacity duration-300 hover:opacity-85"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FAF6F0]" />
                <span>On Sale</span>
                <span className="absolute bottom-4.5 left-0 h-[1.5px] w-0 bg-[#FAF6F0] transition-all duration-300 group-hover/link:w-full" />
              </Link>
            </nav>

            {/* Right: Search, Wishlist Icon + Badge, Bag Icon Only + Badge */}
            <div
              onMouseEnter={handleCloseDropdownImmediately}
              className="flex items-center gap-2 sm:gap-2.5"
            >
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Search garments"
                className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition duration-300 ${
                  searchOpen
                    ? "border-[#FAF6F0] bg-[#FAF6F0] text-[#72271D]"
                    : "border-[#FAF6F0]/25 bg-[#5A1E16]/45 text-[#FAF6F0] hover:border-[#FAF6F0]/65 hover:bg-[#5A1E16]/75"
                }`}
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleWishlistTrigger}
                aria-label="Wishlist"
                className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/25 bg-[#5A1E16]/45 text-[#FAF6F0] transition duration-300 hover:scale-105 hover:border-[#FAF6F0]/65 hover:bg-[#5A1E16]/75"
              >
                <Heart className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FAF6F0] px-1 font-sans text-[9px] font-bold text-[#72271D] shadow-xs">
                  {wishlistCount}
                </span>
              </button>

              {/* Bag Icon Only + Badge */}
              <button
                type="button"
                onClick={handleCartTrigger}
                aria-label="Shopping bag"
                className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#FAF6F0]/90 text-[#72271D] transition duration-300 hover:scale-105 hover:bg-[#FAF6F0]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1F201F] px-1 font-sans text-[9px] font-bold text-[#FAF6F0] ring-2 ring-[#72271D]/50">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Instant Search Drawer (No Search Button; Fetches /api/products while typing) */}
        {searchOpen && (
          <div className="animate-nav-panel border-b border-[#FAF6F0]/15 bg-[#72271D]/88 px-4 py-5 text-[#FAF6F0] shadow-[0_24px_60px_rgba(31,32,31,0.28)] backdrop-blur-xl sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1320px]">
              <div className="flex items-center gap-3 border-b border-[#FAF6F0]/30 pb-3">
                <Search className="h-4 w-4 shrink-0 text-[#FAF6F0]/80" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Start typing to search garments live..."
                  className="w-full bg-transparent text-sm text-[#FAF6F0] placeholder-[#FAF6F0]/60 outline-none sm:text-base"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="cursor-pointer text-[10px] font-semibold tracking-[0.18em] text-[#FAF6F0]/75 uppercase transition hover:text-[#FAF6F0]"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="cursor-pointer rounded-full p-1.5 text-[#FAF6F0]/80 transition hover:bg-[#FAF6F0]/15 hover:text-[#FAF6F0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Live Search Results List */}
              {searchQuery.trim() !== "" && (
                <div className="mt-5">
                  <div className="mb-3.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.22em] text-[#FAF6F0]/75 uppercase">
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
                          searchQuery.trim()
                        )}`}
                        className="inline-flex items-center gap-1 text-[#FAF6F0] transition hover:underline"
                      >
                        <span>All Results</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>

                  {!searchLoading && searchResults.length === 0 ? (
                    <div className="rounded-2xl border border-[#FAF6F0]/15 bg-[#5A1E16]/45 px-5 py-6 text-center text-xs text-[#FAF6F0]/80">
                      No garments found for &ldquo;{searchQuery.trim()}&rdquo;.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {searchResults.map((prod, index) => {
                        const imgUrl = getProductPreviewImage(prod);
                        const priceVal = getProductDefaultPrice(prod);

                        return (
                          <Link
                            key={prod._id}
                            to={`/product/${prod._id}`}
                            style={{ animationDelay: `${index * 45}ms` }}
                            className="animate-nav-item group/res flex items-center gap-3.5 rounded-2xl border border-[#FAF6F0]/15 bg-[#5A1E16]/45 p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-[#FAF6F0]/40 hover:bg-[#5A1E16]/75"
                          >
                            <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FAF6F0]/10">
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={prod.name}
                                  className="h-full w-full object-cover transition duration-500 group-hover/res:scale-105"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-[#FAF6F0]/60">
                                  MS
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-[9px] font-semibold tracking-[0.2em] text-[#FAF6F0]/70 uppercase">
                                {prod.category?.name || "Studio Edit"}
                              </p>
                              <h4 className="truncate font-serif text-base font-bold text-[#FAF6F0]">
                                {prod.name}
                              </h4>
                              <p className="mt-0.5 font-sans text-xs font-semibold text-[#FAF6F0]/90">
                                ₹{priceVal.toLocaleString("en-IN")}
                              </p>
                            </div>

                            <ArrowRight className="mr-1.5 h-4 w-4 shrink-0 text-[#FAF6F0]/60 transition duration-300 group-hover/res:translate-x-1 group-hover/res:text-[#FAF6F0]" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Red Low-Opacity Glass Mega Dropdown (Links + Stored Image Only, No Clutter/Buttons) */}
        {activeDropdownDept && (
          <div
            onMouseEnter={cancelCloseTimer}
            className="animate-nav-panel hidden border-b border-[#FAF6F0]/15 bg-[#72271D]/86 text-[#FAF6F0] shadow-[0_28px_65px_rgba(31,32,31,0.3)] backdrop-blur-xl lg:block"
          >
            <div className="mx-auto grid max-w-[1320px] grid-cols-12 items-center gap-8 px-8 py-8">
              {/* Left Column: Subcategories */}
              <div className="col-span-5">
                <p className="text-[10px] font-bold tracking-[0.25em] text-[#FAF6F0]/70 uppercase">
                  {activeDropdownDept.label} · Silhouettes
                </p>

                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
                  <Link
                    to={`/shop?category=${activeDropdownDept.slug}`}
                    onMouseEnter={() => setHoveredSubCategory(null)}
                    className="animate-nav-item flex items-center justify-between rounded-xl px-2.5 py-1.5 text-sm font-bold text-[#FAF6F0] transition hover:bg-[#FAF6F0]/12"
                  >
                    <span>All {activeDropdownDept.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-80" />
                  </Link>

                  {activeDropdownDept.subCategories.map((sub, i) => (
                    <Link
                      key={sub._id}
                      to={`/shop?category=${activeDropdownDept.slug}&subCategory=${sub.slug}`}
                      onMouseEnter={() => setHoveredSubCategory(sub)}
                      onMouseLeave={() => setHoveredSubCategory(null)}
                      style={{ animationDelay: `${(i + 1) * 35}ms` }}
                      className="animate-nav-item group/sub flex items-center justify-between rounded-xl px-2.5 py-1.5 text-sm text-[#FAF6F0]/80 transition hover:bg-[#FAF6F0]/12 hover:text-[#FAF6F0]"
                    >
                      <span>{sub.name}</span>
                      <span className="h-1 w-1 rounded-full bg-[#FAF6F0] opacity-0 transition-opacity group-hover/sub:opacity-100" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Middle Column: Curated Edits */}
              <div className="col-span-4 border-l border-[#FAF6F0]/20 pl-8">
                <p className="text-[10px] font-bold tracking-[0.25em] text-[#FAF6F0]/70 uppercase">
                  Curated {activeDropdownDept.label}
                </p>

                <div className="mt-4 flex flex-col space-y-2">
                  <Link
                    to={`/shop?category=${activeDropdownDept.slug}&newArrival=true`}
                    className="animate-nav-item flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-[#FAF6F0]/90 transition hover:bg-[#FAF6F0]/12 hover:text-[#FAF6F0]"
                  >
                    <span>New Arrivals</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to={`/shop?category=${activeDropdownDept.slug}&bestSeller=true`}
                    className="animate-nav-item flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-[#FAF6F0]/90 transition hover:bg-[#FAF6F0]/12 hover:text-[#FAF6F0]"
                  >
                    <span>Best Sellers</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to={`/shop?category=${activeDropdownDept.slug}&onSale=true`}
                    className="animate-nav-item flex items-center justify-between rounded-xl bg-[#5A1E16]/55 px-3 py-2 text-sm font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]/80"
                  >
                    <span>On Sale</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right Column: Stored Image Only (Smart Minimal Typographic Stamp, No Button/Overlay Clutter) */}
              <div className="col-span-3">
                <div className="group/img relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#FAF6F0]/20 bg-[#5A1E16]/50">
                  {previewVisual?.image ? (
                    <img
                      key={previewVisual.image}
                      src={previewVisual.image}
                      alt={previewVisual.title}
                      className="h-full w-full object-cover opacity-80 transition-transform duration-700 ease-out group-hover/img:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#FAF6F0]/50">
                      <Sparkles className="h-6 w-6" />
                    </div>
                  )}

                  {/* Subtle Bottom Caption Strip (No button, no heavy overlay) */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1F201F]/75 via-[#1F201F]/30 to-transparent px-3.5 py-2.5">
                    <p className="text-[9px] font-semibold tracking-[0.22em] text-[#FAF6F0]/75 uppercase">
                      {previewVisual?.eyebrow}
                    </p>
                    <p className="truncate font-serif text-base font-bold text-[#FAF6F0]">
                      {previewVisual?.title}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Red Low-Opacity Glass Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="animate-nav-panel border-b border-[#FAF6F0]/15 bg-[#72271D]/90 px-4 py-5 text-[#FAF6F0] backdrop-blur-xl lg:hidden">
            <div className="space-y-2">
              {departmentItems.map((dept) => {
                const isExpanded = expandedMobileDept === dept.label;
                return (
                  <div
                    key={dept.label}
                    className="rounded-2xl border border-[#FAF6F0]/18 bg-[#5A1E16]/45"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMobileDept(isExpanded ? null : dept.label)
                      }
                      className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-bold tracking-[0.18em] text-[#FAF6F0] uppercase"
                    >
                      <span>{dept.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-300 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="space-y-2 border-t border-[#FAF6F0]/15 px-4 py-3 text-xs">
                        <Link
                          to={`/shop?category=${dept.slug}`}
                          className="block font-bold text-[#FAF6F0]"
                        >
                          All {dept.label}
                        </Link>
                        {dept.subCategories.map((sub) => (
                          <Link
                            key={sub._id}
                            to={`/shop?category=${dept.slug}&subCategory=${sub.slug}`}
                            className="block py-0.5 text-[#FAF6F0]/80 hover:text-[#FAF6F0]"
                          >
                            {sub.name}
                          </Link>
                        ))}
                        <div className="mt-2 space-y-1.5 border-t border-[#FAF6F0]/15 pt-2">
                          <Link
                            to={`/shop?category=${dept.slug}&newArrival=true`}
                            className="block font-medium text-[#FAF6F0]"
                          >
                            New Arrivals →
                          </Link>
                          <Link
                            to={`/shop?category=${dept.slug}&bestSeller=true`}
                            className="block font-medium text-[#FAF6F0]"
                          >
                            Best Sellers →
                          </Link>
                          <Link
                            to={`/shop?category=${dept.slug}&onSale=true`}
                            className="block font-semibold text-[#FAF6F0]"
                          >
                            On Sale →
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <Link
                to="/shop?newArrival=true"
                className="block rounded-2xl border border-[#FAF6F0]/18 bg-[#5A1E16]/45 px-4 py-3 text-xs font-bold tracking-[0.18em] text-[#FAF6F0] uppercase"
              >
                New Arrivals
              </Link>

              <Link
                to="/shop?onSale=true"
                className="block rounded-2xl border border-[#FAF6F0]/30 bg-[#5A1E16]/70 px-4 py-3 text-xs font-bold tracking-[0.18em] text-[#FAF6F0] uppercase"
              >
                On Sale
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default Navbar;