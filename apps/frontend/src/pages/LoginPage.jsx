import { useState } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";

function LoginPage({ onLogin }) {
  const [activeForm, setActiveForm] = useState("Login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
    setError("");
  }

  function switchForm(form) {
    setActiveForm(form);
    setError("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  function fillDemoAdmin() {
    setActiveForm("Login");
    setFormData({
      name: "",
      email: "smoke-admin@veriflow.dev",
      password: "Password123!",
      confirmPassword: "",
    });
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      if (activeForm === "Signup") {
        if (!formData.name.trim()) {
          setError("Please enter your full name.");
          setLoading(false);
          return;
        }
        if (formData.password.length < 8) {
          setError("Password must contain at least 8 characters.");
          setLoading(false);
          return;
        }
        if (formData.password !== formData.confirmPassword) {
          setError("Passwords do not match.");
          setLoading(false);
          return;
        }

        await api.register(formData.email.trim(), formData.password, formData.name.trim());
        const loginRes = await api.login(formData.email.trim(), formData.password);
        onLogin?.(loginRes.user);
        return;
      }

      const res = await api.login(formData.email.trim(), formData.password);
      onLogin?.(res.user);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-2">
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
                Manage projects, dispatch distributed Playwright, Trivy, Semgrep, ZAP and k6 runs, and review security findings in real time.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-5">
            <p className="text-xs text-slate-500">Veriflow Distributed Security Testing Platform</p>
          </div>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <div className="w-full max-w-md">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  {activeForm === "Login" ? "Welcome back" : "Create your account"}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {activeForm === "Login"
                    ? "Sign in to access your security workspace."
                    : "Sign up to create a Security Tester workspace account."}
                </p>
              </div>

              <button
                type="button"
                onClick={fillDemoAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
              >
                <Sparkles size={13} />
                Demo Admin
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {activeForm === "Signup" && (
                <div>
                  <label className="text-sm font-medium text-slate-700">Full Name</label>
                  <div className="relative mt-2">
                    <UserRound size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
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

              <div>
                <label className="text-sm font-medium text-slate-700">Email Address</label>
                <div className="relative mt-2">
                  <Mail size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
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

              <div>
                <label className="text-sm font-medium text-slate-700">Password</label>
                <div className="relative mt-2">
                  <LockKeyhole size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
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

              {activeForm === "Signup" && (
                <div>
                  <label className="text-sm font-medium text-slate-700">Confirm Password</label>
                  <div className="relative mt-2">
                    <LockKeyhole size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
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
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? "Authenticating..." : activeForm === "Login" ? "Sign In" : "Create Account"}
                <ArrowRight size={16} />
              </button>
            </form>

            <div className="mt-8 border-t border-slate-100 pt-6 text-center">
              <p className="text-sm text-slate-500">
                {activeForm === "Login" ? "Don't have an account?" : "Already have an account?"}
                <button
                  onClick={() => switchForm(activeForm === "Login" ? "Signup" : "Login")}
                  className="ml-1 font-semibold text-blue-600 hover:text-blue-700"
                >
                  {activeForm === "Login" ? "Sign Up" : "Sign In"}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
