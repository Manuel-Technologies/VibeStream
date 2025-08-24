import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Heart, MessageCircle, Bell } from "lucide-react";
import BottomNavigation from "@/components/BottomNavigation";
import CreatePostModal from "@/components/CreatePostModal";
import { formatDistanceToNow } from "date-fns";

export default function Home() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreatePost, setShowCreatePost] = useState(false);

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

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ["/api/posts"],
    enabled: isAuthenticated,
  });

  const { data: unreadNotifications = { count: 0 } } = useQuery({
    queryKey: ["/api/notifications/unread-count"],
    enabled: isAuthenticated,
  });

  const { data: unreadMessages = { count: 0 } } = useQuery({
    queryKey: ["/api/messages/unread-count"],
    enabled: isAuthenticated,
  });

  const likeMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest("POST", `/api/posts/${postId}/like`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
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
        description: "Failed to like post",
        variant: "destructive",
      });
    },
  });

  const unlikeMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest("DELETE", `/api/posts/${postId}/like`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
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
        description: "Failed to unlike post",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-40">
        <div className="px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800">Vibegram</h1>
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              className="relative p-2 text-gray-600 hover:text-primary"
              data-testid="button-notifications"
            >
              <Bell className="w-6 h-6" />
              {unreadNotifications.count > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center" data-testid="text-notification-count">
                  {unreadNotifications.count}
                </span>
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="relative p-2 text-gray-600 hover:text-primary"
              data-testid="button-messages"
            >
              <MessageCircle className="w-6 h-6" />
              {unreadMessages.count > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center" data-testid="text-message-count">
                  {unreadMessages.count}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Create Post */}
      <div className="bg-white border-b border-gray-100 p-4">
        <div className="flex items-center space-x-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user.profileImageUrl || ""} alt="Your profile" />
            <AvatarFallback>{user.firstName?.[0] || user.username?.[0] || "U"}</AvatarFallback>
          </Avatar>
          <Input
            placeholder="What's on your mind?"
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer"
            readOnly
            onClick={() => setShowCreatePost(true)}
            data-testid="input-create-post"
          />
        </div>
      </div>

      {/* Posts Feed */}
      <div className="space-y-1">
        {postsLoading ? (
          <div className="flex justify-center p-8">
            <div className="text-gray-500">Loading posts...</div>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white p-8 text-center">
            <p className="text-gray-500">No posts yet. Be the first to share something!</p>
          </div>
        ) : (
          posts.map((post: any) => (
            <Card key={post.id} className="bg-white border-b border-gray-100 rounded-none shadow-none" data-testid={`card-post-${post.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={post.author.profileImageUrl || ""} alt={`${post.author.firstName}'s profile`} />
                    <AvatarFallback>{post.author.firstName?.[0] || post.author.username?.[0] || "U"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800" data-testid={`text-author-${post.id}`}>
                      {post.author.firstName} {post.author.lastName}
                    </h3>
                    <p className="text-sm text-gray-500" data-testid={`text-timestamp-${post.id}`}>
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                
                <p className="text-gray-800 mb-4" data-testid={`text-content-${post.id}`}>
                  {post.content}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center space-x-2 text-gray-600 hover:text-primary transition-colors"
                    onClick={() => likeMutation.mutate(post.id)}
                    data-testid={`button-like-${post.id}`}
                  >
                    <Heart className="w-5 h-5" />
                    <span data-testid={`text-likes-${post.id}`}>{post.likes}</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex items-center space-x-2 text-gray-600 hover:text-primary transition-colors"
                    data-testid={`button-comments-${post.id}`}
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Comment</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <BottomNavigation />
      <CreatePostModal open={showCreatePost} onOpenChange={setShowCreatePost} />
    </div>
  );
}
