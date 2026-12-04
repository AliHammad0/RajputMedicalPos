
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Pill,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

// ============================================
// API CONFIGURATION
// ============================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://rajputmedicalpos-backend.vercel.app"
    : "http://localhost:8080")
).replace(/\/+$/, "");

const LOGIN_API = `${API_BASE_URL}/api/auth/login`;

// ============================================
// LOGIN COMPONENT
// ============================================

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  // ============================================
  // HANDLE INPUT CHANGE
  // ============================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError("");
  };

  // ============================================
  // HANDLE LOGIN
  // ============================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // ========================================
      // DEBUG INFORMATION
      // ========================================

      console.log("================================");
      console.log("MEDIPOS LOGIN DEBUG");
      console.log("LOGIN API:", LOGIN_API);
      console.log("EMAIL:", email);
      console.log("Sending login request...");
      console.log("================================");

      // ========================================
      // API REQUEST
      // ========================================

      const response = await fetch(LOGIN_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      console.log("LOGIN STATUS:", response.status);
      console.log("LOGIN OK:", response.ok);

      const result = await response.json().catch(() => null);

      console.log("LOGIN RESPONSE:", {
        success: result?.success,
        message: result?.message,
        hasToken: Boolean(result?.token),
        hasUser: Boolean(result?.user),
      });

      // ========================================
      // HANDLE SERVER ERRORS
      // ========================================

      if (!response.ok) {
        throw new Error(
          result?.message ||
            `Login failed. Server returned ${response.status}.`
        );
      }

      if (!result) {
        throw new Error("Invalid response received from server.");
      }

      // ========================================
      // VALIDATE RESPONSE
      // ========================================

      if (!result.token || !result.user) {
        throw new Error(
          result.message || "Login response is missing user or token."
        );
      }

      // ========================================
      // SAVE LOGIN INFORMATION
      // ========================================

      localStorage.setItem("token", result.token);

      localStorage.setItem(
        "user",
        JSON.stringify(result.user)
      );

      localStorage.setItem(
        "name",
        result.user.name || ""
      );

      localStorage.setItem(
        "email",
        result.user.email || email
      );

      console.log("LOGIN SUCCESSFUL");
      console.log("USER ROLE:", result.user.role);

      // ========================================
      // REDIRECT TO DASHBOARD
      // ========================================

      navigate("/", { replace: true });

    } catch (err) {
      console.error("LOGIN ERROR:", err);
      console.error("ERROR NAME:", err.name);
      console.error("ERROR MESSAGE:", err.message);

      if (
        err instanceof TypeError ||
        err.name === "AbortError"
      ) {
        setError(
          "Unable to connect to the server. Check the API URL, internet connection, and CORS settings."
        );
      } else {
        setError(
          err.message || "Unable to login. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // UI
  // ============================================

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f7f6] p-4 font-[Arial] sm:p-5">

      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">

        {/* LEFT SIDE */}

        <div className="hidden flex-col justify-between bg-gradient-to-br from-[#153b35] to-[#23745e] p-8 text-white md:flex lg:p-12">

          <div>
            <div className="flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500">
                <Pill size={27} />
              </div>

              <h1 className="text-3xl font-bold">
                Medi<span className="text-emerald-300">POS</span>
              </h1>

            </div>

            <div className="mt-20">

              <p className="text-sm font-semibold tracking-widest text-emerald-300">
                PHARMACY MANAGEMENT
              </p>

              <h2 className="mt-4 text-3xl font-bold leading-tight lg:text-4xl">
                Manage Your Pharmacy With Confidence.
              </h2>

              <p className="mt-5 leading-7 text-emerald-100/80">
                Simplify your daily operations, manage medicines,
                track sales and grow your pharmacy business.
              </p>

            </div>
          </div>

          <div className="flex items-center gap-3 text-sm text-emerald-100">
            <ShieldCheck size={21} />
            Secure Pharmacy Management System
          </div>

        </div>

        {/* RIGHT SIDE */}

        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">

          {/* MOBILE LOGO */}

          <div className="mb-10 flex items-center gap-3 md:hidden">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#153b35] text-white">
              <Pill size={24} />
            </div>

            <h1 className="text-2xl font-bold text-[#153b35]">
              MediPOS
            </h1>

          </div>

          {/* HEADING */}

          <div className="mb-8">

            <p className="text-sm font-semibold tracking-wide text-emerald-600">
              WELCOME BACK
            </p>

            <h2 className="mt-2 text-3xl font-bold text-gray-800">
              Sign In
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Enter your details to access your dashboard.
            </p>

          </div>

          {/* ERROR MESSAGE */}

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
            >

              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <p className="break-words">{error}</p>

            </div>
          )}

          {/* LOGIN FORM */}

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* EMAIL */}

            <div>

              <label
                htmlFor="email"
                className="text-sm font-semibold text-gray-700"
              >
                Email Address
              </label>

              <div className="relative mt-2">

                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                />

              </div>

            </div>

            {/* PASSWORD */}

            <div>

              <label
                htmlFor="password"
                className="text-sm font-semibold text-gray-700"
              >
                Password
              </label>

              <div className="relative mt-2">

                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-emerald-500 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
                  disabled={loading}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-gray-700 disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

            </div>

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#153b35] py-4 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#205448] disabled:cursor-not-allowed disabled:opacity-70"
            >

              {loading ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}

            </button>

          </form>

          {/* FOOTER */}

          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400">
            <ShieldCheck size={15} />
            Authorized pharmacy access only
          </div>

          <p className="mt-6 text-center text-xs text-gray-400">
            © 2026 MediPOS. All rights reserved.
          </p>

        </div>

      </div>

    </div>
  );
}

export default Login;
