import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, HelpCircle } from "lucide-react";

/**
 * 404 Not Found page component
 * Displays when users navigate to non-existent routes
 */
function NotFound() {
  // Set page title
  document.title = "Page Not Found";

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 flex items-center justify-center">
      <Card className="shadow-xl max-w-md w-full p-4 sm:p-6">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-gray-800 flex items-center justify-center gap-2">
            <HelpCircle className="w-6 h-6 text-orange-500" />
            Page Not Found
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-gray-600 mb-4">
            We're sorry, the page you requested could not be found. It may have
            been moved or deleted.
          </p>
          <Link to="/dashboard">
            <Button variant="secondary" className="cursor-pointer gap-2">
              <Home className="w-4 h-4" />
              Go to Dashboard
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default NotFound;
