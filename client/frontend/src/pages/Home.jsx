import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Star,
  MoveHorizontal,
  Sliders,
  Compass,
  Scissors,
  ShieldCheck,
  Leaf,
  Palette,
  Crosshair,
  Ruler,
  Repeat,
  ShoppingBag,
} from "lucide-react";
import ProductCard from "../components/common/ProductCard";

import col1 from "../assets/images/collections/col-1.jpg";
import col2 from "../assets/images/collections/col-2.jpg";
import col3 from "../assets/images/collections/col-3.jpg";
import col4 from "../assets/images/collections/col-4.jpg";

import accorEdit1 from "../assets/images/accordionEdits/acc1.jpg";
import accorEdit2 from "../assets/images/accordionEdits/acc2.jpg";
import accorEdit3 from "../assets/images/accordionEdits/acc3.jpg";
import accorEdit4 from "../assets/images/accordionEdits/acc4.jpg";

import albaster1 from "../assets/images/albaster/albaster1.avif";
import albaster2 from "../assets/images/albaster/albaster2.avif";
import albaster3 from "../assets/images/albaster/albaster3.avif";
import albaster4 from "../assets/images/albaster/albaster4.avif";

import pillar1 from "../assets/images/pillars/pillar1.avif";
import pillar2 from "../assets/images/pillars/pillar2.avif";
import pillar3 from "../assets/images/pillars/pillar3.avif";

import ab1 from "../assets/images/AfterBefore/ab.png";
import ab2 from "../assets/images/AfterBefore/ab2.png";

import look1 from "../assets/images/shoplook/look1.jpg";

import midBanner from "../assets/images/MidBanner/midBanner.jpg";

const collectionImages = [col1, col2, col3, col4];

const collectionImageByName = {};

const getCollectionImage = (cat, idx) => {
  const key = cat?.name?.trim().toLowerCase();
  return (
    collectionImageByName[key] ||
    collectionImages[idx % collectionImages.length]
  );
};

const getDefaultProductPrice = (item) => {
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

const hasProductDiscount = (item) => {
  if (Array.isArray(item?.variants) && item.variants.length > 0) {
    return item.variants.some((v) => {
      const reg = Number(v.price || 0);
      const disc = Number(v.discountPrice || 0);
      return disc > 0 && disc < reg;
    });
  }
  const reg = Number(item?.price || 0);
  const disc = Number(item?.discountPrice || 0);
  return disc > 0 && disc < reg;
};

const accordionEdits = [
  {
    id: "01",
    tag: "Morning Minimalism",
    title: "Unbleached Linen",
    desc: "Airy, stone-washed silhouettes engineered for warm afternoons and effortless movement.",
    image: accorEdit1,
  },
  {
    id: "02",
    tag: "Structured Form",
    title: "Obsidian Tailoring",
    desc: "Sharp lapels, clean lines, and weighted drape built for understated evening presence.",
    image: accorEdit2,
  },
  {
    id: "03",
    tag: "Earth Palette",
    title: "Mahogany & Sand",
    desc: "Deep terracotta pigments balanced with warm alabaster neutrals for tonal layering.",
    image: accorEdit3,
  },
  {
    id: "04",
    tag: "Artisanal Loom",
    title: "Textured Weaves",
    desc: "Small-batch fabrics woven in heritage clusters with organic slub and breathable depth.",
    image: accorEdit4,
  },
];

const paletteMoods = [
  {
    id: "alabaster",
    name: "Warm Alabaster",
    hex: "#FAF6F0",
    bgClass: "bg-[#F3EDE4] text-[#1F201F]",
    subTextClass: "text-[#626560]",
    accentClass: "text-[#72271D]",
    cardClass: "bg-[#FAF6F0] border-[#B4AB99]/60",
    note: "Raw Unbleached Cotton & Sun-Dried Flax",
    story:
      "Inspired by limestone courtyards at noon. Warm Alabaster reflects heat naturally while offering a luminous, understated canvas for tonal layering.",
    image: albaster1,
  },
  {
    id: "mahogany",
    name: "Mahogany Rust",
    hex: "#72271D",
    bgClass: "bg-[#72271D] text-[#FAF6F0]",
    subTextClass: "text-[#FAF6F0]/80",
    accentClass: "text-[#F3EDE4]",
    cardClass: "bg-[#1F201F]/25 border-[#FAF6F0]/20",
    note: "Mineral-Dyed Earth Terracotta",
    story:
      "Our signature house pigment. Deep, grounded, and rich in natural iron undertones — engineered to hold its depth wash after wash.",
    image: albaster2,
  },
  {
    id: "obsidian",
    name: "Obsidian Charcoal",
    hex: "#1F201F",
    bgClass: "bg-[#1F201F] text-[#FAF6F0]",
    subTextClass: "text-[#B4AB99]",
    accentClass: "text-[#B4AB99]",
    cardClass: "bg-white/5 border-white/15",
    note: "Double-Mercerized Evening Weave",
    story:
      "Softer than harsh jet black, Obsidian Charcoal absorbs light with a matte architectural finish tailored for sharp evening silhouettes.",
    image: albaster3,
  },
  {
    id: "sand",
    name: "Muted Taupe",
    hex: "#B4AB99",
    bgClass: "bg-[#B4AB99] text-[#1F201F]",
    subTextClass: "text-[#1F201F]/75",
    accentClass: "text-[#72271D]",
    cardClass: "bg-[#FAF6F0]/80 border-[#1F201F]/15",
    note: "Stone-Washed Desert Linen",
    story:
      "A quiet bridge between warm sand and cool stone. Effortlessly pairs with both crisp alabaster shirting and deep mahogany separates.",
    image: albaster4,
  },
];

const fitProfiles = [
  {
    id: "tailored",
    name: "Studio Tailored",
    code: "FIT 01",
    tagline: "Crisp shoulder line with a clean, tapered torso.",
    shoulder: 88,
    drape: 62,
    breathability: 78,
    bestFor: "Formal dinners, structured workwear, sharp layering",
    fabric: "160 GSM Combed Organic Cotton",
  },
  {
    id: "relaxed",
    name: "Relaxed Atelier",
    code: "FIT 02",
    tagline: "Subtle dropped shoulder with effortless airflow.",
    shoulder: 72,
    drape: 84,
    breathability: 94,
    bestFor: "All-day coastal wear, weekend travel, warm afternoons",
    fabric: "185 GSM Stone-Washed Belgian Linen",
  },
  {
    id: "architectural",
    name: "Architectural Boxy",
    code: "FIT 03",
    tagline: "Sculpted wide-cut silhouette with weighted hem.",
    shoulder: 95,
    drape: 92,
    breathability: 88,
    bestFor: "Editorial outerwear, gallery evenings, tonal statement looks",
    fabric: "220 GSM Heavyweight Raw Twill",
  },
];

const shopTheLookItems = [
  {
    id: 0,
    code: "01",
    category: "Topwear",
    name: "Structured Heavyweight Hoodie",
    price: 2799,
    mrp: 3499,
    sizes: ["S", "M", "L", "XL"],
    fabric: "340 GSM Combed Cotton Fleece",
    detail:
      "Relaxed drop-shoulder silhouette with double-lined hood and enzyme-washed matte finish for structured everyday wear.",
    top: "27%",
    left: "48%",
    link: "/shop",
  },
  {
    id: 1,
    code: "02",
    category: "Accessories",
    name: "Minimalist Cord & Utility Pouch",
    price: 1299,
    mrp: 1599,
    sizes: ["One Size"],
    fabric: "Full-Grain Matte Finish",
    detail:
      "Lightweight everyday carry designed to pair effortlessly with tonal casuals and studio layering pieces.",
    top: "49%",
    left: "41%",
    link: "/shop",
  },
  {
    id: 2,
    code: "03",
    category: "Bottomwear",
    name: "Relaxed Studio Lounge Trousers",
    price: 2499,
    mrp: 2999,
    sizes: ["28", "30", "32", "34"],
    fabric: "Pre-Washed Loopback Terry",
    detail:
      "Mid-rise tailored joggers with deep utility pockets, tonal braided drawcord, and clean ankle drape.",
    top: "64%",
    left: "50%",
    link: "/shop",
  },
];

const atelierChapters = [
  {
    number: "01",
    icon: Leaf,
    label: "Raw Provenance",
    title: "Pre-Washed Natural Fibers",
    text: "Every bolt of Belgian linen and long-staple cotton is enzyme-washed before cutting so your garment never shrinks, warps, or loses its soft hand-feel.",
    spec: "100% Organic Flax & Long-Staple Cotton",
    image: pillar1,
  },
  {
    number: "02",
    icon: Scissors,
    label: "Pattern Architecture",
    title: "Cut for Real Movement",
    text: "We draft our own blocks in-house with relaxed shoulder slopes, high-armhole mobility, and clean French internal seams that feel as refined inside as out.",
    spec: "18 Stitches Per Inch · In-House Blocks",
    image: pillar2,
  },
  {
    number: "03",
    icon: ShieldCheck,
    label: "Limited Editions",
    title: "Zero Mass-Market Excess",
    text: "Each style is tailored in numbered runs of 40 to 60 pieces. Once a seasonal dye lot is spoken for, we move on to the next weave.",
    spec: "Numbered Studio Runs · 40–60 Pieces",
    image: pillar3,
  },
];

const atelierMetrics = [
  {
    value: "40–60",
    label: "Numbered Pieces Per Edition",
    note: "Strict Small-Batch Cap",
  },
  {
    value: "185",
    label: "GSM Pre-Washed Flax",
    note: "Breathable Midweight",
  },
  {
    value: "14",
    label: "Quality Checkpoints",
    note: "Hand-Inspected Seams",
  },
  {
    value: "48h",
    label: "Express Studio Dispatch",
    note: "Pan-India Delivery",
  },
];

const marqueeItems = [
  "MAISON STUDIO",
  "SMALL-BATCH TAILORING",
  "100% NATURAL WEAVES",
  "48-HOUR DISPATCH",
  "AUTUMN / WINTER 2026",
];

const clientReviews = [
  {
    id: 1,
    name: "Aarav Mehta",
    city: "Mumbai",
    garment: "Structured Linen Overshirt",
    rating: 5,
    quote:
      "The drape and stitching rival international ateliers. Stayed crisp from a humid afternoon through an evening dinner without losing its collar roll.",
  },
  {
    id: 2,
    name: "Rhea Kapoor",
    city: "Bengaluru",
    garment: "Alabaster Pleated Trouser",
    rating: 5,
    quote:
      "Finally found tailoring that understands proportion. The waistband sits cleanly without pulling and the fabric feels substantial yet remarkably airy.",
  },
  {
    id: 3,
    name: "Kabir Desai",
    city: "Surat",
    garment: "Mahogany Mandarin Kurta",
    rating: 5,
    quote:
      "Packaging felt like opening a bespoke gift. The mahogany pigment is even richer in person and my size exchange was handled within 24 hours.",
  },
];

const easeInOutQuad = (t) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const Home = () => {
  const [heroBanners, setHeroBanners] = useState([]);
  const [heroLoading, setHeroLoading] = useState(true);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [storeConfig, setStoreConfig] = useState({
    homeShowcaseMode: "ALL",
    homeShowcaseTitle: "Featured Garments",
  });
  const [loading, setLoading] = useState(true);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeAccordion, setActiveAccordion] = useState(0);
  const [activePalette, setActivePalette] = useState(paletteMoods[0].id);
  const [activeFit, setActiveFit] = useState(fitProfiles[0].id);
  const [activeLookItem, setActiveLookItem] = useState(0);
  const [splitPercent, setSplitPercent] = useState(50);
  const [activeTab, setActiveTab] = useState("ALL");

  const [pairTopIdx, setPairTopIdx] = useState(0);
  const [pairBottomIdx, setPairBottomIdx] = useState(1);

  const [fitOccasion, setFitOccasion] = useState("NEW_ARRIVAL");
  const [fitBudget, setFitBudget] = useState("ALL");

  const [activeReview, setActiveReview] = useState(0);

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const heroSwiperRef = useRef(null);
  const catSwiperRef = useRef(null);
  const moodsSwiperRef = useRef(null);
  const pillarsSwiperRef = useRef(null);
  const prodSwiperRef = useRef(null);
  const stylistSwiperRef = useRef(null);

  const splitSectionRef = useRef(null);
  const hasAnimatedSplitRef = useRef(false);
  const splitAnimFrameRef = useRef(null);

  const cancelSplitIntro = () => {
    if (splitAnimFrameRef.current) {
      cancelAnimationFrame(splitAnimFrameRef.current);
      splitAnimFrameRef.current = null;
    }
  };

  useEffect(() => {
    let ignore = false;

    const fetchHeroBanners = async () => {
      setHeroLoading(true);
      try {
        const res = await axios.get(
          "http://localhost:5000/api/banners?placement=home_hero&activeOnly=true"
        );
        if (!ignore) {
          setHeroBanners(res.data.banners || []);
          setCurrentSlide(0);
        }
      } catch (err) {
        console.error("Home hero banners fetch error:", err);
        if (!ignore) {
          setHeroBanners([]);
        }
      } finally {
        if (!ignore) {
          setHeroLoading(false);
        }
      }
    };

    fetchHeroBanners();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const fetchStoreData = async () => {
      try {
        const [catRes, prodRes, configRes] = await Promise.all([
          axios.get("http://localhost:5000/api/categories"),
          axios.get("http://localhost:5000/api/products"),
          axios.get("http://localhost:5000/api/config"),
        ]);

        // Only top-level Main Categories (exclude Headings & Subcategories), in exact saved order
        const activeMainCats = (catRes.data.categories || [])
          .filter(
            (c) =>
              c.isActive !== false &&
              !c.parentCategory &&
              (!c.categoryType || c.categoryType === "main")
          )
          .sort((a, b) => {
            const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
            if (orderDiff !== 0) return orderDiff;
            return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
          });

        const activeProds = (prodRes.data.products || []).filter(
          (p) => p.isActive !== false
        );

        setCategories(activeMainCats);
        setProducts(activeProds);
        if (configRes.data.config) {
          setStoreConfig(configRes.data.config);
        }
      } catch (err) {
        console.error("Home store fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStoreData();
  }, []);

  useEffect(() => {
    const target = splitSectionRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimatedSplitRef.current) {
          hasAnimatedSplitRef.current = true;
          const startTime = performance.now();

          const animateSweep = (now) => {
            const elapsed = now - startTime;
            if (elapsed < 650) {
              const t = easeInOutQuad(elapsed / 650);
              setSplitPercent(50 + (22 - 50) * t);
              splitAnimFrameRef.current = requestAnimationFrame(animateSweep);
            } else if (elapsed < 1550) {
              const t = easeInOutQuad((elapsed - 650) / 900);
              setSplitPercent(22 + (78 - 22) * t);
              splitAnimFrameRef.current = requestAnimationFrame(animateSweep);
            } else if (elapsed < 2200) {
              const t = easeInOutQuad((elapsed - 1550) / 650);
              setSplitPercent(78 + (50 - 78) * t);
              splitAnimFrameRef.current = requestAnimationFrame(animateSweep);
            } else {
              setSplitPercent(50);
              splitAnimFrameRef.current = null;
            }
          };

          splitAnimFrameRef.current = requestAnimationFrame(animateSweep);
          observer.disconnect();
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
      cancelSplitIntro();
    };
  }, []);

  const displayedProducts = (() => {
    let baseList = products;
    if (storeConfig.homeShowcaseMode === "NEW_ARRIVAL") {
      baseList = products.filter((p) => p.isNewArrival);
    } else if (storeConfig.homeShowcaseMode === "FEATURED") {
      baseList = products.filter((p) => p.isFeatured);
    } else if (storeConfig.homeShowcaseMode === "BEST_SELLER") {
      baseList = products.filter((p) => p.isBestSeller);
    }

    if (activeTab === "ALL") return baseList;
    if (activeTab === "SALE") {
      return baseList.filter((item) => hasProductDiscount(item));
    }
    return baseList.filter((item) => item.category?._id === activeTab);
  })();

  const stylistTabs = [
    { id: "NEW_ARRIVAL", label: "New Arrivals" },
    { id: "BEST_SELLER", label: "Best Sellers" },
    { id: "FEATURED", label: "Featured Edits" },
  ];

  const activeStylistLabel =
    stylistTabs.find((t) => t.id === fitOccasion)?.label || "New Arrivals";

  const recommendedProducts = products
    .filter((item) => {
      if (fitOccasion === "NEW_ARRIVAL" && !item.isNewArrival) return false;
      if (fitOccasion === "BEST_SELLER" && !item.isBestSeller) return false;
      if (fitOccasion === "FEATURED" && !item.isFeatured) return false;

      const effectivePrice = getDefaultProductPrice(item);
      if (fitBudget === "UNDER_2500") return effectivePrice <= 2500;
      if (fitBudget === "LUXE") return effectivePrice > 2500;
      return true;
    })
    .slice(0, 6);

  const isCatSliderDesktop = categories.length > 4;
  const isProdSliderDesktop = displayedProducts.length > 4;
  const isStylistSliderDesktop = recommendedProducts.length > 3;

  const currentPalette =
    paletteMoods.find((p) => p.id === activePalette) || paletteMoods[0];

  const currentFit =
    fitProfiles.find((f) => f.id === activeFit) || fitProfiles[0];

  const selectedLookItem =
    shopTheLookItems[activeLookItem] || shopTheLookItems[0];

  const topPiece = products[pairTopIdx % (products.length || 1)];
  const bottomPiece = products[pairBottomIdx % (products.length || 1)];
  const combinedPairPrice =
    getDefaultProductPrice(topPiece) + getDefaultProductPrice(bottomPiece);

  const selectedReview = clientReviews[activeReview] || clientReviews[0];

  const nextReview = () => {
    setActiveReview((prev) => (prev + 1) % clientReviews.length);
  };

  const prevReview = () => {
    setActiveReview(
      (prev) => (prev - 1 + clientReviews.length) % clientReviews.length
    );
  };

  const handleAddPairClick = () => {};

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <div className="bg-[#FAF6F0] text-[#1F201F]">
      {/* Dynamic Hero Section */}
      <section className="relative h-[88vh] min-h-[600px] max-h-[940px] w-full overflow-hidden bg-[#1F201F] sm:h-[92vh]">
        {heroLoading ? (
          <div className="h-full w-full animate-pulse bg-[#1F201F]" />
        ) : heroBanners.length === 0 ? (
          <div className="mx-auto flex h-full max-w-[1320px] items-center px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#B4AB99]/40 bg-[#1F201F]/80 px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#FAF6F0] uppercase sm:px-4 sm:text-[11px]">
                <Sparkles className="h-3.5 w-3.5 text-[#B4AB99]" />
                Maison Studio
              </span>
              <h1 className="mt-5 font-serif text-4xl leading-[1.05] font-bold tracking-tight text-[#FAF6F0] sm:mt-6 sm:text-6xl lg:text-[78px]">
                Precision in Every Single Stitch.
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#FAF6F0]/85 sm:mt-6 sm:text-base">
                Small-batch garment construction with pre-washed softness,
                French seams, and enduring everyday structure.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-10 sm:gap-4">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#72271D] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase shadow-[0_14px_32px_rgba(114,39,29,0.45)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#5A1E16] sm:px-8 sm:py-4"
                >
                  <span>Discover Pieces</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            <Swiper
              modules={[Autoplay, EffectFade]}
              effect="fade"
              fadeEffect={{ crossFade: true }}
              loop={heroBanners.length > 1}
              speed={1000}
              autoplay={
                heroBanners.length > 1
                  ? { delay: 6000, disableOnInteraction: false }
                  : false
              }
              onSwiper={(swiper) => {
                heroSwiperRef.current = swiper;
              }}
              onSlideChange={(swiper) => {
                setCurrentSlide(swiper.realIndex);
              }}
              className="h-full w-full"
            >
              {heroBanners.map((banner, index) => {
                const isActive = index === currentSlide;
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
                            alt={banner.title}
                            loading="eager"
                            style={{
                              transform: isActive ? "scale(1.08)" : "scale(1)",
                              transition: "transform 7000ms ease-out",
                              willChange: "transform",
                            }}
                            className="h-full w-full object-cover object-center"
                          />
                        </picture>
                        <div className="absolute inset-0 bg-gradient-to-r from-[#1F201F]/92 via-[#1F201F]/62 to-[#1F201F]/25" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1F201F]/75 via-transparent to-transparent" />
                      </>
                    ) : mobileImg ? (
                      <>
                        <img
                          src={mobileImg}
                          alt={banner.title}
                          loading="eager"
                          style={{
                            transform: isActive ? "scale(1.08)" : "scale(1)",
                            transition: "transform 7000ms ease-out",
                            willChange: "transform",
                          }}
                          className="absolute inset-0 h-full w-full object-cover object-center md:hidden"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#1F201F]/92 via-[#1F201F]/62 to-[#1F201F]/25 md:hidden" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1F201F]/75 via-transparent to-transparent md:hidden" />
                      </>
                    ) : null}

                    <div className="relative z-10 mx-auto flex h-full max-w-[1320px] items-center px-4 pb-16 sm:px-6 sm:pb-0 lg:px-8">
                      <div
                        className={`max-w-2xl transition-all duration-700 ease-out ${
                          isActive
                            ? "translate-y-0 opacity-100"
                            : "translate-y-6 opacity-0"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          {banner.badge && (
                            <span className="inline-flex items-center gap-2 rounded-full border border-[#B4AB99]/40 bg-[#1F201F]/80 px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#FAF6F0] uppercase sm:px-4 sm:text-[11px]">
                              <Sparkles className="h-3.5 w-3.5 text-[#B4AB99]" />
                              {banner.badge}
                            </span>
                          )}
                          {heroBanners.length > 1 && (
                            <span className="text-xs font-semibold tracking-[0.22em] text-[#B4AB99]">
                              0{index + 1} / 0{heroBanners.length}
                            </span>
                          )}
                        </div>

                        <h1 className="mt-5 font-serif text-4xl leading-[1.05] font-bold tracking-tight text-[#FAF6F0] sm:mt-6 sm:text-6xl lg:text-[78px]">
                          {banner.title}
                        </h1>

                        {banner.description && (
                          <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#FAF6F0]/85 sm:mt-6 sm:text-base">
                            {banner.description}
                          </p>
                        )}

                        {(hasPrimaryBtn || hasSecondaryBtn) && (
                          <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-10 sm:gap-4">
                            {hasPrimaryBtn && (
                              <Link
                                to={banner.primaryButtonLink}
                                className="inline-flex items-center gap-2.5 rounded-xl bg-[#72271D] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase shadow-[0_14px_32px_rgba(114,39,29,0.45)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#5A1E16] sm:px-8 sm:py-4"
                              >
                                <span>{banner.primaryButtonText}</span>
                                <ArrowRight className="h-4 w-4" />
                              </Link>
                            )}

                            {hasSecondaryBtn && (
                              <Link
                                to={banner.secondaryButtonLink}
                                className="inline-flex items-center gap-2 rounded-xl border border-[#FAF6F0]/45 bg-[#1F201F]/45 px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition duration-300 hover:bg-[#FAF6F0] hover:text-[#1F201F] sm:px-7 sm:py-4"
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

            {heroBanners.length > 1 && (
              <>
                <div className="absolute right-4 bottom-7 z-20 flex items-center gap-2.5 sm:right-10 sm:bottom-10 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => heroSwiperRef.current?.slidePrev()}
                    aria-label="Previous slide"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/75 text-[#FAF6F0] transition duration-300 hover:border-[#FAF6F0] hover:bg-[#72271D] sm:h-12 sm:w-12"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => heroSwiperRef.current?.slideNext()}
                    aria-label="Next slide"
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/75 text-[#FAF6F0] transition duration-300 hover:border-[#FAF6F0] hover:bg-[#72271D] sm:h-12 sm:w-12"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>

                <div className="absolute bottom-9 left-4 z-20 flex items-center gap-2.5 sm:bottom-11 sm:left-10 sm:gap-3">
                  {heroBanners.map((b, idx) => (
                    <button
                      key={b._id}
                      type="button"
                      onClick={() => heroSwiperRef.current?.slideToLoop(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className="relative h-1.5 w-10 cursor-pointer overflow-hidden rounded-full bg-[#FAF6F0]/25 sm:w-14"
                    >
                      {idx === currentSlide && (
                        <span
                          key={currentSlide}
                          className="animate-hero-progress absolute inset-y-0 left-0 rounded-full bg-[#FAF6F0]"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>

      <section className="overflow-hidden border-y border-[#B4AB99]/30 bg-[#1F201F] py-3 text-[#FAF6F0]">
        <div className="animate-maison-marquee flex items-center gap-14">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems].map(
            (text, idx) => (
              <span
                key={idx}
                className="flex items-center gap-14 text-[10px] font-semibold tracking-[0.28em] text-[#FAF6F0]/85 uppercase"
              >
                <span>{text}</span>
                <span className="h-1 w-1 rounded-full bg-[#B4AB99]" />
              </span>
            )
          )}
        </div>
      </section>

      {/* Shop by Collection — Main Categories Only, No Loop, Desktop Slider Only When > 4 */}
      <section className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
              Curated Edits
            </p>
            <h2 className="mt-2 font-serif text-4xl font-bold text-[#1F201F] sm:text-6xl">
              Shop by Collection
            </h2>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-[#72271D] uppercase hover:underline"
            >
              <span>Explore All</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            {categories.length > 1 && (
              <div
                className={`flex items-center gap-2 ${
                  isCatSliderDesktop ? "lg:flex" : "lg:hidden"
                }`}
              >
                <button
                  type="button"
                  onClick={() => catSwiperRef.current?.slidePrev()}
                  aria-label="Previous collections"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => catSwiperRef.current?.slideNext()}
                  aria-label="Next collections"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="aspect-[3/4] animate-pulse rounded-3xl bg-[#F3EDE4]"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="mt-8 text-xs text-[#626560]">
            No active collections found.
          </p>
        ) : (
          <div className="mt-10 sm:mt-12">
            <Swiper
              key={`collections-${categories.length}`}
              onSwiper={(swiper) => {
                catSwiperRef.current = swiper;
              }}
              loop={false}
              watchOverflow={true}
              spaceBetween={16}
              slidesPerView={1.18}
              speed={550}
              breakpoints={{
                640: {
                  slidesPerView: 2.15,
                  spaceBetween: 20,
                  allowTouchMove: true,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 24,
                  allowTouchMove: isCatSliderDesktop,
                },
              }}
            >
              {categories.map((cat, idx) => {
                const coverImage = getCollectionImage(cat, idx);
                return (
                  <SwiperSlide key={cat._id}>
                    <Link
                      to={`/shop?category=${cat._id}`}
                      className="group relative flex aspect-[1/1] flex-col justify-between overflow-hidden rounded-3xl border border-[#B4AB99]/50 bg-[#1F201F] p-6 transition duration-300 hover:border-[#72271D]"
                    >
                      <img
                        src={coverImage}
                        alt={cat.name}
                        className="absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity duration-500 group-hover:opacity-100"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-[#1F201F]/92 via-[#1F201F]/25 to-[#1F201F]/15" />

                      <div className="relative z-10 flex items-center justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/70 text-[11px] font-bold text-[#FAF6F0]">
                          {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </span>
                      </div>

                      <div className="relative z-10">
                        <h3 className="font-serif text-3xl font-bold text-[#FAF6F0]">
                          {cat.name}
                        </h3>
                        {cat.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#FAF6F0]/80">
                            {cat.description}
                          </p>
                        )}
                        <div className="mt-4 flex items-center justify-between border-t border-white/20 pt-3.5 text-[11px] font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase">
                          <span>Explore Edit</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </div>
                      </div>
                    </Link>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
              Interactive Lookbook
            </p>
            <h2 className="mt-2 font-serif text-4xl font-bold text-[#1F201F] sm:text-6xl">
              Explore The Four Moods
            </h2>
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="max-w-xs text-xs leading-relaxed text-[#626560]">
              Swipe on mobile or hover any panel on desktop to explore each
              silhouette mood.
            </p>
            <div className="flex shrink-0 items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => moodsSwiperRef.current?.slidePrev()}
                aria-label="Previous mood"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => moodsSwiperRef.current?.slideNext()}
                aria-label="Next mood"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 lg:hidden">
          <Swiper
            onSwiper={(swiper) => {
              moodsSwiperRef.current = swiper;
            }}
            spaceBetween={16}
            slidesPerView={1.15}
            speed={550}
            breakpoints={{
              640: { slidesPerView: 1.65, spaceBetween: 20 },
            }}
          >
            {accordionEdits.map((panel) => (
              <SwiperSlide key={panel.id}>
                <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-[#B4AB99]/50 bg-[#1F201F]">
                  <img
                    src={panel.image}
                    alt={panel.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1F201F]/92 via-[#1F201F]/25 to-transparent" />
                  <div className="absolute top-5 left-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/75 text-xs font-bold text-[#FAF6F0]">
                    {panel.id}
                  </div>
                  <div className="absolute right-6 bottom-6 left-6 z-10">
                    <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B4AB99] uppercase">
                      {panel.tag}
                    </p>
                    <h3 className="mt-1.5 font-serif text-3xl font-bold text-[#FAF6F0]">
                      {panel.title}
                    </h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#FAF6F0]/85">
                      {panel.desc}
                    </p>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>

        <div className="mt-12 hidden h-[620px] gap-3.5 lg:flex">
          {accordionEdits.map((panel, idx) => {
            const isExpanded = activeAccordion === idx;
            return (
              <div
                key={panel.id}
                onMouseEnter={() => setActiveAccordion(idx)}
                onClick={() => setActiveAccordion(idx)}
                className={`relative min-w-0 cursor-pointer overflow-hidden rounded-3xl border border-[#B4AB99]/50 bg-[#1F201F] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isExpanded ? "flex-[4]" : "flex-1"
                }`}
              >
                <img
                  src={panel.image}
                  alt={panel.title}
                  className={`absolute top-0 left-1/2 h-full w-[760px] max-w-none -translate-x-1/2 object-cover object-top transition-opacity duration-700 ${
                    isExpanded ? "opacity-100" : "opacity-75 hover:opacity-90"
                  }`}
                />
                <div
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    isExpanded
                      ? "bg-gradient-to-t from-[#1F201F]/92 via-[#1F201F]/30 to-transparent"
                      : "bg-[#1F201F]/20"
                  }`}
                />

                <div className="absolute top-6 left-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF6F0]/35 bg-[#1F201F]/75 text-xs font-bold text-[#FAF6F0]">
                  {panel.id}
                </div>

                <div
                  className={`absolute right-7 bottom-7 left-7 z-10 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isExpanded
                      ? "translate-y-0 opacity-100 delay-150"
                      : "pointer-events-none translate-y-6 opacity-0"
                  }`}
                >
                  <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B4AB99] uppercase">
                    {panel.tag}
                  </p>
                  <h3 className="mt-1.5 font-serif text-4xl font-bold text-[#FAF6F0]">
                    {panel.title}
                  </h3>
                  <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#FAF6F0]/85">
                    {panel.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section
        className={`border-y border-[#B4AB99]/40 py-20 transition-colors duration-700 ease-out lg:py-32 ${currentPalette.bgClass}`}
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <span
                className={`inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.24em] uppercase ${currentPalette.accentClass}`}
              >
                <Palette className="h-4 w-4" />
                The Living House Palette
              </span>

              <h2 className="mt-3 font-serif text-4xl leading-tight font-bold sm:text-6xl">
                {currentPalette.name}
              </h2>

              <p
                className={`mt-2 text-xs font-semibold tracking-[0.18em] uppercase ${currentPalette.subTextClass}`}
              >
                {currentPalette.note} · {currentPalette.hex}
              </p>

              <p
                className={`mt-5 max-w-lg text-sm leading-relaxed sm:mt-6 sm:text-base ${currentPalette.subTextClass}`}
              >
                {currentPalette.story}
              </p>

              <div className="mt-8 sm:mt-9">
                <p
                  className={`text-[10px] font-semibold tracking-[0.22em] uppercase ${currentPalette.subTextClass}`}
                >
                  Select A Pigment To Transform The Room
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
                  {paletteMoods.map((mood) => {
                    const isSelected = mood.id === activePalette;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => setActivePalette(mood.id)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold transition duration-300 ${
                          isSelected
                            ? "border-current shadow-lg"
                            : "border-current/25 opacity-75 hover:opacity-100"
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: mood.hex }}
                        />
                        <span>{mood.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div
                className={`overflow-hidden rounded-3xl border p-3 transition-all duration-700 sm:p-4 ${currentPalette.cardClass}`}
              >
                <div className="aspect-[4/4] overflow-hidden rounded-2xl">
                  <img
                    key={currentPalette.id}
                    src={currentPalette.image}
                    alt={currentPalette.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
        <div className="rounded-3xl border border-[#B4AB99]/55 bg-[#F3EDE4] p-6 sm:p-12 lg:p-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
                <Ruler className="h-4 w-4" />
                Silhouette Fit Matrix
              </span>
              <h2 className="mt-3 font-serif text-4xl leading-tight font-bold text-[#1F201F] sm:text-5xl">
                Engineered for How You Move.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#626560]">
                Switch between our three signature studio blocks to compare
                shoulder structure, drape fluidity, and airflow before you pick
                your size.
              </p>

              <div className="mt-7 flex flex-col gap-3">
                {fitProfiles.map((fit) => {
                  const isSelected = fit.id === activeFit;
                  return (
                    <button
                      key={fit.id}
                      type="button"
                      onClick={() => setActiveFit(fit.id)}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border px-5 py-4 text-left transition duration-300 ${
                        isSelected
                          ? "border-[#72271D] bg-[#1F201F] text-[#FAF6F0]"
                          : "border-[#B4AB99]/60 bg-[#FAF6F0] text-[#1F201F] hover:border-[#72271D]"
                      }`}
                    >
                      <div>
                        <p
                          className={`text-[10px] font-semibold tracking-[0.2em] uppercase ${
                            isSelected ? "text-[#B4AB99]" : "text-[#72271D]"
                          }`}
                        >
                          {fit.code}
                        </p>
                        <p className="mt-0.5 font-serif text-2xl font-bold">
                          {fit.name}
                        </p>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 transition ${
                          isSelected ? "text-[#FAF6F0]" : "text-[#626560]"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-[#B4AB99]/50 bg-white p-6 shadow-[0_18px_50px_rgba(31,32,31,0.06)] sm:p-10">
                <div className="flex flex-col justify-between gap-3 border-b border-[#B4AB99]/30 pb-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.2em] text-[#72271D] uppercase">
                      {currentFit.code} Blueprint
                    </p>
                    <h3 className="mt-1 font-serif text-3xl font-bold text-[#1F201F]">
                      {currentFit.name}
                    </h3>
                  </div>
                  <span className="w-fit rounded-xl bg-[#F3EDE4] px-3.5 py-2 text-xs font-semibold text-[#1F201F]">
                    {currentFit.fabric}
                  </span>
                </div>

                <p className="mt-5 text-sm text-[#626560]">
                  {currentFit.tagline}
                </p>

                <div className="mt-7 space-y-5">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#1F201F]">
                      <span>Shoulder Structure</span>
                      <span>{currentFit.shoulder}%</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3EDE4]">
                      <div
                        className="h-full rounded-full bg-[#72271D] transition-all duration-700 ease-out"
                        style={{ width: `${currentFit.shoulder}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#1F201F]">
                      <span>Drape Fluidity</span>
                      <span>{currentFit.drape}%</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3EDE4]">
                      <div
                        className="h-full rounded-full bg-[#1F201F] transition-all duration-700 ease-out"
                        style={{ width: `${currentFit.drape}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#1F201F]">
                      <span>Airflow & Breathability</span>
                      <span>{currentFit.breathability}%</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3EDE4]">
                      <div
                        className="h-full rounded-full bg-[#626560] transition-all duration-700 ease-out"
                        style={{ width: `${currentFit.breathability}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 border-t border-[#B4AB99]/30 pt-6">
                  <p className="text-xs leading-relaxed text-[#626560]">
                    <span className="font-semibold text-[#1F201F]">
                      Ideal For:{" "}
                    </span>
                    {currentFit.bestFor}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-32">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:col-span-5">
            <p className="text-xs font-semibold tracking-[0.26em] text-[#72271D] uppercase">
              The Maison Process
            </p>
            <h2 className="mt-3 font-serif text-4xl leading-[1.06] font-bold text-[#1F201F] sm:mt-4 sm:text-6xl">
              Three Pillars of Slow Tailoring.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#626560] sm:mt-6 sm:text-base">
              Explore our studio standards — from unbleached natural yarns to
              numbered small-batch runs crafted to outlast trends.
            </p>

            <div className="mt-6 flex items-center gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={() => pillarsSwiperRef.current?.slidePrev()}
                aria-label="Previous pillar"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => pillarsSwiperRef.current?.slideNext()}
                aria-label="Next pillar"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="ml-2 text-[11px] font-semibold tracking-[0.16em] text-[#626560] uppercase">
                Swipe Pillars
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="lg:hidden">
              <Swiper
                onSwiper={(swiper) => {
                  pillarsSwiperRef.current = swiper;
                }}
                spaceBetween={16}
                slidesPerView={1.12}
                speed={550}
                breakpoints={{
                  640: { slidesPerView: 1.35, spaceBetween: 20 },
                }}
              >
                {atelierChapters.map((chapter) => {
                  const Icon = chapter.icon;
                  return (
                    <SwiperSlide key={chapter.number}>
                      <article className="rounded-3xl border border-[#B4AB99]/50 bg-white p-6 sm:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-[#72271D] uppercase">
                            <Icon className="h-4 w-4" />
                            {chapter.label}
                          </span>
                          <span className="font-serif text-3xl font-bold text-[#B4AB99]">
                            {chapter.number}
                          </span>
                        </div>

                        <h3 className="mt-4 font-serif text-3xl leading-tight font-bold text-[#1F201F]">
                          {chapter.title}
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-[#626560]">
                          {chapter.text}
                        </p>

                        <p className="mt-4 text-[11px] font-semibold tracking-[0.16em] text-[#1F201F] uppercase">
                          {chapter.spec}
                        </p>

                        <div className="mt-6 aspect-[16/10] overflow-hidden rounded-2xl bg-[#1F201F]">
                          <img
                            src={chapter.image}
                            alt={chapter.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </article>
                    </SwiperSlide>
                  );
                })}
              </Swiper>
            </div>

            <div className="hidden space-y-16 lg:block">
              {atelierChapters.map((chapter) => {
                const Icon = chapter.icon;
                return (
                  <article
                    key={chapter.number}
                    className="border-t border-[#B4AB99]/60 pt-10"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-[#72271D] uppercase">
                        <Icon className="h-4 w-4" />
                        {chapter.label}
                      </span>
                      <span className="font-serif text-4xl font-bold text-[#B4AB99]">
                        {chapter.number}
                      </span>
                    </div>

                    <h3 className="mt-4 font-serif text-5xl leading-tight font-bold text-[#1F201F]">
                      {chapter.title}
                    </h3>

                    <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#626560]">
                      {chapter.text}
                    </p>

                    <p className="mt-4 text-xs font-semibold tracking-[0.16em] text-[#1F201F] uppercase">
                      {chapter.spec}
                    </p>

                    <div className="mt-8 aspect-[16/10] overflow-hidden rounded-2xl bg-[#1F201F]">
                      <img
                        src={chapter.image}
                        alt={chapter.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section
        ref={splitSectionRef}
        className="border-y border-[#B4AB99]/40 bg-[#F3EDE4] py-20 lg:py-32"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
                Dual-Transition Styling
              </p>
              <h2 className="mt-2 font-serif text-4xl leading-tight font-bold text-[#1F201F] sm:text-5xl">
                Slide From Daylight to Evening.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#626560]">
                Drag the divider smoothly across the frame to compare relaxed
                daytime linen against structured obsidian eveningwear.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#B4AB99]/50 bg-[#FAF6F0] p-5">
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-[#72271D] uppercase">
                    Left Frame
                  </p>
                  <p className="mt-1 font-serif text-xl font-bold text-[#1F201F]">
                    Daylight Linen
                  </p>
                  <p className="mt-1 text-xs text-[#626560]">
                    Warm alabaster & breathable unbleached weaves
                  </p>
                </div>

                <div className="rounded-2xl border border-[#1F201F]/20 bg-[#1F201F] p-5 text-[#FAF6F0]">
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-[#B4AB99] uppercase">
                    Right Frame
                  </p>
                  <p className="mt-1 font-serif text-xl font-bold">
                    Evening Tailored
                  </p>
                  <p className="mt-1 text-xs text-[#B4AB99]">
                    Sharp obsidian structure & deep mahogany depth
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[#B4AB99]/60 bg-[#1F201F] shadow-[0_28px_70px_rgba(31,32,31,0.18)] select-none sm:aspect-[16/11]">
                <img
                  src={ab1}
                  alt="Evening Tailoring"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />

                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                >
                  <img
                    src={ab2}
                    alt="Daylight Linen"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div
                  className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-[#FAF6F0]/90"
                  style={{ left: `${splitPercent}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FAF6F0] bg-[#72271D] text-[#FAF6F0] shadow-[0_0_0_6px_rgba(250,246,240,0.2)] sm:h-12 sm:w-12">
                    <MoveHorizontal className="h-5 w-5" />
                  </div>
                </div>

                <span className="pointer-events-none absolute top-4 left-4 z-10 rounded-full bg-[#FAF6F0]/92 px-3.5 py-1.5 text-[10px] font-bold tracking-[0.18em] text-[#1F201F] uppercase sm:top-5 sm:left-5 sm:px-4">
                  Daylight Edit
                </span>
                <span className="pointer-events-none absolute top-4 right-4 z-10 rounded-full bg-[#1F201F]/88 px-3.5 py-1.5 text-[10px] font-bold tracking-[0.18em] text-[#FAF6F0] uppercase sm:top-5 sm:right-5 sm:px-4">
                  Evening Edit
                </span>

                <input
                  type="range"
                  min={5}
                  max={95}
                  value={splitPercent}
                  onPointerDown={cancelSplitIntro}
                  onChange={(e) => {
                    cancelSplitIntro();
                    setSplitPercent(Number(e.target.value));
                  }}
                  aria-label="Compare Daylight and Evening looks"
                  className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Studio Showcase Section (Controlled by Admin Rule) */}
      <section className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-32">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
              Studio Catalog
            </p>
            <h2 className="mt-2 font-serif text-4xl font-bold text-[#1F201F] sm:text-6xl">
              {storeConfig.homeShowcaseTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-300 ${
                  activeTab === "ALL"
                    ? "bg-[#1F201F] text-[#FAF6F0]"
                    : "border border-[#B4AB99]/55 bg-white text-[#1F201F] hover:border-[#72271D]"
                }`}
              >
                All Pieces
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("SALE")}
                className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-300 ${
                  activeTab === "SALE"
                    ? "bg-[#72271D] text-[#FAF6F0]"
                    : "border border-[#B4AB99]/55 bg-white text-[#72271D] hover:border-[#72271D]"
                }`}
              >
                On Sale
              </button>

              {categories.slice(0, 4).map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setActiveTab(cat._id)}
                  className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-300 ${
                    activeTab === cat._id
                      ? "bg-[#72271D] text-[#FAF6F0]"
                      : "border border-[#B4AB99]/55 bg-white text-[#1F201F] hover:border-[#72271D]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {displayedProducts.length > 1 && (
              <div
                className={`flex items-center gap-2 ${
                  isProdSliderDesktop ? "lg:flex" : "lg:hidden"
                }`}
              >
                <button
                  type="button"
                  onClick={() => prodSwiperRef.current?.slidePrev()}
                  aria-label="Previous garments"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => prodSwiperRef.current?.slideNext()}
                  aria-label="Next garments"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#B4AB99]/70 bg-white text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="aspect-[4/5] animate-pulse rounded-2xl bg-[#F3EDE4]"
              />
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#B4AB99]/40 bg-white p-14 text-center">
            <p className="font-serif text-2xl font-bold text-[#1F201F]">
              No garments found under this filter
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("ALL")}
              className="mt-5 cursor-pointer rounded-xl bg-[#72271D] px-6 py-3 text-xs font-semibold text-[#FAF6F0]"
            >
              Show All Garments
            </button>
          </div>
        ) : (
          <div className="mt-10 sm:mt-12">
            <Swiper
              key={`${storeConfig.homeShowcaseMode}-${activeTab}`}
              onSwiper={(swiper) => {
                prodSwiperRef.current = swiper;
              }}
              loop={false}
              watchOverflow={true}
              spaceBetween={16}
              slidesPerView={1.18}
              speed={550}
              breakpoints={{
                640: {
                  slidesPerView: 2.15,
                  spaceBetween: 20,
                  allowTouchMove: true,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 28,
                  allowTouchMove: isProdSliderDesktop,
                },
              }}
            >
              {displayedProducts.map((product) => (
                <SwiperSlide key={product._id}>
                  <ProductCard product={product} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        )}

        <div className="mt-12 text-center sm:mt-14">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-xl border border-[#1F201F] bg-transparent px-8 py-4 text-xs font-semibold tracking-[0.16em] text-[#1F201F] uppercase transition duration-300 hover:bg-[#1F201F] hover:text-[#FAF6F0]"
          >
            <span>View Complete Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {products.length >= 2 && (
        <section className="border-y border-[#B4AB99]/40 bg-[#F3EDE4] py-20 lg:py-32">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
                  <Repeat className="h-4 w-4" />
                  The Atelier Pairing Studio
                </p>
                <h2 className="mt-2 font-serif text-4xl font-bold text-[#1F201F] sm:text-6xl">
                  Build Your Two-Piece Edit
                </h2>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-[#626560]">
                Swap pieces on either side to compare your pairing live and add
                both together in one tap.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-2 items-stretch gap-3 sm:mt-12 sm:gap-5 lg:grid-cols-12 lg:items-center lg:gap-8">
              <div className="order-1 col-span-1 flex flex-col justify-between rounded-2xl border border-[#B4AB99]/55 bg-white p-3.5 sm:rounded-3xl sm:p-5 lg:order-1 lg:col-span-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5 sm:pb-3">
                  <span className="text-[9px] font-semibold tracking-[0.16em] text-[#72271D] uppercase sm:text-[10px]">
                    Piece 01
                  </span>
                  <button
                    type="button"
                    onClick={() => setPairTopIdx((prev) => prev + 1)}
                    className="cursor-pointer rounded-lg border border-[#B4AB99]/60 bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D] sm:px-3 sm:text-[11px]"
                  >
                    Swap →
                  </button>
                </div>
                <Link
                  to={`/product/${topPiece?._id}`}
                  className="block aspect-[4/5] overflow-hidden rounded-xl bg-[#F3EDE4] sm:rounded-2xl"
                >
                  {topPiece?.images?.[0]?.url && (
                    <img
                      src={topPiece.images[0].url}
                      alt={topPiece.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </Link>
                <div className="mt-3 flex flex-col justify-between gap-0.5 sm:mt-4 sm:flex-row sm:items-center">
                  <Link
                    to={`/product/${topPiece?._id}`}
                    className="line-clamp-1 font-serif text-base font-bold text-[#1F201F] hover:text-[#72271D] sm:text-xl"
                  >
                    {topPiece?.name}
                  </Link>
                  <span className="text-xs font-bold text-[#626560]">
                    ₹{getDefaultProductPrice(topPiece).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <div className="order-3 col-span-2 rounded-3xl border border-[#72271D]/40 bg-[#1F201F] p-6 text-center text-[#FAF6F0] sm:p-10 lg:order-2 lg:col-span-4">
                <p className="text-[10px] font-semibold tracking-[0.24em] text-[#B4AB99] uppercase">
                  Curated Pairing Total
                </p>
                <p className="mt-2 font-serif text-4xl font-bold text-[#FAF6F0] sm:mt-3 sm:text-5xl">
                  ₹{combinedPairPrice.toLocaleString("en-IN")}
                </p>
                <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-[#B4AB99]">
                  {topPiece?.name} + {bottomPiece?.name} — balanced in
                  proportion and tonal weight.
                </p>
                <div className="mt-6 sm:mt-8">
                  <button
                    type="button"
                    onClick={handleAddPairClick}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-[#72271D] px-6 py-4 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition duration-300 hover:bg-[#5A1E16]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Add Pairing to Bag</span>
                  </button>
                </div>
              </div>

              <div className="order-2 col-span-1 flex flex-col justify-between rounded-2xl border border-[#B4AB99]/55 bg-white p-3.5 sm:rounded-3xl sm:p-5 lg:order-3 lg:col-span-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2.5 sm:pb-3">
                  <span className="text-[9px] font-semibold tracking-[0.16em] text-[#72271D] uppercase sm:text-[10px]">
                    Piece 02
                  </span>
                  <button
                    type="button"
                    onClick={() => setPairBottomIdx((prev) => prev + 1)}
                    className="cursor-pointer rounded-lg border border-[#B4AB99]/60 bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D] sm:px-3 sm:text-[11px]"
                  >
                    Swap →
                  </button>
                </div>
                <Link
                  to={`/product/${bottomPiece?._id}`}
                  className="block aspect-[4/5] overflow-hidden rounded-xl bg-[#F3EDE4] sm:rounded-2xl"
                >
                  {bottomPiece?.images?.[0]?.url && (
                    <img
                      src={bottomPiece.images[0].url}
                      alt={bottomPiece.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </Link>
                <div className="mt-3 flex flex-col justify-between gap-0.5 sm:mt-4 sm:flex-row sm:items-center">
                  <Link
                    to={`/product/${bottomPiece?._id}`}
                    className="line-clamp-1 font-serif text-base font-bold text-[#1F201F] hover:text-[#72271D] sm:text-xl"
                  >
                    {bottomPiece?.name}
                  </Link>
                  <span className="text-xs font-bold text-[#626560]">
                    ₹
                    {getDefaultProductPrice(bottomPiece).toLocaleString(
                      "en-IN"
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="border-b border-[#B4AB99]/40 bg-[#1F201F] py-20 text-[#FAF6F0] lg:py-32">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.24em] text-[#B4AB99] uppercase">
                <Crosshair className="h-4 w-4 text-[#72271D]" />
                Interactive Outfit Breakdown
              </p>
              <h2 className="mt-2 font-serif text-4xl font-bold text-[#FAF6F0] sm:text-6xl">
                Shop The Complete Look
              </h2>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-[#B4AB99]">
              Tap any numbered pin on the outfit to view its pricing, fabric,
              and available sizes.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 items-center gap-8 sm:mt-12 lg:grid-cols-12 lg:gap-10">
            <div className="relative aspect-[4/4] overflow-hidden rounded-3xl border border-white/15 bg-[#1F201F] lg:col-span-6">
              <img
                src={look1}
                alt="Shop The Complete Look"
                className="h-full w-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-[#1F201F]/15" />

              {shopTheLookItems.map((item) => {
                const isSelected = activeLookItem === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveLookItem(item.id)}
                    style={{ top: item.top, left: item.left }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-300"
                  >
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold shadow-xl transition duration-300 sm:h-11 sm:w-11 ${
                        isSelected
                          ? "border-[#FAF6F0] bg-[#72271D] text-[#FAF6F0] ring-4 ring-[#FAF6F0]/25"
                          : "border-[#FAF6F0]/75 bg-[#1F201F]/80 text-[#FAF6F0] hover:bg-[#72271D]"
                      }`}
                    >
                      {item.code}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-6 sm:p-12">
                <div className="flex items-center justify-between border-b border-white/10 pb-5 sm:pb-6">
                  <span className="text-[11px] font-semibold tracking-[0.22em] text-[#B4AB99] uppercase">
                    Piece {selectedLookItem.code} · {selectedLookItem.category}
                  </span>
                  <div className="flex items-center gap-2">
                    {shopTheLookItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveLookItem(item.id)}
                        className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                          activeLookItem === item.id
                            ? "w-7 bg-[#72271D]"
                            : "w-2 bg-white/25 hover:bg-white/50"
                        }`}
                        aria-label={`Select ${item.category}`}
                      />
                    ))}
                  </div>
                </div>

                <h3 className="mt-6 font-serif text-3xl leading-tight font-bold text-[#FAF6F0] sm:mt-7 sm:text-5xl">
                  {selectedLookItem.name}
                </h3>

                <div className="mt-4 flex items-baseline gap-3 sm:mt-5">
                  <span className="font-serif text-3xl font-bold text-[#FAF6F0] sm:text-4xl">
                    ₹{selectedLookItem.price.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-[#B4AB99]/70 line-through">
                    ₹{selectedLookItem.mrp.toLocaleString("en-IN")}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#FAF6F0]/85 sm:mt-5 sm:text-base">
                  {selectedLookItem.detail}
                </p>

                <p className="mt-4 text-xs font-semibold tracking-[0.16em] text-[#B4AB99] uppercase sm:mt-5">
                  Fabric · {selectedLookItem.fabric}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5 sm:mt-7 sm:pt-6">
                  <span className="mr-2 text-[10px] font-semibold tracking-[0.18em] text-[#B4AB99] uppercase">
                    Available Sizes:
                  </span>
                  {selectedLookItem.sizes.map((sz) => (
                    <span
                      key={sz}
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#FAF6F0]"
                    >
                      {sz}
                    </span>
                  ))}
                </div>

                <div className="mt-7 sm:mt-8">
                  <Link
                    to={selectedLookItem.link}
                    className="inline-flex items-center gap-2.5 rounded-xl bg-[#72271D] px-7 py-4 text-xs font-semibold tracking-[0.16em] text-[#FAF6F0] uppercase transition hover:bg-[#5A1E16]"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>View Piece</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="relative flex min-h-[60vh] items-center bg-cover bg-center py-24 text-[#FAF6F0] lg:min-h-[72vh] lg:bg-fixed lg:py-28"
        style={{
          backgroundImage: `url(${midBanner})`,
        }}
      >
        <div className="absolute inset-0 bg-[#1F201F]/78" />
        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.34em] text-[#B4AB99] uppercase">
            The Maison Manifesto
          </p>
          <h2 className="mt-5 font-serif text-4xl leading-[1.06] font-bold tracking-tight sm:mt-6 sm:text-6xl lg:text-[74px]">
            “Buy Fewer Pieces. Demand Better Fabric.”
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#FAF6F0]/85 sm:mt-6 sm:text-base">
            Every garment in our catalog is produced in numbered small batches —
            zero mass-market excess, zero synthetic shortcuts, built to hold its
            silhouette for years.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
        <div className="rounded-3xl border border-[#B4AB99]/50 bg-[#1F201F] p-6 text-[#FAF6F0] shadow-[0_24px_60px_rgba(31,32,31,0.16)] sm:p-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[10px] font-semibold tracking-[0.22em] text-[#B4AB99] uppercase">
                <Compass className="h-3.5 w-3.5 text-[#72271D]" />
                Interactive Studio Stylist
              </span>
              <h2 className="mt-5 font-serif text-4xl font-bold sm:text-5xl">
                Find Your Signature Piece
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#B4AB99]">
                Choose your style edit and price tier — we will instantly curate
                matching garments from our live studio inventory.
              </p>

              <div className="mt-8">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#B4AB99] uppercase">
                  1. Select Style Edit
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {stylistTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFitOccasion(tab.id)}
                      className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-300 ${
                        fitOccasion === tab.id
                          ? "bg-[#72271D] text-[#FAF6F0]"
                          : "border border-white/15 bg-white/5 text-[#FAF6F0]/80 hover:border-white/40"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-7">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#B4AB99] uppercase">
                  2. Price Preference
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {[
                    { id: "ALL", label: "All Ranges" },
                    { id: "UNDER_2500", label: "Under ₹2,500" },
                    { id: "LUXE", label: "₹2,500 & Above" },
                  ].map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setFitBudget(tier.id)}
                      className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition duration-300 ${
                        fitBudget === tier.id
                          ? "bg-[#FAF6F0] text-[#1F201F]"
                          : "border border-white/15 bg-white/5 text-[#FAF6F0]/80 hover:border-white/40"
                      }`}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#FAF6F0]">
                  <Sliders className="h-4 w-4 text-[#B4AB99]" />
                  Curated for {activeStylistLabel}
                </span>

                <div className="flex items-center gap-3">
                  {recommendedProducts.length > 1 && (
                    <div
                      className={`flex items-center gap-1.5 ${
                        isStylistSliderDesktop ? "lg:flex" : "lg:hidden"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => stylistSwiperRef.current?.slidePrev()}
                        aria-label="Previous recommendation"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-[#FAF6F0] transition hover:border-[#72271D] hover:bg-[#72271D]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stylistSwiperRef.current?.slideNext()}
                        aria-label="Next recommendation"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-[#FAF6F0] transition hover:border-[#72271D] hover:bg-[#72271D]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  <Link
                    to="/shop"
                    className="text-xs font-semibold text-[#B4AB99] transition hover:text-[#FAF6F0]"
                  >
                    See All →
                  </Link>
                </div>
              </div>

              {recommendedProducts.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-10 text-center text-xs text-[#B4AB99]">
                  No garments match this filter yet. Try selecting All Ranges.
                </div>
              ) : (
                <div className="mt-6">
                  <Swiper
                    key={`${fitOccasion}-${fitBudget}`}
                    onSwiper={(swiper) => {
                      stylistSwiperRef.current = swiper;
                    }}
                    spaceBetween={16}
                    slidesPerView={1.25}
                    speed={550}
                    breakpoints={{
                      640: { slidesPerView: 2.15, spaceBetween: 18 },
                      1024: { slidesPerView: 3, spaceBetween: 20 },
                    }}
                  >
                    {recommendedProducts.map((item) => (
                      <SwiperSlide key={item._id}>
                        <Link
                          to={`/product/${item._id}`}
                          className="block overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition duration-300 hover:border-[#FAF6F0]/40"
                        >
                          <div className="aspect-[4/5] overflow-hidden bg-[#F3EDE4]">
                            {item.images?.[0]?.url ? (
                              <img
                                src={item.images[0].url}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[#626560]">
                                <Layers className="h-8 w-8" />
                              </div>
                            )}
                          </div>
                          <div className="p-4">
                            <p className="line-clamp-1 font-serif text-lg font-bold text-[#FAF6F0]">
                              {item.name}
                            </p>
                            <p className="mt-1 text-xs font-semibold text-[#B4AB99]">
                              ₹
                              {getDefaultProductPrice(item).toLocaleString(
                                "en-IN"
                              )}
                            </p>
                          </div>
                        </Link>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#B4AB99]/30 bg-[#1F201F] text-[#FAF6F0]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {atelierMetrics.map((metric) => (
              <div
                key={metric.label}
                className="px-6 py-10 text-center transition-colors duration-300 hover:bg-white/[0.03] sm:py-14"
              >
                <p className="text-[10px] font-semibold tracking-[0.24em] text-[#72271D] uppercase">
                  {metric.note}
                </p>
                <p className="mt-3 font-serif text-5xl font-bold tracking-tight text-[#FAF6F0] sm:text-6xl">
                  {metric.value}
                </p>
                <p className="mt-3 text-xs font-medium tracking-[0.12em] text-[#B4AB99] uppercase">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F3EDE4] py-20 lg:py-32">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[#B4AB99]/50 pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.26em] text-[#72271D] uppercase">
                Patron Voices
              </p>
              <h2 className="mt-2 font-serif text-4xl font-bold text-[#1F201F] sm:text-5xl">
                Worn & Loved Across India
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={prevReview}
                aria-label="Previous review"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#1F201F]/25 text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0] sm:h-12 sm:w-12"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={nextReview}
                aria-label="Next review"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#1F201F]/25 text-[#1F201F] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0] sm:h-12 sm:w-12"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex min-h-[250px] flex-col justify-center py-8 sm:min-h-[290px] sm:py-10 lg:min-h-[310px]">
            <div className="flex flex-wrap items-center gap-1.5 text-[#72271D]">
              {Array.from({ length: selectedReview.rating }).map((_, idx) => (
                <Star
                  key={idx}
                  className="h-4 w-4 fill-[#72271D] text-[#72271D]"
                />
              ))}
              <span className="ml-2 text-[10px] font-semibold tracking-[0.18em] text-[#626560] uppercase sm:ml-3 sm:text-[11px]">
                Verified Buyer · {selectedReview.garment}
              </span>
            </div>

            <blockquote className="mt-6 line-clamp-5 max-w-5xl font-serif text-2xl leading-[1.25] font-semibold italic text-[#1F201F] sm:mt-7 sm:line-clamp-4 sm:text-5xl lg:text-[50px]">
              “{selectedReview.quote}”
            </blockquote>
          </div>

          <div className="grid grid-cols-1 gap-5 border-t border-[#B4AB99]/50 pt-7 sm:grid-cols-3 sm:gap-6 sm:pt-8">
            {clientReviews.map((rev, idx) => {
              const isSelected = activeReview === idx;
              return (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => setActiveReview(idx)}
                  className={`cursor-pointer border-t-2 pt-4 text-left transition duration-300 ${
                    isSelected
                      ? "border-[#72271D] opacity-100"
                      : "border-transparent opacity-50 hover:opacity-85"
                  }`}
                >
                  <p className="font-serif text-2xl font-bold text-[#1F201F]">
                    {rev.name}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#626560]">
                    {rev.city} · {rev.garment}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Warm Ivory Private Dispatch — creates clean contrast above Deep Oxblood Footer */}
      <section className="border-t border-[#B4AB99]/40 bg-[#FAF6F0] py-20 text-[#1F201F] lg:py-32">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-semibold tracking-[0.28em] text-[#72271D] uppercase">
                The Maison Private Dispatch
              </p>
              <h2 className="mt-4 font-serif text-4xl leading-[1.06] font-bold text-[#1F201F] sm:text-6xl lg:text-7xl">
                First Word on Every Numbered Drop.
              </h2>
            </div>

            <div className="lg:col-span-5">
              <p className="text-sm leading-relaxed text-[#626560]">
                Join our quiet studio dispatch for early capsule links and
                fabric notes. Zero clutter, sent only when a new weave leaves
                the loom.
              </p>

              {subscribed ? (
                <div className="mt-8 border-b border-[#72271D] pb-4 text-sm font-semibold text-[#72271D]">
                  You are on the Maison private list. Expect our next preview
                  shortly.
                </div>
              ) : (
                <form
                  onSubmit={handleSubscribe}
                  className="mt-8 flex items-center gap-4 border-b border-[#1F201F]/35 pb-3 transition focus-within:border-[#72271D]"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@domain.com"
                    className="w-full bg-transparent py-2 text-base text-[#1F201F] placeholder-[#626560]/70 outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#72271D] uppercase transition hover:text-[#1F201F]"
                  >
                    <span>Join</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

