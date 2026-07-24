import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FiBookOpen,
  FiClock,
  FiCreditCard,
  FiLogOut,
  FiMenu,
  FiUser,
  FiX,
  FiDownload,
} from "react-icons/fi";
import logo from "../assets/logo.png";
import { setUserData } from "../redux/userSlice";
import { logoutApi } from "../services/api";

// Removed History from main nav to keep it clean; it's now in the profile dropdown
const navItems = [
  { label: "Generator", path: "/notes", icon: FiBookOpen },
  { label: "Credits", path: "/price", icon: FiCreditCard },
];

function NavBar() {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const credits = Number(userData?.credits || 0);
  const isFreeMode = credits <= 0;

  const handleSignOut = async () => {
    try {
      await logoutApi();
    } finally {
      dispatch(setUserData(null));
      navigate("/auth", { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-3 text-left"
          aria-label="Go to dashboard"
        >
          <img src={logo} alt="ExamNotes AI" className="h-9 w-9" />
          <span className="hidden sm:block">
            <span className="block text-base font-semibold text-slate-950">
              ExamNotes AI
            </span>
            <span className="block text-[10px] uppercase tracking-wider text-slate-500">
              Study Workspace
            </span>
          </span>
        </button>

        <nav className="hidden items-center gap-2 md:flex">
          {navItems.map((item) => (
            <NavItem key={item.path} {...item} />
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/price")}
            className={`hidden min-h-9 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition sm:flex ${
              isFreeMode
                ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <FiCreditCard className="h-4 w-4" />
            {credits} Credits
          </button>

          {/* Profile Dropdown Container */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 transition-all hover:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              {userData?.avatar ? (
                <img
                  src={userData.avatar}
                  alt={userData?.name || "User"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <FiUser className="h-5 w-5 text-slate-600" />
              )}
            </button>

            <AnimatePresence>
              {profileMenuOpen && (
                <>
                  {/* Invisible overlay to detect clicks outside */}
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl border border-slate-200 bg-white py-2 shadow-lg z-40"
                  >
                    <div className="border-b border-slate-100 px-4 pb-2 pt-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {userData?.name || "My Account"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {userData?.email || "user@example.com"}
                      </p>
                    </div>

                    <div className="py-1">
                      <DropdownItem
                        icon={FiClock}
                        label="Generation History"
                        onClick={() => {
                          navigate("/history");
                          setProfileMenuOpen(false);
                        }}
                      />
                      <DropdownItem
                        icon={FiDownload}
                        label="Downloaded PDFs"
                        onClick={() => {
                          navigate("/downloads");
                          setProfileMenuOpen(false);
                        }}
                      />
                    </div>

                    <div className="border-t border-slate-100 py-1">
                      <DropdownItem
                        icon={FiLogOut}
                        label="Sign out"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          handleSignOut();
                        }}
                        danger
                      />
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-slate-200 bg-white md:hidden overflow-hidden"
          >
            <div className="space-y-1 px-4 py-3">
              {navItems.map((item) => (
                <NavItem
                  key={item.path}
                  {...item}
                  onClick={() => setMenuOpen(false)}
                />
              ))}
              <div className="my-2 h-px bg-slate-100" />
              <NavItem
                label="History"
                path="/history"
                icon={FiClock}
                onClick={() => setMenuOpen(false)}
              />
              <NavItem
                label="Downloads (PDF)"
                path="/downloads"
                icon={FiDownload}
                onClick={() => setMenuOpen(false)}
              />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  handleSignOut();
                }}
                className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                <FiLogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function NavItem({ label, path, icon: Icon, onClick }) {
  return (
    <NavLink
      to={path}
      onClick={onClick}
      className={({ isActive }) =>
        `flex min-h-9 items-center gap-2 rounded-lg border px-3 py-2 md:py-0 text-sm font-semibold transition-all duration-200 ${
          isActive
            ? "border-teal-300 bg-teal-50 text-teal-900"
            : "border-transparent text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
        }`
      }
    >
      <Icon className="h-4 w-4" />
      {label}
    </NavLink>
  );
}

function DropdownItem({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
        danger
          ? "text-red-600 hover:bg-red-50"
          : "text-slate-700 hover:bg-slate-50 hover:text-teal-700"
      }`}
    >
      <Icon
        className={`h-4 w-4 ${danger ? "text-red-600" : "text-slate-400"}`}
      />
      <span className="font-medium">{label}</span>
    </button>
  );
}

export default NavBar;
