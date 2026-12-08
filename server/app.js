const express=require("express")
const cors=require("cors")
const morgan=require("morgan")
const cookieParser=require("cookie-parser")

const authRoutes=require("./routes/authRoutes")
const categoryRoutes=require("./routes/categoryRoutes")
const productRoutes=require("./routes/productRoutes")
const bannerRoutes=require("./routes/bannerRoutes")
const configRoutes = require("./routes/configRoutes");


const app=express()

// middlewares
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
    credentials: true,
  })
);
app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(cookieParser())
app.use(morgan("dev"))

app.use("/api/auth",authRoutes)
app.use("/api/categories",categoryRoutes)
app.use("/api/products",productRoutes)
app.use("/api/banners",bannerRoutes)
app.use("/api/config", configRoutes);



app.get("/",(req,res)=>{
    res.send("Garment Ecommerce API is running...");
})

module.exports=app;