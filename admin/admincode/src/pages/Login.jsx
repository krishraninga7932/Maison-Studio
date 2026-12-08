import { useState } from "react";
import axios from "axios";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { user, loading: authLoading, setUser } = useAuth();
  const navigate = useNavigate();

  if (!authLoading && user?.role === "admin") {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        { email, password },
        { withCredentials: true }
      );

      // Check if logged-in user is admin
      if (res.data.user.role !== "admin") {
        await axios.post(
          "http://localhost:5000/api/auth/logout",
          {},
          { withCredentials: true }
        );
        setError("Access denied. Only admin accounts can sign in here.");
        return;
      }

      setUser(res.data.user);
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Login request failed:", error);
      setError(error.response?.data?.message || "Unable to connect server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF6F0] px-4 py-10 font-sans text-[#1F201F]">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#B4AB99]/45 bg-white shadow-[0_20px_50px_rgba(31,32,31,0.08)]">
        {/* Top Editorial Palette Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#B4AB99] via-[#72271D] to-[#1F201F]" />

        <div className="p-8 sm:p-10">
          {/* Brand Wordmark */}
          <div className="border-b border-[#B4AB99]/30 pb-6 text-center">
            <h1 className="font-serif text-4xl font-bold tracking-[0.22em] text-[#1F201F]">
              MAISON
            </h1>
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#72271D]">
              Apparel Studio
            </p>
          </div>

          {/* Section Heading */}
          <div className="mt-7 mb-6">
            <h2 className="font-serif text-2xl font-bold tracking-tight text-[#1F201F]">
              Welcome Back
            </h2>
            <p className="mt-1 text-xs font-medium text-[#626560]">
              Sign in with your administrator credentials to manage the store.
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-5 rounded-xl border border-[#72271D]/30 bg-[#72271D]/8 px-4 py-3 text-xs font-medium text-[#72271D]">
              {error}
            </div>
          )}

          {/* Login Form */}
          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
                Email Address
              </label>
              <input
                type="email"
                placeholder="admin@gmail.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 px-4 py-3 text-sm text-[#1F201F] placeholder-[#626560]/50 outline-none transition focus:border-[#72271D] focus:bg-white focus:ring-2 focus:ring-[#72271D]/15"
              />
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#626560]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#B4AB99]/60 bg-[#FAF6F0]/50 py-3 pr-11 pl-4 text-sm text-[#1F201F] placeholder-[#626560]/50 outline-none transition focus:border-[#72271D] focus:bg-white focus:ring-2 focus:ring-[#72271D]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3.5 text-[#626560] transition hover:text-[#1F201F]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-[#626560]">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded border-[#B4AB99] accent-[#72271D]"
                />
                Remember me
              </label>

              <button
                type="button"
                className="cursor-pointer font-semibold text-[#72271D] transition hover:text-[#5A1E16] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-xl bg-[#72271D] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF6F0] shadow-[0_6px_18px_rgba(114,39,29,0.24)] transition hover:bg-[#5A1E16] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </div>

        {/* Card Footer */}
        <div className="border-t border-[#B4AB99]/25 bg-[#F3EDE4]/60 px-8 py-4 text-center">
          <p className="text-[11px] font-medium tracking-wide text-[#626560]">
            &copy; 2026 MAISON Apparel Studio. Authorized Access Only.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;