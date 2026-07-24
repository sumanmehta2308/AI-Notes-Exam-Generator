import React, { useEffect, useRef } from "react";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "default",
});

const cleanMermaidChart = (diagram) => {
  if (!diagram) return "";

  // BUG FIX: Strip AI markdown formatting blocks before parsing
  let clean = diagram.replace(/```mermaid/gi, "").replace(/```/g, "");

  // Clean up escape characters and normalize newlines
  clean = clean.replace(/\\r?\\n/g, "\n").replace(/\\"/g, '"');

  // Ensure the string starts with a valid Mermaid declaration
  if (
    !clean.trim().startsWith("graph") &&
    !clean.trim().startsWith("pie") &&
    !clean.trim().startsWith("sequenceDiagram")
  ) {
    clean = `graph TD\n${clean}`;
  }

  return clean;
};

function MermaidSetup({ diagram }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!diagram || !containerRef.current) return;

    // BUG FIX: Track mount status to prevent race conditions and memory leaks
    let isMounted = true;

    const renderDiagram = async () => {
      try {
        containerRef.current.innerHTML = "";

        const uniqueId = `mermaid-${Math.random()
          .toString(36)
          .substring(2, 9)}`;
        const safeChart = cleanMermaidChart(diagram);

        const { svg } = await mermaid.render(uniqueId, safeChart);

        // Only inject into the DOM if the component hasn't been unmounted
        if (isMounted && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (error) {
        console.error("Mermaid rendering error:", error);
        if (isMounted && containerRef.current) {
          containerRef.current.innerHTML = `<p class="text-red-500 text-sm font-semibold text-center">Failed to render diagram.</p>`;
        }
      }
    };

    renderDiagram();

    // Cleanup function runs when component unmounts or before next effect
    return () => {
      isMounted = false;
    };
  }, [diagram]);

  return (
    <div
      className="bg-white border border-gray-200 rounded-lg p-4 overflow-x-auto flex justify-center w-full my-6 shadow-sm"
      ref={containerRef}
    />
  );
}

export default MermaidSetup;
