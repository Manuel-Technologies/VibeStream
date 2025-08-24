import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Phone, PhoneOff } from "lucide-react";
import { useWebRTC } from "@/hooks/useWebRTC";
import { useAuth } from "@/hooks/useAuth";

interface IncomingCallModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export default function IncomingCallModal({ isOpen, onAccept, onDecline }: IncomingCallModalProps) {
  const { user } = useAuth();
  const { callState, acceptCall, endCall } = useWebRTC(user?.id);

  if (!isOpen || !callState.isIncomingCall) {
    return null;
  }

  const handleAccept = () => {
    if (callState.remoteUserId && callState.callType) {
      // Note: We need the offer from the WebRTC context
      // This is handled in the useWebRTC hook
      onAccept();
    }
  };

  const handleDecline = () => {
    endCall();
    onDecline();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" data-testid="incoming-call-modal">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm text-center">
        <div className="mb-4">
          <Avatar className="w-20 h-20 mx-auto animate-pulse">
            <AvatarImage src="" alt="Incoming caller" />
            <AvatarFallback className="text-2xl">
              {callState.remoteUserName?.[0] || "U"}
            </AvatarFallback>
          </Avatar>
        </div>
        
        <h3 className="text-xl font-semibold text-gray-800 mb-2" data-testid="incoming-caller-name">
          {callState.remoteUserName || "Unknown"}
        </h3>
        
        <p className="text-gray-600 mb-6" data-testid="incoming-call-type">
          Incoming {callState.callType} call...
        </p>
        
        <div className="flex justify-center space-x-4">
          <Button
            onClick={handleDecline}
            className="bg-red-500 hover:bg-red-600 text-white p-4 rounded-full"
            data-testid="button-decline-call"
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
          
          <Button
            onClick={handleAccept}
            className="bg-green-500 hover:bg-green-600 text-white p-4 rounded-full"
            data-testid="button-accept-call"
          >
            <Phone className="w-6 h-6" />
          </Button>
        </div>
      </div>
    </div>
  );
}
