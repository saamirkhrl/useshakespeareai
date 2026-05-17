import "./App.css";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";

// Page components
import Authenticate from "./pages/Authenticate";
import Chat from "./pages/Chat";
import Dashboard from "./pages/Dashboard";
import PaperEditor from "./pages/EssayEditor";
import Settings from "./pages/Settings";
import CTA from "./pages/CTA";
import NotFound from "./pages/NotFound";
import ChangePassword from "./pages/ChangePassword";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Career from "./pages/Career";

/**
 * Main application component
 * Sets up routing and authentication context
 */
function App() {
  return (
    <>
      <AuthProvider>
        <Routes>
          <Route path="/change-password" element={<ChangePassword />} />
          <Route path="/authenticate" element={<Authenticate />} />
          <Route path="/chat/:uid" element={<Chat />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/edit/:uid" element={<PaperEditor />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/career" element={<Career />} />
          <Route path="/" element={<CTA />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </>
  );
}

export default App;
