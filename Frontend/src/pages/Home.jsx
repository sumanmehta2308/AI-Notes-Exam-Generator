import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FiArrowRight,
  FiBookOpen,
  FiCpu,
  FiCreditCard,
  FiFileText,
} from "react-icons/fi";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import img from "../assets/img1.png";

function Home() {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.user);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-white">
      <NavBar />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-[#121218] to-[#0d0d12] p-8 shadow-2xl"
          >
            <span className="w-fit rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-indigo-300">
              Workspace Dashboard
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Welcome back
              {userData?.name ? `, ${userData.name.split(" ")[0]}` : ""}.
            </h1>

            <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-zinc-400">
              Generate structured exam notes, Mermaid diagrams, analytics
              charts, and printable PDFs. Backed by Redis SHA-256 deduplication
              and BullMQ background workers for zero-lag performance.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate("/notes")}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-95"
              >
                Start Generating
                <FiArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="inline-flex h-12 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-6 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                Open Library
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="hidden overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 sm:block"
          >
            <img
              src={img}
              alt="ExamNotes AI preview"
              className="h-full w-full object-cover opacity-75"
            />
          </motion.div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <WorkflowItem
            icon={FiBookOpen}
            title="Exam-Ready Notes"
            text="Structured definitions, key points, short/long questions, and revision mode."
          />
          <WorkflowItem
            icon={FiFileText}
            title="Cloudinary CDN PDFs"
            text="PDFs are compiled once with distributed Redis locks and served via global CDN."
          />
          <WorkflowItem
            icon={FiCpu}
            title="Async Queue + Cache"
            text="BullMQ workers + SHA-256 prompt caching handle traffic spikes without blocking."
          />
          <WorkflowItem
            icon={FiCreditCard}
            title="Idempotent Credits"
            text="Razorpay checkout with HMAC-SHA256 verification and atomic credit updates."
          />
        </section>
      </main>

      <Footer />
    </div>
  );
}

function WorkflowItem({ icon: Icon, title, text }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111116] p-5 transition hover:border-indigo-500/40">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-bold text-white">{title}</h3>
      </div>
      <p className="mt-3 text-xs leading-6 text-zinc-400">{text}</p>
    </div>
  );
}

export default Home;
