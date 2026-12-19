const mongoose = require("mongoose");

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Banner title is required"],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    badge: {
      type: String,
      trim: true,
      default: "",
    },
    image: {
      url: {
        type: String,
        default: "",
      },
      publicId: {
        type: String,
        default: "",
      },
    },
    mobileImage: {
      url: {
        type: String,
        default: "",
      },
      publicId: {
        type: String,
        default: "",
      },
    },
    placement: {
      type: String,
      enum: [
        "home_hero",
        "shop_all",
        "new_arrivals",
        "best_sellers",
        "on_sale",
        "category",
      ],
      required: [true, "Banner placement is required"],
      default: "home_hero",
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    // Button 1 (Primary Solid CTA)
    primaryButtonText: {
      type: String,
      trim: true,
      default: "",
    },
    primaryButtonLink: {
      type: String,
      trim: true,
      default: "",
    },
    // Button 2 (Optional Secondary Outlined CTA)
    secondaryButtonText: {
      type: String,
      trim: true,
      default: "",
    },
    secondaryButtonLink: {
      type: String,
      trim: true,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Banner = mongoose.model("Banner", bannerSchema);
module.exports = Banner;
