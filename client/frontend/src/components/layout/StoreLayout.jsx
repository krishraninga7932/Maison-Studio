import { Outlet } from "react-router-dom";
import Navbar from "./Navbar"
// import Footer from "./Footer"

const StoreLayout=({cartCount=0})=>{
    return(
        <div className="flex min-h-screen flex-col bg-[#FAF6F0] text-[#1F201F]">
            <Navbar cartCount={cartCount}/>
            <main className="flex-1">
                <Outlet/>
            </main>
            {/* <Footer/> */}
        </div>
    )
}

export default StoreLayout