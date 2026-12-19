import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Image as ImageIcon,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  Smartphone,
  Monitor,
} from "lucide-react";
import Loader from "../components/common/Loader";
import Modal from "../components/common/Modal";
import Toast from "../components/common/Toast";
import ConfirmModal from "../components/common/ConfirmModal";

const PLACEMENT_OPTIONS = [
  { value: "home_hero", label: "Home Page Hero" },
  { value: "category", label: "Category / Subcategory Page" },
  { value: "new_arrivals", label: "New Arrivals Page" },
  { value: "best_sellers", label: "Best Sellers Page" },
  { value: "on_sale", label: "On Sale / Offers Page" },
];

const PLACEMENT_LABELS = PLACEMENT_OPTIONS.reduce((acc, p) => {
  acc[p.value] = p.label;
  return acc;
}, {});

const INITIAL_FORM = {
  title: "",
  description: "",
  badge: "",
  placement: "category",
  category: "",
  primaryButtonText: "Explore Collection",
  primaryButtonLink: "",
  secondaryButtonText: "",
  secondaryButtonLink: "",
  isActive: true,
  existingImageUrl: "",
  imageFile: null,
  imagePreview: "",
  removeImage: false,
  existingMobileImageUrl: "",
  mobileImageFile: null,
  mobileImagePreview: "",
  removeMobileImage: false,
};

const getRefId = (val) => {
  if (!val) return "";
  return typeof val === "object" ? String(val._id) : String(val);
};

const isShopAllName = (name = "") => /^shop\s*all\b/i.test(name.trim());

const sortCategories = (a, b) => {
  const diff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  if (diff !== 0) return diff;
  return (a.name || "").localeCompare(b.name || "");
};

const compressBannerImage = (file, maxWidth = 1800, quality = 0.84) => {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/") || file.size <= 350 * 1024) {
      return resolve(file);
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) return resolve(file);
          const cleanName = file.name.replace(/\.[^/.]+$/, "") + ".webp";
          resolve(new File([blob], cleanName, { type: "image/webp" }));
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
};

const Banners = () => {
  const formRef = useRef(null);

  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Home Page Merchandising Rule States
  const [showcaseMode, setShowcaseMode] = useState("ALL");
  const [showcaseTitle, setShowcaseTitle] = useState("Featured Garments");
  const [savingConfig, setSavingConfig] = useState(false);

  const [placementFilter, setPlacementFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (formError) formRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [formError]);

  const fetchData = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError("");
    try {
      const [bannersRes, categoriesRes, configRes] = await Promise.all([
        axios.get("http://localhost:5000/api/banners", {
          withCredentials: true,
        }),
        axios.get("http://localhost:5000/api/categories", {
          withCredentials: true,
        }),
        axios.get("http://localhost:5000/api/config"),
      ]);
      setBanners(bannersRes.data.banners || []);
      setCategories(categoriesRes.data.categories || []);
      if (configRes.data.config) {
        setShowcaseMode(configRes.data.config.homeShowcaseMode || "ALL");
        setShowcaseTitle(
          configRes.data.config.homeShowcaseTitle || "Featured Garments"
        );
      }
    } catch (err) {
      console.error("Fetch banners error:", err);
      setError("Unable to load banners. Please refresh the page or try again.");
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveShowcase = async () => {
    setSavingConfig(true);
    try {
      await axios.put(
        "http://localhost:5000/api/config",
        { homeShowcaseMode: showcaseMode, homeShowcaseTitle: showcaseTitle },
        { withCredentials: true }
      );
      setToast({
        type: "success",
        title: "Home Section Updated",
        message: "Home page garment display rules are now live.",
      });
    } catch (err) {
      console.error("Update showcase config error:", err);
      setToast({
        type: "error",
        title: "Update Failed",
        message:
          err.response?.data?.message ||
          "Unable to save home showcase settings.",
      });
    } finally {
      setSavingConfig(false);
    }
  };

  // Structured Category Tree: Main -> Section Headings -> Real Subcategories
  const { categoryTree, categoryLabelMap, shopAllToHeadingIdMap } =
    useMemo(() => {
      const mains = categories
        .filter((c) => !getRefId(c.parentCategory))
        .sort(sortCategories);

      const labelMap = new Map();
      const shopAllMap = new Map();

      const tree = mains.map((main) => {
        const mainId = String(main._id);
        labelMap.set(mainId, `${main.name} (Main Page)`);

        const children = categories
          .filter((c) => getRefId(c.parentCategory) === mainId)
          .sort(sortCategories);

        const headingDocs = children.filter(
          (c) => c.categoryType === "heading"
        );
        const headingIdSet = new Set(headingDocs.map((h) => String(h._id)));

        const headings = headingDocs.map((h) => {
          const headId = String(h._id);
          labelMap.set(headId, `${main.name} › ${h.name} (Section)`);

          const allItems = children.filter(
            (sub) =>
              sub.categoryType !== "heading" &&
              getRefId(sub.headingCategory) === headId
          );

          const shopAllEntry =
            allItems.find((sub) => isShopAllName(sub.name)) || null;
          if (shopAllEntry) {
            shopAllMap.set(String(shopAllEntry._id), headId);
            labelMap.set(
              String(shopAllEntry._id),
              `${main.name} › ${h.name} (Section)`
            );
          }

          const realItems = allItems.filter((sub) => !isShopAllName(sub.name));
          realItems.forEach((sub) => {
            labelMap.set(
              String(sub._id),
              `${main.name} › ${h.name} › ${sub.name}`
            );
          });

          return {
            ...h,
            shopAllEntry,
            realItems,
          };
        });

        const directLinks = children.filter(
          (c) =>
            c.categoryType !== "heading" &&
            !headingIdSet.has(getRefId(c.headingCategory)) &&
            !isShopAllName(c.name)
        );

        directLinks.forEach((sub) => {
          labelMap.set(String(sub._id), `${main.name} › ${sub.name}`);
        });

        return {
          ...main,
          headings,
          directLinks,
        };
      });

      return {
        categoryTree: tree,
        categoryLabelMap: labelMap,
        shopAllToHeadingIdMap: shopAllMap,
      };
    }, [categories]);

  // Grouped Destination Options for Action Buttons
  const destinationGroups = useMemo(() => {
    const groups = [
      {
        label: "Store Pages",
        options: [
          { label: "All Products (/shop)", value: "/shop" },
          { label: "New Arrivals", value: "/shop?newArrival=true" },
          { label: "Best Sellers", value: "/shop?bestSeller=true" },
          { label: "On Sale / Offers", value: "/shop?onSale=true" },
        ],
      },
    ];

    categoryTree.forEach((main) => {
      const opts = [
        {
          label: `${main.name} (All)`,
          value: `/shop?category=${main.slug}`,
        },
      ];

      main.headings.forEach((h) => {
        if (h.shopAllEntry) {
          opts.push({
            label: `\u00A0\u00A0▸ ${main.name} › ${h.name} (All)`,
            value: `/shop?category=${main.slug}&subCategory=${h.shopAllEntry.slug}`,
          });
        }
        h.realItems.forEach((sub) => {
          opts.push({
            label: `\u00A0\u00A0\u00A0\u00A0• ${main.name} › ${h.name} › ${sub.name}`,
            value: `/shop?category=${main.slug}&subCategory=${sub.slug}`,
          });
        });
      });

      main.directLinks.forEach((sub) => {
        opts.push({
          label: `\u00A0\u00A0• ${main.name} › ${sub.name}`,
          value: `/shop?category=${main.slug}&subCategory=${sub.slug}`,
        });
      });

      groups.push({
        label: main.name,
        options: opts,
      });
    });

    return groups;
  }, [categoryTree]);

  const activeCountBySlot = banners.reduce((acc, b) => {
    if (!b.isActive) return acc;
    const slotKey =
      b.placement === "category"
        ? `category::${b.category?._id || ""}`
        : b.placement;
    acc[slotKey] = (acc[slotKey] || 0) + 1;
    return acc;
  }, {});

  const openAddModal = () => {
    setEditingBanner(null);
    setForm({
      ...INITIAL_FORM,
      placement: placementFilter !== "all" ? placementFilter : "category",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (banner) => {
    const rawCatId = getRefId(banner.category);
    const normalizedCatId = shopAllToHeadingIdMap.get(rawCatId) || rawCatId;

    setEditingBanner(banner);
    setForm({
      title: banner.title || "",
      description: banner.description || "",
      badge: banner.badge || "",
      placement: banner.placement || "home_hero",
      category: normalizedCatId,
      primaryButtonText: banner.primaryButtonText || "",
      primaryButtonLink: banner.primaryButtonLink || "",
      secondaryButtonText: banner.secondaryButtonText || "",
      secondaryButtonLink: banner.secondaryButtonLink || "",
      isActive: banner.isActive !== false,
      existingImageUrl: banner.image?.url || "",
      imageFile: null,
      imagePreview: "",
      removeImage: false,
      existingMobileImageUrl: banner.mobileImage?.url || "",
      mobileImageFile: null,
      mobileImagePreview: "",
      removeMobileImage: false,
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingBanner(null);
    setForm(INITIAL_FORM);
    setFormError("");
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      imageFile: file,
      imagePreview: previewUrl,
      removeImage: false,
    }));
    setFormError("");
    e.target.value = "";
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({
      ...prev,
      imageFile: null,
      imagePreview: "",
      existingImageUrl: "",
      removeImage: true,
    }));
  };

  const handleMobileImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      mobileImageFile: file,
      mobileImagePreview: previewUrl,
      removeMobileImage: false,
    }));
    setFormError("");
    e.target.value = "";
  };

  const handleRemoveMobileImage = () => {
    setForm((prev) => ({
      ...prev,
      mobileImageFile: null,
      mobileImagePreview: "",
      existingMobileImageUrl: "",
      removeMobileImage: true,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      setFormError("Please enter a banner title.");
      return;
    }
    if (form.placement === "category" && !form.category) {
      setFormError(
        "Please select which category or subcategory this banner belongs to."
      );
      return;
    }
    if (form.primaryButtonText.trim() && !form.primaryButtonLink) {
      setFormError("Please choose a destination link for Button 1.");
      return;
    }
    if (form.secondaryButtonText.trim() && !form.secondaryButtonLink) {
      setFormError("Please choose a destination link for Button 2.");
      return;
    }

    setFormError("");
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", form.title.trim());
      formData.append("description", form.description.trim());
      formData.append("badge", form.badge.trim());
      formData.append("placement", form.placement);
      formData.append(
        "category",
        form.placement === "category" ? form.category : ""
      );
      formData.append("primaryButtonText", form.primaryButtonText.trim());
      formData.append("primaryButtonLink", form.primaryButtonLink.trim());
      formData.append("secondaryButtonText", form.secondaryButtonText.trim());
      formData.append("secondaryButtonLink", form.secondaryButtonLink.trim());
      formData.append("isActive", form.isActive);

      if (form.removeImage) {
        formData.append("removeImage", "true");
      }

      if (form.imageFile) {
        const optimized = await compressBannerImage(form.imageFile, 1800, 0.84);
        formData.append("image", optimized);
      }

      if (form.removeMobileImage) {
        formData.append("removeMobileImage", "true");
      }

      if (form.mobileImageFile) {
        const optimizedMobile = await compressBannerImage(
          form.mobileImageFile,
          1080,
          0.84
        );
        formData.append("mobileImage", optimizedMobile);
      }

      if (editingBanner) {
        await axios.put(
          `http://localhost:5000/api/banners/${editingBanner._id}`,
          formData,
          { withCredentials: true }
        );
        setToast({
          type: "success",
          title: "Banner Updated",
          message: `"${form.title.trim()}" has been saved.`,
        });
      } else {
        await axios.post("http://localhost:5000/api/banners", formData, {
          withCredentials: true,
        });
        setToast({
          type: "success",
          title: "Banner Published",
          message: `"${form.title.trim()}" is now live on your storefront.`,
        });
      }

      closeModal();
      fetchData(false);
    } catch (err) {
      console.error("Save banner error:", err);
      setFormError(
        err.response?.data?.message ||
          "Unable to save banner right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggleActive = async (banner) => {
    setTogglingId(banner._id);
    try {
      const nextState = !banner.isActive;
      await axios.put(
        `http://localhost:5000/api/banners/${banner._id}`,
        { isActive: nextState },
        { withCredentials: true }
      );
      setBanners((prev) =>
        prev.map((b) =>
          b._id === banner._id ? { ...b, isActive: nextState } : b
        )
      );
      setToast({
        type: "success",
        title: nextState ? "Banner Visible" : "Banner Hidden",
        message: `"${banner.title}" is now ${
          nextState ? "live on storefront" : "hidden from customers"
        }.`,
      });
    } catch (err) {
      console.error("Toggle banner status error:", err);
      setToast({
        type: "error",
        title: "Update Failed",
        message: "Unable to change banner visibility right now.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const deletedId = deleteTarget._id;
      const deletedTitle = deleteTarget.title;

      await axios.delete(`http://localhost:5000/api/banners/${deletedId}`, {
        withCredentials: true,
      });

      setBanners((prev) => prev.filter((b) => b._id !== deletedId));

      setToast({
        type: "success",
        title: "Banner Deleted",
        message: `"${deletedTitle}" has been removed.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete banner error:", err);
      setToast({
        type: "error",
        title: "Delete Failed",
        message: err.response?.data?.message || "Unable to delete banner.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredBanners =
    placementFilter === "all"
      ? banners
      : banners.filter((b) => b.placement === placementFilter);

  const previewUrl = form.imagePreview || form.existingImageUrl || "";
  const mobilePreviewUrl =
    form.mobileImagePreview || form.existingMobileImageUrl || "";

  if (loading) {
    return <Loader text="Loading storefront banners..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#B4AB99]/45 bg-[#F3EDE4] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#72271D]">
            Storefront Merchandising
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#1F201F] sm:text-3xl">
            Store Banners ({banners.length})
          </h2>
          <p className="mt-1 text-xs text-[#626560]">
            Add 1 banner for a static hero, or 2+ banners on the same page to
            automatically turn on a slider. Desktop &amp; Mobile images are both
            optional.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#72271D] px-5 py-3 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Banner</span>
        </button>
      </section>

      {/* Home Page Merchandising Rule Card */}
      <section className="rounded-2xl border border-[#B4AB99]/45 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#72271D]">
              Home Page Merchandising Rule
            </p>
            <h3 className="mt-0.5 font-serif text-xl font-bold text-[#1F201F]">
              Which products should appear in the Home Showcase?
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={showcaseTitle}
              onChange={(e) => setShowcaseTitle(e.target.value)}
              placeholder="Section Heading"
              className="rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/60 px-3.5 py-2 text-xs font-semibold text-[#1F201F] outline-none focus:border-[#72271D]"
            />

            <select
              value={showcaseMode}
              onChange={(e) => setShowcaseMode(e.target.value)}
              className="rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F201F] outline-none focus:border-[#72271D]"
            >
              <option value="ALL">General (All Active Products)</option>
              <option value="NEW_ARRIVAL">Only New Arrivals</option>
              <option value="FEATURED">Only Featured Garments</option>
              <option value="BEST_SELLER">Only Best Sellers</option>
            </select>

            <button
              type="button"
              disabled={savingConfig}
              onClick={handleSaveShowcase}
              className="cursor-pointer rounded-xl bg-[#1F201F] px-5 py-2 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#72271D] disabled:opacity-50"
            >
              {savingConfig ? "Saving..." : "Apply Rule"}
            </button>
          </div>
        </div>
      </section>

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

      {/* Placement Filter Pills */}
      <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#B4AB99]/45 bg-white p-3.5">
        <button
          type="button"
          onClick={() => setPlacementFilter("all")}
          className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            placementFilter === "all"
              ? "bg-[#1F201F] text-[#FAF6F0]"
              : "bg-[#FAF6F0] text-[#626560] hover:text-[#1F201F]"
          }`}
        >
          All ({banners.length})
        </button>

        {PLACEMENT_OPTIONS.map((opt) => {
          const count = banners.filter((b) => b.placement === opt.value).length;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPlacementFilter(opt.value)}
              className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                placementFilter === opt.value
                  ? "bg-[#1F201F] text-[#FAF6F0]"
                  : "bg-[#FAF6F0] text-[#626560] hover:text-[#1F201F]"
              }`}
            >
              {opt.label} ({count})
            </button>
          );
        })}
      </section>

      {/* Banners Grid */}
      {filteredBanners.length === 0 ? (
        <div className="rounded-2xl border border-[#B4AB99]/45 bg-white p-12 text-center">
          <p className="font-serif text-xl font-bold text-[#1F201F]">
            No banners added here yet
          </p>
          <p className="mt-1 text-xs text-[#626560]">
            Click &quot;Add New Banner&quot; to publish a hero or collection
            banner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredBanners.map((banner) => {
            const slotKey =
              banner.placement === "category"
                ? `category::${banner.category?._id || ""}`
                : banner.placement;
            const slidesInSameSlot = activeCountBySlot[slotKey] || 0;

            const catId = getRefId(banner.category);
            const categoryTag = catId
              ? categoryLabelMap.get(catId) ||
                (banner.category?.parentCategory?.name
                  ? `${banner.category.parentCategory.name} › ${banner.category.name}`
                  : banner.category?.name || "")
              : "";

            const hasBtn1 =
              banner.primaryButtonText && banner.primaryButtonLink;
            const hasBtn2 =
              banner.secondaryButtonText && banner.secondaryButtonLink;

            const hasDesktopImg = Boolean(banner.image?.url);
            const hasMobileImg = Boolean(banner.mobileImage?.url);
            const cardBgImg = banner.image?.url || banner.mobileImage?.url || "";

            return (
              <div
                key={banner._id}
                className={`overflow-hidden rounded-2xl border bg-white transition ${
                  banner.isActive
                    ? "border-[#B4AB99]/50 shadow-[0_6px_22px_rgba(31,32,31,0.04)]"
                    : "border-[#B4AB99]/35 opacity-75"
                }`}
              >
                <div className="relative aspect-[16/6] w-full overflow-hidden bg-[#1F201F]">
                  {cardBgImg && (
                    <>
                      <img
                        src={cardBgImg}
                        alt={banner.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#1F201F]/75 via-[#1F201F]/35 to-transparent" />
                    </>
                  )}

                  <div className="absolute inset-y-0 left-0 flex max-w-[78%] flex-col justify-center p-5 text-[#FAF6F0]">
                    {banner.badge && (
                      <span className="mb-1 inline-block w-fit rounded-md bg-[#72271D] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em]">
                        {banner.badge}
                      </span>
                    )}
                    <h3 className="line-clamp-1 font-serif text-xl font-bold sm:text-2xl">
                      {banner.title}
                    </h3>
                    {banner.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#FAF6F0]/85">
                        {banner.description}
                      </p>
                    )}
                  </div>

                  <div className="absolute top-3 right-3 flex flex-wrap items-center justify-end gap-1.5">
                    {!hasDesktopImg && !hasMobileImg && (
                      <span className="rounded-full border border-[#FAF6F0]/25 bg-[#1F201F]/90 px-2.5 py-1 text-[10px] font-semibold text-[#B4AB99]">
                        Solid BG
                      </span>
                    )}
                    {hasMobileImg && (
                      <span
                        title="Custom mobile banner uploaded"
                        className="inline-flex items-center gap-1 rounded-full border border-[#FAF6F0]/25 bg-[#1F201F]/90 px-2.5 py-1 text-[10px] font-semibold text-[#FAF6F0]"
                      >
                        <Smartphone className="h-3 w-3 text-[#B4AB99]" />
                        <span>Mobile</span>
                      </span>
                    )}
                    {banner.isActive && slidesInSameSlot >= 2 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0]/95 px-2.5 py-1 text-[10px] font-bold text-[#72271D]">
                        <Sparkles className="h-3 w-3" />
                        Auto Slider ({slidesInSameSlot})
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                        banner.isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-[#1F201F]/85 text-[#FAF6F0]"
                      }`}
                    >
                      {banner.isActive ? "Active" : "Hidden"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-[#F3EDE4] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1F201F]">
                        {PLACEMENT_LABELS[banner.placement] || banner.placement}
                      </span>
                      {categoryTag && (
                        <span className="rounded-md bg-[#72271D]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#72271D]">
                          {categoryTag}
                        </span>
                      )}
                    </div>

                    {(hasBtn1 || hasBtn2) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#626560]">
                        {hasBtn1 && (
                          <span>
                            Btn 1:{" "}
                            <strong className="text-[#1F201F]">
                              {banner.primaryButtonText}
                            </strong>{" "}
                            →{" "}
                            <span className="font-mono">
                              {banner.primaryButtonLink}
                            </span>
                          </span>
                        )}
                        {hasBtn2 && (
                          <span>
                            Btn 2:{" "}
                            <strong className="text-[#1F201F]">
                              {banner.secondaryButtonText}
                            </strong>{" "}
                            →{" "}
                            <span className="font-mono">
                              {banner.secondaryButtonLink}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={togglingId === banner._id}
                      onClick={() => handleQuickToggleActive(banner)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0] px-3 py-2 text-[11px] font-semibold text-[#1F201F] transition hover:border-[#72271D]"
                    >
                      {banner.isActive ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>Show</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(banner)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#B4AB99]/60 bg-white px-3 py-2 text-[11px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(banner)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#72271D]/30 bg-[#72271D]/8 p-2 text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                      title="Delete Banner"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Banner Modal */}
      <Modal
        isOpen={isModalOpen}
        isClose={closeModal}
        subtitle="Storefront Banner"
        title={editingBanner ? "Edit Banner" : "Add New Banner"}
        maxWidth="max-w-2xl"
      >
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="max-h-[80vh] space-y-4 overflow-y-auto pr-1"
        >
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-[#72271D]/40 bg-[#72271D]/10 px-3.5 py-2.5 text-xs font-semibold text-[#72271D]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Where to show */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                Where should this banner appear? *
              </label>
              <select
                value={form.placement}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    placement: e.target.value,
                    category:
                      e.target.value === "category" ? prev.category : "",
                  }))
                }
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
              >
                {PLACEMENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {form.placement === "category" && (
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                  Select Category / Subcategory *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
                >
                  <option value="">Choose Category...</option>
                  {categoryTree.map((main) => (
                    <optgroup key={main._id} label={main.name}>
                      <option value={main._id}>{main.name} (Main Page)</option>

                      {main.headings.map((h) => [
                        <option key={h._id} value={h._id}>
                          {"\u00A0\u00A0▸ "}
                          {main.name} › {h.name} (Section)
                        </option>,
                        ...h.realItems.map((sub) => (
                          <option key={sub._id} value={sub._id}>
                            {"\u00A0\u00A0\u00A0\u00A0• "}
                            {main.name} › {h.name} › {sub.name}
                          </option>
                        )),
                      ])}

                      {main.directLinks.map((sub) => (
                        <option key={sub._id} value={sub._id}>
                          {"\u00A0\u00A0• "}
                          {main.name} › {sub.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Optional Desktop Wide Image Upload Picker */}
          <div className="rounded-xl border border-[#B4AB99]/45 bg-[#FAF6F0]/60 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#1F201F]">
                  <Monitor className="h-3.5 w-3.5 text-[#72271D]" />
                  <span>Desktop Banner Image (Optional)</span>
                </p>
                <p className="text-[11px] text-[#626560]">
                  Leave empty to use solid Maison dark background (#1F201F) with
                  text &amp; buttons
                </p>
              </div>

              <div className="flex items-center gap-2">
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#72271D]/35 bg-white px-3 py-2 text-[11px] font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#72271D] px-3.5 py-2 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{previewUrl ? "Change Image" : "Add Image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {previewUrl ? (
              <div className="relative aspect-[16/6] w-full overflow-hidden rounded-xl border border-[#B4AB99]/50 bg-[#1F201F]">
                <img
                  src={previewUrl}
                  alt="Desktop banner preview"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <label className="flex aspect-[16/5] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#B4AB99]/60 bg-[#1F201F] text-center transition hover:border-[#FAF6F0]/70">
                <ImageIcon className="h-6 w-6 text-[#B4AB99]" />
                <span className="mt-1.5 text-xs font-semibold text-[#FAF6F0]">
                  Solid #1F201F Background Active (Click to upload optional photo)
                </span>
                <span className="text-[11px] text-[#B4AB99]">
                  PNG, JPG, WEBP · Recommended 1600×500 px
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Optional Mobile Portrait Image Upload Picker */}
          <div className="rounded-xl border border-[#B4AB99]/45 bg-[#FAF6F0]/60 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#1F201F]">
                  <Smartphone className="h-3.5 w-3.5 text-[#72271D]" />
                  <span>Mobile Banner Image (Optional)</span>
                </p>
                <p className="text-[11px] text-[#626560]">
                  Shown on phones (&lt;768px). If empty, storefront automatically
                  uses the Desktop banner.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {mobilePreviewUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveMobileImage}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#72271D]/35 bg-white px-3 py-2 text-[11px] font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1F201F] px-3.5 py-2 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#72271D]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {mobilePreviewUrl ? "Change Mobile" : "Add Mobile"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMobileImagePick}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {mobilePreviewUrl ? (
              <div className="flex justify-center rounded-xl border border-[#B4AB99]/40 bg-[#1F201F]/5 p-3">
                <div className="relative aspect-[3/4] h-52 overflow-hidden rounded-xl border border-[#B4AB99]/60 bg-[#1F201F] shadow-sm">
                  <img
                    src={mobilePreviewUrl}
                    alt="Mobile banner preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-[#B4AB99]/70 bg-white px-4 py-4 text-center transition hover:border-[#72271D]">
                <Smartphone className="h-5 w-5 shrink-0 text-[#72271D]" />
                <div className="text-left">
                  <p className="text-xs font-semibold text-[#1F201F]">
                    {previewUrl
                      ? "Auto-fallback to Desktop Banner on mobile (Click to upload portrait photo)"
                      : "Optional portrait photo for mobile screens"}
                  </p>
                  <p className="text-[11px] text-[#626560]">
                    PNG, JPG, WEBP · Recommended 900×1200 px (3:4 portrait)
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleMobileImagePick}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Badge & Title */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                Small Tag (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Festive Edit"
                value={form.badge}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, badge: e.target.value }))
                }
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                Banner Title *
              </label>
              <input
                type="text"
                placeholder="e.g. The Autumn Linen Collection"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Write a short description about this collection, fabric story, or seasonal offer..."
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
            />
          </div>

          {/* 2 Action Buttons */}
          <div className="space-y-3 rounded-xl border border-[#B4AB99]/40 bg-[#FAF6F0]/55 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#72271D]">
              Action Buttons (Optional — Add up to 2 Buttons)
            </p>

            {/* Button 1 */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#B4AB99]/35 bg-white p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                  Button 1 Label (Primary)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shop Collection"
                  value={form.primaryButtonText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      primaryButtonText: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3 py-2 text-xs text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                  Button 1 Destination
                </label>
                <select
                  value={form.primaryButtonLink}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      primaryButtonLink: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3 py-2 text-xs text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                >
                  <option value="">None (Button Hidden)</option>
                  {destinationGroups.map((group) => (
                    <optgroup key={`btn1-${group.label}`} label={group.label}>
                      {group.options.map((opt, idx) => (
                        <option
                          key={`btn1-${opt.value}-${idx}`}
                          value={opt.value}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            {/* Button 2 */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#B4AB99]/35 bg-white p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                  Button 2 Label (Secondary)
                </label>
                <input
                  type="text"
                  placeholder="e.g. View New Arrivals"
                  value={form.secondaryButtonText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      secondaryButtonText: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3 py-2 text-xs text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                  Button 2 Destination
                </label>
                <select
                  value={form.secondaryButtonLink}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      secondaryButtonLink: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3 py-2 text-xs text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                >
                  <option value="">None (Button Hidden)</option>
                  {destinationGroups.map((group) => (
                    <optgroup key={`btn2-${group.label}`} label={group.label}>
                      {group.options.map((opt, idx) => (
                        <option
                          key={`btn2-${opt.value}-${idx}`}
                          value={opt.value}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Active Visibility Toggle */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#B4AB99]/45 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1F201F]">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isActive: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-[#72271D]"
            />
            <span>Show this banner live on storefront</span>
          </label>

          {/* Actions */}
          <div className="flex justify-end gap-2.5 border-t border-[#B4AB99]/25 pt-4">
            <button
              type="button"
              onClick={closeModal}
              disabled={submitting}
              className="cursor-pointer rounded-xl border border-[#B4AB99]/60 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F201F] transition hover:bg-[#FAF6F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-xl bg-[#72271D] px-6 py-2.5 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16] disabled:opacity-60"
            >
              {submitting
                ? "Saving..."
                : editingBanner
                ? "Save Changes"
                : "Publish Banner"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        subtitle="Remove Banner"
        title="Delete Banner"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmText="Delete Banner"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default Banners;
