import { useState, useEffect, useRef } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useSocket } from "@/hooks/useSocket";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Phone, Video, Send } from "lucide-react";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";

export default function Messages() {
  const { partnerId } = useParams();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messageText, setMessageText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

  // Initialize WebSocket connection
  const { socket, sendMessage: sendWebSocketMessage } = useSocket(user?.id);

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

  // Get conversations list if no partner selected
  const { data: conversations = [] } = useQuery({
    queryKey: ["/api/messages/conversations"],
    enabled: isAuthenticated && !partnerId,
  });

  // Get messages with specific partner
  const { data: messages = [], refetch: refetchMessages } = useQuery({
    queryKey: ["/api/messages", partnerId],
    enabled: isAuthenticated && !!partnerId,
  });

  // Get partner details
  const { data: friends = [] } = useQuery({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
  });

  const partner = friends.find((friend: any) => friend.id === partnerId);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/messages", {
        senderId: user?.id,
        receiverId: partnerId,
        content,
      });
      return response.json();
    },
    onSuccess: (message) => {
      setMessageText("");
      refetchMessages();
      
      // Send via WebSocket for real-time delivery
      if (socket && partnerId) {
        sendWebSocketMessage({
          type: "message",
          receiverId: partnerId,
          message,
        });
      }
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
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // Handle real-time messages
  useEffect(() => {
    if (socket) {
      const handleMessage = (data: any) => {
        if (data.type === "message" && data.message.senderId === partnerId) {
          refetchMessages();
        } else if (data.type === "typing" && data.senderId === partnerId) {
          setIsTyping(data.isTyping);
        }
      };

      socket.addEventListener("message", (event) => {
        const data = JSON.parse(event.data);
        handleMessage(data);
      });
    }
  }, [socket, partnerId, refetchMessages]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageText.trim() || !partnerId) return;
    sendMessageMutation.mutate(messageText);
  };

  const handleTyping = (value: string) => {
    setMessageText(value);
    
    if (socket && partnerId) {
      // Send typing indicator
      sendWebSocketMessage({
        type: "typing",
        receiverId: partnerId,
        senderId: user?.id,
        isTyping: true,
      });

      // Clear previous timeout
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }

      // Set new timeout to stop typing indicator
      const timeout = setTimeout(() => {
        sendWebSocketMessage({
          type: "typing",
          receiverId: partnerId,
          senderId: user?.id,
          isTyping: false,
        });
      }, 1000);

      setTypingTimeout(timeout);
    }
  };

  if (isLoading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  // Show conversations list if no partner selected
  if (!partnerId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b border-gray-100 px-4 py-3 flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-semibold text-gray-800">Messages</h1>
        </header>

        <div className="p-4 space-y-2">
          {conversations.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No conversations yet</p>
            </div>
          ) : (
            conversations.map((conv: any) => (
              <Card
                key={conv.partner.id}
                className="cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setLocation(`/messages/${conv.partner.id}`)}
                data-testid={`card-conversation-${conv.partner.id}`}
              >
                <CardContent className="p-4 flex items-center space-x-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={conv.partner.profileImageUrl || ""} alt={`${conv.partner.firstName}'s profile`} />
                    <AvatarFallback>{conv.partner.firstName?.[0] || conv.partner.username?.[0] || "U"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-800 truncate" data-testid={`text-partner-name-${conv.partner.id}`}>
                        {conv.partner.firstName} {conv.partner.lastName}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {formatDistanceToNow(new Date(conv.lastMessageTime), { addSuffix: true })}
                      </p>
                    </div>
                    <p className="text-sm text-gray-600 truncate" data-testid={`text-last-message-${conv.partner.id}`}>
                      {conv.lastMessage}
                    </p>
                  </div>
                  {conv.unread && (
                    <div className="w-3 h-3 bg-primary rounded-full" data-testid={`indicator-unread-${conv.partner.id}`}></div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    );
  }

  // Show chat interface with selected partner
  return (
    <div className="h-screen flex flex-col bg-white">
      <header className="bg-white shadow-sm border-b border-gray-100 px-4 py-3 flex items-center space-x-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/messages")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center space-x-3 flex-1">
          <Avatar className="w-10 h-10">
            <AvatarImage src={partner?.profileImageUrl || ""} alt={`${partner?.firstName}'s profile`} />
            <AvatarFallback>{partner?.firstName?.[0] || partner?.username?.[0] || "U"}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold text-gray-800" data-testid="text-partner-name">
              {partner?.firstName} {partner?.lastName}
            </h2>
            <p className="text-sm text-green-500">Online</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            className="p-2 text-gray-600 hover:text-primary hover:bg-gray-50 rounded-full"
            data-testid="button-audio-call"
          >
            <Phone className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="p-2 text-gray-600 hover:text-primary hover:bg-gray-50 rounded-full"
            data-testid="button-video-call"
          >
            <Video className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((message: any) => (
          <div
            key={message.id}
            className={`flex items-end space-x-2 ${
              message.senderId === user.id ? "justify-end" : ""
            }`}
            data-testid={`message-${message.id}`}
          >
            {message.senderId !== user.id && (
              <Avatar className="w-8 h-8">
                <AvatarImage src={message.sender.profileImageUrl || ""} alt={`${message.sender.firstName}'s profile`} />
                <AvatarFallback>{message.sender.firstName?.[0] || message.sender.username?.[0] || "U"}</AvatarFallback>
              </Avatar>
            )}
            <div
              className={`rounded-2xl px-4 py-2 max-w-xs ${
                message.senderId === user.id
                  ? "bg-primary text-white rounded-br-sm"
                  : "bg-white text-gray-800 rounded-bl-sm shadow-sm"
              }`}
            >
              <p data-testid={`text-message-content-${message.id}`}>{message.content}</p>
              <p
                className={`text-xs mt-1 ${
                  message.senderId === user.id ? "text-primary-light" : "text-gray-500"
                }`}
                data-testid={`text-message-time-${message.id}`}
              >
                {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-end space-x-2">
            <Avatar className="w-8 h-8">
              <AvatarImage src={partner?.profileImageUrl || ""} alt={`${partner?.firstName}'s profile`} />
              <AvatarFallback>{partner?.firstName?.[0] || partner?.username?.[0] || "U"}</AvatarFallback>
            </Avatar>
            <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-2 shadow-sm">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-100 p-4">
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Type a message..."
            value={messageText}
            onChange={(e) => handleTyping(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            data-testid="input-message"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!messageText.trim() || sendMessageMutation.isPending}
            className="bg-primary text-white p-2 rounded-full hover:bg-primary-dark transition-colors"
            data-testid="button-send-message"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
