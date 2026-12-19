const mongoose = require("mongoose");
const Banner = require("../models/Banner");
const Category = require("../models/Category");
const cloudinary = require("../config/cloudinary");

const toBool = (val, fallback = true) => {
  if (val === undefined || val === null || val === "") return fallback;
  return val === true || val === "true";
};

const uploadBannerToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "maison-ecommerce/banners" },
      (error, result) => {
        if (error) reject(error);
        else
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
      }
    );
    stream.end(file.buffer);
  });
};

const cleanupCloudinaryImage = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (cloudErr) {
    console.error("Cloudinary banner cleanup skipped:", cloudErr.message);
  }
};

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

const createBanner = async (req, res) => {
  try {
    const {
      title,
      description,
      badge,
      placement,
      category,
      primaryButtonText,
      primaryButtonLink,
      secondaryButtonText,
      secondaryButtonLink,
      isActive,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Banner title is required",
      });
    }

    const cleanPlacement = placement || "home_hero";
    let targetCategory = null;

    if (cleanPlacement === "category") {
      if (!category) {
        return res.status(400).json({
          success: false,
          message: "Please select a category for this banner",
        });
      }
      const catDoc = await Category.findById(category);
      if (!catDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected category not found",
        });
      }
      targetCategory = catDoc._id;
    }

    // Both desktop and mobile images are optional
    const desktopFile = req.files?.image?.[0] || req.file;
    const mobileFile = req.files?.mobileImage?.[0];

    const [uploadedImage, uploadedMobileImage] = await Promise.all([
      desktopFile
        ? uploadBannerToCloudinary(desktopFile)
        : Promise.resolve({ url: "", publicId: "" }),
      mobileFile
        ? uploadBannerToCloudinary(mobileFile)
        : Promise.resolve({ url: "", publicId: "" }),
    ]);

    const banner = await Banner.create({
      title: title.trim(),
      description: description ? description.trim() : "",
      badge: badge ? badge.trim() : "",
      image: uploadedImage,
      mobileImage: uploadedMobileImage,
      placement: cleanPlacement,
      category: targetCategory,
      primaryButtonText: primaryButtonText ? primaryButtonText.trim() : "",
      primaryButtonLink: primaryButtonLink ? primaryButtonLink.trim() : "",
      secondaryButtonText: secondaryButtonText
        ? secondaryButtonText.trim()
        : "",
      secondaryButtonLink: secondaryButtonLink
        ? secondaryButtonLink.trim()
        : "",
      isActive: toBool(isActive, true),
    });

    const populated = await Banner.findById(banner._id).populate({
      path: "category",
      select: "name slug parentCategory",
      populate: { path: "parentCategory", select: "name slug" },
    });

    return res.status(201).json({
      success: true,
      message: "Banner created successfully",
      banner: populated,
    });
  } catch (error) {
    console.error("Create banner error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getBanners = async (req, res) => {
  try {
    const { placement, category, activeOnly } = req.query;
    const filter = {};

    if (placement) filter.placement = placement;
    if (activeOnly === "true") filter.isActive = true;

    if (category) {
      const catId = await resolveCategoryId(category);
      if (catId === "NOT_FOUND") {
        return res.status(200).json({ success: true, count: 0, banners: [] });
      }
      filter.category = catId;
    }

    const banners = await Banner.find(filter)
      .populate({
        path: "category",
        select: "name slug parentCategory",
        populate: { path: "parentCategory", select: "name slug" },
      })
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: banners.length,
      banners,
    });
  } catch (error) {
    console.error("Get banners error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      badge,
      placement,
      category,
      primaryButtonText,
      primaryButtonLink,
      secondaryButtonText,
      secondaryButtonLink,
      isActive,
      removeImage,
      removeMobileImage,
    } = req.body;

    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    const desktopFile = req.files?.image?.[0] || req.file;
    const mobileFile = req.files?.mobileImage?.[0];

    if (desktopFile) {
      await cleanupCloudinaryImage(banner.image?.publicId);
      const uploadedImage = await uploadBannerToCloudinary(desktopFile);
      banner.image = uploadedImage;
    } else if (toBool(removeImage, false)) {
      await cleanupCloudinaryImage(banner.image?.publicId);
      banner.image = { url: "", publicId: "" };
    }

    if (mobileFile) {
      await cleanupCloudinaryImage(banner.mobileImage?.publicId);
      const uploadedMobileImage = await uploadBannerToCloudinary(mobileFile);
      banner.mobileImage = uploadedMobileImage;
    } else if (toBool(removeMobileImage, false)) {
      await cleanupCloudinaryImage(banner.mobileImage?.publicId);
      banner.mobileImage = { url: "", publicId: "" };
    }

    const nextPlacement = placement !== undefined ? placement : banner.placement;

    if (nextPlacement === "category") {
      const nextCatId = category !== undefined ? category : banner.category;
      if (!nextCatId) {
        return res.status(400).json({
          success: false,
          message: "Please select a category for this banner",
        });
      }
      const catDoc = await Category.findById(nextCatId);
      if (!catDoc) {
        return res.status(404).json({
          success: false,
          message: "Selected category not found",
        });
      }
      banner.category = catDoc._id;
    } else if (placement !== undefined) {
      banner.category = null;
    }

    if (title !== undefined) banner.title = title.trim();
    if (description !== undefined) banner.description = description.trim();
    if (badge !== undefined) banner.badge = badge.trim();
    if (placement !== undefined) banner.placement = placement;
    if (primaryButtonText !== undefined)
      banner.primaryButtonText = primaryButtonText.trim();
    if (primaryButtonLink !== undefined)
      banner.primaryButtonLink = primaryButtonLink.trim();
    if (secondaryButtonText !== undefined)
      banner.secondaryButtonText = secondaryButtonText.trim();
    if (secondaryButtonLink !== undefined)
      banner.secondaryButtonLink = secondaryButtonLink.trim();
    if (isActive !== undefined) banner.isActive = toBool(isActive, true);

    await banner.save();

    const populated = await Banner.findById(banner._id).populate({
      path: "category",
      select: "name slug parentCategory",
      populate: { path: "parentCategory", select: "name slug" },
    });

    return res.status(200).json({
      success: true,
      message: "Banner updated successfully",
      banner: populated,
    });
  } catch (error) {
    console.error("Update banner error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const banner = await Banner.findById(id);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    await Promise.all([
      cleanupCloudinaryImage(banner.image?.publicId),
      cleanupCloudinaryImage(banner.mobileImage?.publicId),
    ]);
    await Banner.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Banner deleted successfully",
    });
  } catch (error) {
    console.error("Delete banner error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

module.exports = {
  createBanner,
  getBanners,
  updateBanner,
  deleteBanner,
};
