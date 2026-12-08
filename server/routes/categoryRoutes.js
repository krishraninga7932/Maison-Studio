const express = require("express");
const router = express.Router();
const {
  createCategory,
  getCategories,
  getCategoryTree,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { protect, authorize } = require("../middlewares/authMiddleware");
const upload = require("../middlewares/uploadMiddleware");

router.get("/tree", getCategoryTree);
router.get("/", getCategories);
router.get("/:id", getCategoryById);

router.post("/", protect, authorize("admin"),upload.single("promoImage"), createCategory);
router.put("/:id", protect, authorize("admin"),upload.single("promoImage"), updateCategory);
router.delete("/:id", protect, authorize("admin"), deleteCategory);

module.exports = router;