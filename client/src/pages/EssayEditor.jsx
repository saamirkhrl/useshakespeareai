import React, { useEffect, useState, useRef, useCallback } from "react";
import supabase from "../supabaseClient";
import Message from "../components/Message";
import { Navigate, useNavigate, useParams } from "react-router";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import Footer from "../components/Footer";
import { getChatApiBase } from "../lib/chatStream";
import {
  Save,
  Calendar,
  FileText,
  Target,
  TrendingUp,
  Menu,
  X,
  Brain,
  Award,
  Loader,
  CheckCircle,
  Clock,
  RefreshCcw,
  FileText as PaperIcon,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist";

function PaperEditor() {
  const navigate = useNavigate();
  const { uid } = useParams();
  const editorRef = useRef(null);
  const autoSaveTimeoutRef = useRef(null);
  const lastSavedTextRef = useRef("");

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [positivity, setPositivity] = useState(null);
  const [paperInformation, setPaperInformation] = useState(null);
  const [text, setText] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiFeedback, setAiFeedback] = useState(null);
  const [paperScore, setPaperScore] = useState(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState("saved");
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isRubricModalOpen, setIsRubricModalOpen] = useState(false);
  const [rubricText, setRubricText] = useState("");
  const [userData, setUserData] = useState(null);
  const [isOwner, setIsOwner] = useState(true);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(() => {
    // Load auto-save preference from localStorage if available
    const stored = localStorage.getItem(`paper-auto-save-${uid}`);
    return stored === null ? true : stored === "true";
  });

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);
  // Text validation constants
  const MIN_CHARACTERS = 250;
  const MAX_CHARACTERS = 500000;
  const MIN_WORDS = 150;

  // Markdown components configuration
  const markdownComponents = {
    code({ inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || "");
      return !inline && match ? (
        <div className="relative w-full overflow-hidden">
          <div className="absolute top-2 right-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded z-10">
            {match[1]}
          </div>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto w-full">
            <code className={className} {...props}>
              {children}
            </code>
          </pre>
        </div>
      ) : (
        <code
          className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono break-words"
          {...props}
        >
          {children}
        </code>
      );
    },
    blockquote({ children }) {
      return (
        <blockquote className="border-l-4 border-blue-500 pl-4 py-2 bg-blue-50 italic text-gray-700 my-4 w-full overflow-hidden">
          <div className="break-words overflow-wrap-anywhere">{children}</div>
        </blockquote>
      );
    },
    table({ children }) {
      return (
        <div className="overflow-x-auto my-4 w-full">
          <table className="min-w-full border border-gray-300">
            {children}
          </table>
        </div>
      );
    },
    th({ children }) {
      return (
        <th className="border border-gray-300 bg-gray-100 px-2 sm:px-4 py-2 text-left font-semibold text-xs sm:text-sm">
          <div className="break-words overflow-wrap-anywhere">{children}</div>
        </th>
      );
    },
    td({ children }) {
      return (
        <td className="border border-gray-300 px-2 sm:px-4 py-2 text-xs sm:text-sm">
          <div className="break-words overflow-wrap-anywhere">{children}</div>
        </td>
      );
    },
    ul({ children }) {
      return (
        <ul className="list-disc list-inside space-y-1 my-3 w-full overflow-hidden">
          {children}
        </ul>
      );
    },
    ol({ children }) {
      return (
        <ol className="list-decimal list-inside space-y-1 my-3 w-full overflow-hidden">
          {children}
        </ol>
      );
    },
    li({ children }) {
      return (
        <li className="ml-4 break-words overflow-wrap-anywhere">{children}</li>
      );
    },
    h1({ children }) {
      return (
        <h1 className="text-xl sm:text-2xl font-bold mt-6 mb-4 text-gray-900 break-words overflow-wrap-anywhere">
          {children}
        </h1>
      );
    },
    h2({ children }) {
      return (
        <h2 className="text-lg sm:text-xl font-bold mt-5 mb-3 text-gray-900 break-words overflow-wrap-anywhere">
          {children}
        </h2>
      );
    },
    h3({ children }) {
      return (
        <h3 className="text-base sm:text-lg font-bold mt-4 mb-2 text-gray-900 break-words overflow-wrap-anywhere">
          {children}
        </h3>
      );
    },
    p({ children }) {
      return (
        <p className="mb-3 leading-relaxed break-words overflow-wrap-anywhere">
          {children}
        </p>
      );
    },
    a({ href, children }) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline break-words"
        >
          {children}
        </a>
      );
    },
    strong({ children }) {
      return (
        <strong className="font-semibold text-gray-900 break-words">
          {children}
        </strong>
      );
    },
    em({ children }) {
      return <em className="italic text-gray-700 break-words">{children}</em>;
    },
  };

  useEffect(() => {
    async function fetchPaper() {
      const { data: session } = await supabase.auth.getSession();
      const user_id = session?.session?.user?.id;

      if (!user_id) {
        navigate("/dashboard");
        return;
      }

      // Fetch user data
      const { data: userDataResult } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user_id)
        .single();

      setUserData({
        user_id,
        first_name: userDataResult?.first_name,
        last_name: userDataResult?.last_name,
      });

      const { data: paperFetchData, error: paperFetchError } = await supabase
        .from("essays")
        .select("*")
        .eq("id", uid);

      if (paperFetchError) {
        setMessage("Database error occurred");
        setPositivity(false);
        navigate("/dashboard");
        return;
      }

      if (!paperFetchData || paperFetchData.length === 0) {
        setMessage("Paper not found");
        setPositivity(false);
        navigate("/dashboard");
        return;
      }

      const essay = paperFetchData[0];

      // Check if user has access to this essay
      const isOwnerOfEssay = essay.user_id === user_id;
      const isSharedEssay =
        essay.share_code &&
        essay.share_code !== "NO" &&
        essay.share_code.trim().length === 8;

      if (!isOwnerOfEssay && !isSharedEssay) {
        setMessage("You don't have permission to access this essay");
        setPositivity(false);
        navigate("/dashboard");
        return;
      }

      // User has access - load the essay
      setPaperInformation(essay);
      setText(essay.original_text || "");
      setAiFeedback(essay.ai_feedback);
      setPaperScore(essay.score);
      lastSavedTextRef.current = essay.original_text || "";

      if (essay.created_at) {
        setLastSavedTime(new Date(essay.created_at + "Z"));
      }

      // Check if current user is the owner
      setIsOwner(isOwnerOfEssay);

      setLoading(false);
    }

    fetchPaper();
  }, [uid, navigate]);

  // Persist autoSaveEnabled to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(`paper-auto-save-${uid}`, autoSaveEnabled);
  }, [autoSaveEnabled, uid]);

  // Auto-save function
  const autoSave = useCallback(
    async (textToSave) => {
      if (!textToSave || textToSave === lastSavedTextRef.current) {
        return;
      }

      setAutoSaveStatus("saving");
      const date = new Date();

      try {
        const { data: saveData } = await supabase
          .from("essays")
          .update({
            original_text: textToSave,
            created_at: date.toISOString().slice(0, 23),
          })
          .eq("id", uid)
          .select();

        if (saveData) {
          lastSavedTextRef.current = textToSave;
          setLastSavedTime(date);
          setAutoSaveStatus("saved");
        } else {
          setAutoSaveStatus("pending");
        }
      } catch {
        setAutoSaveStatus("pending");
      }
    },
    [uid]
  );

  document.title = paperInformation?.title || "Paper Editor";

  // Debounced auto-save effect
  useEffect(() => {
    if (text !== null && text !== lastSavedTextRef.current) {
      setAutoSaveStatus("pending");
    }
    if (autoSaveEnabled && text !== null && text !== lastSavedTextRef.current) {
      // Clear existing timeout
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      // Set new timeout for auto-save (2 seconds after user stops typing)
      autoSaveTimeoutRef.current = setTimeout(() => {
        autoSave(text);
      }, 2000);
    }
    // Cleanup timeout on unmount
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [text, autoSave, autoSaveEnabled, uid]);

  // Keyboard shortcut for save (Ctrl+S/Cmd+S)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        savePaper();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [text, savePaper]);

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        sidebarOpen &&
        !event.target.closest(".sidebar") &&
        !event.target.closest(".sidebar-toggle")
      ) {
        setSidebarOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarOpen]);

  // Manual save function (for save button)
  async function savePaper(e) {
    if (e != null) {
      e.preventDefault();
    }

    // Don't save if text is unchanged
    if (text === lastSavedTextRef.current) {
      setMessage("No changes to save");
      setPositivity(true);
      setAutoSaveStatus("saved");
      return;
    }

    // Clear auto-save timeout since we're manually saving
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    setMessage("Saving...");
    setAutoSaveStatus("saving");
    const date = new Date();

    const { data: saveData } = await supabase
      .from("essays")
      .update({
        original_text: text,
        created_at: date.toISOString().slice(0, 23),
      })
      .eq("id", uid)
      .select();

    if (saveData) {
      lastSavedTextRef.current = text;
      setLastSavedTime(date);
      setAutoSaveStatus("saved");
      setMessage(
        `Paper saved at ${date.toLocaleDateString()} @ ${date.toLocaleTimeString(
          [],
          { hour: "2-digit", minute: "2-digit" }
        )}`
      );
      setPositivity(true);
      // Clear localStorage draft on successful save
      localStorage.removeItem(`paper-draft-${uid}`);
    } else {
      setAutoSaveStatus("pending");
      setMessage("Failed to save paper");
      setPositivity(false);
    }
  }

  // Initialize PDF.js worker
  useEffect(() => {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
  }, []);

  // Function to extract text from PDF
  const extractTextFromPDF = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = "";

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item) => item.str).join(" ");
        fullText += pageText + "\n";
      }

      return fullText;
    } catch (error) {
      console.error("Error extracting text from PDF:", error);
      throw new Error("Failed to extract text from PDF");
    }
  };

  // Function to extract text from DOCX
  const extractTextFromDOCX = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return result.value;
    } catch (error) {
      console.error("Error extracting text from DOCX:", error);
      throw new Error("Failed to extract text from DOCX");
    }
  };

  // Handle file upload for rubric
  const handleRubricFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const fileType = file.type;
    const fileName = file.name.toLowerCase();

    try {
      setMessage("Extracting text from file...");
      setPositivity(null);

      let extractedText = "";

      if (
        fileType === "application/pdf" ||
        fileName.endsWith(".pdf")
      ) {
        extractedText = await extractTextFromPDF(file);
      } else if (
        fileType ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        fileType === "application/msword" ||
        fileName.endsWith(".docx") ||
        fileName.endsWith(".doc")
      ) {
        extractedText = await extractTextFromDOCX(file);
      } else {
        setMessage("Unsupported file type. Please upload a PDF or DOCX file.");
        setPositivity(false);
        event.target.value = "";
        return;
      }

      setRubricText(extractedText.trim());
      setMessage("Rubric loaded successfully!");
      setPositivity(true);
    } catch (error) {
      setMessage(error.message || "Failed to extract text from file");
      setPositivity(false);
    }

    // Reset file input
    event.target.value = "";
  };

  async function getAIFeedback() {
    await savePaper();
    const wordCount = getWordCount(text);

    if (wordCount < MIN_WORDS) {
      setMessage(`Words must be more than ${MIN_WORDS}`);
      setPositivity(false);
      return;
    }

    setAiAnalyzing(true);
    setMessage("Analyzing paper with AI...");
    setPositivity(null);

    try {
      const response = await fetch(`${getChatApiBase()}/analyze-essay`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Api-Key": import.meta.env.VITE_X_API_KEY,
            "X-User-ID": userData.user_id,
          },
          body: JSON.stringify({
            essayText: text,
            essayTitle: paperInformation?.title || "Untitled Paper",
            essayScore: paperInformation?.score,
            rubric: rubricText.trim() || null,
          }),
        }
      );

      const data = await response.json();

      if (data.status === "ok") {
        const { feedback, score } = data.data;

        // Save feedback and score to database
        const { data: updateData, error: updateError } = await supabase
          .from("essays")
          .update({
            ai_feedback: feedback,
            score: score,
          })
          .eq("id", uid)
          .select();

        if (updateError) {
          setMessage("Analysis complete but failed to save feedback");
          setPositivity(false);
        } else if (updateData) {
          setAiFeedback(feedback);
          setPaperScore(score);
          setMessage("AI analysis complete! Check the sidebar for feedback.");
          setPositivity(true);
        } else {
          setMessage("Analysis complete but failed to save feedback");
          setPositivity(false);
        }
      } else {
        setMessage("Failed to analyze paper. Please try again.");
        setPositivity(false);
      }
    } catch {
      setMessage("Failed to analyze writing. Please try again.");
      setPositivity(false);
    } finally {
      setAiAnalyzing(false);
    }
  }

  // Generate random 8-character alphanumeric code
  function generateShareCode() {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  async function createShareCode() {
    const shareCode = generateShareCode();

    try {
      const { data: updateData, error: updateError } = await supabase
        .from("essays")
        .update({
          share_code: shareCode,
        })
        .eq("id", uid)
        .select();

      if (updateError) {
        setMessage("Failed to create share code: " + updateError.message);
        setPositivity(false);
        return;
      }

      if (updateData && updateData.length > 0) {
        setPaperInformation((prev) => ({
          ...prev,
          share_code: shareCode,
        }));
        setMessage("Share code created successfully!");
        setPositivity(true);
      } else {
        setMessage("Failed to create share code - no data returned");
        setPositivity(false);
      }
    } catch {
      setMessage("Failed to create share code");
      setPositivity(false);
    }
  }

  async function endShareSession() {
    try {
      const { data: updateData, error: updateError } = await supabase
        .from("essays")
        .update({
          share_code: "NO",
        })
        .eq("id", uid)
        .select();

      if (updateError) {
        setMessage("Failed to end share session: " + updateError.message);
        setPositivity(false);
        return;
      }

      if (updateData) {
        setPaperInformation((prev) => ({
          ...prev,
          share_code: "NO",
        }));
        setMessage("Share session ended. All users have been redirected.");
        setPositivity(true);
      } else {
        setMessage("Failed to end share session");
        setPositivity(false);
      }
    } catch {
      setMessage("Failed to end share session");
      setPositivity(false);
    }
  }


  // Helper functions for auto-save status
  const getAutoSaveStatusIcon = () => {
    switch (autoSaveStatus) {
      case "saved":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "saving":
        return <Loader className="w-4 h-4 animate-spin text-blue-600" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return null;
    }
  };

  const getAutoSaveStatusText = () => {
    switch (autoSaveStatus) {
      case "saved":
        return "Saved";
      case "saving":
        return "Saving...";
      case "pending":
        return "Unsaved changes";
      default:
        return "";
    }
  };

  // Helper functions for text validation
  const getWordCount = (text) => {
    if (!text) return 0;
    return text.split(/\s+/).filter((word) => word.length > 0).length;
  };

  const getTextValidationStatus = (text) => {
    const charCount = text?.length || 0;
    const wordCount = getWordCount(text);

    const isTooShort = charCount < MIN_CHARACTERS;
    const isTooLong = charCount > MAX_CHARACTERS;
    const hasTooFewWords = wordCount < MIN_WORDS;

    return {
      charCount,
      wordCount,
      isTooShort,
      isTooLong,
      hasTooFewWords,
      isValid: !isTooShort && !isTooLong && !hasTooFewWords,
    };
  };

  // Helper functions for score display
  const getScoreColor = (score) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return "Excellent";
    if (score <= 60) return "Bad";
    return "Needs Improvement";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
        {message && (
          <Message
            message={message}
            positivity={positivity}
            onClose={() => {
              setMessage("");
              setPositivity(null);
            }}
          />
        )}
        {loading ? (
          <div className="flex items-center justify-center h-screen">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-2 border-gray-900 border-t-transparent mb-4"></div>
              <p className="text-lg font-light text-gray-600">Loading...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <header className="relative z-20 px-4 py-4 bg-white/80 backdrop-blur-sm border-b border-gray-200">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-lg sm:text-xl md:text-2xl font-semibold text-gray-900 truncate">
                    {paperInformation?.title}
                  </span>
                </div>

                <div className="flex items-center gap-[15px]">
                  {/* Sidebar Toggle - mobile only (left of save icon) */}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="cursor-pointer lg:hidden sidebar-toggle !w-8 !h-8 bg-blue-100 border border-blue-300 shadow-md flex items-center justify-center transition hover:bg-blue-200 focus:ring-2 focus:ring-blue-400"
                    title={sidebarOpen ? "Close Sidebar" : "Open Sidebar"}
                  >
                    {sidebarOpen ? (
                      <X className="w-3 h-3 text-blue-700" />
                    ) : (
                      <Menu className="w-3 h-3 text-blue-700" />
                    )}
                  </Button>

                  {/* Save Button - Mobile Only */}
                  <Button
                    onClick={savePaper}
                    className="cursor-pointer gap-2 bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm px-2 sm:px-4 sm:hidden"
                    size="sm"
                  >
                    <Save className="w-3 h-3 sm:w-4 sm:h-4" />
                  </Button>

                  {/* Back to Dashboard */}
                  <Link to="/dashboard">
                    <Button
                      variant="outline"
                      size="sm"
                      className="cursor-pointer gap-2 text-xs sm:text-sm px-2 sm:px-3"
                    >
                      <svg
                        className="w-3 h-3 sm:w-4 sm:h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                      <span className="hidden sm:inline">Dashboard</span>
                    </Button>
                  </Link>
                </div>
              </div>
            </header>

            {/* Main Layout */}
            <div className="max-w-7xl mx-auto px-4 py-2 sm:py-3 flex flex-col lg:flex-row gap-4 lg:gap-6 relative">
              {/* Mobile Sidebar Overlay */}
              {sidebarOpen && (
                <div
                  className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                  onClick={() => setSidebarOpen(false)}
                />
              )}

              {/* Editor - Full width on mobile, flex-1 on desktop */}
              <div className="flex-1 order-2 lg:order-1 h-full">
                <Card className="shadow-lg h-full bg-white">
                  <CardHeader className="pb-0">
                    <div className="flex flex-col gap-0 sm:gap-0 mb-0">
                      {/* Title Row */}
                      <div className="flex items-start justify-between gap-4">
                        {/* Desktop Save Button and Status */}
                        <div className="hidden sm:flex items-center justify-between w-full flex-shrink-0">
                          {/* Left: Last updated, auto-save toggle, and auto-save status */}
                          <div className="flex flex-col items-start">
                            <span className="text-base font-medium text-gray-700">
                              {lastSavedTime && (
                                <span>
                                  Last updated:{" "}
                                  {lastSavedTime.toLocaleDateString()} @{" "}
                                  {lastSavedTime.toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              )}
                            </span>
                            {/* Auto-Save Toggle Button */}
                            <button
                              type="button"
                              title={
                                autoSaveEnabled
                                  ? "Disable Auto-Save"
                                  : "Enable Auto-Save"
                              }
                              onClick={() => setAutoSaveEnabled((v) => !v)}
                              className={`mt-2 mb-1 px-3 py-1 rounded text-xs font-medium border transition-colors duration-200 focus:outline-none ${autoSaveEnabled ? "bg-green-100 text-green-700 border-green-300 hover:bg-green-200" : "bg-gray-100 text-gray-500 border-gray-300 hover:bg-gray-200"}`}
                            >
                              Auto-Save: {autoSaveEnabled ? "On" : "Off"}
                            </button>
                            {/* Always show save status */}
                            <span className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                              {getAutoSaveStatusIcon()}
                              {getAutoSaveStatusText()}
                            </span>
                          </div>
                          {/* Right: Save button */}
                          <Button
                            onClick={savePaper}
                            className="cursor-pointer gap-2 bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
                          >
                            <Save className="w-4 h-4" />
                            Save Writing
                          </Button>
                        </div>
                      </div>

                      {/* Auto-save Status Row - Mobile Only */}
                      <div className="sm:hidden flex flex-col gap-1 text-sm text-gray-500 mb-3">
                        <div className="flex items-center gap-3">
                          {getAutoSaveStatusIcon()}
                          <span>{getAutoSaveStatusText()}</span>
                          <button
                            type="button"
                            title={
                              autoSaveEnabled
                                ? "Disable Auto Save"
                                : "Enable Auto Save"
                            }
                            onClick={() => setAutoSaveEnabled((v) => !v)}
                            className="focus:outline-none ml-2"
                          >
                            <RefreshCcw
                              className={`w-4 h-4 ${autoSaveEnabled ? "text-green-600" : "text-gray-400"}`}
                            />
                          </button>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <Calendar className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">
                            Last updated:{" "}
                            {lastSavedTime?.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}{" "}
                            at{" "}
                            {lastSavedTime?.toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col h-full">
                    <textarea
                      ref={editorRef}
                      className="w-full flex-1 min-h-[400px] sm:min-h-[500px] lg:min-h-[600px] p-4 border border-gray-200 rounded-lg bg-white focus:outline-none"
                      value={text || undefined}
                      onChange={(e) => {
                        const newText = e.target.value;
                        if (newText.length <= MAX_CHARACTERS) {
                          setText(newText);
                        }
                      }}
                      autoFocus={true}
                      onKeyDown={(e) => {
                        if (e.key === "Tab") {
                          e.preventDefault();
                          const start = e.target.selectionStart;
                          const end = e.target.selectionEnd;
                          const newText =
                            text.substring(0, start) +
                            "\t" +
                            text.substring(end);
                          setText(newText);
                          // Set cursor position after the tab
                          setTimeout(() => {
                            e.target.selectionStart = e.target.selectionEnd =
                              start + 1;
                          }, 0);
                        }
                      }}
                      placeholder="Start writing your paper here..."
                    />

                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-4 pt-3 sm:pt-4 border-t text-xs text-gray-500 dark:text-gray-400">
                      <div className="order-2 sm:order-1">
                        ShakespeareAI can make mistakes. Check important info.
                      </div>
                      <div className="order-1 sm:order-2 font-medium">
                        {(() => {
                          const validation = getTextValidationStatus(text);
                          return (
                            <span>
                              <span className="text-gray-700">
                                {validation.charCount.toLocaleString()}{" "}
                                characters
                              </span>
                              {" • "}
                              <span className="text-gray-700">
                                {validation.wordCount} words
                              </span>
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar - Mobile slide-out, desktop fixed */}
              <div
                className={`
          sidebar fixed lg:static top-0 right-0 h-full lg:h-auto w-80 sm:w-96 lg:w-96
          bg-white lg:bg-transparent z-40 lg:z-auto
          transform transition-transform duration-300 ease-in-out lg:transform-none
          ${sidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
          flex flex-col gap-4 p-4 lg:p-0
          order-1 lg:order-2 overflow-y-auto lg:overflow-visible
          shadow-xl lg:shadow-none border-l lg:border-l-0
        `}
              >
                {/* Mobile sidebar header */}
                <div className="flex items-center justify-between mb-4 lg:hidden">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Writing Tools
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSidebarOpen(false)}
                    className="cursor-pointer h-8 w-8 p-0"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {/* Essay Score */}
                {paperScore !== null && (
                  <Card className="shadow-md bg-white dark:bg-gray-800">
                    <CardHeader className="!pb-1">
                      <CardTitle className="text-base sm:text-lg flex items-center gap-2 mb-0 text-gray-800 dark:text-gray-100">
                        <Award className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600" />
                        Score
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="!pt-1">
                      <div className="text-center">
                        <div
                          className={`text-3xl font-bold ${getScoreColor(paperScore)} !mt-0`}
                        >
                          {paperScore}/100
                        </div>
                        <div
                          className={`text-sm font-medium ${getScoreColor(paperScore)} !mt-0`}
                        >
                          {getScoreLabel(paperScore)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* AI Analysis */}
                <Card className="shadow-md bg-white dark:bg-gray-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg flex items-center gap-2 text-gray-800 dark:text-gray-100">
                      <Brain className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
                      AI Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Button
                        onClick={getAIFeedback}
                        disabled={aiAnalyzing}
                        variant="darkgradient"
                        className="w-full gap-2 text-sm cursor-pointer"
                      >
                        {aiAnalyzing ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Brain className="w-4 h-4" />
                            Get AI Feedback
                          </>
                        )}
                      </Button>

                      <Button
                        onClick={() => setIsRubricModalOpen(true)}
                        className="w-full gap-2 text-sm cursor-pointer bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <PaperIcon className="w-4 h-4" />
                        Add Rubric
                      </Button>

                      {aiFeedback && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg dark:bg-gray-700">
                          <div className="text-xs text-gray-600 dark:text-gray-300 mb-2">
                            AI Feedback:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-200 line-clamp-3 overflow-y-auto">
                            {aiFeedback.substring(0, 150)}...
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsFeedbackModalOpen(true)}
                            className="w-full justify-center mt-2"
                          >
                            View Feedback
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Share */}
                <Card className="shadow-md bg-white dark:bg-gray-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base sm:text-lg flex items-center gap-2 text-gray-800 dark:text-gray-100">
                      <svg
                        className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                        />
                      </svg>
                      Share
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {isOwner ? (
                        <>
                          <Button
                            onClick={createShareCode}
                            className="w-full gap-2 text-sm cursor-pointer"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
                              />
                            </svg>
                            Create share code
                          </Button>

                          {paperInformation?.share_code &&
                            paperInformation.share_code !== "NO" && (
                              <div className="mt-3 p-3 bg-gray-50 rounded-lg dark:bg-gray-700">
                                <div className="text-xs text-gray-600 dark:text-gray-300 mb-2">
                                  Share code:
                                </div>
                                <div className="text-sm text-gray-700 dark:text-gray-200 font-mono bg-white dark:bg-gray-600 p-2 rounded border">
                                  {paperInformation.share_code}
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={endShareSession}
                                  className="w-full justify-center mt-2"
                                >
                                  End share session
                                </Button>
                              </div>
                            )}
                        </>
                      ) : (
                        <div className="text-center py-4">
                          <div className="text-sm text-gray-500 mb-2">
                            You're collaborating on this essay
                          </div>
                          <div className="text-xs text-gray-400">
                            Share controls are only available to the essay owner
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* AI Feedback Modal */}
            <Dialog
              open={isFeedbackModalOpen}
              onOpenChange={setIsFeedbackModalOpen}
            >
              <DialogContent className="!w-[90vw] !max-w-[90vw] h-[80vh] max-h-[80vh] flex flex-col !min-w-[90vw] bg-white dark:bg-gray-800 !top-[2vh] !translate-y-0 sm:!top-[50%] sm:!translate-y-[-50%]">
                <DialogHeader className="flex-shrink-0">
                  <DialogTitle className="text-xl font-bold flex items-center gap-2 text-gray-800 dark:text-gray-100">
                    <Brain className="w-5 h-5 text-purple-600" />
                    AI Feedback
                  </DialogTitle>
                  <DialogDescription>
                    Complete AI analysis of your paper with detailed feedback
                    and suggestions.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto py-4">
                  <div className="prose prose-sm sm:prose-base max-w-none text-gray-800 dark:text-gray-200">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm, remarkMath]}
                      rehypePlugins={[rehypeKatex, rehypeHighlight]}
                      components={markdownComponents}
                    >
                      {aiFeedback || "No feedback available."}
                    </ReactMarkdown>
                  </div>
                </div>
                <DialogFooter className="flex-shrink-0">
                  <Button
                    className={"cursor-pointer"}
                    type="button"
                    variant="outline"
                    onClick={() => setIsFeedbackModalOpen(false)}
                  >
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Rubric Modal */}
            <Dialog
              open={isRubricModalOpen}
              onOpenChange={setIsRubricModalOpen}
            >
              <DialogContent className="!w-[90vw] !max-w-[90vw] h-[80vh] max-h-[80vh] flex flex-col !min-w-[90vw] bg-white dark:bg-gray-800 !top-[2vh] !translate-y-0 sm:!top-[50%] sm:!translate-y-[-50%]">
                <DialogHeader className="flex-shrink-0">
                  <DialogTitle className="text-xl font-bold flex items-center gap-2 text-gray-800 dark:text-gray-100">
                    <PaperIcon className="w-5 h-5 text-blue-600" />
                    Add Rubric
                  </DialogTitle>
                  <DialogDescription>
                    Add a custom rubric for grading. You can type it manually or
                    upload a PDF or DOCX file.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Upload Rubric File (PDF or DOCX)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc"
                        onChange={handleRubricFileUpload}
                        className="hidden"
                        id="rubric-file-upload"
                      />
                      <label
                        htmlFor="rubric-file-upload"
                        className="cursor-pointer"
                      >
                        <Button
                          type="button"
                          variant="outline"
                          className="gap-2"
                          asChild
                        >
                          <span>
                            <Upload className="w-4 h-4" />
                            Choose File
                          </span>
                        </Button>
                      </label>
                      <span className="text-xs text-gray-500">
                        PDF or DOCX files only
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 flex-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Or Type Rubric Manually
                    </label>
                    <textarea
                      className="w-full flex-1 min-h-[300px] p-4 border border-gray-200 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={rubricText}
                      onChange={(e) => setRubricText(e.target.value)}
                      placeholder="Paste or type your rubric here. If your rubric includes grading levels (e.g., Proficient, Advanced, Developing), the AI will use those for grading..."
                    />
                  </div>

                  {rubricText && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Rubric loaded: {rubricText.length} characters
                    </div>
                  )}
                </div>
                <DialogFooter className="flex-shrink-0">
                  <Button
                    className={"cursor-pointer"}
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setRubricText("");
                    }}
                  >
                    Clear
                  </Button>
                  <Button
                    className={"cursor-pointer"}
                    type="button"
                    onClick={() => setIsRubricModalOpen(false)}
                  >
                    Save Rubric
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Rubric Modal */}
            <Dialog
              open={isRubricModalOpen}
              onOpenChange={setIsRubricModalOpen}
            >
              <DialogContent className="!w-[90vw] !max-w-[90vw] h-[80vh] max-h-[80vh] flex flex-col !min-w-[90vw] bg-white dark:bg-gray-800 !top-[2vh] !translate-y-0 sm:!top-[50%] sm:!translate-y-[-50%]">
                <DialogHeader className="flex-shrink-0">
                  <DialogTitle className="text-xl font-bold flex items-center gap-2 text-gray-800 dark:text-gray-100">
                    <FileText className="w-5 h-5 text-blue-600" />
                    Add Rubric
                  </DialogTitle>
                  <DialogDescription>
                    Add a custom rubric to guide AI feedback. You can type it
                    manually or upload a PDF or DOCX file.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto py-4 flex flex-col gap-4">
                  {/* File Upload Section */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Upload Rubric File (PDF or DOCX)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleRubricFileUpload}
                        className="hidden"
                        id="rubric-file-upload"
                      />
                      <label
                        htmlFor="rubric-file-upload"
                        className="cursor-pointer flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        <span className="text-sm">Choose File</span>
                      </label>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        PDF or DOCX files only
                      </span>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      OR
                    </span>
                    <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
                  </div>

                  {/* Manual Text Input */}
                  <div className="flex-1 flex flex-col space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Enter Rubric Text Manually
                    </label>
                    <textarea
                      value={rubricText}
                      onChange={(e) => setRubricText(e.target.value)}
                      placeholder="Paste or type your rubric here... The rubric will be used to guide AI feedback when you click 'Get AI Feedback'."
                      className="flex-1 w-full p-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 resize-none"
                    />
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {rubricText.length} characters
                    </div>
                  </div>
                </div>
                <DialogFooter className="flex-shrink-0">
                  <Button
                    className={"cursor-pointer"}
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setRubricText("");
                      setIsRubricModalOpen(false);
                    }}
                  >
                    Clear
                  </Button>
                  <Button
                    className={"cursor-pointer"}
                    type="button"
                    variant="outline"
                    onClick={() => setIsRubricModalOpen(false)}
                  >
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}

export default PaperEditor;
