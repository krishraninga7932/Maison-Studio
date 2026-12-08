const express = require("express");
const router = express.Router();
const {
  getStoreConfig,
  updateStoreConfig,
} = require("../controllers/configController");
const { protect, authorize } = require("../middlewares/authMiddleware");

router.get("/", getStoreConfig);
router.put("/", protect, authorize("admin"), updateStoreConfig);

module.exports = router;