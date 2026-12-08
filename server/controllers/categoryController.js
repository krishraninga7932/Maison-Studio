const Category = require("../models/Category");

const toBool = (val, fallback = true) => {
  if (val === undefined || val === null || val === "") return fallback;
  return val === true || val === "true";
};

const createCategory = async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      parentCategory,
      menuGroup,
      showInHeader,
      sortOrder,
      promoBanner,
      isActive,
    } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Category name and slug are required",
      });
    }

    const cleanSlug = slug.toLowerCase().trim();
    const existing = await Category.findOne({ slug: cleanSlug });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Category with this slug already exists",
      });
    }

    // Empty string ya "null" aaye toh main category (null) maano
    const normalizedParent =
      parentCategory && parentCategory !== "null" ? parentCategory : null;

    if (normalizedParent) {
      const parentDoc = await Category.findById(normalizedParent);
      if (!parentDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected parent category not found",
        });
      }
    }

    const category = await Category.create({
      name: name.trim(),
      slug: cleanSlug,
      description: description ? description.trim() : "",
      parentCategory: normalizedParent,
      menuGroup: menuGroup ? menuGroup.trim() : "Apparel",
      showInHeader: toBool(showInHeader, true),
      sortOrder: Number(sortOrder || 0),
      promoBanner: promoBanner || { imageUrl: "", title: "", link: "" },
      isActive: toBool(isActive, true),
    });

    const populated = await Category.findById(category._id).populate(
      "parentCategory",
      "name slug"
    );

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
    const { parentOnly, parentId, activeOnly } = req.query;
    const filter = {};

    if (parentOnly === "true") filter.parentCategory = null;
    if (parentId) filter.parentCategory = parentId;
    if (activeOnly === "true") filter.isActive = true;

    const categories = await Category.find(filter)
      .populate("parentCategory", "name slug")
      .sort({ name:1 });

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

// Nested tree API: Shop sidebar aur baad mein Header Mega Menu dono ke kaam aayega
const getCategoryTree = async (req, res) => {
  try {
    const allActive = await Category.find({ isActive: true }).sort({
      name: 1,
    });

    const parents = allActive.filter((c) => !c.parentCategory);
    const children = allActive.filter((c) => c.parentCategory);

    const tree = parents.map((parent) => {
      const subCats = children.filter(
        (child) => String(child.parentCategory) === String(parent._id)
      );

      // Subcategories ko menuGroup ("Apparel", "Accessories", etc.) ke hisab se group karo
      const groupsMap = {};
      for (const sub of subCats) {
        const groupName = sub.menuGroup || "Apparel";
        if (!groupsMap[groupName]) {
          groupsMap[groupName] = [];
        }
        groupsMap[groupName].push({
          _id: sub._id,
          name: sub.name,
          slug: sub.slug,
          menuGroup: groupName,
        });
      }

      return {
        _id: parent._id,
        name: parent.name,
        slug: parent.slug,
        showInHeader: parent.showInHeader,
        sortOrder: parent.sortOrder,
        promoBanner: parent.promoBanner,
        subCategories: subCats.map((s) => ({
          _id: s._id,
          name: s.name,
          slug: s.slug,
          menuGroup: s.menuGroup || "Apparel",
        })),
        menuGroups: Object.entries(groupsMap).map(([groupName, items]) => ({
          groupName,
          items,
        })),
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
    const category = await Category.findById(req.params.id).populate(
      "parentCategory",
      "name slug"
    );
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
      parentCategory,
      menuGroup,
      showInHeader,
      sortOrder,
      promoBanner,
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
      const duplicate = await Category.findOne({
        slug: slug.toLowerCase().trim(),
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Category with this slug already exists",
        });
      }
      category.slug = slug.toLowerCase().trim();
    }

    if (parentCategory !== undefined) {
      const normalizedParent =
        parentCategory && parentCategory !== "null" ? parentCategory : null;

      if (normalizedParent && String(normalizedParent) === String(id)) {
        return res.status(400).json({
          success: false,
          message: "A category cannot be its own parent",
        });
      }

      if (normalizedParent) {
        const parentDoc = await Category.findById(normalizedParent);
        if (!parentDoc) {
          return res.status(404).json({
            success: false,
            message: "Selected parent category not found",
          });
        }
      }

      category.parentCategory = normalizedParent;
    }

    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description.trim();
    if (menuGroup !== undefined)
      category.menuGroup = menuGroup.trim() || "Apparel";
    if (showInHeader !== undefined)
      category.showInHeader = toBool(showInHeader, true);
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder || 0);
    if (promoBanner !== undefined) category.promoBanner = promoBanner;
    if (isActive !== undefined) category.isActive = toBool(isActive, true);

    await category.save();

    const populated = await Category.findById(category._id).populate(
      "parentCategory",
      "name slug"
    );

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

    // Agar is main category ke andar subcategories hain, toh pehle unhe delete/move karne bolo
    const childCount = await Category.countDocuments({ parentCategory: id });
    if (childCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${category.name}" because it has ${childCount} subcategories under it.`,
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