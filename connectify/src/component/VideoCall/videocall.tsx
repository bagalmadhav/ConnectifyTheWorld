
import { useEffect, useRef, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { useRecoilValue } from "recoil";
import { websocketstate } from "../../recoil/atom";
import { useLocation, useNavigate } from "react-router-dom";

import Calling from "./Calling";
import LiveCall from "./LiveCall";

// Call navigation data
type CallData =
  | {
      type: "call";
      id: string;
      name?: string;
      icecandidate?: RTCIceCandidateInit[];
    }
  | {
      type: "offer";
      userId: string;
      name?: string;
      offer: RTCSessionDescriptionInit;
      icecandidate?: RTCIceCandidateInit[];
    };

// WebRTC configuration
const configuration: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

export default function Videocall() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const websocket = useRecoilValue(websocketstate);

  // Navigation data can be null
  const callData = location.state as CallData | null;

  const remoteUserId =
    callData?.type === "call"
      ? callData.id
      : callData?.userId;

  // Refs
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const endedRef = useRef(false);

  // State
  const [peerConnection, setPeerConnection] =
    useState<RTCPeerConnection | null>(null);

  const [mediaStream, setMediaStream] =
    useState<MediaStream | null>(null);

  const [callStarted, setCallStarted] = useState(false);

  // Notification
  function showToast(
    title: string,
    description: string,
    status: "success" | "error" | "warning" | "info"
  ) {
    toast({
      title,
      description,
      status,
      duration: 4000,
      isClosable: true,
    });
  }

  // Clear call timeout
  function clearCallTimeout() {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }

  // Send WebSocket signaling message
  function sendSignal(payload: object): boolean {
    if (!websocket || websocket.readyState !== WebSocket.OPEN) {
      console.error("WebSocket is not connected.");
      return false;
    }

    try {
      websocket.send(JSON.stringify(payload));
      return true;
    } catch (error) {
      console.error("Failed to send signaling message:", error);
      return false;
    }
  }

  // Stop local media
  function stopMediaStream() {
    mediaStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    mediaStreamRef.current = null;
    setMediaStream(null);
  }

  // End call
  function endCall(
    notifyRemote: boolean,
    showNotification: boolean
  ) {
    if (endedRef.current) return;

    endedRef.current = true;

    clearCallTimeout();

    if (notifyRemote && remoteUserId) {
      sendSignal({
        type: "call-ended",
        userId: remoteUserId,
      });
    }

    if (peerConnectionRef.current) {
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.close();

      peerConnectionRef.current = null;
    }

    setPeerConnection(null);

    stopMediaStream();

    if (showNotification) {
      showToast(
        "Call ended",
        "The call has ended.",
        "info"
      );
    }

    navigate("/dashboard");
  }

  // Validate navigation data
  useEffect(() => {
    if (!callData || !remoteUserId) {
      showToast(
        "Invalid call",
        "Call information or recipient ID is missing.",
        "error"
      );

      navigate("/dashboard");
    }
  }, []);

  // Get local camera and microphone
  useEffect(() => {
    if (!callData || !remoteUserId) return;

    let active = true;

    async function getMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: true,
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        mediaStreamRef.current = stream;
        setMediaStream(stream);

      } catch (error) {
        console.error("Camera/microphone access failed:", error);

        showToast(
          "Media access failed",
          "Allow camera and microphone permissions, then try again.",
          "error"
        );

        navigate("/dashboard");
      }
    }

    getMedia();

    return () => {
      active = false;

      mediaStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      mediaStreamRef.current = null;
    };
  }, []);

  // Add buffered ICE candidates
  async function flushPendingCandidates(
    pc: RTCPeerConnection
  ) {
    const candidates = [...pendingCandidatesRef.current];

    pendingCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        await pc.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error(
          "Failed to add buffered ICE candidate:",
          error
        );
      }
    }
  }

  // Add ICE candidate
  async function addIceCandidate(
    candidate: RTCIceCandidateInit,
    pc: RTCPeerConnection
  ) {
    if (!pc.remoteDescription) {
      pendingCandidatesRef.current.push(candidate);
      return;
    }

    try {
      await pc.addIceCandidate(
        new RTCIceCandidate(candidate)
      );
    } catch (error) {
      console.error("Failed to add ICE candidate:", error);
    }
  }

  // Create peer connection and manage signaling
  useEffect(() => {
    if (!callData || !remoteUserId || !mediaStream || !websocket) {
      return;
    }

    // Local non-null references for asynchronous callbacks
    const activeCallData: CallData = callData;
    const targetUserId: string = remoteUserId;
    const currentWebSocket = websocket;
    const localStream = mediaStream;

    if (currentWebSocket.readyState !== WebSocket.OPEN) {
      showToast(
        "Server disconnected",
        "Reconnect to the server before starting a call.",
        "error"
      );

      navigate("/dashboard");
      return;
    }

    let active = true;

    const pc = new RTCPeerConnection(configuration);

    peerConnectionRef.current = pc;
    setPeerConnection(pc);

    // Add local audio and video tracks
    localStream.getTracks().forEach((track) => {
      pc.addTrack(track, localStream);
    });

    // Send local ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && active && !endedRef.current) {
        currentWebSocket.send(
          JSON.stringify({
            type: "ICEcandidate",
            candidate: event.candidate,
            userId: targetUserId,
          })
        );
      }
    };

    // ICE connection state
    pc.oniceconnectionstatechange = () => {
      console.log(
        "ICE connection state:",
        pc.iceConnectionState
      );

      if (pc.iceConnectionState === "failed") {
        showToast(
          "Connection failed",
          "Unable to establish the video connection.",
          "error"
        );

        endCall(true, false);
      }
    };

    // Peer connection state
    pc.onconnectionstatechange = () => {
      console.log(
        "Peer connection state:",
        pc.connectionState
      );

      if (pc.connectionState === "connected") {
        clearCallTimeout();
        setCallStarted(true);
      }

      if (
        pc.connectionState === "failed" ||
        pc.connectionState === "closed"
      ) {
        if (!endedRef.current) {
          endCall(false, true);
        }
      }
    };

    // Listen for signaling messages
    const handleMessage = async (event: MessageEvent) => {
      if (!active || endedRef.current) return;

      let message: any;

      try {
        message = JSON.parse(event.data);
      } catch {
        console.error(
          "Invalid WebSocket message:",
          event.data
        );
        return;
      }

      // Only process messages from the other participant
      if (
        message.userId &&
        message.userId !== targetUserId
      ) {
        return;
      }

      try {
        // Receive answer from the other participant
        if (
          message.type === "answer" &&
          activeCallData.type === "call"
        ) {
          await pc.setRemoteDescription(
            new RTCSessionDescription(message.answer)
          );

          clearCallTimeout();

          await flushPendingCandidates(pc);
        }

        // Receive ICE candidates
        if (
          message.type === "ICEcandidate" &&
          message.candidate
        ) {
          await addIceCandidate(message.candidate, pc);
        }

        // Call rejected
        if (message.type === "call-rejected") {
          clearCallTimeout();

          showToast(
            "Call rejected",
            message.message || "The user rejected your call.",
            "warning"
          );

          endCall(false, false);
        }

        // Call ended by the other participant
        if (message.type === "call-ended") {
          endCall(false, true);
        }

      } catch (error) {
        console.error("Signaling error:", error);

        showToast(
          "Call error",
          "An error occurred while establishing the call.",
          "error"
        );

        endCall(true, false);
      }
    };

    currentWebSocket.addEventListener(
      "message",
      handleMessage
    );

    // Add candidates received with the incoming call
    if (activeCallData.icecandidate?.length) {
      pendingCandidatesRef.current.push(
        ...activeCallData.icecandidate
      );
    }

    // Start outgoing or incoming call
    async function startCall() {
      try {
        if (activeCallData.type === "call") {
          // OUTGOING CALL

          const offer = await pc.createOffer();

          await pc.setLocalDescription(offer);

          if (!active || endedRef.current) return;

          const sent = currentWebSocket.readyState === WebSocket.OPEN;

          if (!sent) {
            throw new Error("WebSocket is disconnected.");
          }

          currentWebSocket.send(
            JSON.stringify({
              type: "offer",
              offer,
              userId: targetUserId,
              name: activeCallData.name,
            })
          );

          // Wait for the other user to answer
          timeoutRef.current = setTimeout(() => {
            if (
              !endedRef.current &&
              pc.connectionState !== "connected"
            ) {
              showToast(
                "No answer",
                "The user did not answer within 30 seconds.",
                "warning"
              );

              endCall(true, false);
            }
          }, 30000);

        } else if (activeCallData.type === "offer") {
          // INCOMING CALL

          const offer = activeCallData.offer;

          if (!offer) {
            throw new Error("Incoming call offer is missing.");
          }

          await pc.setRemoteDescription(
            new RTCSessionDescription(offer)
          );

          await flushPendingCandidates(pc);

          const answer = await pc.createAnswer();

          await pc.setLocalDescription(answer);

          if (!active || endedRef.current) return;

          if (currentWebSocket.readyState !== WebSocket.OPEN) {
            throw new Error("WebSocket is disconnected.");
          }

          currentWebSocket.send(
            JSON.stringify({
              type: "answer",
              answer,
              userId: targetUserId,
            })
          );
        }

      } catch (error) {
        console.error("Failed to start call:", error);

        showToast(
          "Unable to start call",
          error instanceof Error
            ? error.message
            : "Unknown error",
          "error"
        );

        endCall(true, false);
      }
    }

    startCall();

    // Cleanup signaling listener
    return () => {
      active = false;

      clearCallTimeout();

      currentWebSocket.removeEventListener(
        "message",
        handleMessage
      );

      if (peerConnectionRef.current === pc) {
        pc.close();
        peerConnectionRef.current = null;
      }
    };
  }, [mediaStream, websocket]);

  // Invalid call session
  if (!callData || !remoteUserId) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        Invalid call session. Returning to dashboard...
      </div>
    );
  }

  return (
    <div>
      {!callStarted && (
        <Calling
          name={callData.name || "User"}
          mediaStream={mediaStream}
        />
      )}

      {callStarted && (
        <LiveCall
          peerConnectionRef={peerConnection}
          mediaStream={mediaStream}
          endcallfunction={() => endCall(true, true)}
        />
      )}
    </div>
  );
}
