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

router.get("/", getBanners);
router.post(
  "/",
  protect,
  authorize("admin"),
  upload.single("image"),
  createBanner
);
router.put(
  "/:id",
  protect,
  authorize("admin"),
  upload.single("image"),
  updateBanner
);
router.delete("/:id", protect, authorize("admin"), deleteBanner);

module.exports = router;