import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  ArrowUp,
  ArrowUpRight,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

const getRefId = (val) => {
  if (!val) return null;
  return typeof val === "object" ? String(val._id) : String(val);
};

// Custom Inline Instagram SVG
const InstagramIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

// Custom Architectural Maison Emblem (Arch + Intertwined M + Atelier Diamond)
const MaisonEmblem = ({ className = "h-11 w-11" }) => (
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
      strokeWidth="1.6"
    />
    <path
      d="M14.5 52V26.5C14.5 16.835 22.335 9 32 9C41.665 9 49.5 16.835 49.5 26.5V52"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeOpacity="0.45"
    />
    <path
      d="M20 46V24L32 37.5L44 24V46"
      stroke="currentColor"
      strokeWidth="2.1"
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
      strokeWidth="1.1"
      strokeOpacity="0.55"
    />
  </svg>
);

const Footer = () => {
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    let ignore = false;

    const fetchFooterCategories = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/categories");
        if (!ignore) {
          const allActive = (res.data.categories || []).filter(
            (c) => c.isActive !== false
          );

          const sorted = [...allActive].sort((a, b) => {
            const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
            if (orderDiff !== 0) return orderDiff;
            return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
          });

          const headerMains = sorted.filter(
            (c) => !getRefId(c.parentCategory) && c.showInHeader !== false
          );

          setDepartments(headerMains);
        }
      } catch (err) {
        console.error("Footer categories fetch error:", err);
      }
    };

    fetchFooterCategories();
    return () => {
      ignore = true;
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-[#E2C08D]/20 bg-[#2B1210] text-[#FAF6F0]">
      {/* Faint Watermark Emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-60px] bottom-12 text-[#E2C08D]/[0.04]"
      >
        <MaisonEmblem className="h-[340px] w-[340px]" />
      </div>

      {/* Top Studio Promise Strip — All 3 Side-by-Side on Mobile & Desktop */}
      <div className="relative border-b border-[#E2C08D]/15">
        <div className="mx-auto grid max-w-[1320px] grid-cols-3 divide-x divide-[#E2C08D]/12 px-2 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-center gap-1.5 px-2 py-3.5 text-center sm:flex-row sm:justify-start sm:gap-3 sm:px-0 sm:py-4 sm:text-left">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E2C08D] sm:h-4 sm:w-4" />
            <span className="text-[8px] leading-tight font-semibold tracking-[0.12em] text-[#FAF6F0]/85 uppercase sm:text-[10px] sm:tracking-[0.22em]">
              Small-Batch Tailoring · 40–60 Pieces
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5 px-2 py-3.5 text-center sm:flex-row sm:gap-3 sm:px-4 sm:py-4 sm:text-left">
            <Truck className="h-3.5 w-3.5 shrink-0 text-[#E2C08D] sm:h-4 sm:w-4" />
            <span className="text-[8px] leading-tight font-semibold tracking-[0.12em] text-[#FAF6F0]/85 uppercase sm:text-[10px] sm:tracking-[0.22em]">
              48-Hour Express Studio Dispatch
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5 px-2 py-3.5 text-center sm:flex-row sm:justify-end sm:gap-3 sm:px-0 sm:py-4 sm:text-left">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E2C08D] sm:h-4 sm:w-4" />
            <span className="text-[8px] leading-tight font-semibold tracking-[0.12em] text-[#FAF6F0]/85 uppercase sm:text-[10px] sm:tracking-[0.22em]">
              100% Pre-Washed Natural Weaves
            </span>
          </div>
        </div>
      </div>

      {/* Main Architectural Grid */}
      <div className="relative mx-auto max-w-[1320px] px-4 pt-14 pb-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Brand Crest & Manifesto Column */}
          <div className="lg:col-span-5">
            <Link
              to="/"
              className="group inline-flex cursor-pointer items-center gap-4 select-none"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E2C08D]/35 bg-[#240F0D]/80 text-[#E2C08D] shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition duration-500 group-hover:border-[#E2C08D] group-hover:bg-[#E2C08D] group-hover:text-[#2B1210]">
                <MaisonEmblem className="h-9 w-9" />
              </div>

              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-serif text-2xl font-bold tracking-[0.08em] text-[#FAF6F0] uppercase sm:text-[26px]">
                    Maison
                  </span>
                  <span className="h-4 w-px bg-[#E2C08D]/50" />
                  <span className="text-[11px] font-semibold tracking-[0.3em] text-[#E2C08D] uppercase">
                    Studio
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] font-medium tracking-[0.22em] text-[#FAF6F0]/55 uppercase">
                  Atelier of Quiet Form
                </p>
              </div>
            </Link>

            <p className="mt-6 max-w-md text-sm leading-relaxed text-[#FAF6F0]/72">
              Architectural silhouettes drafted in-house from enzyme-washed
              natural flax and long-staple cotton. Built for effortless drape,
              longevity, and understated everyday presence.
            </p>

            {/* Studio Contact Pills */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="mailto:atelier@maisonstudio.in"
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E2C08D]/25 bg-[#FAF6F0]/[0.04] px-4 py-2 text-xs text-[#FAF6F0]/85 transition duration-300 hover:border-[#E2C08D] hover:text-[#E2C08D]"
              >
                <Mail className="h-3.5 w-3.5 text-[#E2C08D]" />
                <span>atelier@maisonstudio.in</span>
              </a>

              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Maison Studio Instagram"
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E2C08D]/25 bg-[#FAF6F0]/[0.04] px-4 py-2 text-xs text-[#FAF6F0]/85 transition duration-300 hover:border-[#E2C08D] hover:text-[#E2C08D]"
              >
                <InstagramIcon className="h-3.5 w-3.5 text-[#E2C08D]" />
                <span>@maisonstudio</span>
              </a>
            </div>
          </div>

          {/* Right Navigation Columns — All 3 Together on Mobile & Desktop */}
          <div className="grid grid-cols-3 gap-4 sm:gap-8 lg:col-span-7 lg:pl-8">
            {/* Column 1: Exact Header Navigation Links */}
            <div className="min-w-0">
              <p className="text-[9px] font-bold tracking-[0.16em] text-[#E2C08D] uppercase sm:text-[10px] sm:tracking-[0.26em]">
                Collections
              </p>
              <ul className="mt-4 space-y-2.5 sm:mt-5 sm:space-y-3">
                <li className="cursor-pointer">
                  <Link
                    to="/shop?newArrival=true"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    New Arrivals
                  </Link>
                </li>

                {departments.map((dept) => (
                  <li key={dept._id} className="cursor-pointer">
                    <Link
                      to={`/shop?category=${dept.slug}`}
                      className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                    >
                      {dept.name}
                    </Link>
                  </li>
                ))}

                <li className="cursor-pointer">
                  <Link
                    to="/shop?onSale=true"
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#E2C08D] transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#E2C08D]" />
                    <span>On Sale</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 2: Curated Edits */}
            <div className="min-w-0">
              <p className="text-[9px] font-bold tracking-[0.16em] text-[#E2C08D] uppercase sm:text-[10px] sm:tracking-[0.26em]">
                Curated Edits
              </p>
              <ul className="mt-4 space-y-2.5 sm:mt-5 sm:space-y-3">
                <li className="cursor-pointer">
                  <Link
                    to="/shop?newArrival=true"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    New Arrivals
                  </Link>
                </li>
                <li className="cursor-pointer">
                  <Link
                    to="/shop?bestSeller=true"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    Best Sellers
                  </Link>
                </li>
                <li className="cursor-pointer">
                  <Link
                    to="/shop?featured=true"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    Featured Edits
                  </Link>
                </li>
                <li className="cursor-pointer">
                  <Link
                    to="/shop"
                    className="inline-flex cursor-pointer items-center gap-1 text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#E2C08D] sm:text-sm"
                  >
                    <span>Catalog</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Client Atelier */}
            <div className="min-w-0">
              <p className="text-[9px] font-bold tracking-[0.16em] text-[#E2C08D] uppercase sm:text-[10px] sm:tracking-[0.26em]">
                Client Atelier
              </p>
              <ul className="mt-4 space-y-2.5 sm:mt-5 sm:space-y-3">
                <li className="cursor-pointer">
                  <Link
                    to="/wishlist"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    Wishlist
                  </Link>
                </li>
                <li className="cursor-pointer">
                  <Link
                    to="/cart"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    Shopping Bag
                  </Link>
                </li>
                <li className="cursor-pointer">
                  <Link
                    to="/shop"
                    className="inline-block cursor-pointer text-xs text-[#FAF6F0]/80 transition-all duration-200 hover:translate-x-1 hover:text-[#FAF6F0] sm:text-sm"
                  >
                    Size &amp; Fit
                  </Link>
                </li>
                <li className="pt-1">
                  <div className="inline-flex items-start gap-1.5 text-[10px] leading-snug text-[#FAF6F0]/55 sm:items-center sm:text-xs">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-[#E2C08D] sm:mt-0 sm:h-3.5 sm:w-3.5" />
                    <span>Crafted in India</span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Giant Editorial Signature Figure + Back to Top */}
        <div className="mt-14 border-t border-[#E2C08D]/15 pt-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div className="flex items-center gap-4 sm:gap-6">
              <MaisonEmblem className="hidden h-12 w-12 text-[#E2C08D]/85 sm:block md:h-16 md:w-16" />
              <p className="font-serif text-4xl leading-none font-bold tracking-[0.08em] text-[#FAF6F0]/[0.14] uppercase select-none sm:text-6xl lg:text-[84px]">
                Maison Studio
              </p>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#E2C08D]/35 bg-[#240F0D]/80 px-4 py-2.5 text-[10px] font-semibold tracking-[0.22em] text-[#E2C08D] uppercase transition duration-300 hover:border-[#E2C08D] hover:bg-[#E2C08D] hover:text-[#2B1210]"
            >
              <span>Back to Top</span>
              <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[#E2C08D]/12 pt-6 text-[11px] text-[#FAF6F0]/55 sm:flex-row">
          <p>© {currentYear} Maison Studio. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link
              to="/shop"
              className="cursor-pointer transition hover:text-[#E2C08D]"
            >
              Shipping &amp; Exchanges
            </Link>
            <Link
              to="/shop"
              className="cursor-pointer transition hover:text-[#E2C08D]"
            >
              Privacy Policy
            </Link>
            <Link
              to="/shop"
              className="cursor-pointer transition hover:text-[#E2C08D]"
            >
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;