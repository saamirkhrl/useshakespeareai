import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Message from "../components/Message";
import supabase from "../supabaseClient";
import Footer from "@/components/Footer";

function Authenticate() {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    document.title = "Login | Sign up";
    setMounted(true);
  }, []);

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [message, setMessage] = useState("");
  const [positivity, setPositivity] = useState(null);

  async function login(e) {
    e.preventDefault();
    if (!email || !password) {
      setMessage("Please fill in all fields.");
      setPositivity(false);
      return;
    }
    if (email.length < 5) {
      setMessage("Email must be at least 5 characters long.");
      setPositivity(false);
      return;
    }
    if (password.length < 8) {
      setMessage("Password not valid.");
      setPositivity(false);
      return;
    }
    if (!email.includes("@")) {
      setMessage("Invalid email.");
      setPositivity(false);
      return;
    }

    setMessage("");
    setPositivity(null);

    const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

    if (loginError) {
      setMessage("Invalid credentials. Please try again.");
      setPositivity(false);
    } else {
      navigate("/dashboard");
      return;
    }
  }

  async function signUp(e) {
    e.preventDefault();

    if (!email || !password || !firstName || !lastName) {
      setMessage("Please fill in all fields.");
      setPositivity(false);
      return;
    }
    if (email.length < 5) {
      setMessage("Email must be at least 5 characters long.");
      setPositivity(false);
      return;
    }
    if (password.length < 8) {
      setMessage("Password not valid.");
      setPositivity(false);
      return;
    }
    if (!email.includes("@")) {
      setMessage("Invalid email.");
      setPositivity(false);
      return;
    }

    setMessage("Creating account...");
    setPositivity(true);

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp(
      {
        email: email,
        password: password,
      }
    );

    if (signUpError) {
      if (signUpError.code === "user_already_exists") {
        setMessage("User already exists. Please login.");
        setPositivity(false);
      } else {
        setMessage(`Sign up error: ${signUpError.message}`);
        setPositivity(false);
      }
      return;
    }

    if (!signUpData?.user?.id) {
      setMessage("Error creating user account. Please try again.");
      setPositivity(false);
      return;
    }

    const userID = signUpData.user.id;
    setMessage("Account created! Setting up profile...");

    try {
      const { data: existingProfile, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", userID)
        .single();

      if (checkError && checkError.code !== "PGRST116") {
        setMessage("Error checking profile. Please try again later.");
        setPositivity(false);
        return;
      }

      if (existingProfile) {
        setMessage("Profile exists! Updating with your information...");
        setPositivity(null);

        const { error: updateError } = await supabase
          .from("profiles")
          .update({
            first_name: firstName,
            last_name: lastName,
          })
          .eq("id", userID);

        if (updateError) {
          setMessage("Error updating profile. Please try again later.");
          setPositivity(false);
        } else {
          setMessage("Profile updated successfully!");
          setPositivity(true);
          setTimeout(() => navigate("/dashboard"), 1000);
        }
        return;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: userID,
          first_name: firstName,
          last_name: lastName,
        });

      if (profileError) {
        if (profileError.code === "23505") {
          const { error: updateError } = await supabase
            .from("profiles")
            .update({
              first_name: firstName,
              last_name: lastName,
            })
            .eq("id", userID);

          if (updateError) {
            setMessage("Error updating profile. Please try again later.");
            setPositivity(false);
          } else {
            setMessage("Profile updated successfully!");
            setPositivity(true);
            setTimeout(() => navigate("/dashboard"), 1000);
          }
        } else {
          setMessage("Error creating profile. Please try again later.");
          setPositivity(false);
        }
      } else {
        setMessage("Profile created successfully!");
        setPositivity(true);
        setTimeout(() => navigate("/dashboard"), 1000);
      }
    } catch {
      setMessage("An unexpected error occurred. Please try again later.");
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
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100">
        {/* Header */}
        <header className="relative z-10 px-4 py-4 sm:py-6 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 sm:gap-3">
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
            </Link>

            <Link to="/">
              <button className="cursor-pointer px-3 py-2 sm:px-4 sm:py-2 bg-white border border-gray-200 text-gray-700 text-xs sm:text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200 shadow-sm">
                Back to Home
              </button>
            </Link>
          </div>
        </header>
        {message && (
          <div className="mb-4 sm:mb-6">
            <Message
              message={message}
              positivity={positivity}
              onClose={() => {
                setMessage("");
                setPositivity(null);
              }}
            />
          </div>
        )}

        {/* Main Content */}
        <main className="relative">
          <div className="max-w-7xl mx-auto px-4 py-4 sm:py-8 sm:px-6 lg:px-8">
            <div className="flex justify-center">
              <div
                className={`w-full max-w-sm sm:max-w-md transition-all duration-1000 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
              >
                {/* Title */}
                <div className="text-center mb-6 sm:mb-8">
                  <h1
                    className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-gray-900 mb-3 sm:mb-4 leading-tight"
                    style={{ letterSpacing: "0.01em", lineHeight: 1.1 }}
                  >
                    {isLogin ? (
                      <>
                        Welcome Back to
                        <span
                          className="block font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
                          style={{
                            textShadow: "0 2px 12px rgba(59,130,246,0.12)",
                          }}
                        >
                          ShakespeareAI
                        </span>
                      </>
                    ) : (
                      <>
                        Join
                        <span
                          className="block font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
                          style={{
                            textShadow: "0 2px 12px rgba(59,130,246,0.12)",
                          }}
                        >
                          ShakespeareAI
                        </span>
                      </>
                    )}
                  </h1>
                  <p
                    className="text-base sm:text-lg text-gray-600 font-light px-4 sm:px-0"
                    style={{ letterSpacing: "0.01em", lineHeight: 1.5 }}
                  >
                    {isLogin
                      ? "Sign in to continue your writing journey"
                      : "Create your account to start writing better"}
                  </p>
                </div>

                {/* Form Card */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 sm:p-8 transition-shadow duration-200 hover:shadow-2xl">
                  {isLogin ? (
                    <form className="space-y-4 sm:space-y-6" onSubmit={login}>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email Address
                        </label>
                        <input
                          type="email"
                          placeholder="Enter your email"
                          className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500 text-base"
                          onChange={(e) => setEmail(e.target.value)}
                          value={email}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Password
                        </label>
                        <input
                          type="password"
                          placeholder="Enter your password"
                          className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500 text-base"
                          onChange={(e) => setPassword(e.target.value)}
                          value={password}
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-0">
                        <button
                          type="button"
                          onClick={() => navigate("/change-password")}
                          className="cursor-pointer text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200 text-left sm:text-right"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <button
                        type="submit"
                        className="cursor-pointer w-full px-6 py-3 sm:px-8 sm:py-4 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 text-sm sm:text-base"
                      >
                        Sign In
                      </button>
                    </form>
                  ) : (
                    <form className="space-y-4 sm:space-y-6" onSubmit={signUp}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            First Name
                          </label>
                          <input
                            type="text"
                            placeholder="First name"
                            className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500 text-base"
                            onChange={(e) => setFirstName(e.target.value)}
                            value={firstName}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Last Name
                          </label>
                          <input
                            type="text"
                            placeholder="Last name"
                            className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500 text-base"
                            onChange={(e) => setLastName(e.target.value)}
                            value={lastName}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Email Address
                        </label>
                        <input
                          type="email"
                          placeholder="Enter your email"
                          className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500 text-base"
                          onChange={(e) => setEmail(e.target.value)}
                          value={email}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Password
                        </label>
                        <input
                          type={"password"}
                          placeholder="Create a strong password"
                          className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500 text-base"
                          onChange={(e) => setPassword(e.target.value)}
                          value={password}
                        />
                      </div>

                      <button
                        type="submit"
                        className="cursor-pointer w-full px-6 py-3 sm:px-8 sm:py-4 bg-gray-900 text-white font-medium rounded-xl hover:bg-gray-800 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 text-sm sm:text-base"
                      >
                        Create Account
                      </button>
                      <p className="">
                        By creating an account, you're agreeing to the{" "}
                        <span>
                          <Link className="text-blue-500" to={"/terms"}>
                            Terms & Conditions.
                          </Link>
                        </span>
                      </p>
                    </form>
                  )}

                  {/* Toggle Login/Signup */}
                  <div className="text-center mt-6 sm:mt-8 pt-6 border-t border-gray-200">
                    <button
                      onClick={() => setIsLogin(!isLogin)}
                      className="cursor-pointer text-gray-600 hover:text-gray-900 font-medium transition-colors duration-200 text-sm sm:text-base"
                    >
                      {isLogin
                        ? "Don't have an account? Sign Up"
                        : "Already have an account? Sign In"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
}

export default Authenticate;
