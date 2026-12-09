const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: [true, "Category slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    // "main" = Top Header Category (Women, Men)
    // "heading" = Mega Menu Column Heading (Apparel, Footwear, Jewelry)
    // "subcategory" = Subcategory Link under a Heading (Sweaters, Jeans)
    categoryType: {
      type: String,
      enum: ["main", "heading", "subcategory"],
      default: "main",
    },
    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    headingCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    showInHeader: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    promoBanner: {
      imageUrl: {
        type: String,
        default: "",
      },
      title: {
        type: String,
        default: "",
      },
      link: {
        type: String,
        default: "",
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Category = mongoose.model("Category", categorySchema);
module.exports = Category;