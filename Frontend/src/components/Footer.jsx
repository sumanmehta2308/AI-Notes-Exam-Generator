import React from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";

function Footer() {
  const navigate = useNavigate();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-3 text-left"
        >
          <img src={logo} alt="ExamNotes AI" className="h-8 w-8" />
          <span>
            <span className="block text-sm font-semibold text-slate-950">
              ExamNotes AI
            </span>
            <span className="block text-xs text-slate-500">
              Built for focused academic preparation.
            </span>
          </span>
        </button>

        <div className="flex flex-wrap gap-2 text-sm">
          <button
            type="button"
            onClick={() => navigate("/notes")}
            className="rounded-lg px-3 py-2 font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          >
            Generator
          </button>
          <button
            type="button"
            onClick={() => navigate("/history")}
            className="rounded-lg px-3 py-2 font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          >
            History
          </button>
          <button
            type="button"
            onClick={() => navigate("/price")}
            className="rounded-lg px-3 py-2 font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
          >
            Credits
          </button>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
