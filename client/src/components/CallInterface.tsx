import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Camera } from "lucide-react";
import { useWebRTC } from "@/hooks/useWebRTC";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";

interface CallInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CallInterface({ isOpen, onClose }: CallInterfaceProps) {
  const { user } = useAuth();
  const { 
    callState, 
    localVideoRef, 
    remoteVideoRef, 
    endCall, 
    toggleMute, 
    toggleVideo, 
    switchToVideo 
  } = useWebRTC(user?.id);
  
  const [callDuration, setCallDuration] = useState(0);

  // Update call duration every second
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (callState.isCallActive) {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callState.isCallActive]);

  // Reset duration when call ends
  useEffect(() => {
    if (!callState.isCallActive) {
      setCallDuration(0);
    }
  }, [callState.isCallActive]);

  const handleEndCall = () => {
    endCall();
    onClose();
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen || !callState.isCallActive) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-gray-900 z-50 flex flex-col" data-testid="call-interface">
      {/* Video Call UI */}
      {callState.callType === "video" && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 relative bg-black">
            {/* Remote video */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
              data-testid="remote-video"
            />
            
            {/* Local video (Picture-in-Picture) */}
            <div className="absolute top-4 right-4 w-24 h-32 bg-gray-700 rounded-lg overflow-hidden shadow-lg">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                data-testid="local-video"
              />
            </div>

            {/* Call info overlay */}
            <div className="absolute top-4 left-4 text-white">
              <h3 className="font-semibold" data-testid="remote-user-name">
                {callState.remoteUserName || "Unknown"}
              </h3>
              <p className="text-sm opacity-75" data-testid="call-duration">
                {formatDuration(callDuration)}
              </p>
            </div>
          </div>

          {/* Video call controls */}
          <div className="bg-gray-900 p-6">
            <div className="flex items-center justify-center space-x-6">
              <Button
                onClick={toggleMute}
                className={`p-4 rounded-full transition-colors ${
                  callState.isMuted 
                    ? "bg-red-500 hover:bg-red-600 text-white" 
                    : "bg-gray-700 hover:bg-gray-600 text-white"
                }`}
                data-testid="button-toggle-mute"
              >
                {callState.isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </Button>
              
              <Button
                onClick={toggleVideo}
                className={`p-4 rounded-full transition-colors ${
                  !callState.isVideoEnabled 
                    ? "bg-red-500 hover:bg-red-600 text-white" 
                    : "bg-gray-700 hover:bg-gray-600 text-white"
                }`}
                data-testid="button-toggle-video"
              >
                {callState.isVideoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
              </Button>
              
              <Button
                onClick={handleEndCall}
                className="bg-red-500 hover:bg-red-600 text-white p-4 rounded-full transition-colors"
                data-testid="button-end-call"
              >
                <PhoneOff className="w-6 h-6" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Audio Call UI */}
      {callState.callType === "audio" && (
        <div className="flex-1 flex flex-col justify-center items-center text-white bg-gradient-to-br from-primary to-primary-dark">
          <div className="text-center">
            <Avatar className="w-32 h-32 mx-auto mb-6 shadow-2xl">
              <AvatarImage src="" alt="Audio call participant" />
              <AvatarFallback className="text-4xl">
                {callState.remoteUserName?.[0] || "U"}
              </AvatarFallback>
            </Avatar>
            <h2 className="text-2xl font-semibold mb-2" data-testid="audio-remote-user-name">
              {callState.remoteUserName || "Unknown"}
            </h2>
            <p className="text-lg opacity-75 mb-8" data-testid="audio-call-status">
              Connected - {formatDuration(callDuration)}
            </p>
          </div>

          <div className="flex items-center space-x-8">
            <Button
              onClick={toggleMute}
              className={`p-4 rounded-full transition-colors ${
                callState.isMuted 
                  ? "bg-red-500 hover:bg-red-600 text-white" 
                  : "bg-white bg-opacity-20 hover:bg-opacity-30 text-white"
              }`}
              data-testid="button-audio-toggle-mute"
            >
              {callState.isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </Button>
            
            <Button
              onClick={handleEndCall}
              className="bg-red-500 hover:bg-red-600 text-white p-6 rounded-full transition-colors"
              data-testid="button-audio-end-call"
            >
              <PhoneOff className="w-6 h-6" />
            </Button>
            
            <Button
              onClick={switchToVideo}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white p-4 rounded-full transition-colors"
              data-testid="button-switch-to-video"
            >
              <Camera className="w-6 h-6" />
            </Button>
          </div>

          {/* Hidden video elements for audio calls */}
          <video ref={localVideoRef} autoPlay playsInline muted className="hidden" />
          <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />
        </div>
      )}
    </div>
  );
}
