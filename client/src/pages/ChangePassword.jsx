import React, { useEffect, useState } from "react";
import Message from "../components/Message";
import supabase from "../supabaseClient";
import { useNavigate } from "react-router-dom";

/**
 * Change Password page component
 * Handles password reset and password update functionality
 */
function ChangePassword() {
  const navigate = useNavigate();

  // Set page title on component mount
  useEffect(() => {
    document.title = "Change Password";
  }, []);

  // Component state
  const [isResetMode, setIsResetMode] = useState(true);
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [positivity, setPositivity] = useState(null);

  // Check if user came from password reset email
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    const type = hashParams.get("type");

    if (type === "recovery" && accessToken && refreshToken) {
      setIsResetMode(false);
      // Set the session with the tokens from the URL
      supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
    }
  }, []);

  /**
   * Send password reset email to user
   * @param {Event} e - Form submit event
   */
  async function sendResetEmail(e) {
    e.preventDefault();

    // Validate email input
    if (!email) {
      setMessage("Please enter your email address.");
      setPositivity(false);
      return;
    }

    if (email.length < 5) {
      setMessage("Email must be at least 5 characters long.");
      setPositivity(false);
      return;
    }

    if (!email.includes("@")) {
      setMessage("Please enter a valid email address.");
      setPositivity(false);
      return;
    }

    setMessage("Verifying account...");
    setPositivity(null);

    // Send password reset email
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/change-password`,
    });

    if (error) {
      // Handle specific error types
      if (error.code.includes("over_email_send_rate_limit")) {
        setMessage(
          "Too many reset attempts. Please wait a few minutes before trying again."
        );
        setPositivity(false);
      } else {
        setMessage("Error processing request. Please try again.");
        setPositivity(false);
      }
    } else {
      // Generic message for security - don't reveal if email exists or not
      setMessage(
        "If an account with this email exists, a password reset link has been sent to your inbox. Please check your email and spam folder."
      );
      setPositivity(true);
    }
  }

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);

  /**
   * Update user password
   * @param {Event} e - Form submit event
   */
  async function updatePassword(e) {
    e.preventDefault();

    // Validate password inputs
    if (!newPassword || !confirmPassword) {
      setMessage("Please fill in all fields.");
      setPositivity(false);
      return;
    }

    if (newPassword.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      setPositivity(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Passwords do not match.");
      setPositivity(false);
      return;
    }

    setMessage("Updating password...");
    setPositivity(null);

    // Update user password in Supabase
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setMessage(`Error updating password: ${error.message}`);
      setPositivity(false);
    } else {
      setMessage("Password updated successfully! Redirecting to login...");
      setPositivity(true);
      setTimeout(() => {
        navigate("/");
      }, 2000);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
      {/* Message notification */}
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

      <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Page header */}
        <header className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-light text-gray-900 mb-2">
            {isResetMode ? "Reset Password" : "Set New Password"}
          </h1>
          <p className="text-gray-600 font-light">
            {isResetMode
              ? "Enter your email to receive a password reset link"
              : "Create a new password for your account"}
          </p>
        </header>

        {/* Main form card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
          {isResetMode ? (
            <form className="space-y-6" onSubmit={sendResetEmail}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="Enter your email address..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 placeholder-gray-500"
                />
              </div>

              <button
                type="submit"
                className="cursor-pointer w-full px-6 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all duration-200"
              >
                Send Reset Email
              </button>
            </form>
          ) : (
            <form className="space-y-6" onSubmit={updatePassword}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  New Password
                </label>
                <input
                  type="password"
                  placeholder="Enter your new password..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 placeholder-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  placeholder="Confirm your new password..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 placeholder-gray-500"
                />
              </div>

              <button
                type="submit"
                className="cursor-pointer w-full px-6 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-all duration-200"
              >
                Update Password
              </button>
            </form>
          )}
        </div>

        {/* Back to login link */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate("/")}
            className="cursor-pointer inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 rounded-lg px-3 py-1"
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChangePassword;
