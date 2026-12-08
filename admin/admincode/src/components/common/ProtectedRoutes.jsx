import {Navigate,Outlet} from "react-router-dom"
import { useAuth } from "../../context/AuthContext"
import Loader from "./Loader"

const ProtectedRoute=()=>{
    const {user,loading}=useAuth();
    if(loading){
        return <Loader fullscreen text="Verifying admin session..."/>
    }
    if(!user || user.role!=="admin"){
        return <Navigate to="login" replace/>
    }

    return <Outlet/>

}

export default ProtectedRoute