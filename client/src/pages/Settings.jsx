import React, { useState, useEffect } from "react";
import Message from "../components/Message";
import supabase from "../supabaseClient";
import { useNavigate, Link } from "react-router-dom";
import Footer from "@/components/Footer";

function Settings() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [message, setMessage] = useState("");
  const [positivity, setPositivity] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userData, setUserData] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [passwordResetLoading, setPasswordResetLoading] = useState(false);

  // Original values to track changes
  const [originalData, setOriginalData] = useState({
    firstName: "",
    lastName: "",
    email: "",
  });

  useEffect(() => {
    async function fetchData() {
      try {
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

        // fetch user profile data
        const { data: userDataResult, error: userDataError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user_id)
          .single();

        if (userDataError) {
          setMessage("Error loading profile: " + userDataError.message);
          setPositivity(false);
          return;
        }

        const userData = {
          user_id: user_id,
          first_name: userDataResult?.first_name,
          last_name: userDataResult?.last_name,
        };

        setUserData(userData);

        // Set form values
        const formData = {
          firstName: userDataResult?.first_name || "",
          lastName: userDataResult?.last_name || "",
          email: session?.session?.user?.email || "",
        };

        setFirstName(formData.firstName);
        setLastName(formData.lastName);
        setEmail(formData.email);
        setOriginalData(formData);
      } catch (error) {
        setMessage("Error loading data: " + error.message);
        setPositivity(false);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Check for changes whenever form values change
  useEffect(() => {
    const hasProfileChanges =
      firstName !== originalData.firstName ||
      lastName !== originalData.lastName ||
      email !== originalData.email;

    const hasPasswordChanges =
      password.trim() !== "" || currentPassword.trim() !== "";

    setHasChanges(hasProfileChanges || hasPasswordChanges);
  }, [firstName, lastName, email, password, currentPassword, originalData]);

  async function logout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  async function saveChanges() {
    setSaving(true);
    const updates = [];
    const errors = [];

    try {
      // Validate inputs
      if (firstName && (!firstName.trim() || !/[a-zA-Z0-9]/.test(firstName))) {
        errors.push("First name must contain at least one letter");
      }

      if (lastName && (!lastName.trim() || !/[a-zA-Z0-9]/.test(lastName))) {
        errors.push("Last name must contain at least one letter");
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push("Please enter a valid email address");
      }

      // Password validation
      if (password.trim() || currentPassword.trim()) {
        if (!currentPassword.trim()) {
          errors.push("Current password is required to change password");
        }
        if (!password.trim()) {
          errors.push("New password is required");
        }
        if (password.length < 6) {
          errors.push("New password must be at least 6 characters long");
        }
      }

      if (errors.length > 0) {
        setMessage(errors.join(", "));
        setPositivity(false);
        setSaving(false);
        return;
      }

      // Update profile information
      if (
        firstName !== originalData.firstName ||
        lastName !== originalData.lastName
      ) {
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            first_name: firstName,
            last_name: lastName,
          })
          .eq("id", userData?.user_id);

        if (profileError) {
          errors.push("Error updating profile: " + profileError.message);
        } else {
          updates.push("Profile information");
          setUserData((prev) => ({
            ...prev,
            first_name: firstName,
            last_name: lastName,
          }));
        }
      }

      // Update email
      if (email !== originalData.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: email,
        });

        if (emailError) {
          errors.push("Error updating email: " + emailError.message);
        } else {
          updates.push("Email (check your new email for confirmation)");
          await supabase.auth.signOut();
        }
      }

      // Update password
      if (password.trim() && currentPassword.trim()) {
        // Verify current password first
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: originalData.email,
          password: currentPassword,
        });

        if (signInError) {
          errors.push("Current password is incorrect");
        } else {
          const { error: passwordError } = await supabase.auth.updateUser({
            password: password,
          });

          if (passwordError) {
            errors.push("Error updating password: " + passwordError.message);
          } else {
            updates.push("Password");
            setPassword("");
            setCurrentPassword("");
          }
        }
      }

      // Set final message
      if (errors.length > 0) {
        setMessage(errors.join(", "));
        setPositivity(false);
      } else if (updates.length > 0) {
        setMessage(`Successfully updated: ${updates.join(", ")}`);
        setPositivity(true);

        // Update original data to reflect saved changes
        setOriginalData({
          firstName,
          lastName,
          email,
        });
      } else {
        setMessage("No changes detected");
        setPositivity(false);
      }
    } catch (error) {
      setMessage("Error saving changes: " + error.message);
      setPositivity(false);
    } finally {
      setSaving(false);
    }
  }

  async function sendPasswordResetEmail() {
    setPasswordResetLoading(true);
    setMessage("");
    setPositivity(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/change-password`,
      });
      if (error) {
        setMessage("Error sending password reset email: " + error.message);
        setPositivity(false);
      } else {
        setMessage("Password reset email sent! Check your inbox.");
        setPositivity(true);
      }
    } catch (error) {
      setMessage("Error: " + error.message);
      setPositivity(false);
    } finally {
      setPasswordResetLoading(false);
    }
  }

  function resetChanges() {
    setFirstName(originalData.firstName);
    setLastName(originalData.lastName);
    setEmail(originalData.email);
    setPassword("");
    setCurrentPassword("");
    setMessage("");
  }

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);

  document.title = "Settings";

  return (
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
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-12">
            <div className="mb-6 sm:mb-0">
              <h1 className="text-3xl sm:text-4xl font-light text-gray-900 mb-2">
                Account Settings
              </h1>
              <p className="text-gray-600 font-light">
                Manage your profile and security settings
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/dashboard"
                className="flex items-center justify-center w-10 h-10 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors duration-200 shadow-sm"
                aria-label="Back to Dashboard"
              >
                <svg
                  className="w-5 h-5 text-gray-700"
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
              </Link>

              <button
                onClick={logout}
                className="cursor-pointer px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 shadow-sm"
              >
                Logout
              </button>
            </div>
          </header>

          {/* Save/Reset Actions Bar */}
          {hasChanges && (
            <div className="mb-8 p-6 bg-blue-50 border border-blue-200 rounded-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-sm font-medium text-blue-900">
                    You have unsaved changes
                  </span>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={resetChanges}
                    disabled={saving}
                    className="cursor-pointer px-4 py-2 text-sm bg-white text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    Reset
                  </button>
                  <button
                    onClick={saveChanges}
                    disabled={saving}
                    className="cursor-pointer px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-2"
                  >
                    {saving && (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    )}
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {/* Profile Information Section */}
            <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
              <h2 className="text-xl font-medium text-gray-900 mb-6">
                Profile Information
              </h2>

              <div className="space-y-6">
                {/* First Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Enter your first name..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 placeholder-gray-500"
                  />
                </div>

                {/* Last Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Enter your last name..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 placeholder-gray-500"
                  />
                </div>
              </div>
            </section>

            {/* Account Security Section */}
            <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
              <h2 className="text-xl font-medium text-gray-900 mb-6">
                Account Security
              </h2>

              <div className="space-y-6">
                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address..."
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent text-base transition-all duration-200 placeholder-gray-500"
                  />
                </div>

                {/* Password Reset */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Change Password
                  </label>
                  <button
                    type="button"
                    onClick={sendPasswordResetEmail}
                    disabled={passwordResetLoading}
                    className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                    {passwordResetLoading
                      ? "Sending..."
                      : "Send Password Reset Email"}
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    We'll send a password reset link to your email address.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Current Account Information Display */}
          <section className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
            <h2 className="text-xl font-medium text-gray-900 mb-6">
              Current Account Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div>
                  <span className="block text-sm font-medium text-gray-500 mb-1">
                    First Name
                  </span>
                  <span className="text-gray-900">
                    {userData?.first_name || "Not set"}
                  </span>
                </div>
                <div>
                  <span className="block text-sm font-medium text-gray-500 mb-1">
                    Last Name
                  </span>
                  <span className="text-gray-900">
                    {userData?.last_name || "Not set"}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <span className="block text-sm font-medium text-gray-500 mb-1">
                    Email
                  </span>
                  <span className="text-gray-900 break-all">
                    {originalData.email || "Not set"}
                  </span>
                </div>
                <div>
                  <span className="block text-sm font-medium text-gray-500 mb-1">
                    User ID
                  </span>
                  <span className="text-gray-900 font-mono text-xs break-all">
                    {userData?.user_id || "N/A"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Save Button for Mobile */}
          {hasChanges && (
            <div className="mt-8 sm:hidden">
              <button
                onClick={saveChanges}
                disabled={saving}
                className="w-full px-6 py-4 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center gap-2"
              >
                {saving && (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                )}
                {saving ? "Saving..." : "Save All Changes"}
              </button>
            </div>
          )}
        </div>
      )}
      <Footer />
    </div>
  );
}

export default Settings;
