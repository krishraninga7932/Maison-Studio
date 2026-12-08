import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Shirt,
  FolderTree,
  AlertTriangle,
  ShoppingBag,
  Plus,
  ArrowUpRight,
  RefreshCw,
  Layers,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/common/Loader";

const Dashboard = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");

    try {
      const productsRes = await axios.get("http://localhost:5000/api/products", {
        withCredentials: true,
      });
      const categoriesRes = await axios.get(
        "http://localhost:5000/api/categories",
        { withCredentials: true }
      );

      setProducts(productsRes.data.products || []);
      setCategories(categoriesRes.data.categories || []);
    } catch (err) {
      console.error("Dashboard load error:", err);
      setError("Failed to load store data. Check if backend server is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return <Loader text="Loading studio overview..." />;
  }

  // Har product ke variants array ka total stock count karna
  const getTotalStock = (product) => {
    if (product.variants && product.variants.length > 0) {
      let total = 0;
      for (let i = 0; i < product.variants.length; i++) {
        total += Number(product.variants[i].stock || 0);
      }
      return total;
    }
    return Number(product.stock || 0);
  };

  // Low stock count (<= 5 units)
  let lowStockCount = 0;
  for (let i = 0; i < products.length; i++) {
    const stock = getTotalStock(products[i]);
    if (stock <= 5) {
      lowStockCount++;
    }
  }

  const totalProducts = products.length;
  const totalCategories = categories.length;
  const customerOrdersCount = 0;
  const recentProducts = products.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#B4AB99]/45 bg-[#F3EDE4] p-7 sm:p-9">
        <div className="absolute top-0 right-0 bottom-0 hidden w-1.5 bg-gradient-to-b from-[#72271D] via-[#B4AB99] to-[#1F201F] sm:block" />

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#72271D]">
              Maison Studio Overview
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#1F201F] sm:text-4xl">
              Good to see you, {user?.firstName || "Admin"}.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#626560]">
              Manage your garment catalog, organize collections, monitor stock
              levels, and track customer orders from one workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={fetchDashboardData}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0] px-4 py-2.5 text-xs font-semibold text-[#1F201F] transition hover:border-[#626560] hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#626560]" />
              <span>Refresh</span>
            </button>

            <Link
              to="/categories"
              className="inline-flex items-center gap-2 rounded-xl border border-[#1F201F]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#1F201F] transition hover:bg-[#FAF6F0]"
            >
              <FolderTree className="h-3.5 w-3.5 text-[#72271D]" />
              <span>Manage Categories</span>
            </Link>

            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-[#72271D] px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] shadow-[0_4px_14px_rgba(114,39,29,0.22)] transition hover:bg-[#5A1E16]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Garment</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-[#72271D]/30 bg-[#72271D]/8 px-5 py-4 text-xs font-medium text-[#72271D]">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboardData}
            className="cursor-pointer rounded-lg bg-[#72271D] px-3 py-1.5 text-[11px] font-semibold text-[#FAF6F0]"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Essential KPI Cards */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Garments */}
        <Link
          to="/products"
          className="group rounded-2xl border border-[#B4AB99]/45 bg-white p-6 shadow-[0_4px_20px_rgba(31,32,31,0.03)] transition hover:-translate-y-0.5 hover:border-[#626560]/60"
        >
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EDE4]">
              <Shirt className="h-5 w-5 text-[#1F201F]" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#B4AB99] transition group-hover:text-[#72271D]" />
          </div>
          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
              Total Garments
            </p>
            <p className="mt-1.5 font-serif text-4xl font-bold text-[#1F201F]">
              {totalProducts}
            </p>
            <p className="mt-1.5 text-xs text-[#626560]">Items in catalog</p>
          </div>
        </Link>

        {/* Card 2: Categories */}
        <Link
          to="/categories"
          className="group rounded-2xl border border-[#B4AB99]/45 bg-white p-6 shadow-[0_4px_20px_rgba(31,32,31,0.03)] transition hover:-translate-y-0.5 hover:border-[#626560]/60"
        >
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3EDE4]">
              <FolderTree className="h-5 w-5 text-[#626560]" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#B4AB99] transition group-hover:text-[#72271D]" />
          </div>
          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
              Categories
            </p>
            <p className="mt-1.5 font-serif text-4xl font-bold text-[#1F201F]">
              {totalCategories}
            </p>
            <p className="mt-1.5 text-xs text-[#626560]">Store collections</p>
          </div>
        </Link>

        {/* Card 3: Low Stock */}
        <Link
          to="/products"
          className="group rounded-2xl border border-[#B4AB99]/45 bg-white p-6 shadow-[0_4px_20px_rgba(31,32,31,0.03)] transition hover:-translate-y-0.5 hover:border-[#626560]/60"
        >
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50">
              <AlertTriangle className="h-5 w-5 text-amber-700" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#B4AB99] transition group-hover:text-[#72271D]" />
          </div>
          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
              Low Stock
            </p>
            <p
              className={`mt-1.5 font-serif text-4xl font-bold ${
                lowStockCount > 0 ? "text-amber-700" : "text-[#1F201F]"
              }`}
            >
              {lowStockCount}
            </p>
            <p className="mt-1.5 text-xs text-[#626560]">
              ≤ 5 units left (needs restock)
            </p>
          </div>
        </Link>

        {/* Card 4: Customer Orders */}
        <Link
          to="/orders"
          className="group rounded-2xl border border-[#B4AB99]/45 bg-white p-6 shadow-[0_4px_20px_rgba(31,32,31,0.03)] transition hover:-translate-y-0.5 hover:border-[#626560]/60"
        >
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#72271D]/10">
              <ShoppingBag className="h-5 w-5 text-[#72271D]" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-[#B4AB99] transition group-hover:text-[#72271D]" />
          </div>
          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
              Customer Orders
            </p>
            <p className="mt-1.5 font-serif text-4xl font-bold text-[#1F201F]">
              {customerOrdersCount}
            </p>
            <p className="mt-1.5 text-xs text-[#626560]">Total store orders</p>
          </div>
        </Link>
      </section>

      {/* Bottom Split: Equal-Height Leveled Columns */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Garments Table (Left 2 Columns) */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#B4AB99]/45 bg-white shadow-[0_4px_20px_rgba(31,32,31,0.03)] lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#B4AB99]/30 px-6 py-5">
            <div>
              <h3 className="font-serif text-2xl font-bold text-[#1F201F]">
                Recent Garments
              </h3>
              <p className="mt-0.5 text-xs text-[#626560]">
                Latest 5 products added to your catalog
              </p>
            </div>

            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#72271D] hover:underline"
            >
              <span>View All</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EDE4] text-[#72271D]">
                <Shirt className="h-6 w-6" />
              </div>
              <h4 className="mt-4 font-serif text-xl font-bold text-[#1F201F]">
                No Garments Added Yet
              </h4>
              <p className="mt-1 max-w-sm text-xs text-[#626560]">
                Create a category first, then add your first garment product.
              </p>
              <Link
                to="/products"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#72271D] px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] hover:bg-[#5A1E16]"
              >
                <Plus className="h-4 w-4" />
                <span>Add First Garment</span>
              </Link>
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#B4AB99]/25 bg-[#FAF6F0]/70 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
                    <th className="px-6 py-3.5">Garment</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Stock</th>
                    <th className="px-6 py-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B4AB99]/20 text-sm">
                  {recentProducts.map((product) => {
                    const totalStock = getTotalStock(product);
                    const isActive = product.isActive !== false;

                    return (
                      <tr
                        key={product._id}
                        className="align-middle transition-colors hover:bg-[#FAF6F0]/60"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3.5">
                            {product.images?.[0]?.url ? (
                              <img
                                src={product.images[0].url}
                                alt={product.name}
                                className="h-11 w-11 shrink-0 rounded-xl border border-[#B4AB99]/40 object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B4AB99]/40 bg-[#F3EDE4] text-[#626560]">
                                <Shirt className="h-5 w-5" />
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-[#1F201F]">
                                {product.name}
                              </p>
                              <p className="text-[11px] text-[#626560]">
                                /{product.slug}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-lg border border-[#B4AB99]/40 bg-[#F3EDE4]/70 px-2.5 py-1 text-xs font-medium text-[#1F201F]">
                            {product.category?.name || "Uncategorized"}
                          </span>
                        </td>

                        <td className="px-4 py-4 font-semibold text-[#1F201F]">
                          {product.discountPrice ? (
                            <div>
                              <span>₹{product.discountPrice}</span>
                              <span className="ml-1.5 text-xs font-normal text-[#626560] line-through">
                                ₹{product.price}
                              </span>
                            </div>
                          ) : (
                            <span>₹{product.price}</span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {totalStock === 0 ? (
                            <span className="inline-flex rounded-full bg-[#72271D]/12 px-2.5 py-1 text-[11px] font-semibold text-[#72271D]">
                              Out of Stock
                            </span>
                          ) : totalStock <= 5 ? (
                            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                              Low ({totalStock})
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                              {totalStock} in stock
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#626560]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#B4AB99]" />
                              Hidden
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Equal-Height Stacked Cards */}
        <div className="flex flex-col justify-between gap-6">
          {/* Collections Card */}
          <div className="flex-1 rounded-2xl border border-[#B4AB99]/45 bg-white p-6 shadow-[0_4px_20px_rgba(31,32,31,0.03)]">
            <div className="flex items-center justify-between border-b border-[#B4AB99]/30 pb-3.5">
              <div>
                <h3 className="font-serif text-xl font-bold text-[#1F201F]">
                  Collections
                </h3>
                <p className="mt-0.5 text-xs text-[#626560]">
                  Products per category
                </p>
              </div>
              <Layers className="h-4 w-4 text-[#72271D]" />
            </div>

            {categories.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs text-[#626560]">
                  No categories created yet.
                </p>
                <Link
                  to="/categories"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#72271D] hover:underline"
                >
                  <span>Create Category</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-[#B4AB99]/20">
                {categories.slice(0, 4).map((cat) => {
                  const itemCount = products.filter(
                    (p) => p.category?._id === cat._id
                  ).length;

                  const percentage =
                    totalProducts > 0
                      ? Math.round((itemCount / totalProducts) * 100)
                      : 0;

                  return (
                    <li key={cat._id} className="space-y-1.5 py-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1F201F]">
                          {cat.name}
                        </span>
                        <span className="rounded-md bg-[#F3EDE4] px-2 py-0.5 text-[11px] font-medium text-[#626560]">
                          {itemCount} {itemCount === 1 ? "item" : "items"}
                        </span>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3EDE4]">
                        <div
                          className="h-full rounded-full bg-[#72271D] transition-all duration-300"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Obsidian Studio Shortcuts Card */}
          <div className="rounded-2xl bg-[#1F201F] p-6 text-[#FAF6F0] shadow-[0_12px_30px_rgba(31,32,31,0.14)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B4AB99]">
              Quick Actions
            </p>
            <h3 className="mt-1.5 font-serif text-xl font-bold">
              Studio Operations
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#B4AB99]">
              Organize your collections or review customer orders directly.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <Link
                to="/categories"
                className="flex-1 rounded-xl bg-[#FAF6F0] py-2.5 text-center text-xs font-semibold text-[#1F201F] transition hover:bg-[#F3EDE4]"
              >
                Categories
              </Link>
              <Link
                to="/orders"
                className="flex-1 rounded-xl border border-[#B4AB99]/40 py-2.5 text-center text-xs font-semibold text-[#FAF6F0] transition hover:bg-white/10"
              >
                Orders
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;