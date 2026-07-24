import axios from "axios";
import { signOut as firebaseSignOut } from "firebase/auth";
import { auth } from "../utils/firebase";
import { setUserData } from "../redux/userSlice";

let storeReference; // Holds dynamic store reference to avoid circular dependencies

export const injectStore = (store) => {
  storeReference = store;
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || "http://localhost:8000",
  withCredentials: true,
  timeout: 30000,
});

// Response Interceptor: Catches 401s on refresh and cleans out persistent storage bugs
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      try {
        await firebaseSignOut(auth);
      } catch {
        // Quietly fail if Firebase session was already dead
      }
      if (storeReference) {
        storeReference.dispatch(setUserData(null));
      }
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

export const shouldShowPurchasePrompt = (error) => {
  const status = error?.response?.status;
  const message = getApiErrorMessage(error).toLowerCase();

  return (
    status === 402 ||
    status === 403 ||
    status === 429 ||
    message.includes("credit") ||
    message.includes("coin") ||
    message.includes("quota") ||
    message.includes("limit") ||
    message.includes("purchase")
  );
};

export const normalizeNoteResponse = (payload) => {
  if (!payload) return null;

  if (payload.data?.content) {
    return {
      noteId: payload.data.noteId || payload.data._id,
      topic: payload.data.topic,
      content: payload.data.content,
      pdfUrl: payload.data.pdfUrl || "",
      createdAt: payload.data.createdAt,
    };
  }

  if (payload.content) {
    return {
      noteId: payload.noteId || payload._id,
      topic: payload.topic,
      content: payload.content,
      pdfUrl: payload.pdfUrl || "",
      createdAt: payload.createdAt,
    };
  }

  return {
    noteId: payload.noteId,
    topic: payload.topic,
    content: payload.data || payload,
    pdfUrl: payload.pdfUrl || payload.downloadUrl || "",
    createdAt: payload.createdAt,
  };
};

export const loginWithFirebaseToken = async (idToken) => {
  const result = await api.post("/auth/google", { idToken });
  return result.data;
};

export const logoutApi = async () => {
  try {
    await api.post("/auth/logout");
  } catch {
    await api.get("/auth/logout");
  }
};

export const getCurrentUser = async (dispatch) => {
  try {
    const result = await api.get("/user/currentUser");
    dispatch(setUserData(result.data));
    return true;
  } catch {
    dispatch(setUserData(null));
    return false;
  }
};

export const generateNotesApi = async (payload) => {
  const result = await api.post("/notes/generate-notes", payload, {
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
    },
  });
  return result.data;
};

export const getGenerationStatusApi = async (jobId) => {
  const result = await api.get(`/notes/job/${jobId}`);
  return result.data;
};

export const getHistoryApi = async () => {
  const result = await api.get("/history/my-notes");
  return result.data;
};

export const deleteHistoryApi = async (id) => {
  const result = await api.delete(`/history/delete/${id}`);
  return result.data;
};

export const getSingleNoteApi = async (id) => {
  const result = await api.get(`/notes/${id}`);
  return normalizeNoteResponse(result.data);
};

export const createOrderApi = async (amount) => {
  const result = await api.post("/credit/order", { amount });
  return result.data;
};

export const verifyPaymentApi = async (payload) => {
  const result = await api.post("/credit/verify", payload);
  return result.data;
};

export const getTransactionHistoryApi = async () => {
  const result = await api.get("/credit/history");
  return result.data;
};

export const getPdfDownloadUrl = async ({ noteId, result, topic }) => {
  const response = await api.post("/pdf/generate-pdf", {
    noteId,
    result,
    topic,
  });

  return response.data.downloadUrl;
};

// Example fix for api.js
export const downloadPdf = async (noteData, noteId = null) => {
  try {
    // If a noteId is provided, the backend will fetch the cached PDF to save time.
    // Otherwise, it generates a fresh one using the result data.
    const payload = noteId
      ? { noteId }
      : { result: noteData, topic: noteData?.topic || "ExamNotesAI" };

    // Use the authenticated 'api' instance
    const response = await api.post("/pdf/generate-pdf", payload);
    const downloadUrl = response.data.downloadUrl;

    if (!downloadUrl) {
      throw new Error("No download URL returned from server.");
    }

    // Programmatically trigger the browser download
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.download = "ExamNotesAI.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();

    return downloadUrl;
  } catch (error) {
    console.error(
      "PDF Generation failed:",
      error.response?.data || error.message
    );
    alert("Could not generate PDF. Please try again.");
    return null;
  }
};
export const getJobStatusApi = async (jobId) => {
  const result = await api.get(`/notes/job/${jobId}`);
  return result.data;
};

export default api;
