import { createContext, useContext, useEffect, useState } from "react";
import supabase from "../supabaseClient";
import { useNavigate } from "react-router-dom";

// Create authentication context
const AuthContext = createContext();

/**
 * Authentication provider component
 * Manages user authentication state and session handling
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    /**
     * Check current session and handle navigation based on auth state
     */
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setUser(null);
        // Don't redirect from change password page
        if (document.title === "Change Password") {
          return;
        }
        // Redirect to home if not on login page
        if (
          document.title !== "Login | Sign up" &&
          document.title !== "Privacy" &&
          document.title !== "Terms" &&
          document.title !== "Careers" &&
          document.title !== "Team"
        ) {
          navigate("/");
        }
      } else {
        // Redirect authenticated users to dashboard from login/home pages
        if (
          document.title === "Login | Sign up" ||
          document.title === "ShakespeareAI"
        ) {
          navigate("/dashboard");
        }
      }
    };

    checkSession();

    // Subscribe to authentication state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>
  );
}

/**
 * Custom hook to access authentication context
 */
export function useAuth() {
  return useContext(AuthContext);
}
