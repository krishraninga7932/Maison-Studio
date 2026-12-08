import { BrowserRouter, Routes, Route } from "react-router-dom";
import StoreLayout from "./components/layout/StoreLayout";
import Home from "./pages/Home";
// import Shop from "./pages/Shop";
 
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<StoreLayout cartCount={0} />}>
          <Route path="/" element={<Home />} />
          {/* <Route path="/shop" element={<Shop />} /> */}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;