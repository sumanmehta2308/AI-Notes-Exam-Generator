import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { updateCredits } from "../redux/userSlice.js";
import { api, getTransactionHistoryApi } from "../services/api.js";

function Price() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.user);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [transactions, setTransactions] = useState([]);

  // Restored plans with descriptions and features
  const plans = [
    {
      id: "basic",
      name: "Starter",
      price: "₹100",
      amount: 100,
      credits: 50,
      description: "For quick assignments & revisions.",
      features: ["50 AI Generations", "Standard Speed", "Basic Text Notes"],
    },
    {
      id: "pro",
      name: "Pro Plan",
      price: "₹200",
      amount: 200,
      credits: 80,
      popular: true,
      description: "Ideal for mid-terms & projects.",
      features: [
        "80 AI Generations",
        "Priority Speed",
        "Include Diagrams & Charts",
      ],
    },
    {
      id: "premium",
      name: "Premium",
      price: "₹500",
      amount: 500,
      credits: 300,
      description: "Best for heavy users & final exams.",
      features: ["300 AI Generations", "Ultra-fast Speed", "Advanced Formats"],
    },
  ];

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    const fetchTxHistory = async () => {
      try {
        const res = await getTransactionHistoryApi();
        if (res.success) setTransactions(res.data);
      } catch (err) {
        console.error("Failed to load transaction history");
      }
    };
    fetchTxHistory();
  }, []);

  const handlePurchase = async (amount) => {
    setLoading(true);
    setMessage("");

    if (!window.Razorpay) {
      setMessage("Payment gateway loading...");
      setLoading(false);
      return;
    }

    try {
      const { data: orderData } = await api.post("/credit/order", { amount });

      if (!orderData.success) {
        setMessage("Failed to initialize payment.");
        setLoading(false);
        return;
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: "INR",
        name: "ExamNotes AI",
        description: "AI Generation Credits",
        order_id: orderData.orderId,
        handler: async function (response) {
          try {
            const verifyRes = await api.post("/credit/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              creditsToAdd: orderData.creditsToAdd,
            });

            if (verifyRes.data.success) {
              dispatch(updateCredits(verifyRes.data.newBalance));
              navigate("/payment-success");
            } else {
              navigate("/payment-failed");
            }
          } catch (error) {
            navigate("/payment-failed");
          }
        },
        prefill: {
          name: userData?.name || "User",
          email: userData?.email || "",
        },
        theme: { color: "#4f46e5" },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on("payment.failed", () => navigate("/payment-failed"));
      razorpayInstance.open();
    } catch (error) {
      setMessage(error.response?.data?.message || "Transaction failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white px-6 py-6 flex flex-col">
      {/* Header */}
      <header className="max-w-5xl w-full mx-auto flex justify-between items-center mb-6">
        <button
          onClick={() => navigate(-1)}
          className="text-lg font-semibold hover:text-gray-300 transition"
        >
          ⬅ Back
        </button>
        <div className="px-4 py-1.5 text-sm rounded-full border border-white/20 bg-white/5">
          💎 Credits:{" "}
          <span className="font-bold text-green-400">
            {userData?.credits || 0}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto flex-1 flex flex-col">
        <h2 className="text-3xl font-bold mb-6 text-center">Top Up Credits</h2>

        {message && (
          <div className="mb-4 text-center bg-red-500/20 text-red-400 border border-red-500/30 py-2 rounded-lg text-sm">
            {message}
          </div>
        )}

        {/* Pricing Blocks - Compact with Text */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative bg-white/5 border hover:-translate-y-1 hover:bg-white/10 transition-all rounded-xl p-5 flex flex-col text-left ${
                plan.popular
                  ? "border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                  : "border-white/10 hover:border-gray-400"
              }`}
            >
              {plan.popular && (
                <span className="absolute top-0 right-4 -translate-y-1/2 bg-blue-500 text-white px-2 py-0.5 text-[10px] font-bold rounded-full tracking-wider">
                  POPULAR
                </span>
              )}

              <h3 className="text-xl font-semibold text-gray-100">
                {plan.name}
              </h3>
              <p className="text-xs text-gray-400 mt-1 mb-3 min-h-[32px]">
                {plan.description}
              </p>

              <div className="text-3xl font-bold text-blue-400 mb-4">
                {plan.price}{" "}
                <span className="text-sm font-normal text-gray-400">
                  / {plan.credits} cr
                </span>
              </div>

              <ul className="flex-1 space-y-2 mb-6">
                {plan.features.map((feature, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-gray-300"
                  >
                    <svg
                      className="w-4 h-4 text-green-400 shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                disabled={loading}
                onClick={() => handlePurchase(plan.amount)}
                className={`w-full py-2.5 rounded-lg font-bold text-sm transition-colors disabled:opacity-50 ${
                  plan.popular
                    ? "bg-blue-600 hover:bg-blue-500 text-white"
                    : "bg-white text-black hover:bg-gray-200"
                }`}
              >
                {loading ? "Wait..." : "Buy Now"}
              </button>
            </div>
          ))}
        </div>

        {/* Compact History Table */}
        <div className="flex-1 flex flex-col">
          <h3 className="text-lg font-bold mb-3 border-b border-white/10 pb-2">
            Billing History
          </h3>

          <div className="flex-1 bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col">
            <div className="overflow-y-auto max-h-[200px]">
              {transactions.length === 0 ? (
                <p className="text-gray-500 text-sm text-center p-6">
                  No transactions yet.
                </p>
              ) : (
                <table className="w-full text-sm text-left text-gray-300">
                  <thead className="bg-white/10 text-white sticky top-0 backdrop-blur-md">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Amount</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {transactions.map((tx) => (
                      <tr
                        key={tx._id}
                        className="hover:bg-white/5 transition-colors"
                      >
                        <td className="px-4 py-3">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          ₹{tx.amount}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-bold ${
                              tx.status === "success"
                                ? "text-green-400"
                                : "text-red-400"
                            }`}
                          >
                            {tx.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Price;
