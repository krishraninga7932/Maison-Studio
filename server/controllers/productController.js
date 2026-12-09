const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");
const cloudinary = require("../config/cloudinary");

const toBool = (val) => val === true || val === "true";

// Auto-generates unique product slug (-2, -3...) if duplicate exists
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
    await Product.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidate;
};

// Category/Subcategory query param ko ObjectId ya slug dono se resolve karo
const resolveCategoryId = async (idOrSlug) => {
  if (!idOrSlug) return null;
  if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
    return idOrSlug;
  }
  const found = await Category.findOne({
    slug: String(idOrSlug).toLowerCase().trim(),
  }).select("_id");
  return found ? found._id : "NOT_FOUND";
};

const uploadFilesToCloudinary = async (files = []) => {
  if (!files || files.length === 0) return [];

  const results = await Promise.all(
    files.map(
      (file) =>
        new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "maison-ecommerce/products" },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(file.buffer);
        })
    )
  );

  return results.map((result) => ({
    url: result.secure_url,
    publicId: result.public_id,
  }));
};

const mapVariantsWithImages = (variantsRaw, newlyUploadedImages = []) => {
  if (!variantsRaw) return [];

  const parsed =
    typeof variantsRaw === "string" ? JSON.parse(variantsRaw) : variantsRaw;

  return parsed.map((v) => {
    const combinedGallery = [];
    const seenUrls = new Set();

    const pushUniqueImage = (imgObj) => {
      if (imgObj && imgObj.url && !seenUrls.has(imgObj.url)) {
        seenUrls.add(imgObj.url);
        combinedGallery.push({
          url: imgObj.url,
          publicId: imgObj.publicId || "",
        });
      }
    };

    if (Array.isArray(v.existingImages) && v.existingImages.length > 0) {
      v.existingImages.forEach(pushUniqueImage);
    } else if (Array.isArray(v.images) && v.images.length > 0) {
      v.images.forEach(pushUniqueImage);
    } else if (v.image && v.image.url) {
      pushUniqueImage(v.image);
    }

    if (Array.isArray(v.newImageIndexes) && v.newImageIndexes.length > 0) {
      v.newImageIndexes.forEach((idx) => {
        if (typeof idx === "number" && newlyUploadedImages[idx]) {
          pushUniqueImage(newlyUploadedImages[idx]);
        }
      });
    } else if (
      typeof v.newImageIndex === "number" &&
      newlyUploadedImages[v.newImageIndex]
    ) {
      pushUniqueImage(newlyUploadedImages[v.newImageIndex]);
    }

    const primaryImage = combinedGallery[0] || {
      url: "",
      publicId: "",
    };

    const parsedDiscount =
      v.discountPrice !== undefined &&
      v.discountPrice !== "" &&
      v.discountPrice !== null
        ? Number(v.discountPrice)
        : null;

    return {
      color: v.color?.trim() || "",
      colorCode: v.colorCode || "#1F201F",
      size: v.size?.trim() || "",
      price: Number(v.price || 0),
      discountPrice: parsedDiscount,
      stock: Number(v.stock || 0),
      image: primaryImage,
      images: combinedGallery,
    };
  });
};

const getPrimaryGalleryFromVariants = (variants = []) => {
  const firstWithPhotos = variants.find(
    (v) => Array.isArray(v.images) && v.images.length > 0
  );
  return firstWithPhotos ? firstWithPhotos.images : [];
};

const createProduct = async (req, res) => {
  try {
    const {
      name,
      slug,
      description,
      category,
      subCategory,
      variants,
      isNewArrival,
      isFeatured,
      isBestSeller,
    } = req.body;

    if (!name || !slug || !description || !category) {
      return res.status(400).json({
        success: false,
        message: "Name, slug, description, and category are required",
      });
    }

    const uniqueSlug = await generateUniqueSlug(slug);
    if (!uniqueSlug) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid product slug",
      });
    }

    const existingCategory = await Category.findById(category);
    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const normalizedSubCat =
      subCategory && subCategory !== "null" ? subCategory : null;

    if (normalizedSubCat) {
      const existingSub = await Category.findById(normalizedSubCat);
      if (!existingSub) {
        return res.status(404).json({
          success: false,
          message: "Subcategory not found",
        });
      }
    }

    const uploadedImages = await uploadFilesToCloudinary(req.files);
    const formattedVariants = mapVariantsWithImages(variants, uploadedImages);

    if (formattedVariants.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one color & size variant with price is required",
      });
    }

    const syncedMainImages = getPrimaryGalleryFromVariants(formattedVariants);

    const product = await Product.create({
      name: name.trim(),
      slug: uniqueSlug,
      description: description.trim(),
      category,
      subCategory: normalizedSubCat,
      images: syncedMainImages,
      variants: formattedVariants,
      isNewArrival: toBool(isNewArrival),
      isFeatured: toBool(isFeatured),
      isBestSeller: toBool(isBestSeller),
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getProducts = async (req, res) => {
  try {
    const {
      newArrival,
      featured,
      bestSeller,
      onSale,
      category,
      subCategory,
      search,
      size,
      color,
      minPrice,
      maxPrice,
      sort,
      activeOnly,
    } = req.query;

    const andConditions = [];

    if (newArrival === "true") andConditions.push({ isNewArrival: true });
    if (featured === "true") andConditions.push({ isFeatured: true });
    if (bestSeller === "true") andConditions.push({ isBestSeller: true });
    if (onSale === "true") {
      andConditions.push({
        "variants.discountPrice": { $ne: null, $gt: 0 },
      });
    }
    if (activeOnly === "true") andConditions.push({ isActive: true });

    if (category) {
      const catId = await resolveCategoryId(category);
      if (catId === "NOT_FOUND") {
        return res.status(200).json({ success: true, count: 0, products: [] });
      }
      andConditions.push({ category: catId });
    }

    if (subCategory) {
      const subId = await resolveCategoryId(subCategory);
      if (subId === "NOT_FOUND") {
        return res.status(200).json({ success: true, count: 0, products: [] });
      }
      andConditions.push({ subCategory: subId });
    }

    if (size) {
      andConditions.push({
        variants: {
          $elemMatch: {
            size: new RegExp(`^${String(size).trim()}$`, "i"),
            stock: { $gt: 0 },
          },
        },
      });
    }

    if (color) {
      andConditions.push({
        "variants.color": new RegExp(String(color).trim(), "i"),
      });
    }

    if (minPrice !== undefined && minPrice !== "") {
      andConditions.push({ "variants.price": { $gte: Number(minPrice) } });
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      andConditions.push({ "variants.price": { $lte: Number(maxPrice) } });
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      andConditions.push({
        $or: [{ name: regex }, { description: regex }],
      });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};

    let sortObj = { createdAt: -1 };
    if (sort === "price_asc") sortObj = { "variants.price": 1 };
    if (sort === "price_desc") sortObj = { "variants.price": -1 };

    const products = await Product.find(filter)
      .populate("category", "name slug")
      .populate("subCategory", "name slug")
      .sort(sortObj);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id)
      .populate("category", "name slug")
      .populate("subCategory", "name slug");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get product error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      slug,
      description,
      category,
      subCategory,
      variants,
      isActive,
      isNewArrival,
      isFeatured,
      isBestSeller,
    } = req.body;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (slug !== undefined && slug.trim() !== "") {
      const incomingSlug = slug.toLowerCase().trim();
      if (incomingSlug !== product.slug) {
        const uniqueSlug = await generateUniqueSlug(incomingSlug, id);
        if (!uniqueSlug) {
          return res.status(400).json({
            success: false,
            message: "Please provide a valid product slug",
          });
        }
        product.slug = uniqueSlug;
      }
    }

    if (category !== undefined) {
      const existingCategory = await Category.findById(category);
      if (!existingCategory) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }
      product.category = category;
    }

    if (subCategory !== undefined) {
      const normalizedSubCat =
        subCategory && subCategory !== "null" ? subCategory : null;

      if (normalizedSubCat) {
        const existingSub = await Category.findById(normalizedSubCat);
        if (!existingSub) {
          return res.status(404).json({
            success: false,
            message: "Subcategory not found",
          });
        }
      }
      product.subCategory = normalizedSubCat;
    }

    const newlyUploadedImages = await uploadFilesToCloudinary(req.files);

    if (name !== undefined) product.name = name.trim();
    if (description !== undefined) product.description = description.trim();
    if (isActive !== undefined) product.isActive = toBool(isActive);
    if (isNewArrival !== undefined) product.isNewArrival = toBool(isNewArrival);
    if (isFeatured !== undefined) product.isFeatured = toBool(isFeatured);
    if (isBestSeller !== undefined) product.isBestSeller = toBool(isBestSeller);

    if (variants !== undefined) {
      const formattedVariants = mapVariantsWithImages(
        variants,
        newlyUploadedImages
      );
      product.variants = formattedVariants;
      product.images = getPrimaryGalleryFromVariants(formattedVariants);
    }

    await product.save();
    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    await Product.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};