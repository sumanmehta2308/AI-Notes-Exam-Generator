import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FiArrowRight,
  FiBookOpen,
  FiClock,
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
    // Locked to exactly 1 screen height
    <div className="flex h-screen flex-col overflow-hidden bg-[#f6f7fb] text-slate-950">
      <NavBar />

      {/* 'justify-center' keeps everything perfectly centered without massive gaps */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center gap-8 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Hero Section */}
        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col justify-center rounded-xl border border-slate-200 bg-white p-8 shadow-sm"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700">
              Workspace Dashboard
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Welcome back
              {userData?.name ? `, ${userData.name.split(" ")[0]}` : ""}.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
              Generate structured notes, diagrams, charts, and cached PDFs from
              one workspace. AI generation runs through the backend queue so the
              interface stays responsive.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate("/notes")}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-slate-950 px-6 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Start generating
                <FiArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/history")}
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-slate-300 px-6 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Open library
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="hidden overflow-hidden rounded-xl border border-slate-200 bg-slate-950 shadow-sm sm:block lg:h-72"
          >
            <img
              src={img}
              alt="ExamNotes AI preview"
              className="h-full w-full object-cover opacity-80"
            />
          </motion.div>
        </section>

        {/* Workflow Items - Tightly packed below the hero */}
        <section className="grid gap-4 lg:grid-cols-4">
          <WorkflowItem
            icon={FiBookOpen}
            title="Notes"
            text="Topic-aware summaries, short questions, long questions, and revision sections."
          />
          <WorkflowItem
            icon={FiFileText}
            title="PDFs"
            text="Generated PDFs are uploaded once and reused through Firebase Storage URLs."
          />
          <WorkflowItem
            icon={FiClock}
            title="Queue"
            text="Requests move through BullMQ workers instead of blocking the API."
          />
          <WorkflowItem
            icon={FiCreditCard}
            title="Credits"
            text="Paid credits unlock normal generation; zero-credit users stay on free quota."
          />
        </section>
      </main>

      <Footer />
    </div>
  );
}

// Kept only the WorkflowItem component since StatusPanel is removed
function WorkflowItem({ icon: Icon, title, text }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md">
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 text-teal-700" />
        <h3 className="text-base font-semibold text-slate-950">{title}</h3>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
    </div>
  );
}

export default Home;
