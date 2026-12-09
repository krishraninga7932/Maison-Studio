const Category = require("../models/Category");
const cloudinary = require("../config/cloudinary");

const toBool = (val, fallback = true) => {
  if (val === undefined || val === null || val === "") return fallback;
  return val === true || val === "true";
};

const normalizeObjectId = (val) => {
  if (!val || val === "null" || val === "undefined" || val === "") return null;
  return val;
};

// Auto-generates unique slug (-2, -3...) if a duplicate exists
const generateUniqueSlug = async (rawSlug, excludeId = null) => {
  const baseSlug = String(rawSlug || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!baseSlug) return "";

  let candidate = baseSlug;
  let counter = 2;

  while (
    await Category.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidate;
};

const uploadPromoImageToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "maison-ecommerce/categories" },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(file.buffer);
  });

const getUploadedPromoFile = (req) => {
  if (req.file) return req.file;
  if (Array.isArray(req.files) && req.files.length > 0) return req.files[0];
  if (req.files?.promoImage?.[0]) return req.files.promoImage[0];
  return null;
};

const createCategory = async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      categoryType,
      parentCategory,
      headingCategory,
      showInHeader,
      sortOrder,
      promoBanner,
      promoTitle,
      promoLink,
      isActive,
    } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Category name and slug are required",
      });
    }

    const uniqueSlug = await generateUniqueSlug(slug);
    if (!uniqueSlug) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid URL slug",
      });
    }

    let normalizedParent = normalizeObjectId(parentCategory);
    let normalizedHeading = normalizeObjectId(headingCategory);

    let resolvedType = categoryType;
    if (!["main", "heading", "subcategory"].includes(resolvedType)) {
      resolvedType =
        normalizedParent || normalizedHeading ? "subcategory" : "main";
    }

    if (resolvedType === "main") {
      normalizedParent = null;
      normalizedHeading = null;
    } else if (resolvedType === "heading") {
      normalizedHeading = null;
      if (!normalizedParent) {
        return res.status(400).json({
          success: false,
          message: "Please select a Main Category for this heading",
        });
      }
      const parentDoc = await Category.findById(normalizedParent);
      if (!parentDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected Main Category not found",
        });
      }
    } else if (resolvedType === "subcategory") {
      if (normalizedHeading) {
        const headingDoc = await Category.findById(normalizedHeading);
        if (!headingDoc) {
          return res.status(404).json({
            success: false,
            message: "Selected Heading not found",
          });
        }
        if (!normalizedParent && headingDoc.parentCategory) {
          normalizedParent = headingDoc.parentCategory;
        }
      }

      if (!normalizedParent) {
        return res.status(400).json({
          success: false,
          message: "Please select a Main Category for this subcategory",
        });
      }

      const parentDoc = await Category.findById(normalizedParent);
      if (!parentDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected Main Category not found",
        });
      }
    }

    // Auto-assign next sortOrder so first-added stays at top & new items append at bottom
    let finalSortOrder;
    if (sortOrder !== undefined && sortOrder !== null && sortOrder !== "") {
      finalSortOrder = Number(sortOrder);
    } else {
      const lastSibling = await Category.findOne({
        categoryType: resolvedType,
        parentCategory: normalizedParent,
        headingCategory: normalizedHeading,
      })
        .sort({ sortOrder: -1 })
        .select("sortOrder");

      finalSortOrder = lastSibling ? (lastSibling.sortOrder ?? 0) + 1 : 0;
    }

    let cleanPromoBanner = { imageUrl: "", title: "", link: "" };
    if (resolvedType === "main") {
      let imageUrl = (promoBanner?.imageUrl || "").trim();
      const uploadedFile = getUploadedPromoFile(req);
      if (uploadedFile) {
        const uploaded = await uploadPromoImageToCloudinary(uploadedFile);
        imageUrl = uploaded.secure_url;
      }

      const title =
        promoTitle !== undefined
          ? String(promoTitle).trim()
          : (promoBanner?.title || "").trim();
      const link =
        promoLink !== undefined
          ? String(promoLink).trim()
          : (promoBanner?.link || "").trim();

      cleanPromoBanner = { imageUrl, title, link };
    }

    const category = await Category.create({
      name: name.trim(),
      slug: uniqueSlug,
      description: description ? description.trim() : "",
      categoryType: resolvedType,
      parentCategory: normalizedParent,
      headingCategory: normalizedHeading,
      showInHeader: toBool(showInHeader, true),
      sortOrder: finalSortOrder,
      promoBanner: cleanPromoBanner,
      isActive: toBool(isActive, true),
    });

    const populated = await Category.findById(category._id)
      .populate("parentCategory", "name slug categoryType")
      .populate("headingCategory", "name slug categoryType");

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category: populated,
    });
  } catch (error) {
    console.error("Create category error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const { parentOnly, parentId, headingId, categoryType, activeOnly } =
      req.query;
    const filter = {};

    if (parentOnly === "true") filter.parentCategory = null;
    if (parentId) filter.parentCategory = parentId;
    if (headingId) filter.headingCategory = headingId;
    if (categoryType) filter.categoryType = categoryType;
    if (activeOnly === "true") filter.isActive = true;

    // Sort by custom sortOrder first, then creation order (first added = top)
    const categories = await Category.find(filter)
      .populate("parentCategory", "name slug categoryType")
      .populate("headingCategory", "name slug categoryType")
      .sort({ sortOrder: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    console.error("Get categories error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getCategoryTree = async (req, res) => {
  try {
    const allActive = await Category.find({ isActive: true }).sort({
      sortOrder: 1,
      createdAt: 1,
    });

    const mains = allActive.filter((c) => !c.parentCategory);
    const children = allActive.filter((c) => c.parentCategory);

    const tree = mains.map((mainCat) => {
      const mainId = String(mainCat._id);
      const deptChildren = children.filter(
        (c) => String(c.parentCategory) === mainId
      );

      const headings = deptChildren
        .filter((c) => c.categoryType === "heading")
        .map((headingDoc) => {
          const items = deptChildren
            .filter(
              (sub) =>
                sub.categoryType !== "heading" &&
                String(sub.headingCategory) === String(headingDoc._id)
            )
            .map((s) => ({
              _id: s._id,
              name: s.name,
              slug: s.slug,
            }));

          return {
            _id: headingDoc._id,
            name: headingDoc.name,
            slug: headingDoc.slug,
            items,
          };
        });

      const directLinks = deptChildren
        .filter((c) => c.categoryType !== "heading" && !c.headingCategory)
        .map((s) => ({
          _id: s._id,
          name: s.name,
          slug: s.slug,
        }));

      const allSubCategories = deptChildren
        .filter((c) => c.categoryType !== "heading")
        .map((s) => ({
          _id: s._id,
          name: s.name,
          slug: s.slug,
          headingCategory: s.headingCategory || null,
        }));

      return {
        _id: mainCat._id,
        name: mainCat.name,
        slug: mainCat.slug,
        showInHeader: mainCat.showInHeader,
        sortOrder: mainCat.sortOrder,
        promoBanner: mainCat.promoBanner,
        headings,
        directLinks,
        subCategories: allSubCategories,
      };
    });

    return res.status(200).json({
      success: true,
      count: tree.length,
      tree,
    });
  } catch (error) {
    console.error("Get category tree error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate("parentCategory", "name slug categoryType")
      .populate("headingCategory", "name slug categoryType");

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    console.error("Get category error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      description,
      categoryType,
      parentCategory,
      headingCategory,
      showInHeader,
      sortOrder,
      promoBanner,
      promoTitle,
      promoLink,
      removePromoImage,
      isActive,
    } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    if (slug && slug.toLowerCase().trim() !== category.slug) {
      const uniqueSlug = await generateUniqueSlug(slug, id);
      if (!uniqueSlug) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid URL slug",
        });
      }
      category.slug = uniqueSlug;
    }

    const nextType = ["main", "heading", "subcategory"].includes(categoryType)
      ? categoryType
      : category.categoryType ||
        (category.parentCategory ? "subcategory" : "main");

    let nextParent =
      parentCategory !== undefined
        ? normalizeObjectId(parentCategory)
        : category.parentCategory;

    let nextHeading =
      headingCategory !== undefined
        ? normalizeObjectId(headingCategory)
        : category.headingCategory;

    if (nextParent && String(nextParent) === String(id)) {
      return res.status(400).json({
        success: false,
        message: "A category cannot be its own parent",
      });
    }

    if (nextHeading && String(nextHeading) === String(id)) {
      return res.status(400).json({
        success: false,
        message: "A category cannot be its own heading",
      });
    }

    if (nextType === "main") {
      nextParent = null;
      nextHeading = null;
    } else if (nextType === "heading") {
      nextHeading = null;
      if (!nextParent) {
        return res.status(400).json({
          success: false,
          message: "Please select a Main Category for this heading",
        });
      }
      const parentDoc = await Category.findById(nextParent);
      if (!parentDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected Main Category not found",
        });
      }
    } else if (nextType === "subcategory") {
      if (nextHeading) {
        const headingDoc = await Category.findById(nextHeading);
        if (!headingDoc) {
          return res.status(404).json({
            success: false,
            message: "Selected Heading not found",
          });
        }
        if (!nextParent && headingDoc.parentCategory) {
          nextParent = headingDoc.parentCategory;
        }
      }

      if (!nextParent) {
        return res.status(400).json({
          success: false,
          message: "Please select a Main Category for this subcategory",
        });
      }

      const parentDoc = await Category.findById(nextParent);
      if (!parentDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected Main Category not found",
        });
      }
    }

    category.categoryType = nextType;
    category.parentCategory = nextParent;
    category.headingCategory = nextHeading;

    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description.trim();
    if (showInHeader !== undefined)
      category.showInHeader = toBool(showInHeader, true);
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder || 0);
    if (isActive !== undefined) category.isActive = toBool(isActive, true);

    if (nextType === "main") {
      let nextImageUrl = category.promoBanner?.imageUrl || "";

      if (toBool(removePromoImage, false)) {
        nextImageUrl = "";
      }

      const uploadedFile = getUploadedPromoFile(req);
      if (uploadedFile) {
        const uploaded = await uploadPromoImageToCloudinary(uploadedFile);
        nextImageUrl = uploaded.secure_url;
      } else if (promoBanner?.imageUrl !== undefined) {
        nextImageUrl = String(promoBanner.imageUrl).trim();
      }

      const nextTitle =
        promoTitle !== undefined
          ? String(promoTitle).trim()
          : promoBanner?.title !== undefined
          ? String(promoBanner.title).trim()
          : category.promoBanner?.title || "";

      const nextLink =
        promoLink !== undefined
          ? String(promoLink).trim()
          : promoBanner?.link !== undefined
          ? String(promoBanner.link).trim()
          : category.promoBanner?.link || "";

      category.promoBanner = {
        imageUrl: nextImageUrl,
        title: nextTitle,
        link: nextLink,
      };
    } else {
      category.promoBanner = { imageUrl: "", title: "", link: "" };
    }

    await category.save();

    const populated = await Category.findById(category._id)
      .populate("parentCategory", "name slug categoryType")
      .populate("headingCategory", "name slug categoryType");

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category: populated,
    });
  } catch (error) {
    console.error("Update category error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const childCount = await Category.countDocuments({
      $or: [{ parentCategory: id }, { headingCategory: id }],
    });
    if (childCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${category.name}" because it has ${childCount} items under it.`,
      });
    }

    await Category.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    console.error("Delete category error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

module.exports = {
  createCategory,
  getCategories,
  getCategoryTree,
  getCategoryById,
  updateCategory,
  deleteCategory,
};