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
import { ArrowLeft, Search, MessageCircle, Phone } from "lucide-react";
import { useLocation } from "wouter";
import BottomNavigation from "@/components/BottomNavigation";

export default function Friends() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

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

  const { data: friendRequests = [] } = useQuery({
    queryKey: ["/api/friends/requests"],
    enabled: isAuthenticated,
  });

  const { data: friends = [] } = useQuery({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
  });

  const { data: suggestions = [] } = useQuery({
    queryKey: ["/api/friends/suggestions"],
    enabled: isAuthenticated,
  });

  const { data: searchResults = [] } = useQuery({
    queryKey: ["/api/users/search", searchQuery],
    enabled: isAuthenticated && searchQuery.length > 2,
  });

  const sendFriendRequestMutation = useMutation({
    mutationFn: async (addresseeId: string) => {
      await apiRequest("POST", "/api/friends/request", { addresseeId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends/suggestions"] });
      toast({
        title: "Success",
        description: "Friend request sent",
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
        description: "Failed to send friend request",
        variant: "destructive",
      });
    },
  });

  const acceptFriendRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest("PUT", `/api/friends/request/${requestId}/accept`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      toast({
        title: "Success",
        description: "Friend request accepted",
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
        description: "Failed to accept friend request",
        variant: "destructive",
      });
    },
  });

  const rejectFriendRequestMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest("PUT", `/api/friends/request/${requestId}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends/requests"] });
      toast({
        title: "Success",
        description: "Friend request rejected",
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
        description: "Failed to reject friend request",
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
      <header className="bg-white shadow-sm border-b border-gray-100 px-4 py-3 flex items-center space-x-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-xl font-semibold text-gray-800">Friends</h1>
        <div className="flex-1"></div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowSearch(!showSearch)}
          data-testid="button-search"
        >
          <Search className="w-5 h-5" />
        </Button>
      </header>

      {/* Search */}
      {showSearch && (
        <div className="bg-white border-b border-gray-100 p-4">
          <Input
            placeholder="Search for friends..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
            data-testid="input-search-friends"
          />
        </div>
      )}

      {/* Search Results */}
      {searchQuery.length > 2 && (
        <div className="bg-white border-b border-gray-100">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Search Results</h3>
          </div>
          
          {searchResults.map((person: any) => (
            <div 
              key={person.id} 
              className="px-4 py-4 flex items-center space-x-3"
              data-testid={`card-search-result-${person.id}`}
            >
              <Avatar className="w-12 h-12">
                <AvatarImage src={person.profileImageUrl || ""} alt={`${person.firstName}'s profile`} />
                <AvatarFallback>{person.firstName?.[0] || person.username?.[0] || "U"}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h4 className="font-medium text-gray-800" data-testid={`text-search-name-${person.id}`}>
                  {person.firstName} {person.lastName}
                </h4>
                <p className="text-sm text-gray-600">@{person.username}</p>
              </div>
              <Button
                onClick={() => sendFriendRequestMutation.mutate(person.id)}
                disabled={sendFriendRequestMutation.isPending}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-dark"
                data-testid={`button-add-friend-${person.id}`}
              >
                Add Friend
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Friend Requests */}
      {friendRequests.length > 0 && (
        <div className="bg-white border-b border-gray-100">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Friend Requests</h3>
          </div>
          
          {friendRequests.map((request: any) => (
            <div 
              key={request.id} 
              className="px-4 py-4 flex items-center space-x-3"
              data-testid={`card-friend-request-${request.id}`}
            >
              <Avatar className="w-12 h-12">
                <AvatarImage src={request.requester.profileImageUrl || ""} alt={`${request.requester.firstName}'s profile`} />
                <AvatarFallback>{request.requester.firstName?.[0] || request.requester.username?.[0] || "U"}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h4 className="font-medium text-gray-800" data-testid={`text-requester-name-${request.id}`}>
                  {request.requester.firstName} {request.requester.lastName}
                </h4>
                <p className="text-sm text-gray-600">2 hours ago</p>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={() => acceptFriendRequestMutation.mutate(request.id)}
                  disabled={acceptFriendRequestMutation.isPending}
                  className="bg-primary text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-dark"
                  data-testid={`button-accept-request-${request.id}`}
                >
                  Accept
                </Button>
                <Button
                  onClick={() => rejectFriendRequestMutation.mutate(request.id)}
                  disabled={rejectFriendRequestMutation.isPending}
                  variant="secondary"
                  className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-300"
                  data-testid={`button-reject-request-${request.id}`}
                >
                  Decline
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Friend Suggestions */}
      {suggestions.length > 0 && (
        <div className="bg-white border-b border-gray-100">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">People You May Know</h3>
          </div>
          
          {suggestions.map((suggestion: any) => (
            <div 
              key={suggestion.id} 
              className="px-4 py-4 flex items-center space-x-3"
              data-testid={`card-suggestion-${suggestion.id}`}
            >
              <Avatar className="w-12 h-12">
                <AvatarImage src={suggestion.profileImageUrl || ""} alt={`${suggestion.firstName}'s profile`} />
                <AvatarFallback>{suggestion.firstName?.[0] || suggestion.username?.[0] || "U"}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h4 className="font-medium text-gray-800" data-testid={`text-suggestion-name-${suggestion.id}`}>
                  {suggestion.firstName} {suggestion.lastName}
                </h4>
                <p className="text-sm text-gray-600">Suggested for you</p>
              </div>
              <Button
                onClick={() => sendFriendRequestMutation.mutate(suggestion.id)}
                disabled={sendFriendRequestMutation.isPending}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-dark"
                data-testid={`button-add-suggestion-${suggestion.id}`}
              >
                Add Friend
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Friends List */}
      <div className="bg-white">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">All Friends ({friends.length})</h3>
        </div>
        
        {friends.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">No friends yet. Start adding some!</p>
          </div>
        ) : (
          friends.map((friend: any) => (
            <div 
              key={friend.id} 
              className="px-4 py-4 flex items-center space-x-3"
              data-testid={`card-friend-${friend.id}`}
            >
              <Avatar className="w-12 h-12">
                <AvatarImage src={friend.profileImageUrl || ""} alt={`${friend.firstName}'s profile`} />
                <AvatarFallback>{friend.firstName?.[0] || friend.username?.[0] || "U"}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h4 className="font-medium text-gray-800" data-testid={`text-friend-name-${friend.id}`}>
                  {friend.firstName} {friend.lastName}
                </h4>
                <p className="text-sm text-green-500">Online</p>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLocation(`/messages/${friend.id}`)}
                  className="p-2 text-gray-600 hover:text-primary hover:bg-gray-50 rounded-full"
                  data-testid={`button-message-friend-${friend.id}`}
                >
                  <MessageCircle className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2 text-gray-600 hover:text-primary hover:bg-gray-50 rounded-full"
                  data-testid={`button-call-friend-${friend.id}`}
                >
                  <Phone className="w-5 h-5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <BottomNavigation />
    </div>
  );
}
