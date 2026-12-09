import { useEffect, useState } from "react";
import axios from "axios";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  FolderTree,
  Layers,
  Eye,
  EyeOff,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  RefreshCw,
  GripVertical,
} from "lucide-react";
import Loader from "../components/common/Loader";
import Modal from "../components/common/Modal";
import Toast from "../components/common/Toast";
import ConfirmModal from "../components/common/ConfirmModal";

const INITIAL_FORM = {
  categoryType: "main",
  name: "",
  slug: "",
  description: "",
  parentCategory: "",
  headingCategory: "",
  showInHeader: true,
  isActive: true,
  promoTitle: "",
  promoLink: "",
  promoExistingUrl: "",
  promoFile: null,
  promoPreview: "",
  removePromoImage: false,
};

const getRefId = (val) => {
  if (!val) return "";
  return typeof val === "object" ? String(val._id) : String(val);
};

const getCategoryType = (cat) => {
  if (
    cat?.categoryType &&
    ["main", "heading", "subcategory"].includes(cat.categoryType)
  ) {
    return cat.categoryType;
  }
  return getRefId(cat?.parentCategory) ? "subcategory" : "main";
};

const makeSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const buildSmartSlug = (nameValue, categoryType, parentSlug = "") => {
  const base = makeSlug(nameValue);
  if (!base) return "";
  if (categoryType === "subcategory" && parentSlug) {
    return base.startsWith(`${parentSlug}-`) ? base : `${parentSlug}-${base}`;
  }
  return base;
};

const compressBannerImage = (file, maxDimension = 1200, quality = 0.82) => {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/") || file.size <= 300 * 1024) {
      return resolve(file);
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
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

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  // Modal & Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Toast & Delete Confirm States
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Drag & Drop States
  const [dragState, setDragState] = useState(null); // { type: "heading" | "sub", parentId, headingId?, fromIndex, itemId }
  const [dragOverKey, setDragOverKey] = useState(null);

  const fetchCategories = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError("");
    try {
      const res = await axios.get("http://localhost:5000/api/categories", {
        withCredentials: true,
      });
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error("Fetch categories error:", err);
      setError(
        "Failed to load categories. Please check if the backend server is running."
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(true);
  }, []);

  // Sort by sortOrder first, then creation time (first added = top)
  const sortedCategories = [...categories].sort((a, b) => {
    const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
  });

  const mainCategories = sortedCategories.filter(
    (c) => getCategoryType(c) === "main"
  );
  const headingCategories = sortedCategories.filter(
    (c) => getCategoryType(c) === "heading"
  );
  const subCategories = sortedCategories.filter(
    (c) => getCategoryType(c) === "subcategory"
  );

  // Persist reordered list via sortOrder without scroll jump
  const persistReorderedSiblings = async (siblingList, fromIndex, toIndex) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= siblingList.length ||
      toIndex >= siblingList.length
    ) {
      return;
    }

    const reordered = [...siblingList];
    const [movedItem] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, movedItem);

    const updates = reordered.map((item, idx) => ({
      _id: item._id,
      sortOrder: idx,
    }));

    const orderMap = new Map(
      updates.map((u) => [String(u._id), u.sortOrder])
    );

    // Instant optimistic UI update
    setCategories((prev) =>
      prev.map((cat) =>
        orderMap.has(String(cat._id))
          ? { ...cat, sortOrder: orderMap.get(String(cat._id)) }
          : cat
      )
    );

    try {
      await Promise.all(
        updates.map((u) =>
          axios.put(
            `http://localhost:5000/api/categories/${u._id}`,
            { sortOrder: u.sortOrder },
            { withCredentials: true }
          )
        )
      );
    } catch (err) {
      console.error("Reorder categories error:", err);
      setToast({
        type: "error",
        title: "Order Not Saved",
        message: "Failed to save new order. Please try again.",
      });
      await fetchCategories(false);
    }
  };

  const resetDragState = () => {
    setDragState(null);
    setDragOverKey(null);
  };

  const activeParentObj = mainCategories.find(
    (m) => String(m._id) === String(form.parentCategory)
  );
  const activeHeadingObj = headingCategories.find(
    (h) => String(h._id) === String(form.headingCategory)
  );

  const availableHeadingsForParent = headingCategories.filter(
    (h) =>
      form.parentCategory &&
      getRefId(h.parentCategory) === String(form.parentCategory)
  );
  const isEditingUnassignedSub =
    Boolean(editingCategory) &&
    form.categoryType === "subcategory" &&
    !getRefId(editingCategory.headingCategory);

  const openAddMainModal = () => {
    setEditingCategory(null);
    setForm({ ...INITIAL_FORM, categoryType: "main" });
    setFormError("");
    setIsModalOpen(true);
  };

  const openAddHeadingModal = (mainCat) => {
    setEditingCategory(null);
    setForm({
      ...INITIAL_FORM,
      categoryType: "heading",
      parentCategory: String(mainCat._id),
      headingCategory: "",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openAddSubModal = (mainCat, headingCat) => {
    setEditingCategory(null);
    setForm({
      ...INITIAL_FORM,
      categoryType: "subcategory",
      parentCategory: String(mainCat._id),
      headingCategory: headingCat ? String(headingCat._id) : "",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    const resolvedType = getCategoryType(cat);
    setEditingCategory(cat);
    setForm({
      categoryType: resolvedType,
      name: cat.name || "",
      slug: cat.slug || "",
      description: cat.description || "",
      parentCategory: getRefId(cat.parentCategory),
      headingCategory: getRefId(cat.headingCategory),
      showInHeader: cat.showInHeader !== false,
      isActive: cat.isActive !== false,
      promoTitle: cat.promoBanner?.title || "",
      promoLink: cat.promoBanner?.link || "",
      promoExistingUrl: cat.promoBanner?.imageUrl || "",
      promoFile: null,
      promoPreview: "",
      removePromoImage: false,
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormError("");
  };

  const handleNameChange = (value) => {
    setForm((prev) => {
      if (editingCategory || prev.categoryType === "heading") {
        return { ...prev, name: value };
      }

      const nextSlug = buildSmartSlug(
        value,
        prev.categoryType,
        activeParentObj?.slug || ""
      );

      return { ...prev, name: value, slug: nextSlug };
    });
    setFormError("");
  };

  const handleSyncSlugFromName = () => {
    setForm((prev) => ({
      ...prev,
      slug: buildSmartSlug(
        prev.name,
        prev.categoryType,
        activeParentObj?.slug || ""
      ),
    }));
    setFormError("");
  };

  const handlePromoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      promoFile: file,
      promoPreview: previewUrl,
      removePromoImage: false,
    }));
    e.target.value = "";
  };

  const handleRemovePromoPhoto = () => {
    setForm((prev) => ({
      ...prev,
      promoFile: null,
      promoPreview: "",
      promoExistingUrl: "",
      removePromoImage: true,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleanName = form.name.trim();
    if (!cleanName) {
      setFormError(
        form.categoryType === "heading"
          ? "Heading Name is required."
          : "Name is required."
      );
      return;
    }

    let finalSlug = form.slug.trim().toLowerCase();
    if (form.categoryType === "heading") {
      const parentSlug = activeParentObj?.slug || "";
      const baseSlug = makeSlug(cleanName);
      finalSlug = parentSlug ? `${parentSlug}-${baseSlug}` : baseSlug;
    }

    if (!finalSlug) {
      setFormError("URL Slug is required.");
      return;
    }

    setFormError("");
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("categoryType", form.categoryType);
      formData.append("name", cleanName);
      formData.append("slug", finalSlug);
      formData.append(
        "description",
        form.categoryType === "heading" ? "" : form.description.trim()
      );
      formData.append(
        "parentCategory",
        form.categoryType === "main" ? "" : form.parentCategory
      );
      formData.append(
        "headingCategory",
        form.categoryType === "subcategory" ? form.headingCategory : ""
      );
      formData.append("showInHeader", form.showInHeader);
      formData.append("isActive", form.isActive);
      formData.append("promoTitle", form.promoTitle.trim());
      formData.append("promoLink", form.promoLink.trim());
      formData.append("removePromoImage", form.removePromoImage);

      if (form.categoryType === "main" && form.promoFile) {
        const optimizedFile = await compressBannerImage(form.promoFile);
        formData.append("promoImage", optimizedFile);
      }

      if (editingCategory) {
        await axios.put(
          `http://localhost:5000/api/categories/${editingCategory._id}`,
          formData,
          { withCredentials: true }
        );
        setToast({
          type: "success",
          title: "Updated Successfully",
          message: `"${cleanName}" has been updated.`,
        });
      } else {
        await axios.post("http://localhost:5000/api/categories", formData, {
          withCredentials: true,
        });
        setToast({
          type: "success",
          title:
            form.categoryType === "heading"
              ? "Heading Added"
              : form.categoryType === "subcategory"
              ? "Subcategory Added"
              : "Main Category Created",
          message: `"${cleanName}" is now live in your hierarchy.`,
        });
      }
      closeModal();
      await fetchCategories(false);
    } catch (err) {
      console.error("Save category error:", err);
      setFormError(
        err.response?.data?.message || "Failed to save category. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axios.delete(
        `http://localhost:5000/api/categories/${deleteTarget._id}`,
        { withCredentials: true }
      );
      setToast({
        type: "success",
        title: "Removed",
        message: `"${deleteTarget.name}" has been deleted.`,
      });
      setDeleteTarget(null);
      await fetchCategories(false);
    } catch (err) {
      console.error("Delete category error:", err);
      setToast({
        type: "error",
        title: "Delete Blocked",
        message: err.response?.data?.message || "Failed to delete category.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const query = searchTerm.trim().toLowerCase();

  const matchesSearch = (cat) => {
    if (!query) return true;
    return (
      cat.name.toLowerCase().includes(query) ||
      cat.slug.toLowerCase().includes(query) ||
      (cat.parentCategory?.name || "").toLowerCase().includes(query) ||
      (cat.headingCategory?.name || "").toLowerCase().includes(query)
    );
  };

  const visibleMainCategories = mainCategories.filter((main) => {
    if (typeFilter === "sub" || typeFilter === "heading") return false;
    if (!query) return true;
    const deptHeadings = headingCategories.filter(
      (h) => getRefId(h.parentCategory) === String(main._id)
    );
    const deptSubs = subCategories.filter(
      (s) => getRefId(s.parentCategory) === String(main._id)
    );
    return (
      matchesSearch(main) ||
      deptHeadings.some(matchesSearch) ||
      deptSubs.some(matchesSearch)
    );
  });

  const visibleHeadingsFlat = headingCategories.filter(matchesSearch);
  const visibleSubCategoriesFlat = subCategories.filter(matchesSearch);

  const activePromoPreview = form.promoPreview || form.promoExistingUrl || "";

  if (loading) {
    return <Loader text="Loading category hierarchy..." />;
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
            Categories, Headings &amp; Subcategories ({categories.length})
          </h2>
          <p className="mt-1 text-xs text-[#626560]">
            {mainCategories.length} Main Categories · {headingCategories.length}{" "}
            Headings · {subCategories.length} Subcategories — drag cards to
            reorder
          </p>
        </div>

        <button
          type="button"
          onClick={openAddMainModal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#72271D] px-5 py-3 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Category</span>
        </button>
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

      {/* Search & Filter Bar */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#B4AB99]/45 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#626560]" />
            <input
              type="text"
              placeholder="Search category, heading, or subcategory..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/60 py-2.5 pr-4 pl-10 text-xs text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#B4AB99]/50 bg-[#FAF6F0]/60 p-1">
            {[
              { id: "all", label: "Hierarchy View" },
              { id: "main", label: "Main Only" },
              { id: "heading", label: "Headings" },
              { id: "sub", label: "Subcategories" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                  typeFilter === tab.id
                    ? "bg-[#1F201F] text-[#FAF6F0]"
                    : "text-[#626560] hover:text-[#1F201F]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Content View */}
      {typeFilter === "heading" ? (
        visibleHeadingsFlat.length === 0 ? (
          <div className="rounded-2xl border border-[#B4AB99]/45 bg-white p-12 text-center">
            <p className="font-serif text-xl font-bold text-[#1F201F]">
              No headings created yet
            </p>
            <p className="mt-1 text-xs text-[#626560]">
              Click &quot;+ Add Heading&quot; inside any Main Category card
              (e.g. Apparel, Footwear, Jewelry).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleHeadingsFlat.map((heading) => {
              const linkedCount = subCategories.filter(
                (s) => getRefId(s.headingCategory) === String(heading._id)
              ).length;
              const parentMain = mainCategories.find(
                (m) => String(m._id) === getRefId(heading.parentCategory)
              );

              return (
                <div
                  key={heading._id}
                  className="flex flex-col justify-between rounded-2xl border border-[#B4AB99]/45 bg-white p-5"
                >
                  <div>
                    <span className="inline-block rounded-md bg-[#F3EDE4] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#72271D]">
                      {heading.parentCategory?.name || "Main"} · Heading
                    </span>
                    <h3 className="mt-2 font-serif text-xl font-bold text-[#1F201F]">
                      {heading.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#626560]">
                      {linkedCount}{" "}
                      {linkedCount === 1 ? "subcategory" : "subcategories"}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-[#B4AB99]/25 pt-3.5">
                    {parentMain && (
                      <button
                        type="button"
                        onClick={() => openAddSubModal(parentMain, heading)}
                        className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#1F201F] py-2 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#72271D]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Subcategory</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(heading)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0] px-3 py-2 text-xs font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                      title="Edit Heading"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(heading)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#72271D]/30 bg-[#72271D]/8 px-3 py-2 text-xs font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                      title="Delete Heading"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : typeFilter === "sub" ? (
        visibleSubCategoriesFlat.length === 0 ? (
          <div className="rounded-2xl border border-[#B4AB99]/45 bg-white p-12 text-center">
            <p className="font-serif text-xl font-bold text-[#1F201F]">
              No subcategories found
            </p>
            <p className="mt-1 text-xs text-[#626560]">
              Add subcategories inside any Heading column.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSubCategoriesFlat.map((sub) => (
              <div
                key={sub._id}
                className="flex flex-col justify-between rounded-2xl border border-[#B4AB99]/45 bg-white p-5"
              >
                <div>
                  <span className="inline-block rounded-md bg-[#F3EDE4] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#72271D]">
                    {sub.parentCategory?.name || "Main"}
                    {sub.headingCategory?.name
                      ? ` → ${sub.headingCategory.name}`
                      : " · No Heading"}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-[#1F201F]">
                    {sub.name}
                  </h3>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#626560]">
                    /{sub.slug}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[#B4AB99]/25 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(sub)}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0] py-2 text-xs font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(sub)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#72271D]/30 bg-[#72271D]/8 px-3 py-2 text-xs font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : visibleMainCategories.length === 0 ? (
        <div className="rounded-2xl border border-[#B4AB99]/45 bg-white p-12 text-center">
          <p className="font-serif text-xl font-bold text-[#1F201F]">
            No categories found
          </p>
          <p className="mt-1 text-xs text-[#626560]">
            Click &quot;Add Category&quot; to create your first department (e.g.
            Women, Men, Kids).
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleMainCategories.map((main) => {
            const deptHeadings = headingCategories.filter(
              (h) => getRefId(h.parentCategory) === String(main._id)
            );
            const deptSubs = subCategories.filter(
              (s) => getRefId(s.parentCategory) === String(main._id)
            );

            const unassignedSubs = deptSubs.filter(
              (s) =>
                !getRefId(s.headingCategory) ||
                !deptHeadings.some(
                  (h) => String(h._id) === getRefId(s.headingCategory)
                )
            );

            const canDragHeadings = !query && deptHeadings.length > 1;

            return (
              <div
                key={main._id}
                className="overflow-hidden rounded-2xl border border-[#B4AB99]/50 bg-white shadow-[0_4px_20px_rgba(31,32,31,0.03)]"
              >
                {/* Main Category Header Row */}
                <div className="flex flex-col justify-between gap-4 border-b border-[#B4AB99]/30 bg-[#FAF6F0]/75 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    {main.promoBanner?.imageUrl ? (
                      <img
                        src={main.promoBanner.imageUrl}
                        alt={main.name}
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#B4AB99]/50 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F201F] text-[#FAF6F0]">
                        <FolderTree className="h-5 w-5" />
                      </div>
                    )}

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-2xl font-bold text-[#1F201F]">
                          {main.name}
                        </h3>
                        <span className="rounded-md bg-[#F3EDE4] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#626560]">
                          /{main.slug}
                        </span>
                        {main.showInHeader ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <Eye className="h-3 w-3" />
                            In Header
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#B4AB99]/25 px-2.5 py-0.5 text-[10px] font-semibold text-[#626560]">
                            <EyeOff className="h-3 w-3" />
                            Hidden
                          </span>
                        )}
                        {!main.isActive && (
                          <span className="rounded-full bg-[#72271D]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#72271D]">
                            Inactive
                          </span>
                        )}
                      </div>
                      {main.description && (
                        <p className="mt-1 text-xs text-[#626560]">
                          {main.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Main Category Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAddHeadingModal(main)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#72271D] px-3.5 py-2 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Heading</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(main)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2 text-[11px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(main)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#72271D]/30 bg-[#72271D]/8 p-2 text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                      title="Delete Category"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Headings & Their Subcategories Area */}
                {typeFilter === "all" && (
                  <div className="p-5">
                    {deptHeadings.length === 0 &&
                    unassignedSubs.length === 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#B4AB99]/60 bg-[#FAF6F0]/40 px-4 py-3 text-xs text-[#626560]">
                        <span>
                          No headings under{" "}
                          <strong className="text-[#1F201F]">
                            {main.name}
                          </strong>{" "}
                          yet (e.g. Apparel, Footwear, Jewelry).
                        </span>
                        <button
                          type="button"
                          onClick={() => openAddHeadingModal(main)}
                          className="cursor-pointer font-semibold text-[#72271D] hover:underline"
                        >
                          + Add First Heading
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {/* Draggable Heading Columns */}
                        {deptHeadings.map((heading, headingIdx) => {
                          const allHeadingItems = deptSubs.filter(
                            (s) =>
                              getRefId(s.headingCategory) ===
                              String(heading._id)
                          );
                          const headingItems = query
                            ? allHeadingItems.filter(matchesSearch)
                            : allHeadingItems;

                          const canDragSubs =
                            !query && allHeadingItems.length > 1;
                          const isDraggingThisHeading =
                            dragState?.type === "heading" &&
                            dragState.itemId === String(heading._id);
                          const isDropTargetHeading =
                            dragOverKey === `heading-${heading._id}`;

                          return (
                            <div
                              key={heading._id}
                              draggable={canDragHeadings}
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDragState({
                                  type: "heading",
                                  parentId: String(main._id),
                                  fromIndex: headingIdx,
                                  itemId: String(heading._id),
                                });
                                e.dataTransfer.effectAllowed = "move";
                              }}
                              onDragOver={(e) => {
                                if (
                                  dragState?.type === "heading" &&
                                  dragState.parentId === String(main._id) &&
                                  dragState.fromIndex !== headingIdx
                                ) {
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = "move";
                                  setDragOverKey(`heading-${heading._id}`);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverKey === `heading-${heading._id}`) {
                                  setDragOverKey(null);
                                }
                              }}
                              onDrop={(e) => {
                                if (
                                  dragState?.type === "heading" &&
                                  dragState.parentId === String(main._id)
                                ) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const fromIdx = dragState.fromIndex;
                                  resetDragState();
                                  persistReorderedSiblings(
                                    deptHeadings,
                                    fromIdx,
                                    headingIdx
                                  );
                                }
                              }}
                              onDragEnd={resetDragState}
                              className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all duration-150 ${
                                isDraggingThisHeading
                                  ? "border-[#72271D]/50 bg-[#FAF6F0]/30 opacity-45"
                                  : isDropTargetHeading
                                  ? "border-2 border-[#72271D] bg-[#F3EDE4]/70 shadow-sm"
                                  : "border-[#B4AB99]/40 bg-[#FAF6F0]/55"
                              }`}
                            >
                              <div>
                                {/* Heading Header with Drag Handle */}
                                <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#B4AB99]/25 pb-2.5">
                                  <div className="flex min-w-0 items-center gap-2">
                                    {canDragHeadings && (
                                      <span
                                        title="Drag to reorder heading"
                                        className="cursor-grab rounded p-0.5 text-[#626560]/75 transition hover:bg-[#F3EDE4] hover:text-[#1F201F] active:cursor-grabbing"
                                      >
                                        <GripVertical className="h-4 w-4" />
                                      </span>
                                    )}
                                    <div className="min-w-0">
                                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#72271D]">
                                        <Layers className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">
                                          {heading.name}
                                        </span>
                                      </span>
                                      <p className="mt-0.5 text-[10px] text-[#626560]">
                                        {allHeadingItems.length}{" "}
                                        {allHeadingItems.length === 1
                                          ? "Subcategory"
                                          : "Subcategories"}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(heading)}
                                      className="cursor-pointer rounded-md p-1.5 text-[#626560] transition hover:bg-[#F3EDE4] hover:text-[#1F201F]"
                                      title="Edit Heading"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(heading)}
                                      className="cursor-pointer rounded-md p-1.5 text-[#72271D] transition hover:bg-[#72271D]/10"
                                      title="Delete Heading"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Draggable Subcategories List under this Heading */}
                                {headingItems.length === 0 ? (
                                  <p className="py-2 text-[11px] text-[#626560]">
                                    No subcategories added under {heading.name}{" "}
                                    yet.
                                  </p>
                                ) : (
                                  <div className="space-y-1.5">
                                    {headingItems.map((sub, subIdx) => {
                                      const isDraggingThisSub =
                                        dragState?.type === "sub" &&
                                        dragState.itemId === String(sub._id);
                                      const isDropTargetSub =
                                        dragOverKey === `sub-${sub._id}`;

                                      return (
                                        <div
                                          key={sub._id}
                                          draggable={canDragSubs}
                                          onDragStart={(e) => {
                                            e.stopPropagation();
                                            setDragState({
                                              type: "sub",
                                              parentId: String(main._id),
                                              headingId: String(heading._id),
                                              fromIndex: subIdx,
                                              itemId: String(sub._id),
                                            });
                                            e.dataTransfer.effectAllowed = "move";
                                          }}
                                          onDragOver={(e) => {
                                            if (
                                              dragState?.type === "sub" &&
                                              dragState.headingId ===
                                                String(heading._id) &&
                                              dragState.fromIndex !== subIdx
                                            ) {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              e.dataTransfer.dropEffect =
                                                "move";
                                              setDragOverKey(`sub-${sub._id}`);
                                            }
                                          }}
                                          onDragLeave={() => {
                                            if (
                                              dragOverKey === `sub-${sub._id}`
                                            ) {
                                              setDragOverKey(null);
                                            }
                                          }}
                                          onDrop={(e) => {
                                            if (
                                              dragState?.type === "sub" &&
                                              dragState.headingId ===
                                                String(heading._id)
                                            ) {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              const fromIdx =
                                                dragState.fromIndex;
                                              resetDragState();
                                              persistReorderedSiblings(
                                                allHeadingItems,
                                                fromIdx,
                                                subIdx
                                              );
                                            }
                                          }}
                                          onDragEnd={(e) => {
                                            e.stopPropagation();
                                            resetDragState();
                                          }}
                                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-all duration-150 ${
                                            isDraggingThisSub
                                              ? "border-[#72271D]/45 bg-[#FAF6F0] opacity-40"
                                              : isDropTargetSub
                                              ? "border-2 border-[#72271D] bg-[#F3EDE4]/70"
                                              : "border-[#B4AB99]/30 bg-white"
                                          } ${
                                            canDragSubs
                                              ? "cursor-grab active:cursor-grabbing"
                                              : ""
                                          }`}
                                        >
                                          <div className="flex min-w-0 items-center gap-2">
                                            {canDragSubs && (
                                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#626560]/65" />
                                            )}
                                            <div className="min-w-0">
                                              <p className="truncate text-xs font-bold text-[#1F201F]">
                                                {sub.name}
                                              </p>
                                              <p className="truncate font-mono text-[10px] text-[#626560]">
                                                /{sub.slug}
                                              </p>
                                            </div>
                                          </div>

                                          <div className="flex shrink-0 items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => openEditModal(sub)}
                                              className="cursor-pointer rounded-md p-1.5 text-[#626560] transition hover:bg-[#F3EDE4] hover:text-[#1F201F]"
                                              title="Edit Subcategory"
                                            >
                                              <Pencil className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setDeleteTarget(sub)
                                              }
                                              className="cursor-pointer rounded-md p-1.5 text-[#72271D] transition hover:bg-[#72271D]/10"
                                              title="Delete Subcategory"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Add Subcategory Button inside Heading Card */}
                              <button
                                type="button"
                                onClick={() => openAddSubModal(main, heading)}
                                className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#72271D]/45 bg-white px-3 py-2 text-[11px] font-semibold text-[#72271D] transition hover:border-[#72271D] hover:bg-[#72271D] hover:text-[#FAF6F0]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Add Subcategory</span>
                              </button>
                            </div>
                          );
                        })}

                        {/* Legacy Unassigned Subcategories */}
                        {unassignedSubs.length > 0 && (
                          <div className="rounded-xl border border-dashed border-[#B4AB99]/70 bg-[#FAF6F0]/35 p-3.5">
                            <div className="mb-2.5 flex items-center justify-between border-b border-[#B4AB99]/25 pb-2">
                              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#626560]">
                                Unassigned Subcategories
                              </span>
                              <span className="text-[10px] font-semibold text-[#626560]">
                                {unassignedSubs.length}
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {unassignedSubs.map((sub) => (
                                <div
                                  key={sub._id}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[#B4AB99]/30 bg-white px-3 py-2"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-[#1F201F]">
                                      {sub.name}
                                    </p>
                                    <p className="truncate text-[10px] text-[#626560]">
                                      Edit to assign under a Heading
                                    </p>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(sub)}
                                      className="cursor-pointer rounded-md p-1.5 text-[#626560] transition hover:bg-[#F3EDE4] hover:text-[#1F201F]"
                                      title="Edit"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteTarget(sub)}
                                      className="cursor-pointer rounded-md p-1.5 text-[#72271D] transition hover:bg-[#72271D]/10"
                                      title="Delete"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Clean Context-Aware Modal */}
      <Modal
        isOpen={isModalOpen}
        isClose={closeModal}
        subtitle={
          form.categoryType === "heading"
            ? `${activeParentObj?.name || "Category"} · Mega Menu Heading`
            : form.categoryType === "subcategory"
            ? [activeParentObj?.name, activeHeadingObj?.name]
                .filter(Boolean)
                .join(" → ") || "Subcategory"
            : "Main Category"
        }
        title={
          editingCategory
            ? `Edit ${editingCategory.name}`
            : form.categoryType === "heading"
            ? "Add Heading"
            : form.categoryType === "subcategory"
            ? "Add Subcategory"
            : "Add Main Category"
        }
        maxWidth={form.categoryType === "heading" ? "max-w-md" : "max-w-2xl"}
      >
        <form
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

          {/* ================= HEADING FORM (ONLY HEADING NAME) ================= */}
          {form.categoryType === "heading" && (
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                Heading Name *
              </label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. Apparel, Footwear, Jewelry, Featured"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
              />
            </div>
          )}

          {/* ================= MAIN CATEGORY & SUBCATEGORY FORM ================= */}
          {form.categoryType !== "heading" && (
            <>
              {isEditingUnassignedSub &&
                availableHeadingsForParent.length > 0 && (
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                      Assign Under Heading
                    </label>
                    <select
                      value={form.headingCategory}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          headingCategory: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
                    >
                      <option value="">Keep Unassigned</option>
                      {availableHeadingsForParent.map((h) => (
                        <option key={h._id} value={h._id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              {/* Name & Smart Parent-Prefixed URL Slug (with Edit-Mode Sync button) */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                    {form.categoryType === "subcategory"
                      ? "Subcategory Name *"
                      : "Category Name *"}
                  </label>
                  <input
                    type="text"
                    autoFocus
                    placeholder={
                      form.categoryType === "subcategory"
                        ? "e.g. Sweaters, Tops & Blouses"
                        : "e.g. Women"
                    }
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                      URL Slug *
                    </label>
                    {editingCategory && (
                      <button
                        type="button"
                        onClick={handleSyncSlugFromName}
                        title="Regenerate slug from current name"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#F3EDE4] px-2 py-0.5 text-[10px] font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                      >
                        <RefreshCw className="h-2.5 w-2.5" />
                        <span>Sync from Name</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder={
                      form.categoryType === "subcategory" &&
                      activeParentObj?.slug
                        ? `${activeParentObj.slug}-sweaters`
                        : "auto-generated-from-name"
                    }
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                  />
                  <p className="mt-1 text-[10px] text-[#626560]">
                    {editingCategory
                      ? "Existing URL safe rakhta hai — change karne ke liye 'Sync from Name' dabayein"
                      : form.categoryType === "subcategory" &&
                        activeParentObj?.slug
                      ? `Auto-prefixed with "${activeParentObj.slug}-" to avoid duplicate slugs`
                      : "Auto-fills as you type Name (duplicates auto-get -2, -3)"}
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Short note about this category..."
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
                />
              </div>

              {/* Main Category Only: Header Visibility + Optional Mega Menu Promo Banner */}
              {form.categoryType === "main" && (
                <>
                  <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[#B4AB99]/50 bg-[#FAF6F0]/70 px-3.5 py-2.5 text-xs font-semibold text-[#1F201F]">
                    <input
                      type="checkbox"
                      checked={form.showInHeader}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          showInHeader: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[#72271D]"
                    />
                    <span>Show in Storefront Header Bar</span>
                  </label>

                  {/* Optional Promo Card for Mega Menu */}
                  <div className="space-y-3 rounded-xl border border-[#B4AB99]/40 bg-[#FAF6F0]/60 p-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#72271D]">
                        Optional Mega Menu Promo Banner
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#626560]">
                        Photo upload karenge toh hi mega menu ke right side mein
                        dikhegi; warna nahi dikhegi
                      </p>
                    </div>

                    {/* Folder Image Upload Picker */}
                    <div className="flex flex-col items-start gap-3 rounded-xl border border-[#B4AB99]/45 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-18 w-16 shrink-0 overflow-hidden rounded-lg border border-[#B4AB99]/50 bg-[#F3EDE4]">
                          {activePromoPreview ? (
                            <img
                              src={activePromoPreview}
                              alt="Promo banner preview"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#626560]">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-bold text-[#1F201F]">
                            Banner Photo
                          </p>
                          <p className="text-[11px] text-[#626560]">
                            {activePromoPreview
                              ? "Photo selected — auto-compressed on save"
                              : "Select an editorial photo from your computer"}
                          </p>
                        </div>
                      </div>

                      <div className="flex w-full gap-2 sm:w-auto">
                        <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#72271D] px-3.5 py-2 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16] sm:flex-none">
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {activePromoPreview
                              ? "Change Photo"
                              : "Choose Image"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handlePromoFileChange}
                            className="hidden"
                          />
                        </label>

                        {activePromoPreview && (
                          <button
                            type="button"
                            onClick={handleRemovePromoPhoto}
                            className="cursor-pointer rounded-lg border border-[#72271D]/40 bg-white px-3 py-2 text-[11px] font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Banner Title & Target Link */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                          Banner Title
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Winter Linen Edit"
                          value={form.promoTitle}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              promoTitle: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3 py-2 text-xs text-[#1F201F] outline-none focus:border-[#72271D]"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                          Target Link (On Click)
                        </label>
                        <input
                          type="text"
                          placeholder={`/shop?category=${form.slug || "women"}`}
                          value={form.promoLink}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              promoLink: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3 py-2 text-xs text-[#1F201F] outline-none focus:border-[#72271D]"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {editingCategory && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1F201F]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-[#72271D]"
              />
              <span>Active on Storefront</span>
            </label>
          )}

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
                : editingCategory
                ? "Save Changes"
                : form.categoryType === "heading"
                ? "Add Heading"
                : form.categoryType === "subcategory"
                ? "Add Subcategory"
                : "Create Category"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        subtitle="Remove Item"
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default Categories;