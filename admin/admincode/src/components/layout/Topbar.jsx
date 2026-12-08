import { useState, useRef, useEffect } from "react";
import { Menu, LogOut, ChevronDown, ExternalLink, Shield } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const pageTitles = {
  "/": "Dashboard Overview",
  "/categories": "Categories",
  "/products": "Product Catalog",
  "/orders": "Customer Orders",
};

const Topbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentTitle = pageTitles[location.pathname] || "Store Console";

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initials = `${user?.firstName?.[0] || "A"}${
    user?.lastName?.[0] || ""
  }`.toUpperCase();

  return (
    <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-[#B4AB99]/35 bg-[#FAF6F0]/90 px-6 backdrop-blur-md lg:px-10">
      {/* Left: Mobile Trigger + Serif Page Heading */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-xl border border-[#B4AB99]/50 bg-white p-2.5 text-[#1F201F] transition hover:bg-[#F3EDE4] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#626560]">
            Maison / <span className="text-[#72271D]">{currentTitle}</span>
          </p>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-[#1F201F] sm:text-[28px]">
            {currentTitle}
          </h1>
        </div>
      </div>

      {/* Right: Storefront Preview Link + Obsidian Profile Dropdown */}
      <div className="flex items-center gap-3 sm:gap-4">
        <a
          href="http://localhost:5174"
          target="_blank"
          rel="noreferrer"
          className="group hidden items-center gap-2 rounded-xl border border-[#B4AB99]/60 bg-[#F3EDE4] px-4 py-2 text-xs font-semibold text-[#1F201F] shadow-[0_2px_8px_rgba(31,32,31,0.04)] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0] sm:flex"
        >
          <span>View Storefront</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#72271D] transition-colors group-hover:text-[#FAF6F0]" />
        </a>

        {/* Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#B4AB99]/50 bg-white py-1.5 pr-3.5 pl-2 shadow-[0_2px_8px_rgba(31,32,31,0.04)] transition hover:border-[#626560]/50 hover:bg-[#F3EDE4]/50"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1F201F] font-serif text-sm font-bold text-[#FAF6F0]">
              {initials}
            </div>

            <div className="hidden text-left md:block">
              <p className="text-xs font-semibold text-[#1F201F]">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-[11px] capitalize text-[#626560]">
                {user?.role}
              </p>
            </div>

            <ChevronDown
              className={`h-4 w-4 text-[#626560] transition-transform duration-150 ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2.5 w-60 rounded-2xl border border-[#B4AB99]/45 bg-white p-2 shadow-[0_14px_34px_rgba(31,32,31,0.12)]">
              <div className="border-b border-[#B4AB99]/25 px-3.5 py-3">
                <p className="text-sm font-semibold text-[#1F201F]">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#626560]">
                  {user?.email}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#F3EDE4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#72271D]">
                  <Shield className="h-3 w-3" />
                  {user?.role}
                </span>
              </div>

              <div className="pt-1.5">
                <button
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#72271D] transition hover:bg-[#72271D]/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;