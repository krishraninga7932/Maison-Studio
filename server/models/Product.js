const mongoose = require("mongoose");

const imageSubSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: [true, "Product slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
    },
    // Main Department (e.g. Women, Men, Kids)
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Product category is required"],
    },
    // Specific Garment Type (e.g. Sweatpants, Kurtis, Blazers)
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    images: [imageSubSchema],
    variants: [
      {
        color: {
          type: String,
          required: true,
          trim: true,
        },
        colorCode: {
          type: String,
          trim: true,
          default: "#1F201F",
        },
        size: {
          type: String,
          required: true,
          trim: true,
        },
        price: {
          type: Number,
          required: [true, "Variant price is required"],
          min: 0,
        },
        discountPrice: {
          type: Number,
          default: null,
          min: 0,
        },
        stock: {
          type: Number,
          required: true,
          min: 0,
          default: 0,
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
        images: [imageSubSchema],
      },
    ],
    isNewArrival: {
      type: Boolean,
      default: false,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);
module.exports = Product; 