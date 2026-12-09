import { useEffect, useState } from "react";
import { Upload, X } from "lucide-react";

const CategoryForm = ({
  categories,
  initialData,
  onSubmit,
  onCancel,
  submitting,
  error,
}) => {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [parentCategory, setParentCategory] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Image file & preview states
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || "");
      setSlug(initialData.slug || "");
      setDescription(initialData.description || "");
      setParentCategory(initialData.parentCategory || "");
      setIsActive(initialData.isActive !== false);
      setImageFile(null);
      setImagePreview(initialData.image || "");
      setRemoveImage(false);
    } else {
      setName("");
      setSlug("");
      setDescription("");
      setParentCategory("");
      setIsActive(true);
      setImageFile(null);
      setImagePreview("");
      setRemoveImage(false);
    }
  }, [initialData]);

  const makeSlug = (text) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
  };

  const handleNameChange = (e) => {
    const typedName = e.target.value;
    setName(typedName);
    if (!initialData) {
      setSlug(makeSlug(typedName));
    }
  };

  // File select hone par file save karna aur temporary preview URL banana
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setRemoveImage(false);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
    if (initialData?.image) {
      setRemoveImage(true);
    }
  };

  // FormData mein text + file dono pack karke parent ko bhejna
  const handleFormSubmit = (e) => {
    e.preventDefault();

    const defaultSortOrder = initialData
      ? initialData.sortOrder ?? 0
      : categories.length;

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("slug", slug.trim());
    formData.append("description", description.trim());
    formData.append("parentCategory", parentCategory || "");
    formData.append("sortOrder", defaultSortOrder);
    formData.append("isActive", isActive);
    formData.append("removeImage", removeImage);

    if (imageFile) {
      formData.append("image", imageFile);
    }

    onSubmit(formData);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#72271D]/30 bg-[#72271D]/10 px-4 py-3 text-xs font-semibold text-[#72271D]">
          {error}
        </div>
      )}

      {/* Row 1: Category Name & Slug */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
            Category Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Men's Shirts"
            value={name}
            onChange={handleNameChange}
            className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
            URL Slug *
          </label>
          <input
            type="text"
            required
            placeholder="mens-shirts"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
          />
        </div>
      </div>

      {/* Row 2: Parent Category */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
          Parent Category
        </label>
        <select
          value={parentCategory}
          onChange={(e) => setParentCategory(e.target.value)}
          className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
        >
          <option value="">None (Main Category)</option>
          {categories
            .filter((cat) => cat._id !== initialData?._id)
            .map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
        </select>
      </div>

      {/* Row 3: Cover Image File Upload */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
          Cover Image (Optional)
        </label>

        {imagePreview ? (
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Category preview"
              className="h-24 w-24 rounded-xl border border-[#B4AB99]/50 object-cover"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute -top-2 -right-2 cursor-pointer rounded-full bg-[#72271D] p-1 text-[#FAF6F0] shadow-sm transition hover:bg-[#5A1E16]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#B4AB99] bg-[#FAF6F0]/60 px-4 py-5 text-center transition hover:border-[#72271D] hover:bg-[#F3EDE4]/60">
            <Upload className="h-5 w-5 text-[#72271D]" />
            <span className="mt-1.5 text-xs font-semibold text-[#1F201F]">
              Click to upload category image
            </span>
            <span className="mt-0.5 text-[11px] text-[#626560]">
              PNG, JPG or WEBP
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Row 4: Description */}
      <div>
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
          Description (Optional)
        </label>
        <textarea
          rows={2}
          placeholder="Short summary for this collection..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D] focus:bg-white"
        />
      </div>

      {initialData && (
        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-semibold text-[#1F201F]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-[#B4AB99] accent-[#72271D]"
          />
          <span>Active (Visible on storefront)</span>
        </label>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 border-t border-[#B4AB99]/25 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-[#B4AB99]/60 bg-white px-4 py-2.5 text-xs font-semibold text-[#1F201F] transition hover:bg-[#FAF6F0]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="cursor-pointer rounded-xl bg-[#72271D] px-5 py-2.5 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16] disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : initialData
            ? "Save Changes"
            : "Create Category"}
        </button> 
      </div>
    </form>
  );
};

export default CategoryForm;