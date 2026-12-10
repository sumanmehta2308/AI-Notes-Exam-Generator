import React from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";

function Footer() {
  const navigate = useNavigate();

  return (
    <footer className="border-t border-white/10 bg-[#09090b]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-3 text-left"
        >
          <img src={logo} alt="ExamNotes AI" className="h-7 w-7 opacity-90" />
          <span>
            <span className="block text-sm font-semibold text-white">
              ExamNotes.AI
            </span>
            <span className="block text-xs text-zinc-500">
              High-concurrency AI notes engine • Redis + BullMQ + Cloudinary CDN
            </span>
          </span>
        </button>

        <div className="flex flex-wrap gap-2 text-xs font-medium text-zinc-400">
          <button
            type="button"
            onClick={() => navigate("/notes")}
            className="rounded-lg px-3 py-1.5 hover:bg-white/5 hover:text-white transition"
          >
            Generator
          </button>
          <button
            type="button"
            onClick={() => navigate("/history")}
            className="rounded-lg px-3 py-1.5 hover:bg-white/5 hover:text-white transition"
          >
            Library
          </button>
          <button
            type="button"
            onClick={() => navigate("/price")}
            className="rounded-lg px-3 py-1.5 hover:bg-white/5 hover:text-white transition"
          >
            Credits
          </button>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
