
import { useEffect, useRef, useState } from "react";
import { IconPhoneOff } from "@tabler/icons-react";
import { Spinner } from "@chakra-ui/react";

interface LiveCallProps {
  peerConnectionRef: RTCPeerConnection | null;
  mediaStream: MediaStream | null;
  endcallfunction: () => void;
}

export default function LiveCall({
  peerConnectionRef,
  mediaStream,
  endcallfunction,
}: LiveCallProps) {
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  const [connecting, setConnecting] = useState(true);
  const [connectionState, setConnectionState] =
    useState<RTCPeerConnectionState>("new");

  // Attach local camera stream
  useEffect(() => {
    const videoElement = localVideoRef.current;

    if (!videoElement) return;

    videoElement.srcObject = mediaStream;

    return () => {
      videoElement.srcObject = null;
    };
  }, [mediaStream]);

  // Attach remote stream and monitor connection
  useEffect(() => {
    if (!peerConnectionRef) {
      setConnecting(true);
      return;
    }

    const peerConnection = peerConnectionRef;
    const remoteVideo = remoteVideoRef.current;

    const handleTrack = (event: RTCTrackEvent) => {
      if (!remoteVideo) return;

      if (event.streams && event.streams[0]) {
        remoteVideo.srcObject = event.streams[0];
      } else {
        const existingStream =
          remoteVideo.srcObject instanceof MediaStream
            ? remoteVideo.srcObject
            : new MediaStream();

        const alreadyAdded = existingStream
          .getTracks()
          .some((track) => track.id === event.track.id);

        if (!alreadyAdded) {
          existingStream.addTrack(event.track);
        }

        remoteVideo.srcObject = existingStream;
      }
    };

    const handleConnectionStateChange = () => {
      const state = peerConnection.connectionState;

      setConnectionState(state);
      setConnecting(state !== "connected");
    };

    peerConnection.addEventListener("track", handleTrack);
    peerConnection.addEventListener(
      "connectionstatechange",
      handleConnectionStateChange
    );

    // Handle tracks that may already exist
    const existingTracks = peerConnection
      .getReceivers()
      .map((receiver) => receiver.track)
      .filter((track) => track && track.readyState === "live");

    if (existingTracks.length > 0 && remoteVideo) {
      remoteVideo.srcObject = new MediaStream(existingTracks);
    }

    handleConnectionStateChange();

    return () => {
      peerConnection.removeEventListener("track", handleTrack);
      peerConnection.removeEventListener(
        "connectionstatechange",
        handleConnectionStateChange
      );
    };
  }, [peerConnectionRef]);

  return (
    <div className="bg-slate-900 w-full h-full min-h-screen p-2 overflow-hidden">
      <div className="relative bg-slate-800 w-full h-full min-h-screen flex justify-center items-center rounded-xl overflow-hidden">

        {/* Remote video */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-contain bg-black"
        />

        {/* Local video preview */}
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="absolute z-10 bottom-20 right-4 w-32 sm:w-64 aspect-video object-cover rounded-xl border-2 border-white shadow-lg bg-black"
        />

        {/* Connection status */}
        {connecting && (
          <div className="absolute inset-0 z-20 bg-black/60 flex justify-center items-center flex-col text-white">
            <Spinner
              thickness="4px"
              speed="0.5s"
              color="blue.400"
              size="xl"
            />

            <div className="mt-4 text-lg">
              {connectionState === "failed"
                ? "Connection failed"
                : connectionState === "disconnected"
                ? "Connection interrupted"
                : "Connecting..."}
            </div>
          </div>
        )}

        {/* End call button */}
        <button
          type="button"
          onClick={endcallfunction}
          aria-label="End call"
          className="absolute z-30 bottom-5 left-1/2 -translate-x-1/2 bg-red-600 rounded-full p-4 hover:bg-red-500 transition-transform hover:scale-110"
        >
          <IconPhoneOff
            className="w-8 h-8 sm:w-10 sm:h-10"
            color="white"
          />
        </button>

      </div>
    </div>
  );
}
