const mongoose = require("mongoose");

const storeConfigSchema = new mongoose.Schema(
  {
    // "ALL" | "NEW_ARRIVAL" | "FEATURED" | "BEST_SELLER"
    homeShowcaseMode: {
      type: String,
      enum: ["ALL", "NEW_ARRIVAL", "FEATURED", "BEST_SELLER"],
      default: "ALL",
    },
    homeShowcaseTitle: {
      type: String,
      default: "Featured Garments",
      trim: true,
    },
  },
  { timestamps: true }
);

const StoreConfig = mongoose.model("StoreConfig", storeConfigSchema);
module.exports = StoreConfig;