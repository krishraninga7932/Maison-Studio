const jwt = require("jsonwebtoken")
const User = require("../models/User")

const protect = async (req, res, next) => {
    try {

        const token = req.cookies.token

        if (!token) {
            return res.status(401).json({
                success: false,
                messages: "Not authenticated. Please login."
            })
        }

        // verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // find user
        const user = await User.findById(decoded.userId)

        if (!user) {
            return res.status(401).json({
                success: false,
                messages: "User no longer exists."
            })
        }

        // check account
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated."
            })
        }

        req.user = user;
        next()


    } catch (error) {
        console.error("Auth middleware error", error.message)

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token.",
        });
    }
}


const authorize=(...roles)=>{
    return(req,res,next)=>{
        if(!req.user){
            return res.status(401).json({
                success:false,
                message:"Not authenticated"
            })
        }
        if(!roles.includes(req.user.role)){
            return res.status(403).json({
                success:false,
                message:"You are not authorized to access this resource"
            })
        }
        next()
    }
}


module.exports={protect,authorize}