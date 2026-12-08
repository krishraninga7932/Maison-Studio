const express=require("express")
const router=express.Router()

const { 
    registerUser,
    loginUser,
    logoutUser,
    getMe
}=require("../controllers/authController")
const {protect,authorize}=require("../middlewares/authMiddleware")


router.post("/register",registerUser);
router.post("/login",loginUser);
router.post("/logout",logoutUser);

router.get("/me",protect,getMe)
router.get("/admin-test",protect,authorize("admin"),(req,res)=>{
    res.status(200).json({
        success:true,
        message:"Welcome to the admin area",
        user:{
            id:req.user._id,
            email:req.user.email,
            role:req.user.role,
        }
    })
})  

module.exports=router