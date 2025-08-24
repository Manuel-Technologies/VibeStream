import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Users, MessageSquare, Phone, AlertCircle } from "lucide-react";

export default function AdminDashboard() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  // Check admin access
  useEffect(() => {
    if (!isLoading && isAuthenticated && user && !user.isAdmin) {
      toast({
        title: "Access Denied",
        description: "Admin access required",
        variant: "destructive",
      });
      window.location.href = "/";
      return;
    }
  }, [user, isAuthenticated, isLoading, toast]);

  const { data: allUsers = [] } = useQuery({
    queryKey: ["/api/admin/users"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ["/api/posts"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const banUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("PUT", `/api/admin/users/${userId}/ban`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Success",
        description: "User banned successfully",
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
        description: "Failed to ban user",
        variant: "destructive",
      });
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest("DELETE", `/api/admin/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      toast({
        title: "Success",
        description: "Post deleted successfully",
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
        description: "Failed to delete post",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated || !user || !user.isAdmin) {
    return null;
  }

  const activeUsers = allUsers.filter((u: any) => !u.isBanned).length;
  const totalPosts = posts.length;
  const recentUsers = allUsers.slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white shadow-sm border-b border-gray-100 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-800">Admin Dashboard</h1>
          <div className="text-sm text-gray-500" data-testid="text-admin-email">
            {user.email}
          </div>
        </div>
      </header>

      {/* Stats Overview */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="bg-primary bg-opacity-10">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <Users className="w-8 h-8 text-primary" />
                <div>
                  <div className="text-2xl font-bold text-primary" data-testid="text-active-users">
                    {activeUsers}
                  </div>
                  <div className="text-sm text-gray-600">Active Users</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-green-100">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <MessageSquare className="w-8 h-8 text-green-600" />
                <div>
                  <div className="text-2xl font-bold text-green-600" data-testid="text-total-posts">
                    {totalPosts}
                  </div>
                  <div className="text-sm text-gray-600">Total Posts</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-blue-100">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <Phone className="w-8 h-8 text-blue-600" />
                <div>
                  <div className="text-2xl font-bold text-blue-600" data-testid="text-active-calls">
                    0
                  </div>
                  <div className="text-sm text-gray-600">Active Calls</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-red-100">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-8 h-8 text-red-600" />
                <div>
                  <div className="text-2xl font-bold text-red-600" data-testid="text-reported-content">
                    0
                  </div>
                  <div className="text-sm text-gray-600">Reports</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* User Management */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>User Management</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentUsers.map((u: any) => (
              <div 
                key={u.id} 
                className="flex items-center justify-between py-2"
                data-testid={`card-admin-user-${u.id}`}
              >
                <div className="flex items-center space-x-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={u.profileImageUrl || ""} alt="User profile" />
                    <AvatarFallback>{u.firstName?.[0] || u.username?.[0] || "U"}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-medium text-gray-800" data-testid={`text-admin-user-name-${u.id}`}>
                      {u.firstName} {u.lastName}
                    </div>
                    <div className="text-sm text-gray-500" data-testid={`text-admin-user-email-${u.id}`}>
                      {u.email}
                    </div>
                    {u.isBanned && (
                      <div className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded inline-block">
                        Banned
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-primary hover:text-primary-dark"
                    data-testid={`button-view-user-${u.id}`}
                  >
                    View
                  </Button>
                  {!u.isBanned && (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => banUserMutation.mutate(u.id)}
                      disabled={banUserMutation.isPending}
                      data-testid={`button-ban-user-${u.id}`}
                    >
                      Ban
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Content Moderation */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Posts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {posts.slice(0, 5).map((post: any) => (
              <div 
                key={post.id} 
                className="border border-gray-200 rounded-lg p-3"
                data-testid={`card-admin-post-${post.id}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="text-sm font-medium text-gray-800" data-testid={`text-post-author-${post.id}`}>
                    By: {post.author.firstName} {post.author.lastName}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-red-600 hover:text-red-700"
                    onClick={() => deletePostMutation.mutate(post.id)}
                    disabled={deletePostMutation.isPending}
                    data-testid={`button-delete-post-${post.id}`}
                  >
                    Remove
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mb-2" data-testid={`text-post-content-${post.id}`}>
                  {post.content}
                </p>
                <div className="text-xs text-gray-500">
                  {post.likes} likes
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
