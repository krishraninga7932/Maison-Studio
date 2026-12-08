const express=require("express") 
const router=express.Router();
const upload = require("../middlewares/uploadMiddleware");
const{
    createProduct,getProducts, getProductById, updateProduct, deleteProduct
}=require("../controllers/productController")
const {protect,authorize}=require("../middlewares/authMiddleware")

router.post("/",protect,authorize("admin"),upload.array("images",51),createProduct)
router.get("/",getProducts)
router.get("/:id",getProductById)
router.put("/:id",protect,authorize("admin"),upload.array("images", 51),updateProduct)
router.delete("/:id",protect,authorize("admin"),deleteProduct);

module.exports=router