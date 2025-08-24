import { useEffect, useRef, useState } from "react";
import { useSocket } from "./useSocket";

interface CallState {
  isCallActive: boolean;
  isIncomingCall: boolean;
  callType: "audio" | "video" | null;
  remoteUserId: string | null;
  remoteUserName: string | null;
  isMuted: boolean;
  isVideoEnabled: boolean;
  callId: string | null;
}

export function useWebRTC(userId?: string) {
  const { socket, sendMessage } = useSocket(userId);
  const [callState, setCallState] = useState<CallState>({
    isCallActive: false,
    isIncomingCall: false,
    callType: null,
    remoteUserId: null,
    remoteUserName: null,
    isMuted: false,
    isVideoEnabled: true,
    callId: null,
  });

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const callStartTimeRef = useRef<Date | null>(null);

  // STUN servers for NAT traversal
  const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];

  const createPeerConnection = () => {
    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (event) => {
      if (event.candidate && callState.remoteUserId) {
        sendMessage({
          type: "call-ice-candidate",
          recipientId: callState.remoteUserId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    pc.onconnectionstatechange = () => {
      console.log("Connection state:", pc.connectionState);
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        endCall();
      }
    };

    return pc;
  };

  const getLocalStream = async (video: boolean = true): Promise<MediaStream | null> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: 640, height: 480 } : false,
        audio: true,
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      return stream;
    } catch (error) {
      console.error("Error accessing media devices:", error);
      return null;
    }
  };

  const initiateCall = async (recipientId: string, callType: "audio" | "video") => {
    try {
      const stream = await getLocalStream(callType === "video");
      if (!stream) return;

      localStreamRef.current = stream;
      peerConnectionRef.current = createPeerConnection();

      // Add local stream to peer connection
      stream.getTracks().forEach((track) => {
        peerConnectionRef.current?.addTrack(track, stream);
      });

      // Create offer
      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);

      // Send offer via WebSocket
      sendMessage({
        type: "call-offer",
        recipientId,
        offer,
        callType,
        callerId: userId,
      });

      setCallState(prev => ({
        ...prev,
        isCallActive: true,
        callType,
        remoteUserId: recipientId,
        isVideoEnabled: callType === "video",
      }));

      callStartTimeRef.current = new Date();
    } catch (error) {
      console.error("Error initiating call:", error);
    }
  };

  const acceptCall = async (callerId: string, offer: RTCSessionDescriptionInit, callType: "audio" | "video") => {
    try {
      const stream = await getLocalStream(callType === "video");
      if (!stream) return;

      localStreamRef.current = stream;
      peerConnectionRef.current = createPeerConnection();

      // Add local stream to peer connection
      stream.getTracks().forEach((track) => {
        peerConnectionRef.current?.addTrack(track, stream);
      });

      // Set remote description and create answer
      await peerConnectionRef.current.setRemoteDescription(offer);
      const answer = await peerConnectionRef.current.createAnswer();
      await peerConnectionRef.current.setLocalDescription(answer);

      // Send answer via WebSocket
      sendMessage({
        type: "call-answer",
        recipientId: callerId,
        answer,
      });

      setCallState(prev => ({
        ...prev,
        isCallActive: true,
        isIncomingCall: false,
        callType,
        remoteUserId: callerId,
        isVideoEnabled: callType === "video",
      }));

      callStartTimeRef.current = new Date();
    } catch (error) {
      console.error("Error accepting call:", error);
    }
  };

  const endCall = () => {
    // Calculate call duration
    let duration = 0;
    if (callStartTimeRef.current) {
      duration = Math.floor((Date.now() - callStartTimeRef.current.getTime()) / 1000);
    }

    // Clean up peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    // Clear video elements
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    // Notify remote user
    if (callState.remoteUserId) {
      sendMessage({
        type: "call-end",
        recipientId: callState.remoteUserId,
      });
    }

    // Reset call state
    setCallState({
      isCallActive: false,
      isIncomingCall: false,
      callType: null,
      remoteUserId: null,
      remoteUserName: null,
      isMuted: false,
      isVideoEnabled: true,
      callId: null,
    });

    callStartTimeRef.current = null;
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = callState.isMuted;
      });
      setCallState(prev => ({ ...prev, isMuted: !prev.isMuted }));
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTracks = localStreamRef.current.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = !callState.isVideoEnabled;
      });
      setCallState(prev => ({ ...prev, isVideoEnabled: !prev.isVideoEnabled }));
    }
  };

  const switchToVideo = async () => {
    if (callState.callType === "audio") {
      try {
        // Get video stream
        const stream = await getLocalStream(true);
        if (!stream || !peerConnectionRef.current) return;

        // Replace audio-only stream with video stream
        const videoTrack = stream.getVideoTracks()[0];
        const sender = peerConnectionRef.current.getSenders().find(s => 
          s.track && s.track.kind === "video"
        );

        if (sender) {
          await sender.replaceTrack(videoTrack);
        } else {
          peerConnectionRef.current.addTrack(videoTrack, stream);
        }

        localStreamRef.current = stream;
        setCallState(prev => ({ 
          ...prev, 
          callType: "video", 
          isVideoEnabled: true 
        }));
      } catch (error) {
        console.error("Error switching to video:", error);
      }
    }
  };

  // Handle WebSocket messages
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data);

      switch (data.type) {
        case "call-offer":
          setCallState(prev => ({
            ...prev,
            isIncomingCall: true,
            callType: data.callType,
            remoteUserId: data.callerId,
            remoteUserName: data.callerName || "Unknown",
          }));
          break;

        case "call-answer":
          if (peerConnectionRef.current) {
            peerConnectionRef.current.setRemoteDescription(data.answer);
          }
          break;

        case "call-ice-candidate":
          if (peerConnectionRef.current) {
            peerConnectionRef.current.addIceCandidate(data.candidate);
          }
          break;

        case "call-end":
          endCall();
          break;
      }
    };

    socket.addEventListener("message", handleMessage);

    return () => {
      socket.removeEventListener("message", handleMessage);
    };
  }, [socket]);

  return {
    callState,
    localVideoRef,
    remoteVideoRef,
    initiateCall,
    acceptCall,
    endCall,
    toggleMute,
    toggleVideo,
    switchToVideo,
  };
}
