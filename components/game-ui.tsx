"use client"

interface GameUIProps {
  onStart?: () => void
  score?: number
  onRetry?: () => void
}

function StartScreen({ onStart }: { onStart?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-8 p-8 bg-card rounded-lg border border-border">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-accent mb-2">DWARF DODGE</h1>
        <p className="text-muted-foreground">Use your body to play • Stay active • Have fun</p>
      </div>

      <div className="bg-primary/10 p-6 rounded-lg w-full space-y-4">
        <h2 className="text-lg font-semibold text-foreground">How to Play</h2>
        <ul className="space-y-4 text-sm text-muted-foreground">
          <li className="flex gap-3">
            <span className="text-accent font-bold">1.</span>
            <span>Stand back so the camera can see your shoulders and hips.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-accent font-bold">2.</span>
            <span><strong>Raise both hands</strong> to jump and collect high-flying coins.</span>
          </li>
          <li className="flex gap-3">
            <span className="text-accent font-bold">3.</span>
            <span>Grab as many <strong>golden coins</strong> as you can while dodging red spikes!</span>
          </li>
        </ul>
      </div>

      <button
        onClick={onStart}
        className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold py-3 rounded-lg transition-colors"
      >
        START GAME
      </button>

      <p className="text-xs text-muted-foreground text-center">
        Make sure you have enough space to move around comfortably
      </p>
    </div>
  )
}

function GameOverScreen({ score, onRetry }: { score: number; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-8 p-8 bg-card rounded-lg border border-border">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-destructive mb-4">GAME OVER</h1>
        <div className="bg-primary/10 p-6 rounded-lg mb-6">
          <p className="text-muted-foreground mb-1">Final Score</p>
          <p className="text-5xl font-bold text-accent">{score}</p>
        </div>
      </div>

      <div className="w-full space-y-3">
        <button
          onClick={onRetry}
          className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold py-3 rounded-lg transition-colors"
        >
          PLAY AGAIN
        </button>
      </div>

      <div className="text-xs text-muted-foreground text-center space-y-1">
        <p>Great exercise session!</p>
        <p>Challenge yourself to beat your score</p>
      </div>
    </div>
  )
}

export default {
  StartScreen,
  GameOverScreen,
}
