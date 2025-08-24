import { Button } from "@/components/ui/button";
import { Home, Users, MessageCircle, User, Plus } from "lucide-react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";

export default function BottomNavigation() {
  const [location, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  const { data: unreadMessages = { count: 0 } } = useQuery({
    queryKey: ["/api/messages/unread-count"],
    enabled: isAuthenticated,
  });

  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-30">
      <div className="grid grid-cols-5 h-16">
        <Button
          variant="ghost"
          onClick={() => setLocation("/")}
          className={`flex flex-col items-center justify-center space-y-1 rounded-none ${
            isActive("/") ? "text-primary" : "text-gray-600"
          }`}
          data-testid="nav-home"
        >
          <Home className="w-6 h-6" />
          <span className="text-xs font-medium">Home</span>
        </Button>
        
        <Button
          variant="ghost"
          onClick={() => setLocation("/friends")}
          className={`flex flex-col items-center justify-center space-y-1 rounded-none ${
            isActive("/friends") ? "text-primary" : "text-gray-600"
          }`}
          data-testid="nav-friends"
        >
          <Users className="w-6 h-6" />
          <span className="text-xs font-medium">Friends</span>
        </Button>

        {/* Create Post Button */}
        <Button
          variant="ghost"
          className="flex flex-col items-center justify-center rounded-none"
          data-testid="nav-create"
        >
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <Plus className="w-5 h-5 text-white" />
          </div>
        </Button>
        
        <Button
          variant="ghost"
          onClick={() => setLocation("/messages")}
          className={`flex flex-col items-center justify-center space-y-1 rounded-none relative ${
            isActive("/messages") ? "text-primary" : "text-gray-600"
          }`}
          data-testid="nav-messages"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="text-xs font-medium">Messages</span>
          {unreadMessages.count > 0 && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
              <span className="text-xs text-white font-medium" data-testid="nav-messages-badge">
                {unreadMessages.count}
              </span>
            </div>
          )}
        </Button>
        
        <Button
          variant="ghost"
          onClick={() => setLocation("/profile")}
          className={`flex flex-col items-center justify-center space-y-1 rounded-none ${
            isActive("/profile") ? "text-primary" : "text-gray-600"
          }`}
          data-testid="nav-profile"
        >
          <User className="w-6 h-6" />
          <span className="text-xs font-medium">Profile</span>
        </Button>
      </div>
    </nav>
  );
}
