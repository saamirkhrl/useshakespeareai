import React, { useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Plus } from "lucide-react";
import supabase from "../supabaseClient";
import { useNavigate } from "react-router-dom";
import Message from "./Message";

/**
 * Sidebar component for managing conversations
 * Displays list of conversations with create/delete functionality
 * @param {Array} conversations - List of user conversations
 * @param {string} currentConversationId - ID of currently active conversation
 * @param {Object} userData - Current user data
 * @param {Function} onConversationDeleted - Callback when conversation is deleted
 * @param {Function} onConversationCreated - Callback when conversation is created
 */
export default function Sidebar({
  conversations,
  currentConversationId,
  userData,
  onConversationDeleted,
  onConversationCreated,
}) {
  const navigate = useNavigate();
  const [createConversationModal, setCreateConversationModal] = useState(false);
  const [conversationTitle, setConversationTitle] = useState("");
  const [message, setMessage] = useState("");
  const [positivity, setPositivity] = useState(null);

  /**
   * Delete a conversation from the database
   * @param {Event} e - Click event
   * @param {string} conversationID - ID of conversation to delete
   */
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
      const updatedConversations = conversations.filter(
        (conversation) => conversation.id !== conversationID
      );

      // Navigate to next conversation or dashboard if deleting current conversation
      if (conversationID === currentConversationId) {
        if (updatedConversations.length > 0) {
          navigate(`/chat/${updatedConversations[0].id}`);
        } else {
          navigate("/dashboard");
        }
      }

      // Call the callback to update the parent component's state
      if (onConversationDeleted) {
        onConversationDeleted(conversationID);
      }

      setMessage("Conversation deleted successfully");
      setPositivity(true);
    }
  }

  /**
   * Create a new conversation in the database
   * @param {Event} e - Form submit event
   */
  async function createNewConversation(e) {
    e.preventDefault();
    if (!conversationTitle) {
      setMessage("Please set a name for the conversation");
      setPositivity(false);
      return;
    } else {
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
        // Call the callback to update the parent component's state
        if (onConversationCreated) {
          onConversationCreated(newConversationData);
        }

        setMessage("");
        setPositivity(null);
        setConversationTitle(""); // Clear the input
        setCreateConversationModal(false); // Close the modal
        navigate(`/chat/${newConversationData.id}`);
      }
    }
  }

  return (
    <>
      {/* Message notification component */}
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

      {/* Main sidebar container */}
      <aside
        className={`
        h-full w-64 bg-white border-r border-gray-200 shadow-lg
        z-30
        fixed top-0 left-0
        lg:static lg:top-0 lg:shadow-lg lg:h-full
        flex flex-col
      `}
        aria-label="Sidebar"
        style={{ minHeight: 0 }}
      >
        {/* Header section with title and create button */}
        <div className="px-6 py-6 relative">
          <div className="flex items-center justify-center mb-4 gap-2">
            <MessageCircle className="w-6 h-6 text-gray-700" />
            <span className="text-xl font-bold text-gray-900 tracking-tight text-center">
              Chats
            </span>
          </div>
          <button
            onClick={() => setCreateConversationModal(!createConversationModal)}
            className="cursor-pointer flex items-center gap-3 px-4 py-2 rounded-xl text-base font-medium transition-colors duration-150 w-full text-left bg-gray-900 text-white shadow-md hover:bg-gray-800 border-2 border-gray-700 hover:border-gray-600"
          >
            <div className="flex items-center justify-center w-5 h-5">
              <Plus className="w-4 h-4" />
            </div>
            <span>Create new chat</span>
          </button>
        </div>

        {/* Navigation section with conversation list */}
        <nav className="mt-2 px-2 flex flex-col gap-2 w-full overflow-y-auto flex-1">
          {conversations && conversations.length > 0 ? (
            conversations.map((conv) => (
              <div key={conv.id} className="flex items-center gap-2 group">
                <Link
                  to={`/chat/${conv.id}`}
                  className={`flex-1 block px-4 py-2 rounded-xl text-base font-medium transition-colors duration-150 text-left
            ${
              conv.id === currentConversationId
                ? "bg-gray-900 text-white shadow-md"
                : "bg-white text-gray-900 shadow-sm hover:bg-gray-100 hover:text-gray-900 border border-gray-100"
            }
          `}
                >
                  {conv.title || `Chat ${conv.id.slice(0, 6)}`}
                </Link>
                <button
                  onClick={(e) => deleteChat(e, conv.id)}
                  className="cursor-pointer opacity-100 transition-opacity duration-200 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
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
            ))
          ) : (
            <span className="block px-4 py-2 text-gray-400 text-left w-full">
              No conversations
            </span>
          )}
        </nav>

        {/* Create conversation modal */}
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
                {/* Modal header */}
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

                {/* Modal body */}
                <div className="p-6">
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Conversation Name
                    </label>
                    <input
                      autoFocus={true}
                      value={conversationTitle}
                      onChange={(e) => setConversationTitle(e.target.value)}
                      type="text"
                      placeholder="Enter conversation name..."
                      className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200"
                    />
                  </div>

                  {/* Modal actions */}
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
      </aside>
    </>
  );
}
