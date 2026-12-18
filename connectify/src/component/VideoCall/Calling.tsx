
import { Progress } from "@nextui-org/react";
import { useEffect, useRef } from "react";

interface CallingProps {
    name: string;
    mediaStream: MediaStream | null;
}

export default function Calling({ name, mediaStream }: CallingProps) {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (!videoRef.current) return;

        videoRef.current.srcObject = mediaStream;

        return () => {
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
        };
    }, [mediaStream]);

    return (
        <div className="bg-blue-400 min-h-screen w-full flex flex-col justify-center items-center p-5">
            <div className="p-5 rounded-lg text-white">
                <h1 className="text-3xl md:text-4xl font-bold">
                    Calling {name}
                </h1>
            </div>

            <Progress
                size="sm"
                isIndeterminate
                aria-label="Calling..."
                className="max-w-md mt-5"
            />

            <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="rounded-lg mt-10 border-2 border-gray-300 w-full max-w-lg aspect-video object-cover bg-black"
            />
        </div>
    );
}
