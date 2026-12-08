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
    // null = Main Category (e.g. Women, Men, Kids)
    // ObjectId = Subcategory (e.g. Sweatpants under Women)
    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    // Subcategory kis column ke neeche dikhegi (e.g. "Apparel", "Bags & Accessories", "Footwear")
    menuGroup: {
      type: String,
      trim: true,
      default: "Apparel",
    },
    showInHeader: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    // Optional editorial card (baad mein Header Mega Menu ke right side ke liye)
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