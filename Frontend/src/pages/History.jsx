import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { getHistoryApi, deleteHistoryApi } from "../services/api.js";
import NavBar from "../components/NavBar.jsx";
import Footer from "../components/Footer.jsx";

function History() {
  const navigate = useNavigate();
  const [historyNotes, setHistoryNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteHistoryApi(id);
      setHistoryNotes((prev) => prev.filter((note) => note._id !== id));
      setSuccessMessage("Note deleted from library.");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      console.error("Delete Error:", err);
      setError("Failed to delete note.");
    }
  };

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await getHistoryApi();
        if (response.success) setHistoryNotes(response.data);
      } catch {
        setError("Failed to load history.");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#09090b] text-white">
      <NavBar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between border-b border-white/10 pb-5 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">
              Your Saved Library
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Click any note to view full markdown, diagrams, or export PDF.
            </p>
          </div>
          <button
            onClick={() => navigate("/notes")}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
          >
            + New Note
          </button>
        </div>

        <AnimatePresence>
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-center text-sm font-semibold text-emerald-300"
            >
              ✓ {successMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <p className="text-zinc-400">Loading your library...</p>
        ) : error ? (
          <p className="text-red-400">{error}</p>
        ) : historyNotes.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111116] p-12 text-center">
            <p className="text-zinc-400">
              You haven't generated any notes yet.
            </p>
            <button
              onClick={() => navigate("/notes")}
              className="mt-4 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-black hover:bg-zinc-200"
            >
              Generate Your First Note
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {historyNotes.map((note, index) => (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                key={note._id}
                onClick={() => navigate(`/notes?id=${note._id}`)}
                className="group rounded-2xl border border-white/10 bg-[#111116] p-5 hover:border-indigo-500/40 transition cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition line-clamp-1">
                      {note.topic}
                    </h3>
                    <span className="text-[11px] text-zinc-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md whitespace-nowrap">
                      {new Date(note.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-zinc-400 mb-5">
                    {note.classLevel && (
                      <span className="rounded-md bg-white/5 px-2.5 py-1">
                        {note.classLevel}
                      </span>
                    )}
                    {note.examType && (
                      <span className="rounded-md bg-white/5 px-2.5 py-1">
                        {note.examType}
                      </span>
                    )}
                    {note.servedFromCache && (
                      <span className="rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 px-2.5 py-1">
                        ⚡ Cached
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/5">
                  {note.pdfUrl && (
                    <a
                      href={note.pdfUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="px-3.5 py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 hover:bg-indigo-500 hover:text-white transition font-semibold text-xs"
                    >
                      📄 PDF
                    </a>
                  )}
                  <button
                    onClick={(e) => handleDelete(e, note._id)}
                    className="px-3.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition font-semibold text-xs"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default History;
