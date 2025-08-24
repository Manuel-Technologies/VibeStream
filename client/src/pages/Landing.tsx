import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center p-4">
      <Card className="w-full max-w-sm bg-white rounded-3xl shadow-2xl">
        <CardContent className="p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Vibegram</h1>
            <p className="text-gray-600 text-sm">Your vibe, your people.</p>
          </div>

          <div className="space-y-4 mb-6">
            <div className="text-center text-gray-700">
              <p className="mb-4">Connect with friends through:</p>
              <ul className="space-y-2 text-sm">
                <li>• Real-time messaging</li>
                <li>• Audio & video calls</li>
                <li>• Share your thoughts</li>
                <li>• Build your community</li>
              </ul>
            </div>
          </div>

          <Button 
            onClick={handleLogin}
            className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-xl transition-colors duration-200"
            data-testid="button-login"
          >
            Get Started
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
