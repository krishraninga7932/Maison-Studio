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
} from "lucide-react";
import Loader from "../components/common/Loader";
import Modal from "../components/common/Modal";
import Toast from "../components/common/Toast";
import ConfirmModal from "../components/common/ConfirmModal";

const MENU_GROUP_PRESETS = [
  "Apparel",
  "Bags & Accessories",
  "Footwear",
  "Jewelry",
  "Essentials",
];

const INITIAL_FORM = {
  name: "",
  slug: "",
  description: "",
  parentCategory: "",
  menuGroup: "Apparel",
  showInHeader: true,
  isActive: true,
  promoTitle: "",
  promoLink: "",
  promoExistingUrl: "",
  promoFile: null,
  promoPreview: "",
  removePromoImage: false,
};

const makeSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");

// Compress promo banner photo in browser before uploading to Cloudinary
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
  const [typeFilter, setTypeFilter] = useState("all"); // all | main | sub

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

  const fetchCategories = async () => {
    setLoading(true);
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
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Automatically sorted A–Z
  const sortedCategories = [...categories].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "")
  );

  const mainCategories = sortedCategories.filter((c) => !c.parentCategory);
  const subCategories = sortedCategories.filter((c) =>
    Boolean(c.parentCategory)
  );

  const openAddMainModal = () => {
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormError("");
    setIsModalOpen(true);
  };

  const openAddSubModal = (parentCat) => {
    setEditingCategory(null);
    setForm({
      ...INITIAL_FORM,
      parentCategory: parentCat._id,
      menuGroup: "Apparel",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setForm({
      name: cat.name || "",
      slug: cat.slug || "",
      description: cat.description || "",
      parentCategory: cat.parentCategory?._id || cat.parentCategory || "",
      menuGroup: cat.menuGroup || "Apparel",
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
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: editingCategory ? prev.slug : makeSlug(value),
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

    if (!form.name.trim()) {
      setFormError("Category Name is required.");
      return;
    }
    if (!form.slug.trim()) {
      setFormError("URL Slug is required.");
      return;
    }

    setFormError("");
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", form.name.trim());
      formData.append("slug", form.slug.trim().toLowerCase());
      formData.append("description", form.description.trim());
      formData.append("parentCategory", form.parentCategory || "");
      formData.append(
        "menuGroup",
        form.parentCategory ? form.menuGroup.trim() || "Apparel" : "Apparel"
      );
      formData.append("showInHeader", form.showInHeader);
      formData.append("isActive", form.isActive);
      formData.append("promoTitle", form.promoTitle.trim());
      formData.append("promoLink", form.promoLink.trim());
      formData.append("removePromoImage", form.removePromoImage);

      if (form.promoFile) {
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
          title: "Category Updated",
          message: `"${form.name.trim()}" has been updated successfully.`,
        });
      } else {
        await axios.post("http://localhost:5000/api/categories", formData, {
          withCredentials: true,
        });
        setToast({
          type: "success",
          title: form.parentCategory ? "Subcategory Added" : "Category Created",
          message: `"${form.name.trim()}" is now live in your catalog hierarchy.`,
        });
      }
      closeModal();
      fetchCategories();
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
        title: "Category Removed",
        message: `"${deleteTarget.name}" has been deleted.`,
      });
      setDeleteTarget(null);
      fetchCategories();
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

  // Search & Type filtering
  const query = searchTerm.trim().toLowerCase();

  const matchesSearch = (cat) => {
    if (!query) return true;
    return (
      cat.name.toLowerCase().includes(query) ||
      cat.slug.toLowerCase().includes(query) ||
      (cat.menuGroup || "").toLowerCase().includes(query)
    );
  };

  const visibleMainCategories = mainCategories.filter((main) => {
    if (typeFilter === "sub") return false;
    if (!query) return true;
    const children = subCategories.filter(
      (s) =>
        String(s.parentCategory?._id || s.parentCategory) === String(main._id)
    );
    return matchesSearch(main) || children.some(matchesSearch);
  });

  const visibleSubCategoriesFlat = subCategories.filter(matchesSearch);

  const editingHasChildren = editingCategory
    ? subCategories.some(
        (s) =>
          String(s.parentCategory?._id || s.parentCategory) ===
          String(editingCategory._id)
      )
    : false;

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
            Categories &amp; Subcategories ({categories.length})
          </h2>
          <p className="mt-1 text-xs text-[#626560]">
            {mainCategories.length} Main Departments · {subCategories.length}{" "}
            Subcategories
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
              placeholder="Search categories or menu group..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/60 py-2.5 pr-4 pl-10 text-xs text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[#B4AB99]/50 bg-[#FAF6F0]/60 p-1">
            {[
              { id: "all", label: "Hierarchy View" },
              { id: "main", label: "Main Only" },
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
      {typeFilter === "sub" ? (
        visibleSubCategoriesFlat.length === 0 ? (
          <div className="rounded-2xl border border-[#B4AB99]/45 bg-white p-12 text-center">
            <p className="font-serif text-xl font-bold text-[#1F201F]">
              No subcategories found
            </p>
            <p className="mt-1 text-xs text-[#626560]">
              Add subcategories under any Main Category like Women or Men.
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
                    {sub.parentCategory?.name || "Main"} →{" "}
                    {sub.menuGroup || "Apparel"}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-[#1F201F]">
                    {sub.name}
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-[#626560]">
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
            const allChildren = subCategories.filter(
              (s) =>
                String(s.parentCategory?._id || s.parentCategory) ===
                String(main._id)
            );
            const displayedChildren = query
              ? allChildren.filter(matchesSearch)
              : allChildren;

            const groupedByColumn = displayedChildren.reduce((acc, sub) => {
              const col = sub.menuGroup || "Apparel";
              if (!acc[col]) acc[col] = [];
              acc[col].push(sub);
              return acc;
            }, {});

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
                            Hidden from Header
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
                      onClick={() => openAddSubModal(main)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1F201F] px-3.5 py-2 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#72271D]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Subcategory</span>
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

                {/* Subcategories Area */}
                {typeFilter === "all" && (
                  <div className="p-5">
                    {Object.keys(groupedByColumn).length === 0 ? (
                      <div className="flex items-center justify-between rounded-xl border border-dashed border-[#B4AB99]/60 bg-[#FAF6F0]/40 px-4 py-3 text-xs text-[#626560]">
                        <span>
                          No subcategories under{" "}
                          <strong className="text-[#1F201F]">
                            {main.name}
                          </strong>{" "}
                          yet (e.g. Sweaters, Sweatpants, Kurtis).
                        </span>
                        <button
                          type="button"
                          onClick={() => openAddSubModal(main)}
                          className="cursor-pointer font-semibold text-[#72271D] hover:underline"
                        >
                          + Add First
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {Object.entries(groupedByColumn).map(
                          ([groupName, items]) => (
                            <div
                              key={groupName}
                              className="rounded-xl border border-[#B4AB99]/35 bg-[#FAF6F0]/45 p-3.5"
                            >
                              <div className="mb-2.5 flex items-center justify-between border-b border-[#B4AB99]/25 pb-2">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#72271D]">
                                  <Layers className="h-3 w-3" />
                                  {groupName}
                                </span>
                                <span className="text-[10px] font-semibold text-[#626560]">
                                  {items.length}
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                {items.map((sub) => (
                                  <div
                                    key={sub._id}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-[#B4AB99]/30 bg-white px-3 py-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate text-xs font-bold text-[#1F201F]">
                                        {sub.name}
                                      </p>
                                      <p className="truncate font-mono text-[10px] text-[#626560]">
                                        /{sub.slug}
                                      </p>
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
                                        onClick={() => setDeleteTarget(sub)}
                                        className="cursor-pointer rounded-md p-1.5 text-[#72271D] transition hover:bg-[#72271D]/10"
                                        title="Delete Subcategory"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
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

      {/* Add / Edit Category Modal */}
      <Modal
        isOpen={isModalOpen}
        isClose={closeModal}
        subtitle={
          form.parentCategory ? "Subcategory Settings" : "Main Department"
        }
        title={
          editingCategory
            ? `Edit ${editingCategory.name}`
            : form.parentCategory
            ? "Add New Subcategory"
            : "Add New Category"
        }
        maxWidth="max-w-2xl"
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

          {/* Parent Selector */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Category Level (Parent)
            </label>
            <select
              value={form.parentCategory}
              disabled={editingHasChildren}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, parentCategory: e.target.value }))
              }
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D] disabled:bg-[#F3EDE4]/70"
            >
              <option value="">
                None — Main Header Category (e.g. Women, Men)
              </option>
              {mainCategories
                .filter((m) => m._id !== editingCategory?._id)
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    Subcategory under: {m.name}
                  </option>
                ))}
            </select>
            {editingHasChildren && (
              <p className="mt-1 text-[11px] text-[#626560]">
                Cannot move under another parent while it has subcategories.
              </p>
            )}
          </div>

          {/* Name & Auto-generated URL Slug */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                Name *
              </label>
              <input
                type="text"
                placeholder={
                  form.parentCategory
                    ? "e.g. Sweatshirts & Sweatpants"
                    : "e.g. Women"
                }
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                URL Slug *
              </label>
              <input
                type="text"
                placeholder="auto-generated-from-name"
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value }))
                }
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
              />
              <p className="mt-1 text-[10px] text-[#626560]">
                Auto-fills as you type Name (used for storefront URL)
              </p>
            </div>
          </div>

          {/* Subcategory Menu Group */}
          {form.parentCategory && (
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                Mega Menu Column Group *
              </label>
              <input
                type="text"
                placeholder="Type any custom column name (e.g. Apparel, Ethnic Wear)"
                value={form.menuGroup}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, menuGroup: e.target.value }))
                }
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
              />
              <p className="mt-1 text-[10px] text-[#626560]">
                Type any heading or pick a suggestion — subcategories with the
                same group appear under one column
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {MENU_GROUP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, menuGroup: preset }))
                    }
                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                      form.menuGroup === preset
                        ? "bg-[#1F201F] text-[#FAF6F0]"
                        : "bg-[#F3EDE4] text-[#626560] hover:text-[#1F201F]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Description (Placed ABOVE Header/Promo Banner Settings) */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Short note about this category..."
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2 text-sm text-[#1F201F] outline-none focus:border-[#72271D]"
            />
          </div>

          {/* Main Category Only: Header Visibility + Optional Mega Menu Promo Banner */}
          {!form.parentCategory && (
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
                    Featured image card shown on the right side when hovering
                    this category in the header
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
                        {activePromoPreview ? "Change Photo" : "Choose Image"}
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
                : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        subtitle="Remove Category"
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