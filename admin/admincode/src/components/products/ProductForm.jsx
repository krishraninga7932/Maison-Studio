import { useEffect, useMemo, useRef, useState } from "react";
import {
  Upload,
  X,
  Plus,
  Trash2,
  Image as ImageIcon,
  Eye,
  AlertCircle,
  Check,
  Copy,
  Sparkles,
  Star,
  Flame,
  RefreshCw,
} from "lucide-react";

const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const getRefId = (val) => {
  if (!val) return "";
  return typeof val === "object" ? String(val._id) : String(val);
};

const isShopAllLabel = (name = "") => /^shop\s*all\b/i.test(name.trim());

const compareSizes = (a = "", b = "") => {
  const cleanA = String(a).trim();
  const cleanB = String(b).trim();
  const upperA = cleanA.toUpperCase();
  const upperB = cleanB.toUpperCase();

  // 1. Standard apparel sizes (XS -> XXL)
  const idxA = STANDARD_SIZES.indexOf(upperA);
  const idxB = STANDARD_SIZES.indexOf(upperB);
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

const createEmptySizeItem = (size = "M") => ({
  size,
  price: "",
  discountPrice: "",
  stock: 10,
});

const createEmptyColorGroup = (defaultSizes = [createEmptySizeItem("M")]) => ({
  color: "",
  colorCode: "#1F201F",
  existingImages: [],
  newFiles: [],
  newPreviews: [],
  sizes: defaultSizes.map((s) => ({ ...s })),
  customSizeInput: "",
});

const getSafePickerHex = (hex) => {
  if (!hex) return "#1F201F";
  const cleaned = hex.startsWith("#") ? hex : `#${hex}`;
  return /^#[0-9A-Fa-f]{6}$/.test(cleaned) ? cleaned : "#1F201F";
};

const sortSizesList = (sizesArr) => {
  return [...sizesArr].sort((a, b) => compareSizes(a.size, b.size));
};

const groupFlatVariantsByColor = (
  flatVariants = [],
  fallbackImages = [],
  legacyPrice = "",
  legacyDiscountPrice = ""
) => {
  if (!flatVariants || flatVariants.length === 0) {
    const empty = createEmptyColorGroup([
      {
        size: "M",
        price: legacyPrice ?? "",
        discountPrice: legacyDiscountPrice ?? "",
        stock: 10,
      },
    ]);
    if (fallbackImages.length > 0) {
      empty.existingImages = fallbackImages.map((img) => ({
        url: img.url,
        publicId: img.publicId || "",
      }));
    }
    return [empty];
  }

  const groupMap = new Map();

  for (const v of flatVariants) {
    const colorName = (v.color || "").trim();
    const key = colorName.toLowerCase() || "__unnamed__";

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        color: colorName,
        colorCode: v.colorCode || "#1F201F",
        existingImages: [],
        newFiles: [],
        newPreviews: [],
        sizes: [],
        customSizeInput: "",
      });
    }

    const group = groupMap.get(key);

    const incomingImgs =
      Array.isArray(v.images) && v.images.length > 0
        ? v.images
        : v.image?.url
        ? [v.image]
        : [];

    for (const imgObj of incomingImgs) {
      if (
        imgObj?.url &&
        !group.existingImages.some((existing) => existing.url === imgObj.url)
      ) {
        group.existingImages.push({
          url: imgObj.url,
          publicId: imgObj.publicId || "",
        });
      }
    }

    const sizeLabel = (v.size || "").trim();
    const alreadyExists = group.sizes.some(
      (s) => s.size.toLowerCase() === sizeLabel.toLowerCase()
    );

    if (sizeLabel && !alreadyExists) {
      group.sizes.push({
        size: sizeLabel,
        price: v.price ?? legacyPrice ?? "",
        discountPrice:
          v.discountPrice !== null && v.discountPrice !== undefined
            ? v.discountPrice
            : legacyDiscountPrice ?? "",
        stock: v.stock ?? 0,
      });
    }
  }

  const grouped = Array.from(groupMap.values()).map((g) => ({
    ...g,
    sizes: sortSizesList(
      g.sizes.length > 0 ? g.sizes : [createEmptySizeItem("M")]
    ),
  }));

  if (
    grouped.length > 0 &&
    grouped[0].existingImages.length === 0 &&
    fallbackImages.length > 0
  ) {
    grouped[0].existingImages = fallbackImages
      .filter((img) => img?.url)
      .map((img) => ({
        url: img.url,
        publicId: img.publicId || "",
      }));
  }

  return grouped;
};

const compressImageFile = (file, maxDimension = 1400, quality = 0.82) => {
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
          if (!blob || blob.size >= file.size) {
            return resolve(file);
          }
          const outType = blob.type || "image/webp";
          const ext =
            outType === "image/webp"
              ? ".webp"
              : outType === "image/png"
              ? ".png"
              : ".jpg";
          const cleanName = file.name.replace(/\.[^/.]+$/, "") + ext;
          resolve(new File([blob], cleanName, { type: outType }));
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

const ProductForm = ({
  categories = [],
  initialData,
  onSubmit,
  onCancel,
  submitting,
  error,
}) => {
  const formRef = useRef(null);

  // 1. Basic Product, Hierarchy & Storefront Placement States
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);

  // 2. Description State
  const [description, setDescription] = useState("");

  // 3. Color-Grouped Variants States (Includes Per-Size Price, Discount Price & Stock)
  const [colorGroups, setColorGroups] = useState([createEmptyColorGroup()]);
  const [activePreviewIndex, setActivePreviewIndex] = useState(0);
  const [activePreviewPhotoIndex, setActivePreviewPhotoIndex] = useState(0);

  // Validation & Compression States
  const [validationError, setValidationError] = useState("");
  const [invalidGroupIndexes, setInvalidGroupIndexes] = useState([]);
  const [compressing, setCompressing] = useState(false);

  const mainCategories = useMemo(() => {
    return categories
      .filter(
        (c) =>
          !getRefId(c.parentCategory) &&
          c.categoryType !== "heading" &&
          !isShopAllLabel(c.name)
      )
      .sort((a, b) => {
        const diff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (diff !== 0) return diff;
        return (a.name || "").localeCompare(b.name || "");
      });
  }, [categories]);

  // Grouped subcategories by heading (excludes "Shop All" & headings)
  const { subCategoryGroups, directSubCategories, totalAvailableSubCount } =
    useMemo(() => {
      if (!category) {
        return {
          subCategoryGroups: [],
          directSubCategories: [],
          totalAvailableSubCount: 0,
        };
      }

      const sortByOrderThenName = (a, b) => {
        const diff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (diff !== 0) return diff;
        return (a.name || "").localeCompare(b.name || "");
      };

      const children = categories.filter(
        (c) => getRefId(c.parentCategory) === String(category)
      );

      const headings = children
        .filter((c) => c.categoryType === "heading")
        .sort(sortByOrderThenName);

      const groups = headings
        .map((heading) => ({
          ...heading,
          items: children
            .filter(
              (sub) =>
                sub.categoryType !== "heading" &&
                getRefId(sub.headingCategory) === String(heading._id) &&
                !isShopAllLabel(sub.name)
            )
            .sort(sortByOrderThenName),
        }))
        .filter((group) => group.items.length > 0);

      const groupedSubIds = new Set(
        groups.flatMap((g) => g.items.map((s) => String(s._id)))
      );

      const direct = children
        .filter(
          (c) =>
            c.categoryType !== "heading" &&
            !isShopAllLabel(c.name) &&
            !groupedSubIds.has(String(c._id))
        )
        .sort(sortByOrderThenName);

      const count =
        groups.reduce((sum, g) => sum + g.items.length, 0) + direct.length;

      return {
        subCategoryGroups: groups,
        directSubCategories: direct,
        totalAvailableSubCount: count,
      };
    }, [categories, category]);

  // Prefill on Edit Mode
  useEffect(() => {
    setValidationError("");
    setInvalidGroupIndexes([]);

    if (initialData) {
      setName(initialData.name || "");
      setSlug(initialData.slug || "");
      setCategory(initialData.category?._id || initialData.category || "");
      setSubCategory(
        initialData.subCategory?._id || initialData.subCategory || ""
      );
      setDescription(initialData.description || "");
      setIsActive(initialData.isActive !== false);
      setIsNewArrival(Boolean(initialData.isNewArrival));
      setIsFeatured(Boolean(initialData.isFeatured));
      setIsBestSeller(Boolean(initialData.isBestSeller));
      setColorGroups(
        groupFlatVariantsByColor(
          initialData.variants,
          initialData.images,
          initialData.price,
          initialData.discountPrice
        )
      );
      setActivePreviewIndex(0);
      setActivePreviewPhotoIndex(0);
    } else {
      setName("");
      setSlug("");
      setCategory("");
      setSubCategory("");
      setDescription("");
      setIsActive(true);
      setIsNewArrival(true);
      setIsFeatured(false);
      setIsBestSeller(false);
      setColorGroups([createEmptyColorGroup()]);
      setActivePreviewIndex(0);
      setActivePreviewPhotoIndex(0);
    }
  }, [initialData]);

  useEffect(() => {
    setActivePreviewPhotoIndex(0);
  }, [activePreviewIndex]);

  useEffect(() => {
    if (error || validationError) {
      formRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [error, validationError]);

  const makeSlug = (text) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  const handleNameChange = (e) => {
    const typedName = e.target.value;
    setName(typedName);
    if (!initialData) {
      setSlug(makeSlug(typedName));
    }
  };

  const handleSyncSlugFromName = () => {
    setSlug(makeSlug(name));
    setValidationError("");
  };

  const handleMainCategoryChange = (newCatId) => {
    setCategory(newCatId);
    setSubCategory("");
    setValidationError("");
  };

  const clearGroupError = (groupIndex) => {
    setInvalidGroupIndexes((prev) => prev.filter((idx) => idx !== groupIndex));
    setValidationError("");
  };

  const handleColorPhotosUpload = (groupIndex, e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const previews = selectedFiles.map((file) => URL.createObjectURL(file));

    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      updated[groupIndex] = {
        ...group,
        newFiles: [...group.newFiles, ...selectedFiles],
        newPreviews: [...group.newPreviews, ...previews],
      };
      return updated;
    });

    clearGroupError(groupIndex);
    setActivePreviewIndex(groupIndex);
    e.target.value = "";
  };

  const removeExistingColorPhoto = (groupIndex, imgIndex) => {
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      updated[groupIndex] = {
        ...group,
        existingImages: group.existingImages.filter((_, i) => i !== imgIndex),
      };
      return updated;
    });
    setActivePreviewPhotoIndex(0);
  };

  const removeNewColorPhoto = (groupIndex, imgIndex) => {
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      updated[groupIndex] = {
        ...group,
        newFiles: group.newFiles.filter((_, i) => i !== imgIndex),
        newPreviews: group.newPreviews.filter((_, i) => i !== imgIndex),
      };
      return updated;
    });
    setActivePreviewPhotoIndex(0);
  };

  const getColorGalleryUrls = (group) => {
    if (!group) return [];
    return [
      ...group.existingImages.map((img) => img.url),
      ...group.newPreviews,
    ];
  };

  const addColorGroup = () => {
    const templateSizes =
      colorGroups[0]?.sizes?.length > 0
        ? colorGroups[0].sizes.map((s) => ({
            size: s.size,
            price: s.price,
            discountPrice: s.discountPrice,
            stock: s.stock,
          }))
        : [createEmptySizeItem("M")];

    setColorGroups((prev) => [...prev, createEmptyColorGroup(templateSizes)]);
    setActivePreviewIndex(colorGroups.length);
  };

  const removeColorGroup = (indexToRemove) => {
    if (colorGroups.length === 1) return;
    setColorGroups((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setInvalidGroupIndexes((prev) =>
      prev
        .filter((idx) => idx !== indexToRemove)
        .map((idx) => (idx > indexToRemove ? idx - 1 : idx))
    );
    if (activePreviewIndex >= colorGroups.length - 1) {
      setActivePreviewIndex(0);
    }
  };

  const handleColorFieldChange = (groupIndex, field, value) => {
    let nextValue = value;

    if (field === "colorCode" && typeof value === "string") {
      const trimmed = value.trim();
      nextValue =
        trimmed && !trimmed.startsWith("#") ? `#${trimmed}` : trimmed;
    }

    setColorGroups((prev) => {
      const updated = [...prev];
      updated[groupIndex] = {
        ...updated[groupIndex],
        [field]: nextValue,
      };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const getDefaultPriceFromGroup = (group) => {
    const firstWithPrice = group?.sizes?.find((s) => s.price !== "");
    return {
      price: firstWithPrice?.price ?? "",
      discountPrice: firstWithPrice?.discountPrice ?? "",
    };
  };

  const toggleStandardSize = (groupIndex, sizeLabel) => {
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      const exists = group.sizes.some(
        (s) => s.size.toUpperCase() === sizeLabel.toUpperCase()
      );

      const defaults = getDefaultPriceFromGroup(group);

      const nextSizes = exists
        ? group.sizes.filter(
            (s) => s.size.toUpperCase() !== sizeLabel.toUpperCase()
          )
        : sortSizesList([
            ...group.sizes,
            {
              size: sizeLabel,
              price: defaults.price,
              discountPrice: defaults.discountPrice,
              stock: 10,
            },
          ]);

      updated[groupIndex] = { ...group, sizes: nextSizes };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const applyStandardSizesPreset = (groupIndex) => {
    const preset = ["XS", "S", "M", "L", "XL"];
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      const existingSet = new Set(
        group.sizes.map((s) => s.size.toUpperCase())
      );
      const defaults = getDefaultPriceFromGroup(group);

      const merged = [...group.sizes];
      for (const sz of preset) {
        if (!existingSet.has(sz)) {
          merged.push({
            size: sz,
            price: defaults.price,
            discountPrice: defaults.discountPrice,
            stock: 10,
          });
        }
      }

      updated[groupIndex] = { ...group, sizes: sortSizesList(merged) };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const copySizesFromFirstColor = (groupIndex) => {
    if (!colorGroups[0]?.sizes?.length) return;
    setColorGroups((prev) => {
      const updated = [...prev];
      updated[groupIndex] = {
        ...updated[groupIndex],
        sizes: prev[0].sizes.map((s) => ({
          size: s.size,
          price: s.price,
          discountPrice: s.discountPrice,
          stock: s.stock,
        })),
      };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const applyFirstSizePricingToAllInColor = (groupIndex) => {
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      if (!group.sizes.length) return prev;
      const base = group.sizes[0];
      updated[groupIndex] = {
        ...group,
        sizes: group.sizes.map((s) => ({
          ...s,
          price: base.price,
          discountPrice: base.discountPrice,
        })),
      };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const addCustomSize = (groupIndex) => {
    const raw = (colorGroups[groupIndex]?.customSizeInput || "").trim();
    if (!raw) return;

    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      const exists = group.sizes.some(
        (s) => s.size.toLowerCase() === raw.toLowerCase()
      );

      if (exists) {
        updated[groupIndex] = { ...group, customSizeInput: "" };
        return updated;
      }

      const defaults = getDefaultPriceFromGroup(group);

      updated[groupIndex] = {
        ...group,
        sizes: sortSizesList([
          ...group.sizes,
          {
            size: raw,
            price: defaults.price,
            discountPrice: defaults.discountPrice,
            stock: 10,
          },
        ]),
        customSizeInput: "",
      };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const removeSizeFromGroup = (groupIndex, sizeLabel) => {
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      updated[groupIndex] = {
        ...group,
        sizes: group.sizes.filter((s) => s.size !== sizeLabel),
      };
      return updated;
    });
  };

  const handleSizeFieldChange = (groupIndex, sizeLabel, field, value) => {
    setColorGroups((prev) => {
      const updated = [...prev];
      const group = updated[groupIndex];
      updated[groupIndex] = {
        ...group,
        sizes: group.sizes.map((s) =>
          s.size === sizeLabel ? { ...s, [field]: value } : s
        ),
      };
      return updated;
    });
    clearGroupError(groupIndex);
  };

  const totalVariantsCount = colorGroups.reduce(
    (sum, g) => sum + g.sizes.length,
    0
  );

  const validateBeforeSubmit = () => {
    if (!name.trim()) return "Please enter the Garment Name in Section 01.";
    if (!slug.trim()) return "Please enter the URL Slug in Section 01.";
    if (!category) return "Please select a Main Category in Section 01.";
    if (!description.trim())
      return "Please enter the Garment Description in Section 02.";

    const seenColorNames = new Set();
    const badIndexes = [];
    let firstReason = "";

    for (let i = 0; i < colorGroups.length; i++) {
      const g = colorGroups[i];
      const trimmedColor = g.color.trim();
      const colorKey = trimmedColor.toLowerCase();
      const totalColorPhotos = g.existingImages.length + g.newFiles.length;
      const hasValidHex = /^#[0-9A-Fa-f]{6}$/.test(g.colorCode?.trim() || "");
      const hasSizes = g.sizes.length > 0;

      let sizeValidationIssue = "";
      if (hasSizes) {
        for (const s of g.sizes) {
          if (!s.size.trim()) {
            sizeValidationIssue = `Color #${i + 1} (${trimmedColor}): Size label is required.`;
            break;
          }
          if (s.price === "" || Number(s.price) <= 0) {
            sizeValidationIssue = `Color #${i + 1} (${trimmedColor}) · Size ${s.size}: Enter a valid Regular Price.`;
            break;
          }
          if (
            s.discountPrice !== "" &&
            s.discountPrice !== null &&
            Number(s.discountPrice) >= Number(s.price)
          ) {
            sizeValidationIssue = `Color #${i + 1} (${trimmedColor}) · Size ${s.size}: Discount Price must be less than Regular Price.`;
            break;
          }
          if (s.stock === "" || Number(s.stock) < 0) {
            sizeValidationIssue = `Color #${i + 1} (${trimmedColor}) · Size ${s.size}: Enter valid stock (0 or more).`;
            break;
          }
        }
      }

      if (
        !trimmedColor ||
        !hasValidHex ||
        totalColorPhotos === 0 ||
        !hasSizes ||
        sizeValidationIssue
      ) {
        badIndexes.push(i);
        if (!firstReason) {
          if (!trimmedColor) {
            firstReason = `Color #${i + 1}: Color Name is required.`;
          } else if (!hasValidHex) {
            firstReason = `Color #${i + 1} (${trimmedColor}): Enter a valid 6-digit Hex Color.`;
          } else if (totalColorPhotos === 0) {
            firstReason = `Color #${i + 1} (${trimmedColor}): Upload at least 1 photo for this color.`;
          } else if (!hasSizes) {
            firstReason = `Color #${i + 1} (${trimmedColor}): Select at least 1 size.`;
          } else {
            firstReason = sizeValidationIssue;
          }
        }
      } else if (seenColorNames.has(colorKey)) {
        badIndexes.push(i);
        if (!firstReason) {
          firstReason = `Duplicate color "${trimmedColor}" found. Add all sizes inside the same Color card instead.`;
        }
      } else {
        seenColorNames.add(colorKey);
      }
    }

    if (badIndexes.length > 0) {
      setInvalidGroupIndexes(badIndexes);
      setActivePreviewIndex(badIndexes[0]);
      return firstReason;
    }

    setInvalidGroupIndexes([]);
    return "";
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const errMessage = validateBeforeSubmit();
    if (errMessage) {
      setValidationError(errMessage);
      return;
    }

    setValidationError("");

    const filesToUpload = [];
    const flattenedVariants = [];

    for (const group of colorGroups) {
      const colorNewImageIndexes = [];

      for (const file of group.newFiles) {
        colorNewImageIndexes.push(filesToUpload.length);
        filesToUpload.push(file);
      }

      const safeHex = getSafePickerHex(group.colorCode);
      const cleanColor = group.color.trim();

      for (const sz of group.sizes) {
        flattenedVariants.push({
          size: sz.size.trim(),
          color: cleanColor,
          colorCode: safeHex,
          price: Number(sz.price),
          discountPrice:
            sz.discountPrice !== "" && sz.discountPrice !== null
              ? Number(sz.discountPrice)
              : null,
          stock: Number(sz.stock || 0),
          existingImages: group.existingImages,
          newImageIndexes: colorNewImageIndexes,
        });
      }
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("slug", slug.trim());
    formData.append("category", category);
    formData.append("subCategory", subCategory || "");
    formData.append("description", description.trim());
    formData.append("isActive", isActive);
    formData.append("isNewArrival", isNewArrival);
    formData.append("isFeatured", isFeatured);
    formData.append("isBestSeller", isBestSeller);
    formData.append("variants", JSON.stringify(flattenedVariants));

    let compressedFiles = [];
    if (filesToUpload.length > 0) {
      setCompressing(true);
      try {
        compressedFiles = await Promise.all(
          filesToUpload.map((file) => compressImageFile(file))
        );
      } finally {
        setCompressing(false);
      }
    }

    for (let i = 0; i < compressedFiles.length; i++) {
      formData.append("images", compressedFiles[i]);
    }

    onSubmit(formData);
  };

  const currentPreviewGroup =
    colorGroups[activePreviewIndex] || colorGroups[0];
  const currentPreviewGallery = getColorGalleryUrls(currentPreviewGroup);
  const currentPreviewHero =
    currentPreviewGallery[activePreviewPhotoIndex] ||
    currentPreviewGallery[0] ||
    null;

  const activeErrorMessage = validationError || error;
  const isBusy = submitting || compressing;

  const placementOptions = [
    {
      key: "newArrival",
      label: "New Arrival",
      desc: "Shows in New Arrivals",
      active: isNewArrival,
      toggle: () => setIsNewArrival((prev) => !prev),
      icon: Sparkles,
    },
    {
      key: "featured",
      label: "Featured Garment",
      desc: "Highlights on Home",
      active: isFeatured,
      toggle: () => setIsFeatured((prev) => !prev),
      icon: Star,
    },
    {
      key: "bestSeller",
      label: "Best Seller",
      desc: "Top picks & trending",
      active: isBestSeller,
      toggle: () => setIsBestSeller((prev) => !prev),
      icon: Flame,
    },
  ];

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleFormSubmit}
      className="max-h-[82vh] space-y-4 overflow-y-auto pr-1 sm:max-h-[80vh] sm:space-y-6 sm:pr-2"
    >
      {activeErrorMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#72271D]/40 bg-[#72271D]/10 px-3.5 py-3 text-xs font-semibold text-[#72271D] sm:px-4">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{activeErrorMessage}</span>
        </div>
      )}

      {/* ============================================================
          SECTION 1: BASIC PRODUCT DETAILS, SUBCATEGORY & PLACEMENT
         ============================================================ */}
      <section className="rounded-2xl border border-[#B4AB99]/45 bg-[#FAF6F0]/45 p-3.5 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#B4AB99]/25 pb-2.5 sm:mb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#72271D]">
              Section 01
            </span>
            <h4 className="font-serif text-base font-bold text-[#1F201F] sm:text-lg">
              Basic Product Information
            </h4>
          </div>

          {initialData && (
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#B4AB99]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F201F] sm:w-auto">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-[#B4AB99] accent-[#72271D]"
              />
              <span>Active on Storefront</span>
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Garment Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Everyday Fleece Wide Leg Sweatpants"
              value={name}
              onChange={handleNameChange}
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                URL Slug *
              </label>
              {initialData && (
                <button
                  type="button"
                  onClick={handleSyncSlugFromName}
                  title="Regenerate slug from current garment name"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#F3EDE4] px-2 py-0.5 text-[10px] font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  <span>Sync from Name</span>
                </button>
              )}
            </div>
            <input
              type="text"
              placeholder="everyday-fleece-sweatpants"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D]"
            />
            <p className="mt-1 text-[10px] text-[#626560]">
              {initialData
                ? "Existing URL safe rakhta hai — change karne ke liye 'Sync from Name' dabayein"
                : "Auto-fills as you type Name (duplicates auto-get -2, -3)"}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Main Category *
            </label>
            <select
              value={category}
              onChange={(e) => handleMainCategoryChange(e.target.value)}
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D]"
            >
              <option value="">Select Main Category</option>
              {mainCategories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Subcategory (Optional)
            </label>
            <select
              value={subCategory}
              disabled={!category || totalAvailableSubCount === 0}
              onChange={(e) => setSubCategory(e.target.value)}
              className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D] disabled:bg-[#F3EDE4]/70 disabled:text-[#626560]"
            >
              <option value="">
                {!category
                  ? "Select Main Category first"
                  : totalAvailableSubCount === 0
                  ? "No subcategories under this department"
                  : "Select Subcategory"}
              </option>

              {subCategoryGroups.map((group) => (
                <optgroup key={group._id} label={group.name}>
                  {group.items.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
                </optgroup>
              ))}

              {directSubCategories.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Storefront Section Placement Toggles */}
        <div className="mt-4 border-t border-[#B4AB99]/25 pt-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
              Storefront Sections (Where should this garment appear?)
            </span>
            <span className="text-[11px] text-[#626560]">
              Select one or multiple sections
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {placementOptions.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={opt.toggle}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    opt.active
                      ? "border-[#72271D] bg-[#72271D] text-[#FAF6F0] shadow-2xs"
                      : "border-[#B4AB99]/55 bg-white text-[#1F201F] hover:border-[#72271D]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        opt.active ? "text-[#FAF6F0]" : "text-[#72271D]"
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold">{opt.label}</p>
                      <p
                        className={`text-[10px] ${
                          opt.active ? "text-[#FAF6F0]/80" : "text-[#626560]"
                        }`}
                      >
                        {opt.desc}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      opt.active
                        ? "border-[#FAF6F0] bg-[#FAF6F0] text-[#72271D]"
                        : "border-[#B4AB99]/60 bg-[#FAF6F0]"
                    }`}
                  >
                    {opt.active && <Check className="h-3.5 w-3.5 stroke-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 2: PRODUCT DESCRIPTION
         ============================================================ */}
      <section className="rounded-2xl border border-[#B4AB99]/45 bg-[#FAF6F0]/45 p-3.5 sm:p-5">
        <div className="mb-3 border-b border-[#B4AB99]/25 pb-2.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#72271D]">
            Section 02
          </span>
          <h4 className="font-serif text-base font-bold text-[#1F201F] sm:text-lg">
            Garment Description *
          </h4>
        </div>

        <textarea
          rows={3}
          placeholder="Describe silhouette, fit, weave texture, and care details..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-[#B4AB99]/60 bg-white px-3.5 py-2.5 text-sm text-[#1F201F] outline-none transition focus:border-[#72271D]"
        />
      </section>

      {/* ============================================================
          SECTION 3: COLOR VARIANTS, GALLERIES & PER-VARIANT PRICING
         ============================================================ */}
      <section className="rounded-2xl border border-[#B4AB99]/55 bg-[#F3EDE4]/60 p-3.5 sm:p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[#B4AB99]/35 pb-3 sm:flex-row sm:items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#72271D]">
              Section 03
            </span>
            <h4 className="font-serif text-base font-bold text-[#1F201F] sm:text-lg">
              Color Variants, Pricing &amp; Galleries ({colorGroups.length}{" "}
              Colors · {totalVariantsCount} SKUs)
            </h4>
            <p className="mt-0.5 text-[11px] text-[#626560] sm:text-xs">
              Set individual Regular Price, Discount Price &amp; Stock for each
              Color and Size — photos auto-compress on save
            </p>
          </div>

          <button
            type="button"
            onClick={addColorGroup}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1F201F] px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#72271D] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Color</span>
          </button>
        </div>

        {/* Live Color Gallery Switcher Preview Box */}
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#B4AB99]/50 bg-white p-3.5 sm:flex-row sm:p-4">
          <div className="flex items-start justify-center gap-2.5 sm:justify-start">
            {currentPreviewGallery.length > 1 && (
              <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto pr-0.5">
                {currentPreviewGallery.map((url, pIdx) => (
                  <button
                    key={`prev-thumb-${pIdx}`}
                    type="button"
                    onClick={() => setActivePreviewPhotoIndex(pIdx)}
                    className={`h-9 w-7 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition ${
                      activePreviewPhotoIndex === pIdx
                        ? "border-[#72271D]"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`Angle ${pIdx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-[#B4AB99]/40 bg-[#F3EDE4]">
              {currentPreviewHero ? (
                <img
                  src={currentPreviewHero}
                  alt="Color Variant Preview"
                  className="h-full w-full object-cover transition-all duration-200"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-1 text-center text-[#626560]">
                  <ImageIcon className="h-5 w-5" />
                  <span className="text-[9px] font-medium">No photos</span>
                </div>
              )}
            </div>
          </div>

          <div className="w-full flex-1 text-center sm:text-left">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#72271D]">
              <Eye className="h-3.5 w-3.5" />
              Live Color Gallery Preview
            </p>
            <p className="mt-0.5 text-xs text-[#626560]">
              Click any color below to inspect its angles &amp; thumbnails:
            </p>

            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {colorGroups.map((g, idx) => {
                const isSelected = activePreviewIndex === idx;
                const photoCount = g.existingImages.length + g.newFiles.length;
                return (
                  <button
                    key={`preview-clr-${idx}`}
                    type="button"
                    onClick={() => setActivePreviewIndex(idx)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:px-3.5 ${
                      isSelected
                        ? "border-[#72271D] bg-[#72271D] text-[#FAF6F0]"
                        : "border-[#B4AB99]/60 bg-[#FAF6F0] text-[#1F201F] hover:border-[#72271D]"
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/25"
                      style={{ backgroundColor: getSafePickerHex(g.colorCode) }}
                    />
                    <span>
                      {g.color || `Color ${idx + 1}`} ({photoCount}{" "}
                      {photoCount === 1 ? "photo" : "photos"})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Individual Color Group Cards */}
        <div className="space-y-4">
          {colorGroups.map((group, groupIndex) => {
            const totalColorPhotos =
              group.existingImages.length + group.newPreviews.length;
            const isInvalid = invalidGroupIndexes.includes(groupIndex);
            const colorTotalStock = group.sizes.reduce(
              (sum, s) => sum + Number(s.stock || 0),
              0
            );

            return (
              <div
                key={groupIndex}
                onClick={() => setActivePreviewIndex(groupIndex)}
                className={`rounded-2xl border bg-white p-3.5 transition sm:p-5 ${
                  isInvalid
                    ? "border-[#72271D] ring-2 ring-[#72271D]/25"
                    : activePreviewIndex === groupIndex
                    ? "border-[#72271D] shadow-[0_6px_22px_rgba(114,39,29,0.08)]"
                    : "border-[#B4AB99]/50"
                }`}
              >
                {/* Color Card Header */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#B4AB99]/25 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1F201F] text-xs font-bold text-[#FAF6F0]">
                      {groupIndex + 1}
                    </span>
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-black/25"
                      style={{
                        backgroundColor: getSafePickerHex(group.colorCode),
                      }}
                    />
                    <span className="text-xs font-bold text-[#1F201F] sm:text-sm">
                      {group.color || `Color #${groupIndex + 1}`}
                    </span>

                    {groupIndex === 0 && (
                      <span className="rounded-full bg-[#1F201F] px-2.5 py-0.5 text-[10px] font-semibold text-[#FAF6F0]">
                        Default Cover Color
                      </span>
                    )}

                    <span className="rounded-full bg-[#F3EDE4] px-2.5 py-0.5 font-sans text-[10px] font-semibold text-[#1F201F] sm:text-[11px]">
                      {group.sizes.length} sizes · {colorTotalStock} stock
                    </span>

                    {totalColorPhotos > 0 ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 sm:text-[11px]">
                        {totalColorPhotos}{" "}
                        {totalColorPhotos === 1 ? "Photo" : "Photos"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#72271D]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#72271D] sm:text-[11px]">
                        Photos Required *
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeColorGroup(groupIndex);
                    }}
                    disabled={colorGroups.length === 1}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#72271D] transition hover:bg-[#72271D]/10 disabled:opacity-30"
                    title="Delete Color"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Remove Color</span>
                  </button>
                </div>

                {/* Row 1: Color Name & Hex Picker */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                      Color Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Heathered Deep Emerald Green, Taupe Brown"
                      value={group.color}
                      onChange={(e) =>
                        handleColorFieldChange(
                          groupIndex,
                          "color",
                          e.target.value
                        )
                      }
                      className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-3.5 py-2.5 text-sm font-semibold text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                      Select Color *
                    </label>
                    <div className="flex items-center gap-2 rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-2.5 py-1.5 focus-within:border-[#72271D] focus-within:bg-white">
                      <input
                        type="color"
                        value={getSafePickerHex(group.colorCode)}
                        onChange={(e) =>
                          handleColorFieldChange(
                            groupIndex,
                            "colorCode",
                            e.target.value.toUpperCase()
                          )
                        }
                        title="Choose custom color"
                        className="h-7 w-8 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={group.colorCode || ""}
                        onChange={(e) =>
                          handleColorFieldChange(
                            groupIndex,
                            "colorCode",
                            e.target.value
                          )
                        }
                        placeholder="#1F201F"
                        maxLength={7}
                        className="min-w-0 w-full bg-transparent font-mono text-xs font-semibold text-[#1F201F] uppercase outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Dedicated Multi-Image Gallery for THIS Color Only */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-4 rounded-xl border border-[#B4AB99]/40 bg-[#FAF6F0]/65 p-3.5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1F201F]">
                        {group.color || `Color #${groupIndex + 1}`} Photo Gallery
                        * ({totalColorPhotos})
                      </p>
                      <p className="text-[11px] text-[#626560]">
                        1st photo = Cover, 2nd photo = Card Hover, all photos =
                        Product Details strip
                      </p>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#72271D] px-3.5 py-2 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Color Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleColorPhotosUpload(groupIndex, e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {totalColorPhotos > 0 ? (
                    <div className="flex flex-wrap gap-2.5">
                      {group.existingImages.map((img, imgIdx) => (
                        <div
                          key={`clr-${groupIndex}-old-${imgIdx}`}
                          className="relative"
                        >
                          <img
                            src={img.url}
                            alt={`${group.color} ${imgIdx + 1}`}
                            className="h-20 w-16 rounded-xl border border-[#B4AB99]/60 bg-white object-cover sm:h-24 sm:w-20"
                          />
                          {imgIdx === 0 && (
                            <span className="absolute bottom-1 left-1 rounded bg-[#1F201F]/85 px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                              Cover
                            </span>
                          )}
                          {imgIdx === 1 && (
                            <span className="absolute bottom-1 left-1 rounded bg-[#72271D]/90 px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                              Hover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              removeExistingColorPhoto(groupIndex, imgIdx)
                            }
                            className="absolute -top-2 -right-2 cursor-pointer rounded-full bg-[#72271D] p-1 text-[#FAF6F0] shadow"
                            title="Remove photo"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}

                      {group.newPreviews.map((src, imgIdx) => {
                        const overallIdx =
                          group.existingImages.length + imgIdx;
                        return (
                          <div
                            key={`clr-${groupIndex}-new-${imgIdx}`}
                            className="relative"
                          >
                            <img
                              src={src}
                              alt={`${group.color} new ${imgIdx + 1}`}
                              className="h-20 w-16 rounded-xl border-2 border-[#72271D]/50 bg-white object-cover sm:h-24 sm:w-20"
                            />
                            {overallIdx === 0 && (
                              <span className="absolute bottom-1 left-1 rounded bg-[#1F201F]/85 px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                                Cover
                              </span>
                            )}
                            {overallIdx === 1 && (
                              <span className="absolute bottom-1 left-1 rounded bg-[#72271D]/90 px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                                Hover
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                removeNewColorPhoto(groupIndex, imgIdx)
                              }
                              className="absolute -top-2 -right-2 cursor-pointer rounded-full bg-[#72271D] p-1 text-[#FAF6F0] shadow"
                              title="Remove photo"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#B4AB99] bg-white px-4 py-4 text-center transition hover:border-[#72271D]">
                      <ImageIcon className="h-5 w-5 text-[#626560]" />
                      <span className="mt-1 text-xs font-semibold text-[#1F201F]">
                        Select multiple photos for{" "}
                        {group.color || `Color #${groupIndex + 1}`}
                      </span>
                      <span className="text-[11px] text-[#626560]">
                        Front, full body, side, close-up — shared across all
                        sizes below
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => handleColorPhotosUpload(groupIndex, e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Row 3: Sizes Toggle + Per-Size Pricing & Stock Grid */}
                <div className="mt-4 rounded-xl border border-[#B4AB99]/35 bg-[#FAF6F0]/55 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#626560]">
                      Select Sizes, Pricing &amp; Stock *
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {group.sizes.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            applyFirstSizePricingToAllInColor(groupIndex);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#72271D]/40 bg-white px-2.5 py-1 text-[10px] font-semibold text-[#72271D] transition hover:bg-[#72271D] hover:text-[#FAF6F0]"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Apply 1st Price to All Sizes</span>
                        </button>
                      )}

                      {groupIndex > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copySizesFromFirstColor(groupIndex);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#B4AB99]/60 bg-white px-2.5 py-1 text-[10px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy Sizes &amp; Prices from #1</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          applyStandardSizesPreset(groupIndex);
                        }}
                        className="cursor-pointer rounded-lg border border-[#B4AB99]/60 bg-white px-2.5 py-1 text-[10px] font-semibold text-[#1F201F] transition hover:border-[#72271D] hover:text-[#72271D]"
                      >
                        + Select XS–XL
                      </button>
                    </div>
                  </div>

                  {/* Toggle Standard Size Pills + Custom Size Adder */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {STANDARD_SIZES.map((sz) => {
                      const isChecked = group.sizes.some(
                        (s) => s.size.toUpperCase() === sz
                      );
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStandardSize(groupIndex, sz);
                          }}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                            isChecked
                              ? "border-[#1F201F] bg-[#1F201F] text-[#FAF6F0]"
                              : "border-[#B4AB99]/60 bg-white text-[#626560] hover:border-[#72271D] hover:text-[#1F201F]"
                          }`}
                        >
                          {isChecked && <Check className="h-3 w-3" />}
                          <span>{sz}</span>
                        </button>
                      );
                    })}

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 sm:ml-auto"
                    >
                      <input
                        type="text"
                        placeholder="Custom (e.g. 32)"
                        value={group.customSizeInput || ""}
                        onChange={(e) =>
                          handleColorFieldChange(
                            groupIndex,
                            "customSizeInput",
                            e.target.value
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCustomSize(groupIndex);
                          }
                        }}
                        className="w-32 rounded-lg border border-[#B4AB99]/60 bg-white px-2.5 py-1.5 text-xs text-[#1F201F] outline-none focus:border-[#72271D]"
                      />
                      <button
                        type="button"
                        onClick={() => addCustomSize(groupIndex)}
                        className="cursor-pointer rounded-lg bg-[#1F201F] px-2.5 py-1.5 text-[11px] font-semibold text-[#FAF6F0] transition hover:bg-[#72271D]"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Per-Size Pricing (Actual + Discount) & Stock Grid */}
                  {group.sizes.length === 0 ? (
                    <p className="mt-3 text-xs font-medium text-[#72271D]">
                      Click any size button above to add sizes for this color.
                    </p>
                  ) : (
                    <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {group.sizes.map((szObj) => {
                        const regPrice = Number(szObj.price || 0);
                        const discPrice = Number(szObj.discountPrice || 0);
                        const discPercent =
                          regPrice > 0 && discPrice > 0 && discPrice < regPrice
                            ? Math.round(
                                ((regPrice - discPrice) / regPrice) * 100
                              )
                            : 0;

                        return (
                          <div
                            key={szObj.size}
                            onClick={(e) => e.stopPropagation()}
                            className="rounded-xl border border-[#B4AB99]/50 bg-white p-3"
                          >
                            <div className="mb-2 flex items-center justify-between border-b border-[#B4AB99]/20 pb-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded bg-[#1F201F] px-2 py-0.5 text-[11px] font-bold text-[#FAF6F0]">
                                  Size {szObj.size}
                                </span>
                                {discPercent > 0 && (
                                  <span className="rounded bg-[#72271D] px-1.5 py-0.5 text-[9px] font-bold text-[#FAF6F0]">
                                    -{discPercent}%
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  removeSizeFromGroup(groupIndex, szObj.size)
                                }
                                className="cursor-pointer text-[#626560] transition hover:text-[#72271D]"
                                title={`Remove size ${szObj.size}`}
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-[9px] font-semibold uppercase tracking-wider text-[#626560]">
                                  Price (₹) *
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="2799"
                                  value={szObj.price}
                                  onChange={(e) =>
                                    handleSizeFieldChange(
                                      groupIndex,
                                      szObj.size,
                                      "price",
                                      e.target.value
                                    )
                                  }
                                  className="mt-0.5 w-full rounded-lg border border-[#B4AB99]/50 bg-[#FAF6F0]/50 px-2 py-1 font-sans text-xs font-bold text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                                />
                              </div>

                              <div>
                                <label className="block text-[9px] font-semibold uppercase tracking-wider text-[#626560]">
                                  Offer (₹)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="Optional"
                                  value={szObj.discountPrice}
                                  onChange={(e) =>
                                    handleSizeFieldChange(
                                      groupIndex,
                                      szObj.size,
                                      "discountPrice",
                                      e.target.value
                                    )
                                  }
                                  className="mt-0.5 w-full rounded-lg border border-[#B4AB99]/50 bg-[#FAF6F0]/50 px-2 py-1 font-sans text-xs font-bold text-[#72271D] outline-none focus:border-[#72271D] focus:bg-white"
                                />
                              </div>

                              <div>
                                <label className="block text-[9px] font-semibold uppercase tracking-wider text-[#626560]">
                                  Stock *
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  value={szObj.stock}
                                  onChange={(e) =>
                                    handleSizeFieldChange(
                                      groupIndex,
                                      szObj.size,
                                      "stock",
                                      e.target.value
                                    )
                                  }
                                  className="mt-0.5 w-full rounded-lg border border-[#B4AB99]/50 bg-[#FAF6F0]/50 px-2 py-1 font-sans text-xs font-bold text-[#1F201F] outline-none focus:border-[#72271D] focus:bg-white"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================================================
          FORM ACTION BUTTONS
         ============================================================ */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-[#B4AB99]/25 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isBusy}
          className="w-full cursor-pointer rounded-xl border border-[#B4AB99]/60 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F201F] transition hover:bg-[#FAF6F0] disabled:opacity-50 sm:w-auto"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isBusy}
          className="w-full cursor-pointer rounded-xl bg-[#72271D] px-6 py-2.5 text-xs font-semibold text-[#FAF6F0] transition hover:bg-[#5A1E16] disabled:opacity-60 sm:w-auto"
        >
          {compressing
            ? "Optimizing Photos..."
            : submitting
            ? "Saving..."
            : initialData
            ? "Save Changes"
            : "Create Product"}
        </button>
      </div>
    </form>
  );
};

export default ProductForm;
