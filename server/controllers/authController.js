const bcrypt = require("bcrypt")
const User = require("../models/User")
const generateToken = require("../utils/generateToken")



const registerUser = async (req, res) => {
    try {
        const { firstName, lastName, email, password, phone } = req.body

        // required fields
        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            })
        }

        // already exists user
        const existingUser = await User.findOne({ email })

        if (existingUser) {
            return res.status(409).json({
                success: false,
                messages: "User with this email already exists"
            })
        }


        // Hash passowrd
        const hashedPassword = await bcrypt.hash(password, 10)

        const user = await User.create({
            firstName,
            lastName,
            email,
            password: hashedPassword,
            phone
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                avatar: user.avatar,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
            }
        })




    } catch (err) {
        console.error("Registeration error:", err);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        })
    }
}


const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body

        // checking required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            })
        }

        // Find user and explicitly include password
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password")

        // user doesnt exist
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        // check account status
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated"
            })
        }

        // compare password
        const isPasswordCorrect = await bcrypt.compare(password, user.password)

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid password"
            })
        }

        // update last login
        user.lastLogin = new Date()
        await user.save()


        // generate jwt
        const token = generateToken(user._id)

        // Send token using HTTP-only cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        res.status(200).json({
            success: true,
            message: "Login Successful",
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phone: user.phone,
                avatar: user.avatar,
                role: user.role,
                isEmailVerified: user.isEmailVerified,
            }
        })

    } catch (error) {
        console.error("Login Error:", error);

        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}


const logoutUser=async(req,res)=>{
    try {

        res.cookie("token","",{
            httpOnly:true,
            secure:false,
            sameSite:"lax",
            expires:new Date(0)
        })

        res.status(200).json({
            success:true,
            message:"Logout successfull"
        })
        
    } catch (error) {
        console.log("Logout error:",error);
        res.status(500).json({
            success:false,
            message:"Internal server error"
        })
        
    }
}


const getMe = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            user: {
                id: req.user._id,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
                email: req.user.email,
                phone: req.user.phone,
                avatar: req.user.avatar,
                role: req.user.role,
                isEmailVerified: req.user.isEmailVerified

            }
        })
    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });

    }
}


module.exports = { registerUser, loginUser, getMe, logoutUser }