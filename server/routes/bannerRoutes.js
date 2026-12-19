const express = require("express");
const router = express.Router();
const upload = require("../middlewares/uploadMiddleware");
const {
  createBanner,
  getBanners,
  updateBanner,
  deleteBanner,
} = require("../controllers/bannerController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const bannerUpload = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "mobileImage", maxCount: 1 },
]);

router.get("/", getBanners);
router.post(
  "/",
  protect,
  authorize("admin"),
  bannerUpload,
  createBanner
);
router.put(
  "/:id",
  protect,
  authorize("admin"),
  bannerUpload,
  updateBanner
);
router.delete("/:id", protect, authorize("admin"), deleteBanner);

module.exports = router;
