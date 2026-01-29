"use client"

import { useEffect, useRef, useState } from "react"

interface PoseDetectorProps {
  onPoseUpdate: (poseData: any) => void
}

export default function PoseDetector({ onPoseUpdate }: PoseDetectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const poseDetectorRef = useRef<any>(null)
  const animationIdRef = useRef<number>(undefined)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingUtilsRef = useRef<any>(null)
  const poseLandmarkerClassRef = useRef<any>(null)

  const [isTracking, setIsTracking] = useState(false)
  const [isCameraReady, setIsCameraReady] = useState(false)

  useEffect(() => {
    const initializeMediaPipe = async () => {
      try {
        const { PoseLandmarker, FilesetResolver, DrawingUtils } = await import(
          "@mediapipe/tasks-vision"
        )

        poseLandmarkerClassRef.current = PoseLandmarker

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
        )

        poseDetectorRef.current = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        })

        console.log("[v0] PoseLandmarker initialized successfully")

        // Start camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: "user"
          },
        })

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && canvasRef.current) {
              canvasRef.current.width = videoRef.current.videoWidth
              canvasRef.current.height = videoRef.current.videoHeight

              const ctx = canvasRef.current.getContext("2d")
              if (ctx) {
                drawingUtilsRef.current = new DrawingUtils(ctx)
              }

              videoRef.current.play()
              setIsCameraReady(true)
              requestAnimationFrame(detectPose)
            }
          }
        }
      } catch (error) {
        console.error("MediaPipe initialization error:", error)
      }
    }

    const detectPose = async () => {
      if (
        !videoRef.current ||
        !poseDetectorRef.current ||
        !canvasRef.current ||
        !drawingUtilsRef.current ||
        videoRef.current.readyState < 2
      ) {
        animationIdRef.current = requestAnimationFrame(detectPose)
        return
      }

      const results = poseDetectorRef.current.detectForVideo(videoRef.current, performance.now())

      const hasLandmarks = results.landmarks && results.landmarks.length > 0;
      setIsTracking(hasLandmarks);

      const ctx = canvasRef.current.getContext("2d")
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)

        if (hasLandmarks) {
          const drawingUtils = drawingUtilsRef.current
          const PoseLandmarker = poseLandmarkerClassRef.current

          for (const landmark of results.landmarks) {
            drawingUtils.drawConnectors(landmark, PoseLandmarker.POSE_CONNECTIONS, {
              color: "#ffffff77",
              lineWidth: 3,
            })
            drawingUtils.drawLandmarks(landmark, {
              radius: 4,
              color: "#4ade80",
            })
          }

          // Trigger update to game
          const landmarks = results.landmarks[0]
          const pose = {
            leftHip: landmarks[23],
            rightHip: landmarks[24],
            leftShoulder: landmarks[11],
            rightShoulder: landmarks[12],
            leftWrist: landmarks[15],
            rightWrist: landmarks[16],
          }
          onPoseUpdate(pose)
        } else {
          onPoseUpdate(null)
        }
      }

      animationIdRef.current = requestAnimationFrame(detectPose)
    }

    initializeMediaPipe()

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current)
      }
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [onPoseUpdate])

  return (
    <div className="relative rounded-xl overflow-hidden mb-4 border-2 border-slate-700 bg-slate-900 w-[280px] h-[210px] shrink-0 shadow-lg group">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-contain mirror select-none"
        playsInline
        muted
        autoPlay
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-contain mirror z-10 pointer-events-none"
      />

      {/* Header Status */}
      <div className="absolute top-2 left-2 flex items-center gap-2 z-20">
        <div className="bg-green-500/80 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight">
          Live
        </div>
        {isCameraReady && (
          isTracking ? (
            <div className="bg-slate-900/80 text-green-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase border border-green-500/50 flex items-center gap-1.5 animate-in fade-in zoom-in">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              Tracking
            </div>
          ) : (
            <div className="bg-slate-900/80 text-red-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase border border-red-500/50 animate-in fade-in slide-in-from-left-1">
              No Body Detected
            </div>
          )
        )}
      </div>

      {!isTracking && isCameraReady && (
        <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-300">
          <div className="flex flex-col items-center gap-2 p-4">
            <div className="text-white text-[10px] font-bold text-center bg-red-600 px-3 py-1.5 rounded-full shadow-lg border border-red-400 animate-bounce">
              STAND BACK: SHOW YOUR BODY
            </div>
            <p className="text-[9px] text-white/70 text-center font-medium max-w-[160px]">
              I need to see your shoulders and hips to start tracking!
            </p>
          </div>
        </div>
      )}

      {!isCameraReady && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-[10px] text-center p-4 bg-slate-900">
          <div className="flex flex-col items-center gap-2">
            <div className="w-4 h-4 border-2 border-slate-700 border-t-slate-400 rounded-full animate-spin" />
            Initializing AI Tracker...
          </div>
        </div>
      )}

      <div className="absolute bottom-2 right-2 flex gap-1 z-20 opacity-40 group-hover:opacity-100 transition-opacity">
        <div className="bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[8px] text-slate-400 border border-white/5 uppercase font-medium">
          MediaPipe Lite v1
        </div>
      </div>
    </div>
  )
}
