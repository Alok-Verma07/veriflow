import { useState } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

function LoginPage({ onLogin }) {
  const [activeForm, setActiveForm] = useState("Login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  function switchForm(form) {
    setActiveForm(form);
    setError("");
    setSuccess("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (activeForm === "Signup") {
      if (!formData.name.trim()) {
        setError("Please enter your full name.");
        return;
      }

      if (formData.password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      setSuccess(
        "Registration UI validated. Account creation requires backend integration.",
      );

      return;
    }

    if (!formData.password) {
      setError("Please enter your password.");
      return;
    }

    // Demonstration only: no credentials are authenticated.
    if (onLogin) {
      onLogin();
    }
  }

  const inputClass =
    "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-2">
        {/* Left Brand Section */}
        <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:flex">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
                <ShieldCheck size={25} />
              </div>

              <div>
                <h1 className="text-lg font-semibold">Assurance</h1>
                <p className="text-xs text-slate-400">Security Orchestrator</p>
              </div>
            </div>

            <div className="mt-24">
              <h2 className="max-w-sm text-3xl font-semibold leading-tight">
                Application security testing, organized in one place.
              </h2>

              <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
                Manage projects, monitor test executions and review security
                findings through a unified workspace.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-5">
            <p className="text-xs text-slate-500">
              Application Assurance & Security Testing Platform
            </p>
          </div>
        </div>

        {/* Right Form Section */}
        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            {/* Mobile Brand */}
            <div className="mb-9 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShieldCheck size={22} />
              </div>

              <div>
                <h1 className="font-semibold text-slate-900">Assurance</h1>
                <p className="text-xs text-slate-500">Security Orchestrator</p>
              </div>
            </div>

            {/* Heading */}
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                {activeForm === "Login"
                  ? "Welcome back"
                  : "Create your account"}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {activeForm === "Login"
                  ? "Sign in to access your security workspace."
                  : "Get started with your Assurance workspace."}
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {/* Full Name */}
              {activeForm === "Signup" && (
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Full Name
                  </label>

                  <div className="relative mt-2">
                    <UserRound
                      size={17}
                      className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      name="name"
                      value={formData.name}
                      onChange={updateField}
                      placeholder="Enter your full name"
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
                <label className="text-sm font-medium text-slate-700">
                  Email Address
                </label>

                <div className="relative mt-2">
                  <Mail
                    size={17}
                    className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={updateField}
                    placeholder="you@example.com"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-700">
                    Password
                  </label>

                  {activeForm === "Login" && (
                    <button
                      type="button"
                      onClick={() =>
                        setError(
                          "Password recovery will be available after backend integration.",
                        )
                      }
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>

                <div className="relative mt-2">
                  <LockKeyhole
                    size={17}
                    className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={updateField}
                    placeholder="Enter your password"
                    className={`${inputClass} pl-10 pr-11`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              {activeForm === "Signup" && (
                <div>
                  <label className="text-sm font-medium text-slate-700">
                    Confirm Password
                  </label>

                  <div className="relative mt-2">
                    <LockKeyhole
                      size={17}
                      className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={updateField}
                      placeholder="Confirm your password"
                      className={`${inputClass} pl-10 pr-11`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Success */}
              {success && (
                <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                  {success}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                {activeForm === "Login" ? "Sign In" : "Create Account"}

                <ArrowRight size={16} />
              </button>
            </form>

            {/* Form Switch */}
            <div className="mt-8 border-t border-slate-100 pt-6 text-center">
              <p className="text-sm text-slate-500">
                {activeForm === "Login"
                  ? "Don't have an account?"
                  : "Already have an account?"}

                <button
                  onClick={() =>
                    switchForm(activeForm === "Login" ? "Signup" : "Login")
                  }
                  className="ml-1 font-semibold text-blue-600 hover:text-blue-700"
                >
                  {activeForm === "Login" ? "Sign Up" : "Sign In"}
                </button>
              </p>
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">
              © 2026 Assurance. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
