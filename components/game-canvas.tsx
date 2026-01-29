"use client"

import { useEffect, useRef } from "react"

interface Block {
  x: number
  y: number
  width: number
  height: number
  speed: number
}

interface Coin {
  x: number
  y: number
  radius: number
  speed: number
  collected: boolean
}

interface Player {
  x: number
  y: number
  width: number
  height: number
  jumping: boolean
  velocityY: number
}

interface GameCanvasProps {
  poseData: any
  onGameOver: (score: number) => void
}

export default function GameCanvas({ poseData, onGameOver }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const prevShoulderYRef = useRef<number | null>(null)
  const lastJumpTimeRef = useRef<number>(0)

  const gameStateRef = useRef({
    player: {
      x: 50,
      y: 240,
      width: 30,
      height: 40,
      jumping: false,
      velocityY: 0,
    } as Player,
    blocks: [] as Block[],
    coins: [] as Coin[],
    score: 0,
    gameRunning: true,
    blockSpawnTimer: 0,
    coinSpawnTimer: 0,
    obstaclesSpawnedCount: 0,
    difficulty: 1,
    frameCount: 0,
  })

  useEffect(() => {
    const img = new Image()
    img.src = "/dwarf.png"
    img.onload = () => {
      dwarfImage.current = img
    }
  }, [])

  const dwarfImage = useRef<HTMLImageElement | null>(null)

  const onGameOverRef = useRef(onGameOver)
  useEffect(() => {
    onGameOverRef.current = onGameOver
  }, [onGameOver])

  const poseDataRef = useRef(poseData)
  useEffect(() => {
    poseDataRef.current = poseData
  }, [poseData])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationFrameID: number
    const gravity = 0.8
    const groundY = 240

    // Game loop
    const gameLoop = () => {
      // Clear canvas
      ctx.fillStyle = "#000000"
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const state = gameStateRef.current
      const currentPose = poseDataRef.current

      if (!state.gameRunning) return

      // Update player position based on pose
      let leftHandUp = false
      let rightHandUp = false

      if (currentPose) {
        // Jump Detection: Both wrists above shoulders
        const now = Date.now()
        // Added a 0.05 grace margin (y-coordinate) to make trigger more forgiving
        leftHandUp = currentPose.leftWrist.y < (currentPose.leftShoulder.y + 0.05)
        rightHandUp = currentPose.rightWrist.y < (currentPose.rightShoulder.y + 0.05)

        if (leftHandUp && rightHandUp && !state.player.jumping && (now - lastJumpTimeRef.current > 600)) {
          state.player.jumping = true
          state.player.velocityY = -15
          lastJumpTimeRef.current = now
          console.log("Jump triggered by hand signal!")
        }
      }

      // Apply gravity
      if (state.player.jumping) {
        state.player.velocityY += gravity
        state.player.y += state.player.velocityY

        if (state.player.y >= groundY) {
          state.player.y = groundY
          state.player.jumping = false
          state.player.velocityY = 0
        }
      }

      // Spawn blocks (Dino style: from right to left)
      state.blockSpawnTimer++
      const spawnRate = Math.max(60, 120 - state.difficulty * 25)

      if (state.blockSpawnTimer > spawnRate) {
        state.obstaclesSpawnedCount++
        const currentSpeed = 4.5 + state.difficulty * 0.5

        // Spawn first block
        state.blocks.push({
          x: canvas.width,
          y: groundY + 10,
          width: 25,
          height: 30,
          speed: currentSpeed,
        })

        // Every 10th obstacle, spawn a "Double" closely following
        if (state.obstaclesSpawnedCount % 10 === 0) {
          state.blocks.push({
            x: canvas.width + 180, // Offset for "close but not too close"
            y: groundY + 10,
            width: 25,
            height: 30,
            speed: currentSpeed,
          })
          state.blockSpawnTimer = -180 // Maximum recovery room after double jump (approx 3s)
        } else {
          state.blockSpawnTimer = 0
        }
      }

      // Spawn coins (Structured Trails)
      const currentSpeed = 4.5 + state.difficulty * 0.5
      state.coinSpawnTimer += currentSpeed

      if (state.coinSpawnTimer >= 40) { // Spawn every 40px of travel
        state.coinSpawnTimer = 0

        // 1. Ground Coins: Fill gaps between obstacles
        const blockTooClose = state.blocks.some(b => Math.abs(canvas.width - b.x) < 30)
        if (!blockTooClose) {
          state.coins.push({
            x: canvas.width,
            y: groundY + 20,
            radius: 10,
            speed: currentSpeed,
            collected: false,
          })
        }

        // 2. Random High Coins: For extra challenge
        if (Math.random() < 0.15) { // 15% chance per interval
          state.coins.push({
            x: canvas.width,
            y: groundY - 60, // Slightly higher for clear jumping
            radius: 10,
            speed: currentSpeed,
            collected: false,
          })
        }
      }

      // Update blocks
      for (let i = state.blocks.length - 1; i >= 0; i--) {
        const block = state.blocks[i]
        block.x -= block.speed

        // Remove blocks that are off screen
        if (block.x + block.width < 0) {
          state.blocks.splice(i, 1)
          state.difficulty = 1 + state.score / 50 // Faster progression for coins
        }
      }

      // Update coins
      for (let i = state.coins.length - 1; i >= 0; i--) {
        const coin = state.coins[i]
        coin.x -= coin.speed

        // Collision detection with player (collection)
        const dx = (state.player.x + state.player.width / 2) - coin.x
        const dy = (state.player.y + state.player.height / 2) - coin.y
        const distance = Math.sqrt(dx * dx + dy * dy)

        if (distance < state.player.width / 2 + coin.radius) {
          state.score += 1
          state.coins.splice(i, 1)
          continue
        }

        // Remove coins that are off screen
        if (coin.x + coin.radius < 0) {
          state.coins.splice(i, 1)
        }
      }

      // Collision detection
      for (const block of state.blocks) {
        if (
          state.player.x < block.x + block.width &&
          state.player.x + state.player.width > block.x &&
          state.player.y < block.y + block.height &&
          state.player.y + state.player.height > block.y
        ) {
          state.gameRunning = false
          onGameOverRef.current(state.score)
          return
        }
      }

      // Draw ground (Earthy theme for the dwarf)
      ctx.fillStyle = "#5c4033" // Dirt brown
      ctx.fillRect(0, groundY + 40, canvas.width, 20)
      ctx.fillStyle = "#22c55e" // Grass green edge
      ctx.fillRect(0, groundY + 40, canvas.width, 4)

      // Draw player (Dwarf)
      state.frameCount++
      const runningWobble = state.player.jumping ? 0 : Math.sin(state.frameCount * 0.2) * 3
      const dwarfWidth = state.player.width * 1.8 // Sprite is a bit wider than hit box
      const dwarfHeight = state.player.height * 1.8
      const dwarfX = state.player.x - (dwarfWidth - state.player.width) / 2
      const dwarfY = state.player.y - (dwarfHeight - state.player.height) + runningWobble

      if (dwarfImage.current) {
        ctx.drawImage(dwarfImage.current, dwarfX, dwarfY, dwarfWidth, dwarfHeight)
      } else {
        // Fallback to blue rect if image is not loaded
        ctx.fillStyle = "#0ea5e9"
        ctx.fillRect(state.player.x, state.player.y, state.player.width, state.player.height)
      }

      // Draw coins (Vector/Procedural)
      for (const coin of state.coins) {
        const wobble = Math.sin(state.frameCount * 0.1 + coin.x * 0.05) * 5

        ctx.save()
        ctx.translate(coin.x, coin.y + wobble)

        // Outer glow
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coin.radius * 2)
        gradient.addColorStop(0, "rgba(234, 179, 8, 0.4)")
        gradient.addColorStop(1, "rgba(234, 179, 8, 0)")
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(0, 0, coin.radius * 2, 0, Math.PI * 2)
        ctx.fill()

        // Coin body
        ctx.fillStyle = "#eab308" // Tailwind yellow-500
        ctx.strokeStyle = "#ca8a04" // Tailwind yellow-600
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, 0, coin.radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        // Shine
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
        ctx.beginPath()
        ctx.arc(-coin.radius * 0.3, -coin.radius * 0.3, coin.radius * 0.2, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }

      // Draw blocks (Obstacles)
      ctx.fillStyle = "#ef4444"
      for (const block of state.blocks) {
        ctx.fillRect(block.x, block.y, block.width, block.height)
        // Spikes on top
        ctx.beginPath()
        ctx.moveTo(block.x, block.y)
        ctx.lineTo(block.x + block.width / 2, block.y - 10)
        ctx.lineTo(block.x + block.width, block.y)
        ctx.fill()
      }

      // Draw Hand Status Indicators (Feedback)
      const dotRadius = 6
      const padding = 30
      // Left Hand
      ctx.fillStyle = leftHandUp ? "#22c55e" : "#475569"
      if (leftHandUp) {
        ctx.shadowBlur = 10
        ctx.shadowColor = "#22c55e"
      }
      ctx.beginPath()
      ctx.arc(padding, canvas.height - padding, dotRadius, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0 // Reset shadow

      // Right Hand
      ctx.fillStyle = rightHandUp ? "#22c55e" : "#475569"
      if (rightHandUp) {
        ctx.shadowBlur = 10
        ctx.shadowColor = "#22c55e"
      }
      ctx.beginPath()
      ctx.arc(canvas.width - padding, canvas.height - padding, dotRadius, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0

      // Labels
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)"
      ctx.font = "bold 8px Inter, sans-serif"
      ctx.textAlign = "left"
      ctx.fillText("L HAND", padding - 15, canvas.height - padding + 20)
      ctx.textAlign = "right"
      ctx.fillText("R HAND", canvas.width - padding + 15, canvas.height - padding + 20)

      // Draw score
      ctx.fillStyle = "#ffffff"
      ctx.font = "bold 24px Inter, sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(state.score.toString(), canvas.width / 2, 50)

      animationFrameID = requestAnimationFrame(gameLoop)
    }

    animationFrameID = requestAnimationFrame(gameLoop)
    return () => cancelAnimationFrame(animationFrameID)
  }, [])

  return (
    <div className="flex flex-col gap-6 w-full max-w-sm mx-auto">
      <div className="relative border-8 border-slate-800 rounded-3xl overflow-hidden shadow-2xl bg-slate-950 aspect-[4/5] flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={320}
          height={400}
          className="w-full h-full"
        />
        <div className="absolute top-4 right-4 text-[10px] text-slate-500 font-mono uppercase tracking-tighter">
          Exercise Mode: Dino Jump
        </div>
      </div>
      <div className="text-center space-y-2">
        <p className="text-white font-bold text-sm tracking-wide uppercase">Collect Coins to Score!</p>
        <p className="text-slate-400 text-[10px] font-medium leading-relaxed">
          Raise both hands to grab coins in the air.<br />
          Avoid the red spikes to stay alive!
        </p>
      </div>
    </div>
  )
}
