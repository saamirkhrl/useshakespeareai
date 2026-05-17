import React, { useEffect, useState } from "react";
import Message from "../components/Message";
import supabase from "../supabaseClient";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import Footer from "../components/Footer";

function Dashboard() {
  document.title = "Home";
  const navigate = useNavigate();

  const [userData, setUserData] = useState(null);
  const [conversations, setConversations] = useState(null);
  const [papers, setPapers] = useState(null);
  const [createConversationModal, setCreateConversationModal] = useState(false);
  const [showAllConversationsModal, setShowAllConversationsModal] =
    useState(false);
  const [showAllPapersModal, setShowAllPapersModal] = useState(false);
  const [paperTitle, setPaperTitle] = useState(null);
  const [message, setMessage] = useState(null);
  const [positivity, setPositivity] = useState(true);
  const [loading, setLoading] = useState(true);
  const [conversationTitle, setConversationTitle] = useState(null);
  const [createPaperModal, setCreatePaperModal] = useState(false);
  const [collaborateModal, setCollaborateModal] = useState(false);
  const [collaborateCode, setCollaborateCode] = useState("");

  useEffect(() => {
    async function fetchData() {
      // fetch session
      const { data: session, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) {
        setMessage("Error getting session");
        setPositivity(false);
        return;
      }

      const user_id = session?.session?.user?.id;

      if (!user_id) {
        setMessage("User not logged in");
        setPositivity(false);
        return;
      }

      // fetch simple name and set userData state
      const { data: userDataResult, error: userDataError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user_id)
        .single();

      if (userDataError) {
        setMessage("Error loading profile");
        setPositivity(false);
        return;
      }

      setUserData({
        user_id: user_id,
        first_name: userDataResult?.first_name,
        last_name: userDataResult?.last_name,
      });

      // fetch conversations - sorted by created_at descending (most recent first)
      const { data: conversationData, error: conversationError } = await supabase
        .from("conversations")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", { ascending: false });

      if (conversationError) {
        setMessage("Error loading conversations");
        setPositivity(false);
        return;
      }

      if (conversationData.length === 0) {
        setConversations(null);
      } else {
        setConversations(conversationData);
      }

      // fetch essays - sorted by created_at descending (most recent first)
      const { data: essayData, error: essayError } = await supabase
        .from("essays")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", { ascending: false });

      if (essayError) {
        setMessage("Error loading essays");
        setPositivity(false);
        return;
      }

      if (essayData.length === 0) {
        setPapers(null);
      } else {
        setPapers(essayData);
      }

      setLoading(false);
    }

    fetchData();
  }, []);

  async function logout() {
    const { error: logoutError } = await supabase.auth.signOut();

    if (!logoutError) {
      navigate("/");
    }
  }

  async function createNewConversation(e) {
    e.preventDefault();
    if (!conversationTitle) {
      setMessage("Please set a name for the conversation");
      setPositivity(false);
      return;
    } else {
      setMessage("Creating conversation...");
      setPositivity(true);
      const { data: newConversationData, error: newConversationError } =
        await supabase
          .from("conversations")
          .insert({
            title: conversationTitle,
            user_id: userData.user_id,
          })
          .select()
          .single();

      if (newConversationError) {
        setMessage("Error creating conversation");
        setPositivity(false);
      } else {
        setMessage("");
        setPositivity(null);
        navigate(`/chat/${newConversationData.id}`);
      }
    }
  }

  const displayedPapers = papers ? papers.slice(0, 3) : null;
  const displayedConversations = conversations
    ? conversations.slice(0, 3)
    : null;
  const remainingPapers = papers ? papers.length - 3 : 0;
  const remainingConversations = conversations ? conversations.length - 3 : 0;

  async function deleteChat(e, conversationID) {
    e.preventDefault();
    setPositivity(true);

    const { error: deleteError } = await supabase
      .from("conversations")
      .delete()
      .eq("id", conversationID);

    if (deleteError) {
      setMessage("Error deleting conversation");
      setPositivity(false);
    } else {
      setMessage("Conversation deleted successfully");
      setPositivity(true);

      const updatedConversations = conversations.filter(
        (conversation) => conversation.id !== conversationID
      );
      if (updatedConversations.length === 0) {
        setConversations(null);
      } else {
        setConversations(updatedConversations);
      }
    }
  }

  async function createNewPaper(e) {
    e.preventDefault();
    if (!paperTitle) {
      setMessage("Please set a name for the paper");
      setPositivity(false);
      return;
    } else {
      setMessage("Creating paper...");
      setPositivity(true);
      const { data: newPaperData, error } = await supabase
        .from("essays")
        .insert({
          title: paperTitle,
          user_id: userData.user_id,
        })
        .select()
        .single();

      if (error) {
        setMessage("Error creating paper");
        setPositivity(false);
      } else {
        setMessage("");
        setPositivity(null);
        navigate(`/edit/${newPaperData.id}`);
      }
    }
  }

  async function deletePaper(e, paperID) {
    e.preventDefault();

    const { data, error } = await supabase
      .from("essays")
      .delete()
      .eq("id", paperID)
      .select();

    const localCheck = localStorage.getItem(`paper-auto-save-${paperID}`);
    if (localCheck) {
      localStorage.removeItem(`paper-auto-save-${paperID}`);
    }

    if (error) {
      setMessage("Failed to delete paper");
      setPositivity(false);
      return;
    }

    if (data) {
      setMessage("Paper deleted successfully");
      setPositivity(true);

      const updatedPaper = papers.filter((paper) => paper.id !== paperID);
      if (updatedPaper.length === 0) {
        setPapers(null);
      } else {
        setPapers(updatedPaper);
      }
    }
  }

  async function joinCollaboration(e) {
    e.preventDefault();

    if (!collaborateCode || collaborateCode.length !== 8) {
      setMessage("Please enter a valid 8-character code");
      setPositivity(false);
      return;
    }

    setMessage("Finding shared essay...");
    setPositivity(null);

    try {
      const { data: essayData, error: essayError } = await supabase
        .from("essays")
        .select("*")
        .eq("share_code", collaborateCode);

      if (essayError) {
        setMessage("Database error occurred. Please try again.");
        setPositivity(false);
        return;
      }

      if (!essayData || essayData.length === 0) {
        setMessage(
          "No essay found with this share code. Please check the code and try again."
        );
        setPositivity(false);
        return;
      }

      const essay = essayData[0];

      if (essay.share_code === "NO") {
        setMessage("This share session has ended.");
        setPositivity(false);
        return;
      }

      setMessage("Redirecting to shared essay...");
      setPositivity(true);
      setCollaborateModal(false);
      setCollaborateCode("");

      // Redirect to the essay edit page
      navigate(`/edit/${essay.id}`);
    } catch {
      setMessage("Failed to join collaboration. Please try again.");
      setPositivity(false);
    }
  }

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 relative overflow-hidden">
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
          <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
            {/* Header */}
            <header className="flex items-center justify-between mb-12">
              <Link to={"/dashboard"}>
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
              </Link>

              <div className="flex items-center gap-3">
                <Link
                  to="/settings"
                  className="flex items-center justify-center w-10 h-10 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors duration-200 shadow-sm"
                  aria-label="Settings"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 50 50"
                    className="fill-current text-gray-700"
                  >
                    <path d="M47.16,21.221l-5.91-0.966c-0.346-1.186-0.819-2.326-1.411-3.405l3.45-4.917c0.279-0.397,0.231-0.938-0.112-1.282 l-3.889-3.887c-0.347-0.346-0.893-0.391-1.291-0.104l-4.843,3.481c-1.089-0.602-2.239-1.08-3.432-1.427l-1.031-5.886 C28.607,2.35,28.192,2,27.706,2h-5.5c-0.49,0-0.908,0.355-0.987,0.839l-0.956,5.854c-1.2,0.345-2.352,0.818-3.437,1.412l-4.83-3.45 c-0.399-0.285-0.942-0.239-1.289,0.106L6.82,10.648c-0.343,0.343-0.391,0.883-0.112,1.28l3.399,4.863 c-0.605,1.095-1.087,2.254-1.438,3.46l-5.831,0.971c-0.482,0.08-0.836,0.498-0.836,0.986v5.5c0,0.485,0.348,0.9,0.825,0.985 l5.831,1.034c0.349,1.203,0.831,2.362,1.438,3.46l-3.441,4.813c-0.284,0.397-0.239,0.942,0.106,1.289l3.888,3.891 c0.343,0.343,0.884,0.391,1.281,0.112l4.87-3.411c1.093,0.601,2.248,1.078,3.445,1.424l0.976,5.861 C21.3,47.647,21.717,48,22.206,48h5.5c0.485,0,0.9-0.348,0.984-0.825l1.045-5.89c1.199-0.353,2.348-0.833,3.43-1.435 l4.905,3.441c0.398,0.281,0.938,0.232,1.282-0.111l3.888-3.891c0.346-0.347,0.391-0.894,0.104-1.292l-3.498-4.857 c0.593-1.08,1.064-2.222,1.407-3.408l5.918-1.039c0.479-0.084,0.827-0.5,0.827-0.985v-5.5 C47.999,21.718,47.644,21.3,47.16,21.221z M25,32c-3.866,0-7-3.134-7-7c0-3.866,3.134-7,7-7s7,3.134,7,7 C32,28.866,28.866,32,25,32z" />
                  </svg>
                </Link>

                <button
                  onClick={logout}
                  className="cursor-pointer px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 shadow-sm"
                >
                  Logout
                </button>
              </div>
            </header>
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-12">
              <div className="mb-6 sm:mb-0">
                <h1 className="text-3xl sm:text-4xl font-light text-gray-900 mb-2">
                  {(() => {
                    const hour = new Date().getHours();
                    if (hour < 12) return "Good morning";
                    if (hour < 17) return "Good afternoon";
                    if (hour < 20) return "Good evening";
                    return "Welcome";
                  })()}
                  , {userData?.first_name}
                </h1>
                <p className="text-gray-600 font-light">
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </header>

            {/* Product Hunt Badge - Left aligned between header and main content */}
            <div className="mb-8 -mt-1.5" style={{ marginTop: "-7px" }}>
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

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              {/* Essays Section */}
              <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-medium text-gray-900">Papers</h2>

                  <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {papers ? papers.length : 0}
                  </span>
                </div>

                <button
                  onClick={() => setCreatePaperModal(!createPaperModal)}
                  className="mb-4 cursor-pointer w-full p-4 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  New Paper
                </button>
                <button
                  onClick={() => setCollaborateModal(true)}
                  className="mb-4 cursor-pointer w-full p-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center gap-2"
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
                  Collaborate
                </button>

                {displayedPapers ? (
                  <div className="space-y-4">
                    {displayedPapers.map((paper) => (
                      <div
                        key={paper.id}
                        className="group p-4 border border-gray-100 rounded-xl hover:border-gray-200 hover:shadow-sm transition-all duration-200"
                      >
                        <h3 className="font-medium text-gray-900 mb-3 line-clamp-2">
                          {paper.title}
                        </h3>

                        <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                          <div className="flex items-center gap-4">
                            <span className="flex items-center gap-1">
                              <span
                                className={`px-2 py-1 rounded text-xs font-medium ${
                                  paper.score >= 80
                                    ? "bg-green-100 text-green-800"
                                    : paper.score >= 60
                                      ? "bg-yellow-100 text-yellow-800"
                                      : "bg-red-100 text-red-800"
                                }`}
                              >
                                {paper.score == null
                                  ? "Not graded"
                                  : paper?.score}
                              </span>
                            </span>
                            <span className="text-gray-400">•</span>
                            <span>
                              {new Date(
                                paper?.created_at + "Z"
                              ).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}{" "}
                              at{" "}
                              {new Date(
                                paper?.created_at + "Z"
                              ).toLocaleTimeString([], {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Button row */}
                        <div className="flex items-center justify-between">
                          <Link to={`/edit/${paper.id}`}>
                            <button className="cursor-pointer px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200">
                              Edit Paper
                            </button>
                          </Link>

                          <button
                            onClick={(e) => deletePaper(e, paper.id)}
                            className="cursor-pointer ml-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200"
                            title="Delete paper"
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
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                    {remainingPapers > 0 && (
                      <button
                        onClick={() => setShowAllPapersModal(true)}
                        className="mb-5 cursor-pointer w-full p-4 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors duration-200 text-sm font-medium"
                      >
                        View all papers
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-gray-400"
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
                    <h3 className="text-lg font-medium text-gray-600 mb-2">
                      No papers yet
                    </h3>
                    <p className="text-gray-600 mb-2">
                      Create your first paper to get started
                    </p>
                  </div>
                )}
              </section>

              {/* Conversations Section */}
              <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-medium text-gray-900">
                    Conversations
                  </h2>
                  <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {conversations ? conversations.length : 0}
                  </span>
                </div>

                <div className="space-y-4">
                  <button
                    onClick={() => setCreateConversationModal(true)}
                    className="cursor-pointer w-full p-4 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 transition-colors duration-200 flex items-center justify-center gap-2"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                    New Conversation
                  </button>

                  {displayedConversations ? (
                    <div className="space-y-4">
                      {displayedConversations.map((conversation) => (
                        <div
                          key={conversation.id}
                          className="group p-4 border border-gray-100 rounded-xl hover:border-gray-200 hover:shadow-sm transition-all duration-200"
                        >
                          <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">
                            {conversation.title}
                          </h3>

                          <p className="text-sm text-gray-600 mb-4">
                            {new Date(
                              conversation.created_at
                            ).toLocaleDateString()}
                          </p>

                          {/* Button row */}
                          <div className="flex items-center justify-between">
                            <Link to={`/chat/${conversation.id}`}>
                              <button className="cursor-pointer px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200">
                                Open Chat
                              </button>
                            </Link>

                            <button
                              onClick={(e) => deleteChat(e, conversation.id)}
                              className="cursor-pointer ml-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200"
                              title="Delete conversation"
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
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}

                      {remainingConversations > 0 && (
                        <button
                          onClick={() => setShowAllConversationsModal(true)}
                          className="cursor-pointer w-full p-4 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors duration-200 text-sm font-medium"
                        >
                          View all conversations
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
                        <svg
                          className="w-8 h-8 text-gray-400"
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
                      <p className="text-lg font-medium text-gray-600 mb-2">
                        No conversations yet
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Create Paper Modal */}
        {createPaperModal && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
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
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-200">
              <form onSubmit={createNewPaper}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-medium text-gray-900">
                    New Paper
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCreatePaperModal(false)}
                    className="cursor-pointer text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
                <div className="p-6">
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Paper Name
                    </label>
                    <input
                      autoFocus={true}
                      onChange={(e) => setPaperTitle(e.target.value)}
                      type="text"
                      placeholder="Enter paper name..."
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setCreatePaperModal(false)}
                      className="cursor-pointer flex-1 px-4 py-3 border border-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="cursor-pointer flex-1 px-4 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Conversation Modal */}
        {createConversationModal && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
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
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-200">
              <form onSubmit={createNewConversation}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-medium text-gray-900">
                    New Conversation
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCreateConversationModal(false)}
                    className="cursor-pointer text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <div className="p-6">
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Conversation Name
                    </label>
                    <input
                      autoFocus={true}
                      onChange={(e) => setConversationTitle(e.target.value)}
                      type="text"
                      placeholder="Enter conversation name..."
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setCreateConversationModal(false)}
                      className="cursor-pointer flex-1 px-4 py-3 border border-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="cursor-pointer flex-1 px-4 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Collaborate Modal */}
        {collaborateModal && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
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
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-200">
              <form onSubmit={joinCollaboration}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <h2 className="text-xl font-medium text-gray-900">
                    Join Collaboration
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCollaborateModal(false)}
                    className="cursor-pointer text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                <div className="p-6">
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Share Code
                    </label>
                    <input
                      autoFocus={true}
                      onChange={(e) => setCollaborateCode(e.target.value)}
                      type="text"
                      placeholder="Enter 8-character code..."
                      maxLength={8}
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 text-center"
                    />
                    <p className="text-sm text-gray-500 mt-2">
                      Enter the 8-character code shared by the essay owner
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setCollaborateModal(false)}
                      className="cursor-pointer flex-1 px-4 py-3 border border-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="cursor-pointer flex-1 px-4 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors duration-200"
                    >
                      Join
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* All Papers Modal */}
        {showAllPapersModal && papers != null ? (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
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
            <div className="bg-white w-full max-w-4xl max-h-[85vh] rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-xl font-medium text-gray-900">
                  All Papers
                </h2>
                <button
                  onClick={() => setShowAllPapersModal(false)}
                  className="cursor-pointer text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <div className="space-y-4">
                  {papers.map((paper) => (
                    <div
                      key={paper.id}
                      className="p-4 border border-gray-100 rounded-xl hover:border-gray-200 hover:shadow-sm transition-all duration-200"
                    >
                      <h3 className="font-medium text-gray-900 mb-3 line-clamp-2">
                        {paper.title}
                      </h3>

                      <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1">
                            <span className="font-medium">Score:</span>
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${
                                paper.score >= 80
                                  ? "bg-green-100 text-green-800"
                                  : paper.score >= 60
                                    ? "bg-yellow-100 text-yellow-800"
                                    : "bg-red-100 text-red-800"
                              }`}
                            >
                              {paper.score == null ? "Not graded" : paper.score}
                            </span>
                          </span>
                          <span className="text-gray-400">•</span>
                          <span>
                            {new Date(paper.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {/* Button Row */}
                      <div className="flex items-center justify-between">
                        <Link to={`/edit/${paper.id}`}>
                          <button className="cursor-pointer px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200">
                            Edit Paper
                          </button>
                        </Link>

                        <button
                          onClick={(e) => deletePaper(e, paper.id)}
                          className="cursor-pointer ml-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200"
                          title="Delete paper"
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
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* All Conversations Modal */}
        {showAllConversationsModal && conversations != null ? (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center p-4 z-50">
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
            <div className="bg-white w-full max-w-4xl max-h-[85vh] rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-xl font-medium text-gray-900">
                  All Conversations
                </h2>
                <button
                  onClick={() => setShowAllConversationsModal(false)}
                  className="cursor-pointer text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <div className="space-y-4">
                  {conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      className="p-4 border border-gray-100 rounded-xl hover:border-gray-200 hover:shadow-sm transition-all duration-200"
                    >
                      <h3 className="font-medium text-gray-900 mb-2 line-clamp-2">
                        {conversation.title}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        {new Date(conversation.created_at).toLocaleDateString()}
                      </p>

                      {/* Button Row: Open Chat + Trash Icon */}
                      <div className="flex items-center justify-between">
                        <Link to={`/chat/${conversation.id}`}>
                          <button className="cursor-pointer px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors duration-200">
                            Open Chat
                          </button>
                        </Link>

                        <button
                          onClick={(e) => deleteChat(e, conversation.id)}
                          className="cursor-pointer ml-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200"
                          title="Delete conversation"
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
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <Footer />
    </div>
  );
}

export default Dashboard;
