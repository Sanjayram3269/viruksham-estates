"use client";
import { useEffect, useState } from "react";
export function ArticleTools({ title }: { title: string }) {
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const update = () => {
      const article = document.querySelector("article");
      if (!article) return;
      const rect = article.getBoundingClientRect();
      setProgress(
        Math.min(
          100,
          Math.max(
            0,
            (-rect.top / Math.max(1, article.scrollHeight - innerHeight)) * 100,
          ),
        ),
      );
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        setMessage("Article link copied.");
      }
    } catch {
      setMessage(
        "Sharing was cancelled or unavailable. Copy the address from your browser.",
      );
    }
  }
  return (
    <>
      <progress
        aria-label="Reading progress"
        value={progress}
        max={100}
        className="fixed left-0 top-0 z-50 h-1 w-full accent-[#8e7153]"
      />
      <button
        onClick={() => void share()}
        className="rounded-full border px-5 py-3 text-sm"
      >
        Share article
      </button>
      <span role="status" className="ml-3 text-sm">
        {message}
      </span>
    </>
  );
}
