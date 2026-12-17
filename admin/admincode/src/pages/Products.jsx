import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Plus,
  Shirt,
  Pencil,
  Trash2,
  Search,
  X,
  Sparkles,
  Star,
  Flame,
  ChevronDown,
  Check,
  Layers,
} from "lucide-react";
import Loader from "../components/common/Loader";
import Modal from "../components/common/Modal";
import Toast from "../components/common/Toast";
import ConfirmModal from "../components/common/ConfirmModal";
import ProductForm from "../components/products/ProductForm";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

const compareSizes = (a = "", b = "") => {
  const cleanA = String(a).trim();
  const cleanB = String(b).trim();
  const upperA = cleanA.toUpperCase();
  const upperB = cleanB.toUpperCase();

  // 1. Standard apparel sizes (XS -> XXL)
  const idxA = SIZE_ORDER.indexOf(upperA);
  const idxB = SIZE_ORDER.indexOf(upperB);
  if (idxA !== -1 && idxB !== -1) return idxA - idxB;
  if (idxA !== -1) return -1;
  if (idxB !== -1) return 1;

  // 2. Numeric / decimal / unit sizes (8, 8.5, 10, 10.5, 16", 14mm, 3M, 0-3M)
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

  // 3. Natural fallback ("UK 8" vs "UK 10", "10mm · 18\"", "One Size", "Adjustable")
  return cleanA.localeCompare(cleanB, undefined, {
    numeric: true,
    sensitivity: "base",
  });
};

const getRefId = (val) => {
  if (!val) return "";
  return typeof val === "object" ? String(val._id) : String(val);
};

const isShopAllLabel = (name = "") => /^shop\s*all\b/i.test(name.trim());

const getVariantGallery = (variant) => {
  if (!variant) return [];
  if (Array.isArray(variant.images) && variant.images.length > 0) {
    return variant.images;
  }
  return variant.image?.url ? [variant.image] : [];
};

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Store clicked variant key ("color::size") per product
  const [selectedVariantKeyByProduct, setSelectedVariantKeyByProduct] =
    useState({});

  // Toast & Delete Confirm Modal States
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Search, 3-Level Category Filter & Storefront Section Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCatFilter, setSelectedCatFilter] = useState({
    type: "all", // "all" | "main" | "heading" | "sub"
    id: "",
  });
  const [selectedSection, setSelectedSection] = useState("all");
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef(null);

  // Add / Edit Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const fetchProducts = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError("");

    try {
      const [productsRes, categoriesRes] = await Promise.all([
        axios.get("http://localhost:5000/api/products", {
          withCredentials: true,
        }),
        axios.get("http://localhost:5000/api/categories", {
          withCredentials: true,
        }),
      ]);
      setProducts(productsRes.data.products || []);
      setCategories(categoriesRes.data.categories || []);
    } catch (err) {
      console.error("Products fetch error:", err);
      setError(
        "Failed to load products. Please check if the backend server is running."
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts(true);
  }, []);

  // Close custom category dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(e.target)
      ) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setCategoryMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // 3-Level Hierarchy: Main Categories -> Headings (with All button) -> Real Subcategories (no duplicate "Shop All")
  const groupedCategoryTree = useMemo(() => {
    const sortByOrderThenName = (a, b) => {
      const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return (a.name || "").localeCompare(b.name || "");
    };

    const mains = categories
      .filter(
        (c) =>
          !getRefId(c.parentCategory) &&
          c.categoryType !== "heading" &&
          !isShopAllLabel(c.name)
      )
      .sort(sortByOrderThenName);

    return mains.map((main) => {
      const mainId = String(main._id);
      const children = categories.filter(
        (c) => getRefId(c.parentCategory) === mainId
      );

      const headings = children
        .filter((c) => c.categoryType === "heading")
        .sort(sortByOrderThenName)
        .map((h) => {
          const headId = String(h._id);
          const allUnderHeading = children
            .filter(
              (sub) =>
                sub.categoryType !== "heading" &&
                getRefId(sub.headingCategory) === headId
            )
            .sort(sortByOrderThenName);

          const allChildIds = allUnderHeading.map((s) => String(s._id));
          const realSubs = allUnderHeading
            .filter((s) => !isShopAllLabel(s.name))
            .map((sub) => ({
              ...sub,
              productCount: products.filter(
                (p) => getRefId(p.subCategory) === String(sub._id)
              ).length,
            }));

          const headingProductCount = products.filter((p) =>
            allChildIds.includes(getRefId(p.subCategory))
          ).length;

          return {
            ...h,
            allChildIds,
            subCategories: realSubs,
            productCount: headingProductCount,
          };
        });

      const directSubCategories = children
        .filter(
          (c) =>
            c.categoryType !== "heading" &&
            !getRefId(c.headingCategory) &&
            !isShopAllLabel(c.name)
        )
        .sort(sortByOrderThenName)
        .map((sub) => ({
          ...sub,
          productCount: products.filter(
            (p) => getRefId(p.subCategory) === String(sub._id)
          ).length,
        }));

      const mainProductCount = products.filter(
        (p) => getRefId(p.category) === mainId
      ).length;

      return {
        ...main,
        productCount: mainProductCount,
        headings,
        directSubCategories,
      };
    });
  }, [categories, products]);

  // Quick lookup for heading child IDs when filtering by heading
  const headingChildIdsMap = useMemo(() => {
    const map = {};
    groupedCategoryTree.forEach((main) => {
      main.headings.forEach((h) => {
        map[String(h._id)] = h.allChildIds;
      });
    });
    return map;
  }, [groupedCategoryTree]);

  // Resolve active filter badge text (shows Department + Heading clearly so Men/Women never mix up)
  const selectedCategoryInfo = useMemo(() => {
    if (selectedCatFilter.type === "all" || !selectedCatFilter.id) return null;

    for (const main of groupedCategoryTree) {
      if (
        selectedCatFilter.type === "main" &&
        String(main._id) === selectedCatFilter.id
      ) {
        return { tag: "", label: main.name };
      }

      for (const h of main.headings) {
        if (
          selectedCatFilter.type === "heading" &&
          String(h._id) === selectedCatFilter.id
        ) {
          return { tag: main.name, label: h.name };
        }
        const matchedSub = h.subCategories.find(
          (sub) =>
            selectedCatFilter.type === "sub" &&
            String(sub._id) === selectedCatFilter.id
        );
        if (matchedSub) {
          return {
            tag: `${main.name} · ${h.name}`,
            label: matchedSub.name,
          };
        }
      }

      const matchedDirect = main.directSubCategories.find(
        (sub) =>
          selectedCatFilter.type === "sub" &&
          String(sub._id) === selectedCatFilter.id
      );
      if (matchedDirect) {
        return { tag: main.name, label: matchedDirect.name };
      }
    }
    return null;
  }, [groupedCategoryTree, selectedCatFilter]);

  const preloadProductVariants = (item) => {
    if (!item?.variants?.length) return;
    const seen = new Set();
    item.variants.forEach((v) => {
      const coverUrl = getVariantGallery(v)[0]?.url;
      if (coverUrl && !seen.has(coverUrl)) {
        seen.add(coverUrl);
        const img = new Image();
        img.src = coverUrl;
      }
    });
  };

  const getTotalStock = (item) => {
    let total = 0;
    if (item.variants && item.variants.length > 0) {
      for (let i = 0; i < item.variants.length; i++) {
        total += Number(item.variants[i].stock || 0);
      }
    }
    return total;
  };

  const getUniqueColorVariants = (variants = []) => {
    const seen = new Set();
    return variants.filter((v) => {
      const key = (v.color || "").trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const getSizesForColor = (variants = [], selectedColor) => {
    if (!variants.length) return [];
    const targetColor = (selectedColor || variants[0]?.color || "")
      .trim()
      .toLowerCase();

    return variants
      .filter((v) => (v.color || "").trim().toLowerCase() === targetColor)
      .sort((a, b) => compareSizes(a.size, b.size));
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const deletedId = deleteTarget._id;
      const deletedName = deleteTarget.name;

      await axios.delete(`http://localhost:5000/api/products/${deletedId}`, {
        withCredentials: true,
      });

      setProducts((prev) => prev.filter((p) => p._id !== deletedId));
      setSelectedVariantKeyByProduct((prev) => {
        const copy = { ...prev };
        delete copy[deletedId];
        return copy;
      });

      setToast({
        type: "success",
        title: "Garment Removed",
        message: `"${deletedName}" has been deleted from your catalog.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete product error:", err);
      setToast({
        type: "error",
        title: "Delete Failed",
        message: err.response?.data?.message || "Failed to delete product.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveProduct = async (formData) => {
    setFormError("");
    setSubmitting(true);

    try {
      if (editingProduct) {
        const editedId = editingProduct._id;
        await axios.put(
          `http://localhost:5000/api/products/${editedId}`,
          formData,
          { withCredentials: true }
        );
        setSelectedVariantKeyByProduct((prev) => {
          const copy = { ...prev };
          delete copy[editedId];
          return copy;
        });
        setToast({
          type: "success",
          title: "Garment Updated",
          message: "Product changes have been saved successfully.",
        });
      } else {
        await axios.post("http://localhost:5000/api/products", formData, {
          withCredentials: true,
        });
        setToast({
          type: "success",
          title: "Garment Created",
          message: "New product added to your Maison Studio catalog.",
        });
      }
      closeModal();
      await fetchProducts(false);
    } catch (error) {
      console.error("Save product error:", error.response?.data || error);
      const rawData =
        typeof error.response?.data === "string" ? error.response.data : "";

      let serverMsg = error.response?.data?.message || "";
      if (!serverMsg && rawData.includes("File too large")) {
        serverMsg = "Image file is too large. Please upload a smaller photo.";
      } else if (!serverMsg && rawData.includes("MulterError")) {
        serverMsg =
          "Image upload limit exceeded. Check Multer settings in backend.";
      }

      setFormError(
        serverMsg ||
          error.message ||
          "Failed to save product. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingProduct(item);
    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setFormError("");
  };

  const filteredProducts = products.filter((item) => {
    const matchName =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.slug.toLowerCase().includes(searchTerm.toLowerCase());

    let matchCategory = true;
    if (selectedCatFilter.type === "main") {
      matchCategory = getRefId(item.category) === selectedCatFilter.id;
    } else if (selectedCatFilter.type === "heading") {
      const childIds = headingChildIdsMap[selectedCatFilter.id] || [];
      matchCategory = childIds.includes(getRefId(item.subCategory));
    } else if (selectedCatFilter.type === "sub") {
      matchCategory = getRefId(item.subCategory) === selectedCatFilter.id;
    }

    const matchSection =
      selectedSection === "all" ||
      (selectedSection === "newArrival" && item.isNewArrival) ||
      (selectedSection === "featured" && item.isFeatured) ||
      (selectedSection === "bestSeller" && item.isBestSeller);

    return matchName && matchCategory && matchSection;
  });

  if (loading) {
    return <Loader text="Loading garment catalog..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#B4AB99]/45 bg-[#F3EDE4] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#72271D]">
            Maison Studio Overview
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#1F201F] sm:text-3xl">
            All Products ({products.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#72271D] px-5 py-3 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Product</span>
        </button>
      </section>

      {/* Page Fetch Error */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-[#72271D]/30 bg-[#72271D]/10 px-4 py-3 text-xs font-semibold text-[#72271D]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="cursor-pointer text-[#72271D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search, 3-Level Grouped Category & Storefront Section Filter Bar */}
      <section className="space-y-3 rounded-2xl border border-[#B4AB99]/45 bg-white p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#626560]" />
              <input
                type="text"
                placeholder="Search garment name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/60 py-2.5 pr-4 pl-10 text-xs text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
              />
            </div>

            {/* 3-Level Grouped Category -> Heading -> Subcategory Popover */}
            <div ref={categoryMenuRef} className="relative w-full sm:w-80">
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((prev) => !prev)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  categoryMenuOpen || selectedCatFilter.type !== "all"
                    ? "border-[#72271D] bg-white text-[#1F201F]"
                    : "border-[#B4AB99]/60 bg-[#FAF6F0]/60 text-[#1F201F] hover:border-[#72271D]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-[#72271D]" />
                  {selectedCategoryInfo ? (
                    selectedCategoryInfo.tag ? (
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="max-w-[140px] shrink-0 truncate rounded-md bg-[#F3EDE4] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#72271D]">
                          {selectedCategoryInfo.tag}
                        </span>
                        <span className="truncate text-[#1F201F]">
                          {selectedCategoryInfo.label}
                        </span>
                      </div>
                    ) : (
                      <span className="truncate font-semibold text-[#1F201F]">
                        {selectedCategoryInfo.label}
                      </span>
                    )
                  ) : (
                    <span className="truncate text-[#626560]">
                      All Categories
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {selectedCatFilter.type !== "all" && (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label="Clear category filter"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCatFilter({ type: "all", id: "" });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation();
                          setSelectedCatFilter({ type: "all", id: "" });
                        }
                      }}
                      className="rounded-full p-0.5 text-[#626560] transition hover:bg-[#F3EDE4] hover:text-[#72271D]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <ChevronDown
                    className={`h-4 w-4 text-[#626560] transition-transform duration-200 ${
                      categoryMenuOpen ? "rotate-180 text-[#72271D]" : ""
                    }`}
                  />
                </div>
              </button>

              {/* Grouped Popover Panel */}
              {categoryMenuOpen && (
                <div className="absolute top-full left-0 z-30 mt-2 w-full min-w-[300px] overflow-hidden rounded-2xl border border-[#B4AB99]/60 bg-[#FAF6F0] shadow-[0_18px_48px_rgba(31,32,31,0.14)] sm:w-[390px]">
                  <div className="max-h-[420px] space-y-2.5 overflow-y-auto p-3">
                    {/* All Categories Option */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCatFilter({ type: "all", id: "" });
                        setCategoryMenuOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        selectedCatFilter.type === "all"
                          ? "bg-[#1F201F] text-[#FAF6F0]"
                          : "bg-white text-[#1F201F] hover:bg-[#F3EDE4]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {selectedCatFilter.type === "all" && (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>All Categories</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          selectedCatFilter.type === "all"
                            ? "bg-white/15 text-[#FAF6F0]"
                            : "bg-[#F3EDE4] text-[#626560]"
                        }`}
                      >
                        {products.length}
                      </span>
                    </button>

                    {/* Main Categories -> Headings (with All button) -> Real Subcategories */}
                    {groupedCategoryTree.map((main) => {
                      const mainId = String(main._id);
                      const isMainActive =
                        selectedCatFilter.type === "main" &&
                        selectedCatFilter.id === mainId;

                      return (
                        <div
                          key={mainId}
                          className="rounded-xl border border-[#B4AB99]/40 bg-white p-2.5"
                        >
                          {/* Main Category Header */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCatFilter({
                                type: "main",
                                id: mainId,
                              });
                              setCategoryMenuOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition ${
                              isMainActive
                                ? "bg-[#72271D] text-[#FAF6F0]"
                                : "bg-[#F3EDE4]/80 text-[#1F201F] hover:bg-[#F3EDE4]"
                            }`}
                          >
                            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                              {isMainActive && (
                                <Check className="h-3 w-3 shrink-0" />
                              )}
                              <span>{main.name}</span>
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isMainActive
                                  ? "bg-white/20 text-[#FAF6F0]"
                                  : "bg-white text-[#626560]"
                              }`}
                            >
                              {main.productCount}
                            </span>
                          </button>

                          {/* Section Headings (e.g. APPAREL, JEWELLERY, SHOES, BABY GIRL) */}
                          {main.headings.length > 0 && (
                            <div className="mt-2.5 space-y-2.5 px-1">
                              {main.headings.map((heading) => {
                                const headId = String(heading._id);
                                const isHeadActive =
                                  selectedCatFilter.type === "heading" &&
                                  selectedCatFilter.id === headId;

                                return (
                                  <div
                                    key={headId}
                                    className="border-t border-[#B4AB99]/25 pt-2 first:border-t-0 first:pt-0"
                                  >
                                    <div className="mb-1.5 flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#72271D]">
                                        {heading.name}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedCatFilter({
                                            type: "heading",
                                            id: headId,
                                          });
                                          setCategoryMenuOpen(false);
                                        }}
                                        className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                                          isHeadActive
                                            ? "bg-[#1F201F] text-[#FAF6F0]"
                                            : "bg-[#FAF6F0] text-[#626560] hover:bg-[#F3EDE4] hover:text-[#1F201F]"
                                        }`}
                                      >
                                        All ({heading.productCount})
                                      </button>
                                    </div>

                                    {heading.subCategories.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5">
                                        {heading.subCategories.map((sub) => {
                                          const subId = String(sub._id);
                                          const isSubActive =
                                            selectedCatFilter.type === "sub" &&
                                            selectedCatFilter.id === subId;

                                          return (
                                            <button
                                              key={subId}
                                              type="button"
                                              onClick={() => {
                                                setSelectedCatFilter({
                                                  type: "sub",
                                                  id: subId,
                                                });
                                                setCategoryMenuOpen(false);
                                              }}
                                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                                                isSubActive
                                                  ? "border-[#1F201F] bg-[#1F201F] font-semibold text-[#FAF6F0]"
                                                  : "border-[#B4AB99]/50 bg-[#FAF6F0]/70 text-[#1F201F] hover:border-[#72271D] hover:text-[#72271D]"
                                              }`}
                                            >
                                              <span>{sub.name}</span>
                                              <span
                                                className={`text-[10px] ${
                                                  isSubActive
                                                    ? "text-[#FAF6F0]/75"
                                                    : "text-[#626560]"
                                                }`}
                                              >
                                                {sub.productCount}
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Direct Subcategories without Heading */}
                          {main.directSubCategories.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5 px-1">
                              {main.directSubCategories.map((sub) => {
                                const subId = String(sub._id);
                                const isSubActive =
                                  selectedCatFilter.type === "sub" &&
                                  selectedCatFilter.id === subId;

                                return (
                                  <button
                                    key={subId}
                                    type="button"
                                    onClick={() => {
                                      setSelectedCatFilter({
                                        type: "sub",
                                        id: subId,
                                      });
                                      setCategoryMenuOpen(false);
                                    }}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                                      isSubActive
                                        ? "border-[#1F201F] bg-[#1F201F] font-semibold text-[#FAF6F0]"
                                        : "border-[#B4AB99]/50 bg-[#FAF6F0]/70 text-[#1F201F] hover:border-[#72271D] hover:text-[#72271D]"
                                    }`}
                                  >
                                    <span>{sub.name}</span>
                                    <span
                                      className={`text-[10px] ${
                                        isSubActive
                                          ? "text-[#FAF6F0]/75"
                                          : "text-[#626560]"
                                      }`}
                                    >
                                      {sub.productCount}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="text-xs font-medium text-[#626560]">
            Showing{" "}
            <span className="font-sans font-bold text-[#1F201F]">
              {filteredProducts.length}
            </span>{" "}
            of{" "}
            <span className="font-sans font-bold text-[#1F201F]">
              {products.length}
            </span>{" "}
            garments
          </p>
        </div>

        {/* 3 Storefront Section Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#B4AB99]/25 pt-3">
          {[
            { id: "all", label: `All (${products.length})`, icon: null },
            {
              id: "newArrival",
              label: `New Arrivals (${
                products.filter((p) => p.isNewArrival).length
              })`,
              icon: Sparkles,
            },
            {
              id: "featured",
              label: `Featured (${
                products.filter((p) => p.isFeatured).length
              })`,
              icon: Star,
            },
            {
              id: "bestSeller",
              label: `Best Sellers (${
                products.filter((p) => p.isBestSeller).length
              })`,
              icon: Flame,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = selectedSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSection(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? "bg-[#1F201F] text-[#FAF6F0]"
                    : "bg-[#FAF6F0] text-[#626560] hover:text-[#1F201F]"
                }`}
              >
                {Icon && (
                  <Icon
                    className={`h-3 w-3 ${
                      active ? "text-[#FAF6F0]" : "text-[#72271D]"
                    }`}
                  />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#B4AB99]/45 bg-white p-12 text-center">
          <p className="font-serif text-xl font-bold text-[#1F201F]">
            {searchTerm ||
            selectedCatFilter.type !== "all" ||
            selectedSection !== "all"
              ? "No matching garments found"
              : "No garments added yet"}
          </p>
          <p className="mt-1 text-xs text-[#626560]">
            {searchTerm ||
            selectedCatFilter.type !== "all" ||
            selectedSection !== "all"
              ? "Try adjusting your search query, category, or section filter."
              : 'Click the "Add New Product" button above to add a new product.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((item) => {
            const totalStock = getTotalStock(item);
            const colorVariants = getUniqueColorVariants(item.variants);
            const selectedKey = selectedVariantKeyByProduct[item._id];

            const selectedVariant = selectedKey
              ? item.variants?.find(
                  (v) =>
                    `${v.color?.toLowerCase()}::${v.size?.toLowerCase()}` ===
                    selectedKey
                ) || null
              : null;

            const activePriceVariant =
              selectedVariant || item.variants?.[0] || null;
            const activePrice = Number(
              activePriceVariant?.price ?? item.price ?? 0
            );
            const activeDiscountPrice =
              activePriceVariant?.discountPrice !== undefined
                ? activePriceVariant.discountPrice
                : item.discountPrice;

            const selectedGallery = getVariantGallery(selectedVariant);
            const firstColorGallery = getVariantGallery(colorVariants[0]);

            const displayedImageUrl =
              selectedGallery[0]?.url ||
              item.images?.[0]?.url ||
              firstColorGallery[0]?.url ||
              "";

            const activeColorGalleryCount = selectedVariant
              ? selectedGallery.length
              : firstColorGallery.length;

            const sizesForActiveColor = getSizesForColor(
              item.variants,
              selectedVariant?.color || colorVariants[0]?.color
            );

            return (
              <div
                key={item._id}
                onMouseEnter={() => preloadProductVariants(item)}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#B4AB99]/45 bg-white shadow-[0_4px_20px_rgba(31,32,31,0.03)]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3EDE4]/70">
                  {displayedImageUrl ? (
                    <img
                      src={displayedImageUrl}
                      alt={item.name}
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#626560]">
                      <Shirt className="h-10 w-10" />
                    </div>
                  )}

                  {/* Category Badge */}
                  <span className="absolute top-3 left-3 rounded-lg bg-[#FAF6F0]/95 px-2.5 py-1 text-[11px] font-semibold text-[#1F201F] shadow-2xs">
                    {[item.category?.name, item.subCategory?.name]
                      .filter(Boolean)
                      .join(" · ") || "Uncategorized"}
                  </span>

                  {/* Storefront Section Icons */}
                  {(item.isNewArrival ||
                    item.isFeatured ||
                    item.isBestSeller) && (
                    <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                      {item.isNewArrival && (
                        <span
                          title="New Arrival"
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF6F0]/95 text-[#72271D] shadow-2xs"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {item.isFeatured && (
                        <span
                          title="Featured Garment"
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF6F0]/95 text-[#72271D] shadow-2xs"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {item.isBestSeller && (
                        <span
                          title="Best Seller"
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF6F0]/95 text-[#72271D] shadow-2xs"
                        >
                          <Flame className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  )}

                  {/* Active Selected Variant Badge */}
                  {selectedVariant?.color && (
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#1F201F]/85 px-2.5 py-1 text-[10px] font-semibold text-[#FAF6F0]">
                      <span
                        className="h-2 w-2 rounded-full border border-white/40"
                        style={{
                          backgroundColor:
                            selectedVariant.colorCode || "#1F201F",
                        }}
                      />
                      <span>
                        {selectedVariant.color}
                        {activeColorGalleryCount > 1
                          ? ` · ${activeColorGalleryCount} photos`
                          : ""}
                      </span>
                    </span>
                  )}
                </div>

                {/* Product Details */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-xl font-bold text-[#1F201F]">
                        {item.name}
                      </h3>

                      {/* Clickable Color Swatch Circles */}
                      {colorVariants.length > 0 && (
                        <div className="flex shrink-0 items-center gap-1.5 pt-1">
                          {colorVariants.map((v, idx) => {
                            const isSelected =
                              selectedVariant?.color?.toLowerCase() ===
                              v.color?.toLowerCase();
                            return (
                              <button
                                key={`${item._id}-swatch-${idx}`}
                                type="button"
                                title={
                                  isSelected
                                    ? "Click again for default photo"
                                    : `${v.color} (${v.colorCode || "#1F201F"})`
                                }
                                onClick={() =>
                                  setSelectedVariantKeyByProduct((prev) => {
                                    if (isSelected) {
                                      const copy = { ...prev };
                                      delete copy[item._id];
                                      return copy;
                                    }
                                    return {
                                      ...prev,
                                      [item._id]: `${v.color?.toLowerCase()}::${v.size?.toLowerCase()}`,
                                    };
                                  })
                                }
                                className={`h-4 w-4 cursor-pointer rounded-full border transition ${
                                  isSelected
                                    ? "scale-115 border-[#72271D] ring-2 ring-[#72271D]/35"
                                    : "border-black/25 hover:scale-110"
                                }`}
                                style={{
                                  backgroundColor: v.colorCode || "#1F201F",
                                }}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs text-[#626560]">
                      {item.description}
                    </p>

                    {/* Available Sizes & Per-Size Stock Row */}
                    {sizesForActiveColor.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#626560]">
                          Sizes:
                        </span>
                        {sizesForActiveColor.map((szVar, sIdx) => {
                          const outOfStock = Number(szVar.stock || 0) === 0;
                          const isCurrentSize =
                            selectedVariant?.size === szVar.size &&
                            selectedVariant?.color === szVar.color;

                          return (
                            <button
                              key={`${item._id}-size-${sIdx}`}
                              type="button"
                              title={`${szVar.color} · Size ${szVar.size}: ₹${
                                szVar.discountPrice || szVar.price
                              } (${szVar.stock} in stock)`}
                              onClick={() =>
                                setSelectedVariantKeyByProduct((prev) => ({
                                  ...prev,
                                  [item._id]: `${szVar.color?.toLowerCase()}::${szVar.size?.toLowerCase()}`,
                                }))
                              }
                              className={`cursor-pointer rounded-md border px-2 py-0.5 font-sans text-[10px] font-semibold transition ${
                                outOfStock
                                  ? "border-[#B4AB99]/30 bg-[#F3EDE4]/40 text-[#626560]/50 line-through"
                                  : isCurrentSize
                                  ? "border-[#1F201F] bg-[#1F201F] text-[#FAF6F0]"
                                  : "border-[#B4AB99]/60 bg-[#FAF6F0] text-[#1F201F] hover:border-[#72271D]"
                              }`}
                            >
                              {szVar.size}{" "}
                              <span className="opacity-70">({szVar.stock})</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    {/* Price & Stock Row */}
                    <div className="mt-4 flex items-center justify-between border-t border-[#B4AB99]/25 pt-4">
                      <div>
                        {activeDiscountPrice ? (
                          <div className="flex items-center gap-2">
                            <span className="font-sans text-base font-bold text-[#1F201F]">
                              ₹{activeDiscountPrice}
                            </span>
                            <span className="font-sans text-xs text-[#626560] line-through">
                              ₹{activePrice}
                            </span>
                          </div>
                        ) : (
                          <span className="font-sans text-base font-bold text-[#1F201F]">
                            ₹{activePrice}
                          </span>
                        )}
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 font-sans text-[11px] font-semibold ${
                          totalStock === 0
                            ? "bg-[#72271D]/12 text-[#72271D]"
                            : totalStock <= 5
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {totalStock === 0
                          ? "Out of Stock"
                          : totalStock <= 5
                          ? `Low Stock (${totalStock})`
                          : `${totalStock} in stock`}
                      </span>
                    </div>

                    {/* Edit & Delete Buttons */}
                    <div className="mt-4 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0] py-2.5 text-xs font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#72271D]/30 bg-[#72271D]/8 px-3.5 py-2.5 text-xs font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Wide Add / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        isClose={closeModal}
        subtitle={editingProduct ? "Update Garment" : "New Garment"}
        title={editingProduct ? "Edit Product" : "Add New Product"}
        maxWidth="max-w-5xl"
      >
        <ProductForm
          categories={categories}
          initialData={editingProduct}
          onSubmit={handleSaveProduct}
          onCancel={closeModal}
          submitting={submitting}
          error={formError}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        subtitle="Remove Garment"
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Product"
        loading={deleting}
        onConfirm={confirmDeleteProduct}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Floating Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default Products;
