"use client"

import { useState } from "react"
import PoseDetector from "@/components/pose-detector"
import GameCanvas from "@/components/game-canvas"
import GameUI from "@/components/game-ui"

export default function Home() {
  const [poseData, setPoseData] = useState(null)
  const [gameStarted, setGameStarted] = useState(false)
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)

  const handleStartGame = () => {
    setGameStarted(true)
    setGameOver(false)
    setScore(0)
  }

  const handleGameOver = (finalScore: number) => {
    setGameOver(true)
    setScore(finalScore)
    setGameStarted(false)
  }

  const handleResetGame = () => {
    setGameStarted(false)
    setGameOver(false)
    setScore(0)
    setPoseData(null)
  }

  return (
    <main className="flex items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-5xl flex flex-col md:flex-row items-center justify-center gap-8 px-4 py-8">
        <div className="shrink-0 flex justify-center">
          <PoseDetector onPoseUpdate={setPoseData} />
        </div>

        <div className="w-full max-w-sm">
          {!gameStarted && !gameOver && <GameUI.StartScreen onStart={handleStartGame} />}

          {gameStarted && <GameCanvas poseData={poseData} onGameOver={handleGameOver} />}

          {gameOver && <GameUI.GameOverScreen score={score} onRetry={handleResetGame} />}
        </div>
      </div>
    </main>
  )
}
