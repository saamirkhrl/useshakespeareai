import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";

/**
 * Call-to-Action landing page component
 * Main marketing page for ShakespeareAI with features and sign-up prompts
 */
function CTA({ title }) {
  // Component state
  const [mounted, setMounted] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Set page title and trigger animations on mount
  useEffect(() => {
    document.title = title || "ShakespeareAI";
    setMounted(true);
  }, [title]);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      {/* YouTube video modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm backdrop-brightness-75"
          onClick={() => setShowModal(false)}
        >
          <div
            className="relative bg-white rounded-xl shadow-lg w-full max-w-4xl mx-2 sm:mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 text-2xl font-bold focus:outline-none"
              onClick={() => setShowModal(false)}
              aria-label="Close"
            >
              &times;
            </button>
            <div className="w-full overflow-hidden">
              <iframe
                className="w-full h-[200px] sm:h-[320px] md:h-[480px] rounded-xl"
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              ></iframe>
            </div>
          </div>
        </div>
      )}

      {/* Page header with logo and sign-in button */}
      <header className="relative z-10 px-4 py-4 sm:py-6 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-900 rounded-xl flex items-center justify-center">
              <svg
                className="w-5 h-5 sm:w-6 sm:h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <span className="text-lg sm:text-2xl font-semibold text-gray-900">
              ShakespeareAI
            </span>
          </div>

          <Link to={"/authenticate"}>
            <button className="cursor-pointer px-3 py-2 sm:px-4 sm:py-2 bg-white border border-gray-200 text-gray-700 text-xs sm:text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 shadow-sm">
              Sign In
            </button>
          </Link>
        </div>
      </header>

      {/* Main content section */}
      <main className="relative">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 lg:py-16 sm:px-6 lg:px-8">
          {/* Hero section with animated title */}
          <div
            className={`text-center transition-all duration-1000 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <h1
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-900 mb-4 sm:mb-6 leading-tight px-2 sm:px-0 relative font-sans"
              style={{ letterSpacing: "0.04em" }}
            >
              The World&apos;s A Stage
              <span
                className="block relative z-10 font-extrabold"
                style={{
                  display: "inline-block",
                  borderRadius: "1.5rem",
                  overflow: "hidden",
                  marginTop: "0.5rem",
                  boxShadow: "0 6px 32px 0 rgba(59,130,246,0.10)",
                }}
              >
                <span
                  className="relative px-6 py-2 inline-block w-full"
                  style={{
                    background:
                      "linear-gradient(90deg, #232526 0%, #414345 50%, #000000 100%)",
                    borderRadius: "1.5rem",
                    color: "#fff",
                    fontFamily: "Inter, Segoe UI, Arial, sans-serif",
                    fontWeight: 900,
                    fontSize: "clamp(2rem, 5vw, 3rem)",
                    letterSpacing: "0.08em",
                    textShadow: "0 2px 16px rgba(0,0,0,0.10), 0 1px 0 #232526",
                    display: "inline-block",
                    marginTop: "0.5rem",
                    boxShadow: "0 6px 32px 0 rgba(59,130,246,0.10)",
                  }}
                >
                  Help Your Writing{" "}
                  <span className="italic" style={{ fontWeight: 700 }}>
                    Shine
                  </span>
                </span>
              </span>
            </h1>

            <p className="text-base sm:text-lg md:text-xl text-gray-600 mb-6 sm:mb-8 max-w-3xl mx-auto leading-relaxed font-light px-4 sm:px-0">
              Help your writing stand out with intelligent analysis,
              personalized feedback, and conversational AI assistance — all in
              one place.
            </p>

            {/* Product Hunt Badge */}
            <div className="mb-8 sm:mb-12 flex justify-center">
              <a
                href="https://www.producthunt.com/products/shakespeareai?embed=true&utm_source=badge-featured&utm_medium=badge&utm_source=badge-shakespeareai"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1020717&theme=light&t=1759009182715"
                  alt="ShakespeareAI - The world's a stage; help your writing shine. | Product Hunt"
                  style={{ width: "250px", height: "54px" }}
                  width="250"
                  height="54"
                />
              </a>
            </div>

            {/* Call-to-action buttons */}
          </div>

          {/* Decorative background SVG */}
          <div className="absolute left-0 top-0 w-full h-64 pointer-events-none -z-10">
            <svg viewBox="0 0 1440 320" className="w-full h-full">
              <path
                fill="#e0e7ff"
                fillOpacity="1"
                d="M0,160L60,170.7C120,181,240,203,360,197.3C480,192,600,160,720,133.3C840,107,960,85,1080,101.3C1200,117,1320,171,1380,197.3L1440,224L1440,0L1380,0C1320,0,1200,0,1080,0C960,0,840,0,720,0C600,0,480,0,360,0C240,0,120,0,60,0L0,0Z"
              ></path>
            </svg>
          </div>

          {/* Features grid section */}
          <div
            className={`grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mt-16 sm:mt-20 px-4 sm:px-0 transition-all duration-1000 delay-300 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            {/* Smart Essay Analysis feature */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 hover:shadow-lg hover:scale-105 transition-transform duration-200">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-medium text-gray-900 mb-3 sm:mb-4">
                Smart Essay Analysis
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Get detailed feedback on structure, grammar, style, and content
                with AI-powered analysis that understands context and nuance.
              </p>
            </div>

            {/* Interactive Conversations feature */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 hover:shadow-lg hover:scale-105 transition-transform duration-200">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-medium text-gray-900 mb-3 sm:mb-4">
                Interactive Conversations
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Engage in dynamic conversations about your writing, brainstorm
                ideas, and get instant help with any writing challenges.
              </p>
            </div>

            {/* AI Plagiarism Detection feature */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 hover:shadow-lg hover:scale-105 transition-transform duration-200">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4 sm:mb-6">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 19V5m0 0l-7 7m7-7l7 7"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-medium text-gray-900 mb-3 sm:mb-4">
                Share Writings
              </h3>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Collaborate on essays with others by sharing your work. With the
                same AI feedback, collaboration is easy and helps everyone stay
                on track.
              </p>
            </div>
          </div>

          {/* Statistics section */}
          <div
            className={`mt-16 sm:mt-20 text-center px-4 sm:px-0 transition-all duration-1000 delay-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 lg:p-12">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-light text-gray-900 mb-6 sm:mb-8">
                Trusted by Writers and Educators Everywhere
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-light text-gray-900 mb-2">
                    10k+
                  </div>
                  <div className="text-sm sm:text-base text-gray-600">
                    Essays Analyzed
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-light text-gray-900 mb-2">
                    +15%
                  </div>
                  <div className="text-sm sm:text-base text-gray-600">
                    Average Grade Improvement
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-light text-gray-900 mb-2">
                    24/7
                  </div>
                  <div className="text-sm sm:text-base text-gray-600">
                    AI Assistance
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Final call-to-action section */}
          <div
            className={`mt-16 sm:mt-20 text-center px-4 sm:px-0 transition-all duration-1000 delay-700 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-6 sm:p-8 lg:p-12 text-white">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-light mb-3 sm:mb-4">
                Ready to Transform Your Writing?
              </h2>
              <p className="text-gray-300 mb-6 sm:mb-8 text-sm sm:text-base lg:text-lg max-w-2xl mx-auto">
                Join thousands of writers who have elevated their craft with
                ShakespeareAI's intelligent feedback system.
              </p>
              <Link to={"/authenticate"}>
                <button className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 sm:px-8 sm:py-4 bg-white text-gray-900 font-medium rounded-xl hover:bg-gray-100 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 text-sm sm:text-base">
                  Start Writing Better Today
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Page footer */}
      <Footer />
    </div>
  );
}

export default CTA;
