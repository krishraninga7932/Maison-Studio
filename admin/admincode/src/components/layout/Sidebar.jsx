import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderTree,
  Shirt,
  PlusSquare,
  ShoppingBag,
  X,
  Image as ImageIcon,
} from "lucide-react";

const navSections = [
  {
    label: "Catalog",
    items: [
      { name: "Dashboard", path: "/", icon: FolderTree },
      { name: "Categories", path: "/categories", icon: FolderTree },
      { name: "Products", path: "/products", icon: Shirt },
      { name: "Banners", path: "/banners", icon: ImageIcon },
    ],
  },
  {
    label: "Sales",
    items: [{ name: "Orders", path: "/orders", icon: ShoppingBag }],
  },
];

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-20 bg-[#1F201F]/30 backdrop-blur-xs transition-opacity lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-68 flex-col border-r border-[#B4AB99]/40 bg-[#F3EDE4] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Wordmark */}
        <div className="flex h-20 items-center justify-between border-b border-[#B4AB99]/35 px-7">
          <div>
            <span className="font-serif text-3xl font-bold tracking-[0.2em] text-[#1F201F]">
              MAISON
            </span>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#72271D]">
              Apparel Studio
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#626560] hover:bg-[#B4AB99]/20 hover:text-[#1F201F] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-7">
          {navSections.map((section) => (
            <div key={section.label}>
              <p className="mb-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#626560]">
                {section.label}
              </p>

              <nav className="space-y-1.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/" || item.path === "/products"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-150 ${
                          isActive
                            ? "border border-[#B4AB99]/50 bg-[#FAF6F0] text-[#1F201F] shadow-[0_4px_14px_rgba(31,32,31,0.06)]"
                            : "text-[#626560] hover:bg-[#B4AB99]/20 hover:text-[#1F201F]"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#72271D]" />
                          )}

                          <Icon
                            className={`h-[18px] w-[18px] transition-colors ${
                              isActive
                                ? "text-[#72271D]"
                                : "text-[#626560] group-hover:text-[#1F201F]"
                            }`}
                          />
                          <span className={isActive ? "font-semibold" : ""}>
                            {item.name}
                          </span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Minimal Footer */}
        <div className="border-t border-[#B4AB99]/35 px-7 py-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#72271D]" />
            <p className="text-[11px] font-medium tracking-wide text-[#626560]">
              Catalog &amp; Inventory Console
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;