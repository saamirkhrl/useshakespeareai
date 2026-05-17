import React, { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { X } from "lucide-react";

/**
 * Message component for displaying notifications
 * Shows success/error messages with close functionality
 * @param {string} message - The message text to display
 * @param {boolean} positivity - Whether the message is positive (success) or negative (error)
 * @param {function} onClose - Callback function when message is closed
 */
function Message({ message, positivity, onClose }) {
  const [isActive, setIsActive] = useState(false);

  // Don't render if no message or positivity state is undefined
  if (!message || positivity === null) {
    return null;
  }

  // Background color for active state based on message type
  const activeBg = positivity ? "bg-emerald-100" : "bg-red-100";

  return (
    <div
      tabIndex={0}
      role="button"
      onMouseDown={() => setIsActive(true)}
      onMouseUp={() => setIsActive(false)}
      onMouseLeave={() => setIsActive(false)}
      onClick={() => {
        setIsActive(false);
        if (onClose) onClose();
      }}
      className={`fixed top-2 sm:top-4 left-2 right-2 sm:left-auto sm:right-4 max-w-sm sm:max-w-md lg:max-w-lg mx-auto sm:mx-0 transition-all duration-200 ease-in-out transform z-50 select-none cursor-pointer ${
        isActive ? activeBg : ""
      }`}
    >
      <Alert
        className={`relative p-4 sm:p-6 rounded-xl shadow-2xl backdrop-blur-sm border-2 transition-all duration-150 ${
          positivity
            ? "bg-gradient-to-br from-emerald-50 via-green-50 to-emerald-100 border-emerald-200 shadow-emerald-200/40"
            : "bg-gradient-to-br from-rose-50 via-red-50 to-rose-100 border-rose-200 shadow-rose-200/40"
        } hover:shadow-3xl hover:scale-[1.02] active:scale-[0.98]`}
      >
        {/* Close button with enhanced positioning and styling */}
        <button
          type="button"
          aria-label="Close message"
          className={`absolute -top-2 -right-2 sm:top-2 sm:right-2 p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95 z-10 ${
            positivity
              ? "bg-white hover:bg-red-50 border border-emerald-200 hover:border-red-200 shadow-md"
              : "bg-white hover:bg-red-50 border border-rose-200 hover:border-red-300 shadow-md"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            if (onClose) onClose();
          }}
          tabIndex={0}
        >
          <X
            className="w-4 h-4 text-gray-600 hover:text-red-500 transition-colors"
            strokeWidth={2.5}
          />
        </button>

        <AlertDescription className="pr-8 sm:pr-6">
          <div className="flex items-start gap-2 sm:gap-3">
            {/* Status indicator dot */}
            <div
              className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                positivity ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />

            <div className="flex-1 min-w-0">
              <p className="text-gray-800 text-sm sm:text-base lg:text-lg leading-relaxed font-medium break-words">
                {message}
              </p>
            </div>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}

export default Message;
