import React, { useState } from "react";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import {
  FiBarChart2,
  FiBookOpen,
  FiCheckCircle,
  FiFileText,
} from "react-icons/fi";
import { signInWithPopup, signOut } from "firebase/auth";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { auth, provider } from "../utils/firebase";
import { setUserData } from "../redux/userSlice";
import { getApiErrorMessage, loginWithFirebaseToken } from "../services/api";
import img from "../assets/img1.png";
import logo from "../assets/logo.png";

const features = [
  { icon: FiBookOpen, label: "Exam notes" },
  { icon: FiBarChart2, label: "Charts" },
  { icon: FiFileText, label: "PDF library" },
];

function Auth() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleAuth = async () => {
    if (isAuthenticating) return;

    try {
      setError("");
      setIsAuthenticating(true);

      // Explicitly clear local sessions before popping open the account selector
      try {
        await signOut(auth);
      } catch {
        // Safe fallback if browser window contexts are empty
      }

      provider.setCustomParameters({ prompt: "select_account" });
      const response = await signInWithPopup(auth, provider);
      const idToken = await response.user.getIdToken();
      const user = await loginWithFirebaseToken(idToken);

      dispatch(setUserData(user));
      navigate("/", { replace: true });
    } catch (err) {
      if (
        err.code === "auth/popup-closed-by-user" ||
        err.code === "auth/cancelled-popup-request"
      ) {
        setError("");
      } else if (err.code === "auth/popup-blocked") {
        setError("Allow popups for this site to continue with Google.");
      } else {
        setError(getApiErrorMessage(err));
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-950">
      <div className="mx-auto grid min-h-screen w-full max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8">
        <section className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
          <div>
            <div className="flex items-center gap-3">
              <img src={logo} alt="ExamNotes AI" className="h-10 w-10" />
              <div>
                <h1 className="text-xl font-semibold">ExamNotes AI</h1>
                <p className="text-sm text-slate-500">
                  Professional study workspace
                </p>
              </div>
            </div>

            <div className="mt-16 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                Secure access
              </p>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
                Sign in to generate and manage your notes.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Your account is protected with Firebase Authentication. The
                backend receives a verified Firebase token before creating a
                secure session.
              </p>
            </div>
          </div>

          <div className="mt-10">
            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isAuthenticating}
              className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
            >
              <FcGoogle className="h-5 w-5" />
              {isAuthenticating ? "Signing in" : "Continue with Google"}
            </button>

            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              {features.map((feature) => (
                <div
                  key={feature.label}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600"
                >
                  <feature.icon className="h-4 w-4 text-teal-700" />
                  {feature.label}
                </div>
              ))}
            </div>
          </div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative hidden overflow-hidden rounded-lg border border-slate-200 bg-slate-950 lg:block"
        >
          <img
            src={img}
            alt="Generated notes preview"
            className="h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent p-8 text-white">
            <div className="mb-4 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold backdrop-blur">
              <FiCheckCircle className="h-4 w-4 text-teal-300" />
              Firebase Auth ready
            </div>
            <h3 className="max-w-xl text-3xl font-semibold tracking-tight">
              Generate once, save to your library, download from Firebase
              Storage.
            </h3>
          </div>
        </motion.section>
      </div>
    </main>
  );
}

export default Auth;
