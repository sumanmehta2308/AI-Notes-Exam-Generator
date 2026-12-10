import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { updateCredits } from "../redux/userSlice.js";
import {
  generateNotesApi,
  downloadPdf,
  getSingleNoteApi,
  getJobStatusApi,
} from "../services/api.js";
import NavBar from "../components/NavBar.jsx";
import Footer from "../components/Footer.jsx";
import Form from "../components/Form.jsx";
import MermaidSetup from "../components/MermaidSetup.jsx";
import ReChartSetup from "../components/ReChartSetup.jsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function Notes() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const noteId = searchParams.get("id");

  const [generatedNotes, setGeneratedNotes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [progressMessage, setProgressMessage] = useState("");
  const [isCacheHit, setIsCacheHit] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const pollTimerRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  useEffect(() => {
    const fetchExistingNote = async () => {
      if (skipNextFetchRef.current) {
        skipNextFetchRef.current = false;
        return;
      }
      if (noteId) {
        setLoading(true);
        setError("");
        setIsCacheHit(false);
        try {
          const data = await getSingleNoteApi(noteId);
          setGeneratedNotes(data.content);
        } catch {
          setError("Failed to load this note. It may have been deleted.");
        } finally {
          setLoading(false);
        }
      } else {
        setGeneratedNotes(null);
        setIsCacheHit(false);
      }
    };
    fetchExistingNote();
  }, [noteId]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  const pollJobStatus = async (jobId) => {
    try {
      const res = await getJobStatusApi(jobId);

      if (!res) {
        throw new Error("No response received from server.");
      }

      const { state, result, failedReason, progress: jobProgress } = res;

      if (typeof jobProgress === "number" && jobProgress > 0) {
        setProgress(jobProgress);
      }

      switch (state) {
        case "delayed":
        case "waiting":
        case "active":
          setProgressMessage(
            state === "waiting"
              ? "Queued in BullMQ worker..."
              : state === "delayed"
              ? "Rate limit reached, retrying automatically..."
              : "Generating structured notes with Gemini AI..."
          );

          pollTimerRef.current = setTimeout(() => {
            pollJobStatus(jobId);
          }, 1200);
          break;

        case "completed":
          if (!result) {
            throw new Error("Result not found.");
          }

          setProgress(100);
          setGeneratedNotes(result.content);
          setLoading(false);
          skipNextFetchRef.current = true;
          navigate(`/notes?id=${result.noteId}`, { replace: true });
          break;

        case "failed":
          throw new Error(failedReason || "Failed to generate notes.");

        default:
          throw new Error(`Unknown job status: ${state}`);
      }
    } catch (err) {
      setLoading(false);
      setError(
        err?.response?.data?.message || err.message || "An error occurred"
      );
    }
  };

  const handleGenerate = async (formData) => {
    setLoading(true);
    setError("");
    setGeneratedNotes(null);
    setIsCacheHit(false);
    setProgress(10);

    try {
      const responseData = await generateNotesApi(formData);

      if (responseData.success) {
        if (responseData.remainingCredits !== undefined) {
          dispatch(updateCredits(responseData.remainingCredits));
        }

        if (responseData.jobId) {
          pollJobStatus(responseData.jobId);
        } else if (responseData.data) {
          setProgress(100);
          setIsCacheHit(Boolean(responseData.cached));
          setGeneratedNotes(responseData.data);
          setLoading(false);
          skipNextFetchRef.current = true;
          navigate(`/notes?id=${responseData.noteId}`, { replace: true });
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to start generation. Please check credits or try again."
      );
      setLoading(false);
    }
  };

  const handlePdfDownload = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await downloadPdf(generatedNotes, noteId);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-white font-sans selection:bg-indigo-500/30">
      <NavBar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {generatedNotes && (
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setGeneratedNotes(null);
                setIsCacheHit(false);
                navigate("/notes");
              }}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-indigo-500 transition active:scale-95"
            >
              + New Note
            </button>

            <button
              type="button"
              onClick={() => navigate("/history")}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-white/10 transition"
            >
              My Library
            </button>
          </div>
        )}

        {!noteId && !generatedNotes && (
          <Form onSubmit={handleGenerate} loading={loading} />
        )}

        <AnimatePresence>
          {loading && !noteId && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mt-8 rounded-2xl border border-white/10 bg-[#111116] p-6"
            >
              <div className="mb-3 flex items-end justify-between">
                <h4 className="font-bold text-indigo-400">
                  {progressMessage || "AI Processing..."}
                </h4>
                <span className="text-2xl font-black text-white">
                  {progress}%
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full border border-white/5 bg-black/50">
                <motion.div
                  className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div className="mt-8 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-center font-bold text-red-400">
            ⚠️ {error}
          </div>
        )}

        <AnimatePresence>
          {generatedNotes && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 overflow-hidden rounded-3xl bg-white text-gray-800 shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
            >
              <div className="bg-slate-900 p-8 text-white">
                <div className="grid items-center gap-8 md:grid-cols-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                        Analysis Result
                      </span>
                      {isCacheHit && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-0.5 text-xs font-bold text-emerald-300">
                          ⚡ Instant Cache Hit (&lt;50ms)
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 mb-4 text-4xl font-black">
                      Exam Intelligence
                    </h2>
                    <div className="inline-flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 p-4">
                      <span className="text-3xl">🔥</span>
                      <div>
                        <p className="text-xs uppercase text-gray-400">
                          Importance Score
                        </p>
                        <p className="text-xl font-bold tracking-tighter text-yellow-400">
                          {generatedNotes.importance || "High"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {generatedNotes.chartData &&
                    generatedNotes.chartData.dataPoints?.length > 0 && (
                      <div className="rounded-2xl bg-white/5 p-4">
                        <ReChartSetup data={generatedNotes.chartData} />
                      </div>
                    )}
                </div>
              </div>

              <div className="p-8 lg:p-12">
                <div className="mb-12 grid gap-6 md:grid-cols-2">
                  {generatedNotes.shortQuestions?.length > 0 && (
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
                      <h4 className="mb-4 flex items-center gap-2 font-black text-indigo-800">
                        <div className="h-6 w-2 rounded-full bg-indigo-600" />
                        Short Questions
                      </h4>
                      <ul className="space-y-3">
                        {generatedNotes.shortQuestions.map((q, i) => (
                          <li
                            key={i}
                            className="flex gap-2 text-sm font-medium text-slate-700"
                          >
                            <span className="font-bold text-indigo-400">
                              {i + 1}.
                            </span>
                            <span>{q}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedNotes.longQuestions?.length > 0 && (
                    <div className="rounded-2xl border border-purple-100 bg-purple-50 p-6">
                      <h4 className="mb-4 flex items-center gap-2 font-black text-purple-800">
                        <div className="h-6 w-2 rounded-full bg-purple-600" />
                        Long Questions
                      </h4>
                      <ul className="space-y-3">
                        {generatedNotes.longQuestions.map((q, i) => (
                          <li
                            key={i}
                            className="flex gap-2 text-sm font-medium text-slate-700"
                          >
                            <span className="font-bold text-purple-400">
                              {i + 1}.
                            </span>
                            <span>{q}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                  <h3 className="text-3xl font-black text-slate-800">
                    Detailed Notes
                  </h3>
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={handlePdfDownload}
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-indigo-700 hover:shadow-lg disabled:opacity-50"
                  >
                    📄 {downloadingPdf ? "Preparing PDF..." : "Download PDF"}
                  </button>
                </div>

                <article className="prose prose-lg prose-indigo max-w-none prose-headings:font-black prose-p:text-slate-600 prose-li:text-slate-600">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {generatedNotes.notes}
                  </ReactMarkdown>
                </article>

                {generatedNotes.mermaidChart && (
                  <div className="mt-16 border-t border-gray-100 pt-16">
                    <div className="mb-8 text-center">
                      <span className="rounded-full bg-indigo-100 px-4 py-1 text-xs font-black uppercase tracking-widest text-indigo-700">
                        Visual Concept Map
                      </span>
                      <h3 className="mt-2 text-2xl font-black text-slate-800">
                        Diagrammatic Representation
                      </h3>
                    </div>
                    <MermaidSetup diagram={generatedNotes.mermaidChart} />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}

export default Notes;
