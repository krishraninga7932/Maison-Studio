import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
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
    (v) => (Array.isArray(v.images) && v.images[0]?.url) || v.image?.url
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

// Custom Architectural Maison Emblem (Synced with Footer)
const MaisonEmblem = ({ className = "h-6 w-6" }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M10 56V26C10 13.8497 19.8497 4 32 4C44.1503 4 54 13.8497 54 26V56H10Z"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path
      d="M14.5 52V26.5C14.5 16.835 22.335 9 32 9C41.665 9 49.5 16.835 49.5 26.5V52"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.45"
    />
    <path
      d="M20 46V24L32 37.5L44 24V46"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path
      d="M32 13L34.8 16.5L32 20L29.2 16.5L32 13Z"
      fill="currentColor"
    />
    <path
      d="M25 46H39"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeOpacity="0.55"
    />
  </svg>
);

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

  // Mobile Drawer & Reverse-Slide Subcategory States
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMobileDeptId, setActiveMobileDeptId] = useState(null);
  const [renderedMobileDeptId, setRenderedMobileDeptId] = useState(null);

  // Live API Search States
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Scroll & Transparency States
  const [isScrolled, setIsScrolled] = useState(() =>
    typeof window !== "undefined" ? window.scrollY > 24 : false
  );
  const [isHidden, setIsHidden] = useState(false);

  const navRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const clearContentTimeoutRef = useRef(null);
  const clearMobileDeptTimeoutRef = useRef(null);
  const mobileSlideRafRef = useRef(null);
  const searchInputRef = useRef(null);
  const lastScrollYRef = useRef(0);

  const isDropdownOpen = Boolean(openDesktopMenuId);

  const isOverHeroBanner =
    location.pathname === "/" &&
    !isScrolled &&
    !isDropdownOpen &&
    !searchOpen &&
    !mobileMenuOpen;

  // Release focus before hiding/switching panels to prevent accessibility focus warnings
  const blurActiveElement = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  useEffect(() => {
    let ignore = false;

    const fetchNavCategories = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/categories");
        if (!ignore) {
          const active = (res.data.categories || [])
            .filter((c) => c.isActive !== false)
            .sort((a, b) => {
              const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
              if (orderDiff !== 0) return orderDiff;
              return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
            });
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

  // Lock background scroll while mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  // Smooth hide on down-scroll & reveal on up-scroll
  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    setIsScrolled(window.scrollY > 24);

    const handleScroll = () => {
      const currentY = window.scrollY;
      const prevY = lastScrollYRef.current;
      const delta = currentY - prevY;

      setIsScrolled(currentY > 24);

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

  // Reset menus cleanly on route change
// Reset menus cleanly on route change (don't blur inputs when only Shop query params change)
  useEffect(() => {
    if (openDesktopMenuId || mobileMenuOpen || searchOpen) {
      blurActiveElement();
    }
    setOpenDesktopMenuId(null);
    setMobileMenuOpen(false);
    setActiveMobileDeptId(null);
    setRenderedMobileDeptId(null);
    setSearchOpen(false);
    setIsHidden(false);
    setIsScrolled(window.scrollY > 24);
  }, [location.pathname, location.search]);

  // Close desktop menus on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        triggerSmoothDropdownClose();
        setSearchOpen(false);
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
      if (clearMobileDeptTimeoutRef.current)
        clearTimeout(clearMobileDeptTimeoutRef.current);
      if (mobileSlideRafRef.current)
        cancelAnimationFrame(mobileSlideRafRef.current);
    };
  }, []);

  // Auto-focus search input
  useEffect(() => {
    if (searchOpen) {
      setIsHidden(false);
      setMobileMenuOpen(false);
      triggerSmoothDropdownClose();
      const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 120);
      return () => clearTimeout(focusTimer);
    } else {
      const resetTimer = setTimeout(() => {
        setSearchResults([]);
      }, 320);
      return () => clearTimeout(resetTimer);
    }
  }, [searchOpen]);

  // Live Product API Fetch (All matches returned — scroll height handles visibility dynamically)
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
          setSearchResults(res.data.products || []);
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
    blurActiveElement();
    setOpenDesktopMenuId(null);
    if (clearContentTimeoutRef.current) {
      clearTimeout(clearContentTimeoutRef.current);
    }
    clearContentTimeoutRef.current = setTimeout(() => {
      setRenderedDesktopMenuId(null);
    }, 320);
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
    }, 150);
  };

  const closeSearchDrawer = () => {
    blurActiveElement();
    setSearchOpen(false);
  };

  const openMobileDrawer = () => {
    blurActiveElement();
    setSearchOpen(false);
    if (clearMobileDeptTimeoutRef.current) {
      clearTimeout(clearMobileDeptTimeoutRef.current);
    }
    if (mobileSlideRafRef.current) {
      cancelAnimationFrame(mobileSlideRafRef.current);
    }
    setActiveMobileDeptId(null);
    setRenderedMobileDeptId(null);
    setMobileMenuOpen(true);
  };

  const closeMobileDrawer = () => {
    blurActiveElement();
    setMobileMenuOpen(false);
    if (clearMobileDeptTimeoutRef.current) {
      clearTimeout(clearMobileDeptTimeoutRef.current);
    }
    if (mobileSlideRafRef.current) {
      cancelAnimationFrame(mobileSlideRafRef.current);
    }
    clearMobileDeptTimeoutRef.current = setTimeout(() => {
      setActiveMobileDeptId(null);
      setRenderedMobileDeptId(null);
    }, 350);
  };

  // Mount subcategory content first, then trigger slide from right edge on next frame (Zero Blink)
  const openMobileDepartment = (deptId) => {
    blurActiveElement();
    if (clearMobileDeptTimeoutRef.current) {
      clearTimeout(clearMobileDeptTimeoutRef.current);
    }
    if (mobileSlideRafRef.current) {
      cancelAnimationFrame(mobileSlideRafRef.current);
    }
    setRenderedMobileDeptId(deptId);
    mobileSlideRafRef.current = requestAnimationFrame(() => {
      mobileSlideRafRef.current = requestAnimationFrame(() => {
        setActiveMobileDeptId(deptId);
      });
    });
  };

  const backToMobileRoot = () => {
    blurActiveElement();
    if (mobileSlideRafRef.current) {
      cancelAnimationFrame(mobileSlideRafRef.current);
    }
    setActiveMobileDeptId(null);
    if (clearMobileDeptTimeoutRef.current) {
      clearTimeout(clearMobileDeptTimeoutRef.current);
    }
    clearMobileDeptTimeoutRef.current = setTimeout(() => {
      setRenderedMobileDeptId(null);
    }, 350);
  };

  const handleSearchFormSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    closeSearchDrawer();
    navigate(`/shop?search=${encodeURIComponent(trimmed)}`);
  };

  // Build 100% Dynamic Header Tree from Category API
  const headerMainCategories = categories.filter(
    (c) => !getRefId(c.parentCategory) && c.showInHeader !== false
  );

  const departmentItems = headerMainCategories.map((mainCat) => {
    const mainId = String(mainCat._id);
    const deptChildren = categories.filter(
      (c) => getRefId(c.parentCategory) === mainId
    );

    const headingColumns = deptChildren
      .filter((c) => c.categoryType === "heading")
      .map((headingDoc) => {
        const subItems = deptChildren.filter(
          (sub) =>
            sub.categoryType !== "heading" &&
            getRefId(sub.headingCategory) === String(headingDoc._id)
        );

        return {
          _id: String(headingDoc._id),
          heading: headingDoc.name,
          slug: headingDoc.slug,
          items: subItems,
        };
      });

    const directSubCategories = deptChildren.filter(
      (c) => c.categoryType !== "heading" && !getRefId(c.headingCategory)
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
    (d) => d._id === (openDesktopMenuId || renderedDesktopMenuId)
  );

  const activeMobileDept = departmentItems.find(
    (d) => d._id === (activeMobileDeptId || renderedMobileDeptId)
  );
  const isMobileLevel2Open = Boolean(activeMobileDeptId);

  const hasPromoBanner = Boolean(activeDropdownDept?.promoBanner?.imageUrl);
  const totalColumnBlocks = activeDropdownDept
    ? activeDropdownDept.headingColumns.length +
      (activeDropdownDept.directSubCategories.length > 0 ? 1 : 0)
    : 0;

  const handleWishlistTrigger = () => {
    closeMobileDrawer();
    if (onOpenWishlist) {
      onOpenWishlist();
    } else {
      navigate("/wishlist");
    }
  };

  const handleCartTrigger = () => {
    closeMobileDrawer();
    if (onOpenCart) {
      onOpenCart();
    } else {
      navigate("/cart");
    }
  };

  return (
    <>
      <header
        ref={navRef}
        onMouseLeave={handleMouseLeaveNav}
        className={`fixed top-0 right-0 left-0 z-40 will-change-transform transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isHidden ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        {/* Main Full-Width Top Bar (Two Separate Opacity Layers — Zero Blink) */}
        <div className="relative z-20 text-[#FAF6F0]">
          {/* Layer A: Transparent Hero Scrim */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-black/15 to-transparent transition-opacity duration-300 ease-out ${
              isOverHeroBanner ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Layer B: Solid Maison Oxblood Bar */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-[#2B1210]/[0.96] shadow-[0_12px_36px_rgba(43,18,16,0.3)] transition-opacity duration-300 ease-out ${
              isOverHeroBanner ? "opacity-0" : "opacity-100"
            }`}
          />

          <div className="relative mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-2 px-3 sm:h-20 sm:px-6 lg:px-8">
            {/* Left: Mobile Trigger + Maison Crest & Brand Logo */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={openMobileDrawer}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E2C08D]/30 bg-[#FAF6F0]/5 text-[#FAF6F0] transition-colors duration-250 hover:border-[#E2C08D] hover:text-[#E2C08D] sm:h-10 sm:w-10 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link
                to="/"
                onMouseEnter={handleCloseDropdownSmoothly}
                className="group inline-flex min-w-0 cursor-pointer items-center gap-2 select-none sm:gap-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2C08D]/40 bg-[#240F0D]/75 text-[#E2C08D] shadow-[0_6px_18px_rgba(0,0,0,0.25)] transition-colors duration-300 group-hover:border-[#E2C08D] group-hover:bg-[#E2C08D] group-hover:text-[#2B1210] sm:h-10 sm:w-10 sm:rounded-xl">
                  <MaisonEmblem className="h-5 w-5 sm:h-6.5 sm:w-6.5" />
                </div>

                <div className="inline-flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                  <span className="font-serif text-base font-bold tracking-[0.06em] text-[#FAF6F0] uppercase sm:text-2xl">
                    Maison
                  </span>
                  <span className="hidden h-3.5 w-px bg-[#E2C08D]/45 transition-colors duration-300 group-hover:bg-[#E2C08D] min-[370px]:inline-block sm:h-4" />
                  <span className="hidden text-[9px] font-semibold tracking-[0.22em] text-[#E2C08D] uppercase transition-colors duration-300 group-hover:text-[#FAF6F0] min-[370px]:inline-block sm:text-[11px] sm:tracking-[0.28em]">
                    Studio
                  </span>
                </div>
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
                    className="flex h-full cursor-pointer items-center text-[11px] font-semibold tracking-[0.2em] text-[#FAF6F0]/88 uppercase transition-colors duration-250 hover:text-[#E2C08D]"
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
                        className={`relative inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors duration-250 ${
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
                    className="flex h-full cursor-pointer items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-[#E2C08D] uppercase transition-colors duration-250 hover:text-[#FAF6F0]"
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
              className="flex shrink-0 items-center gap-1.5 sm:gap-2.5"
            >
              <button
                type="button"
                onClick={() => {
                  if (searchOpen) closeSearchDrawer();
                  else setSearchOpen(true);
                }}
                aria-label="Search garments"
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors duration-250 sm:h-10 sm:w-10 ${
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
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E2C08D]/30 bg-[#FAF6F0]/6 text-[#FAF6F0] transition duration-250 hover:scale-105 hover:border-[#E2C08D] hover:text-[#E2C08D] sm:h-10 sm:w-10"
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
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF6F0] text-[#2B1210] transition duration-250 hover:scale-105 hover:bg-[#E2C08D] sm:h-10 sm:w-10"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E2C08D] px-1 font-sans text-[9px] font-bold text-[#2B1210] ring-2 ring-[#2B1210]">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Search Drawer — Viewport-Height Scrollable on Both Mobile & Desktop (No Fixed Limit) */}
        <div
          ref={(el) => {
            if (el) el.inert = !searchOpen;
          }}
          className={`absolute top-full right-0 left-0 z-10 border-t border-[#E2C08D]/15 bg-[#240F0D]/[0.98] text-[#FAF6F0] shadow-[0_24px_60px_rgba(20,8,7,0.48)] will-change-[transform,opacity] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            searchOpen
              ? "pointer-events-auto translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-3 opacity-0"
          }`}
        >
          <div className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
            <form
              onSubmit={handleSearchFormSubmit}
              className="flex items-center gap-3 border-b border-[#E2C08D]/30 pb-3"
            >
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
                  className="cursor-pointer text-[10px] font-semibold tracking-[0.18em] text-[#E2C08D] uppercase transition-colors hover:text-[#FAF6F0]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={closeSearchDrawer}
                aria-label="Close search"
                className="cursor-pointer rounded-full p-1.5 text-[#E2C08D] transition-colors hover:bg-[#FAF6F0]/10 hover:text-[#FAF6F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            {searchQuery.trim() !== "" && (
              <div className="mt-4 sm:mt-5">
                <div className="mb-3 flex items-center justify-between text-[10px] font-semibold tracking-[0.2em] text-[#E2C08D] uppercase">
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
                      className="inline-flex cursor-pointer items-center gap-1 text-[#FAF6F0] transition-colors hover:text-[#E2C08D]"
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
                  /* Adapts purely to viewport height: shows ~5 items on mobile & full rows on desktop, scrolling smoothly */
                  <div className="max-h-[calc(100dvh-11.5rem)] overflow-y-auto overscroll-contain pr-1 sm:max-h-[calc(100dvh-13rem)]">
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
                      {searchResults.map((prod) => {
                        const imgUrl = getProductPreviewImage(prod);
                        const priceVal = getProductDefaultPrice(prod);

                        return (
                          <li key={prod._id} className="cursor-pointer">
                            <Link
                              to={`/product/${prod._id}`}
                              className="group/res flex cursor-pointer items-center gap-3 rounded-xl border border-[#E2C08D]/20 bg-[#FAF6F0]/5 p-2 transition duration-250 hover:border-[#E2C08D]/60 hover:bg-[#FAF6F0]/10 sm:rounded-2xl sm:p-2.5"
                            >
                              <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#FAF6F0]/10 sm:h-16 sm:w-14 sm:rounded-xl">
                                {imgUrl ? (
                                  <img
                                    src={imgUrl}
                                    alt={prod.name}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover/res:scale-105"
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
                                <h4 className="truncate font-serif text-sm font-bold text-[#FAF6F0] sm:text-base">
                                  {prod.name}
                                </h4>
                                <p className="mt-0.5 font-sans text-xs font-semibold text-[#FAF6F0]/80">
                                  ₹{priceVal.toLocaleString("en-IN")}
                                </p>
                              </div>

                              <ArrowRight className="mr-1 h-4 w-4 shrink-0 text-[#E2C08D] transition-transform duration-250 group-hover/res:translate-x-1 group-hover/res:text-[#FAF6F0]" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* DESKTOP MEGA MENU (Smooth GPU Slide-Down + Fade) */}
        <div
          ref={(el) => {
            if (el) el.inert = !isDropdownOpen;
          }}
          onMouseEnter={cancelAllTimers}
          className={`absolute top-full right-0 left-0 z-10 hidden border-t border-[#E2C08D]/15 bg-[#240F0D]/[0.98] text-[#FAF6F0] shadow-[0_28px_65px_rgba(20,8,7,0.48)] will-change-[transform,opacity] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block ${
            isDropdownOpen && activeDropdownDept
              ? "pointer-events-auto translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-3 opacity-0"
          }`}
        >
          <div className="max-h-[calc(100vh-5.25rem)] overflow-y-auto overscroll-contain">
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

                {/* 2. Separate Curated Section */}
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
                          className="block cursor-pointer text-[13.5px] leading-snug text-[#FAF6F0]/82 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0]"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* 3. Right Column: Main Category Promo Banner */}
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
      </header>

      {/* =====================================================================
          MOBILE SLIDE-OVER DRAWER (Main slides Left->Right; Subcategories slide Right->Left from Drawer's Right Edge)
         ===================================================================== */}
      <div
        ref={(el) => {
          if (el) el.inert = !mobileMenuOpen;
        }}
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileMenuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* Smooth Fading Backdrop */}
        <div
          onClick={closeMobileDrawer}
          className={`absolute inset-0 bg-black/65 transition-opacity duration-300 ease-out ${
            mobileMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Main Drawer Panel (Slides Left -> Right) */}
        <aside
          className={`relative flex h-[100dvh] w-[86vw] max-w-[380px] flex-col border-r border-[#E2C08D]/20 bg-[#240F0D] text-[#FAF6F0] shadow-[18px_0_55px_rgba(0,0,0,0.55)] will-change-transform transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Drawer Top Brand Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#E2C08D]/15 bg-[#2B1210] px-5 py-4">
            <Link
              to="/"
              onClick={closeMobileDrawer}
              className="inline-flex items-center gap-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2C08D]/40 bg-[#240F0D] text-[#E2C08D]">
                <MaisonEmblem className="h-5.5 w-5.5" />
              </div>
              <div className="inline-flex items-center gap-2">
                <span className="font-serif text-lg font-bold tracking-[0.08em] text-[#FAF6F0] uppercase">
                  Maison
                </span>
                <span className="h-3.5 w-px bg-[#E2C08D]/45" />
                <span className="text-[10px] font-semibold tracking-[0.26em] text-[#E2C08D] uppercase">
                  Studio
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={closeMobileDrawer}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E2C08D]/30 bg-[#FAF6F0]/5 text-[#FAF6F0] transition-colors duration-250 hover:border-[#E2C08D] hover:text-[#E2C08D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Drawer Body — Clips Level 2 cleanly at Right End of Menu */}
          <div className="relative flex-1 overflow-hidden">
            {/* LEVEL 1 PANEL: Exact Same Links as Big Screen Top Bar */}
            <div
              ref={(el) => {
                if (el) el.inert = isMobileLevel2Open;
              }}
              className={`absolute inset-0 z-10 overflow-y-auto overscroll-contain bg-[#240F0D] px-5 py-6 will-change-transform transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isMobileLevel2Open
                  ? "pointer-events-none -translate-x-10"
                  : "pointer-events-auto translate-x-0"
              }`}
            >
              <ul className="divide-y divide-[#E2C08D]/12 border-y border-[#E2C08D]/12">
                {/* FIRST: New Arrivals */}
                <li>
                  <Link
                    to="/shop?newArrival=true"
                    onClick={closeMobileDrawer}
                    className="flex items-center justify-between py-4 text-[#FAF6F0] transition-colors duration-200 hover:text-[#E2C08D]"
                  >
                    <span className="font-serif text-xl font-semibold tracking-wide">
                      New Arrivals
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#E2C08D]/75" />
                  </Link>
                </li>

                {/* MIDDLE: Exact Same Dynamic Categories as Desktop */}
                {departmentItems.map((dept) => (
                  <li key={dept._id}>
                    <button
                      type="button"
                      onClick={() => openMobileDepartment(dept._id)}
                      className="flex w-full cursor-pointer items-center justify-between py-4 text-left text-[#FAF6F0] transition-colors duration-200 hover:text-[#E2C08D]"
                    >
                      <span className="font-serif text-xl font-semibold tracking-wide">
                        {dept.label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-[#E2C08D]/80" />
                    </button>
                  </li>
                ))}

                {/* LAST: On Sale */}
                <li>
                  <Link
                    to="/shop?onSale=true"
                    onClick={closeMobileDrawer}
                    className="flex items-center justify-between py-4 text-[#E2C08D] transition-colors duration-200 hover:text-[#FAF6F0]"
                  >
                    <span className="inline-flex items-center gap-2 font-serif text-xl font-semibold tracking-wide">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E2C08D]" />
                      <span>On Sale</span>
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* LEVEL 2 PANEL: Slides Smoothly in Reverse (Right Edge -> Left) over Level 1, Solid BG so Zero Blink */}
            <div
              ref={(el) => {
                if (el) el.inert = !isMobileLevel2Open;
              }}
              className={`absolute inset-0 z-20 overflow-y-auto overscroll-contain bg-[#240F0D] px-5 py-5 shadow-[-14px_0_32px_rgba(0,0,0,0.45)] will-change-transform transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isMobileLevel2Open
                  ? "pointer-events-auto translate-x-0"
                  : "pointer-events-none translate-x-full"
              }`}
            >
              {activeMobileDept && (
                <div className="space-y-6 pb-4">
                  <button
                    type="button"
                    onClick={backToMobileRoot}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-[#E2C08D] uppercase transition-colors hover:text-[#FAF6F0]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>

                  <div className="flex items-end justify-between border-b border-[#E2C08D]/18 pb-4">
                    <h3 className="font-serif text-3xl font-bold text-[#FAF6F0]">
                      {activeMobileDept.label}
                    </h3>

                    <Link
                      to={`/shop?category=${activeMobileDept.slug}`}
                      onClick={closeMobileDrawer}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.14em] text-[#E2C08D] uppercase hover:text-[#FAF6F0]"
                    >
                      <span>Shop All</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {/* Dynamic Heading Columns & Subcategories */}
                  {activeMobileDept.headingColumns.map((col) => (
                    <div key={col._id}>
                      <p className="text-[10px] font-bold tracking-[0.24em] text-[#E2C08D] uppercase">
                        {col.heading}
                      </p>
                      {col.items.length > 0 && (
                        <ul className="mt-3 space-y-2.5 border-l border-[#E2C08D]/20 pl-3.5">
                          {col.items.map((sub) => (
                            <li key={sub._id}>
                              <Link
                                to={`/shop?category=${activeMobileDept.slug}&subCategory=${sub.slug}`}
                                onClick={closeMobileDrawer}
                                className="block py-0.5 text-sm text-[#FAF6F0]/85 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0]"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}

                  {/* Direct Subcategories */}
                  {activeMobileDept.directSubCategories.length > 0 && (
                    <ul className="space-y-2.5 border-l border-[#E2C08D]/20 pl-3.5">
                      {activeMobileDept.directSubCategories.map((sub) => (
                        <li key={sub._id}>
                          <Link
                            to={`/shop?category=${activeMobileDept.slug}&subCategory=${sub.slug}`}
                            onClick={closeMobileDrawer}
                            className="block py-0.5 text-sm text-[#FAF6F0]/85 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0]"
                          >
                            {sub.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Curated Section (Exact same 3 links as Desktop Dropdown) */}
                  <div className="border-t border-[#E2C08D]/15 pt-5">
                    <p className="text-[10px] font-bold tracking-[0.24em] text-[#E2C08D] uppercase">
                      Curated
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {activeMobileDept.curatedLinks.map((item) => (
                        <li key={item.key}>
                          <Link
                            to={item.to}
                            onClick={closeMobileDrawer}
                            className="block py-0.5 text-sm text-[#FAF6F0]/85 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0]"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Promo Banner (Only if uploaded) */}
                  {activeMobileDept.promoBanner?.imageUrl && (
                    <Link
                      to={activeMobileDept.promoBanner.link}
                      onClick={closeMobileDrawer}
                      className="relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E2C08D]/25 bg-[#FAF6F0]/5"
                    >
                      <img
                        src={activeMobileDept.promoBanner.imageUrl}
                        alt={
                          activeMobileDept.promoBanner.title ||
                          activeMobileDept.label
                        }
                        className="h-full w-full object-cover"
                      />
                      {activeMobileDept.promoBanner.title && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#240F0D]/90 via-[#240F0D]/40 to-transparent px-4 py-3">
                          <p className="text-[9px] font-semibold tracking-[0.22em] text-[#E2C08D] uppercase">
                            {activeMobileDept.label}
                          </p>
                          <p className="truncate font-serif text-base font-bold text-[#FAF6F0]">
                            {activeMobileDept.promoBanner.title}
                          </p>
                        </div>
                      )}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Drawer Bottom Utility Bar: Wishlist & Bag */}
          <div className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-[#E2C08D]/15 bg-[#2B1210] px-5 py-4">
            <button
              type="button"
              onClick={handleWishlistTrigger}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2C08D]/30 bg-[#FAF6F0]/5 px-3 py-2.5 text-xs font-semibold text-[#FAF6F0] transition-colors duration-250 hover:border-[#E2C08D] hover:text-[#E2C08D]"
            >
              <Heart className="h-3.5 w-3.5 text-[#E2C08D]" />
              <span>Wishlist ({wishlistCount})</span>
            </button>

            <button
              type="button"
              onClick={handleCartTrigger}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FAF6F0] px-3 py-2.5 text-xs font-semibold text-[#2B1210] transition-colors duration-250 hover:bg-[#E2C08D]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Bag ({cartCount})</span>
            </button>
          </div>
        </aside>
      </div>
    </>
  );
};

export default Navbar;