import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Users, MessageCircle, Phone, Settings, LogOut } from "lucide-react";
import { useLocation } from "wouter";
import BottomNavigation from "@/components/BottomNavigation";

export default function Profile() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [bio, setBio] = useState("");
  const [username, setUsername] = useState("");

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // Initialize form values when user data loads
  useEffect(() => {
    if (user) {
      setBio(user.bio || "");
      setUsername(user.username || "");
    }
  }, [user]);

  const { data: friends = [] } = useQuery({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
  });

  const { data: userPosts = [] } = useQuery({
    queryKey: ["/api/posts", "user", user?.id],
    enabled: isAuthenticated && !!user?.id,
  });

  const { data: callHistory = [] } = useQuery({
    queryKey: ["/api/calls/history"],
    enabled: isAuthenticated,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { bio: string; username: string }) => {
      await apiRequest("PUT", "/api/users/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setShowEditProfile(false);
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  if (isLoading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white shadow-sm border-b border-gray-100 px-4 py-3 flex items-center space-x-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-xl font-semibold text-gray-800">Profile</h1>
        <div className="flex-1"></div>
        <Dialog open={showEditProfile} onOpenChange={setShowEditProfile}>
          <DialogTrigger asChild>
            <Button 
              variant="ghost" 
              className="text-primary hover:text-primary-dark font-medium"
              data-testid="button-edit-profile"
            >
              Edit
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[90%] max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Profile</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Username</label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  data-testid="input-username"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Bio</label>
                <Textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  rows={3}
                  data-testid="textarea-bio"
                />
              </div>
              <Button
                onClick={() => updateProfileMutation.mutate({ bio, username })}
                disabled={updateProfileMutation.isPending}
                className="w-full bg-primary hover:bg-primary-dark"
                data-testid="button-save-profile"
              >
                Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <div className="bg-white">
        {/* Profile Header */}
        <div className="px-4 py-6 text-center">
          <Avatar className="w-24 h-24 mx-auto mb-4 shadow-lg">
            <AvatarImage src={user.profileImageUrl || ""} alt="Your profile" />
            <AvatarFallback className="text-2xl">
              {user.firstName?.[0] || user.username?.[0] || "U"}
            </AvatarFallback>
          </Avatar>
          <h2 className="text-2xl font-bold text-gray-800 mb-1" data-testid="text-user-name">
            {user.firstName} {user.lastName}
          </h2>
          <p className="text-gray-600 mb-4" data-testid="text-username">
            @{user.username || "user"}
          </p>
          <p className="text-gray-700 max-w-sm mx-auto" data-testid="text-user-bio">
            {user.bio || "No bio yet. Click edit to add one!"}
          </p>
        </div>

        {/* Stats */}
        <div className="px-4 py-4 border-t border-gray-100">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-xl font-bold text-gray-800" data-testid="text-posts-count">
                {userPosts.length}
              </div>
              <div className="text-sm text-gray-600">Posts</div>
            </div>
            <div>
              <div className="text-xl font-bold text-gray-800" data-testid="text-friends-count">
                {friends.length}
              </div>
              <div className="text-sm text-gray-600">Friends</div>
            </div>
            <div>
              <div className="text-xl font-bold text-gray-800" data-testid="text-calls-count">
                {callHistory.length}
              </div>
              <div className="text-sm text-gray-600">Calls</div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Options */}
      <div className="mt-4 bg-white divide-y divide-gray-100">
        <Button
          variant="ghost"
          className="w-full px-4 py-4 flex items-center space-x-3 hover:bg-gray-50 justify-start h-auto"
          onClick={() => setLocation("/friends")}
          data-testid="button-friends"
        >
          <Users className="w-6 h-6 text-gray-600" />
          <span className="flex-1 text-left">Friends</span>
          <span className="text-gray-400">›</span>
        </Button>
        
        <Button
          variant="ghost"
          className="w-full px-4 py-4 flex items-center space-x-3 hover:bg-gray-50 justify-start h-auto"
          data-testid="button-settings"
        >
          <Settings className="w-6 h-6 text-gray-600" />
          <span className="flex-1 text-left">Settings</span>
          <span className="text-gray-400">›</span>
        </Button>

        <Button
          variant="ghost"
          className="w-full px-4 py-4 flex items-center space-x-3 hover:bg-red-50 text-red-600 justify-start h-auto"
          onClick={handleLogout}
          data-testid="button-logout"
        >
          <LogOut className="w-6 h-6" />
          <span className="flex-1 text-left">Logout</span>
        </Button>
      </div>

      <BottomNavigation />
    </div>
  );
}
