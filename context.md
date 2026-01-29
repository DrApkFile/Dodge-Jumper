# Dodge Blocks - MediaPipe Exercise Game

## Project Overview
A web-based exercise game built with Next.js and MediaPipe that combines fitness with interactive gameplay. Players use real body movements detected via their webcam to control a 2D character dodging incoming blocks. The game serves as both entertainment and active exercise.

## Technology Stack
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with design tokens
- **Computer Vision**: MediaPipe Tasks Vision (PoseLandmarker)
- **Canvas Rendering**: HTML5 Canvas API
- **State Management**: React hooks (useState)

## Project Structure
```
app/
├── page.tsx              # Main game page with state management
├── layout.tsx            # Root layout with MediaPipe CDN script
└── globals.css           # Tailwind design tokens and styles

components/
├── pose-detector.tsx     # MediaPipe integration and camera feed
├── game-canvas.tsx       # Game loop, rendering, collision detection
└── game-ui.tsx           # Start screen and game over screen components
```

## Core Components

### 1. PoseDetector (`components/pose-detector.tsx`)
**Purpose**: Handles MediaPipe integration and real-time pose detection.

**Functionality**:
- Loads MediaPipe PoseLandmarker from CDN with retry logic
- Accesses user's webcam via `getUserMedia` API
- Detects pose landmarks in real-time (30+ keypoints per frame)
- Extracts 6 critical keypoints for game control:
  - `leftHip` (index 23)
  - `rightHip` (index 24)
  - `leftShoulder` (index 11)
  - `rightShoulder` (index 12)
  - `leftWrist` (index 15)
  - `rightWrist` (index 16)
- Updates parent component with pose data via `onPoseUpdate` callback
- Handles resource cleanup (stops video stream, cancels animation frames)

**Key Implementation Detail**: Uses retry logic to wait up to 5 seconds for MediaPipe to load from CDN before initializing pose detection.

### 2. GameCanvas (`components/game-canvas.tsx`)
**Purpose**: Implements the core game logic, physics, and rendering.

**Game Mechanics**:
- **Jump Detection**: Triggered when either wrist Y-coordinate is above shoulder Y-coordinate
- **Horizontal Movement**: Player X-position adjusts based on hip center position relative to canvas center
- **Block Spawning**: Random blocks spawn at top of canvas in 3 lanes
- **Collision Detection**: AABB (Axis-Aligned Bounding Box) rectangle collision between player and blocks
- **Difficulty Scaling**: Block spawn rate and speed increase with score (difficulty = 1 + score/100)

**Player Object**:
```typescript
{
  x: number           // Horizontal position
  y: number           // Vertical position (groundY = 300)
  width: 40
  height: 60
  jumping: boolean    // Currently in air
  velocityY: number   // Vertical velocity for gravity simulation
}
```

**Block Object**:
```typescript
{
  x: number           // Random lane: 50, 175, or 300
  y: number           // Spawns at -60 (off-screen top)
  width: 50-80        // Random variation
  height: 60
  speed: 3-n          // Increases with difficulty
}
```

**Rendering**:
- Black canvas background
- Cyan player (40x60px square with white eyes)
- Red falling blocks
- Green ground at Y=360
- White score text (top-left)

**Game State Management**: Uses `useRef` to maintain state across animation frames without causing re-renders.

### 3. GameUI (`components/game-ui.tsx`)
**Purpose**: Displays UI screens for game flow.

**Screens**:
- **StartScreen**: Instructions on how to play + START GAME button
- **GameOverScreen**: Final score display + PLAY AGAIN button

### 4. Home Page (`app/page.tsx`)
**Purpose**: Main orchestrator component managing game flow.

**State Management**:
- `poseData`: Current pose landmarks from MediaPipe
- `gameStarted`: Boolean to show game canvas
- `gameOver`: Boolean to show game over screen
- `score`: Current player score

**Flow**:
1. Always render PoseDetector (constantly tracking pose)
2. Show StartScreen if game hasn't started and isn't over
3. Show GameCanvas when game is active, passing pose data
4. Show GameOverScreen when game ends, displaying final score
5. Handle game reset to return to start state

## Game Mechanics Deep Dive

### Jump Mechanic
```
Detection: leftWrist.y < leftShoulder.y OR rightWrist.y < rightShoulder.y
Triggered: When player raises either hand above shoulder height
Physics: 
  - Initial velocity: -15 pixels/frame
  - Gravity: 0.6 pixels/frame²
  - Landing: When player.y >= groundY (300)
  - Cooldown: Can only jump when on ground (jumping=false)
```

### Horizontal Dodge Mechanic
```
Hip Detection: (leftHip.x + rightHip.x) / 2 = hipCenter
Canvas Center: 200 (half of 400px width)
Movement Calculation: (hipCenter - canvasCenter) * 0.3
Constraints: Player.x clamped between 0 and 360 (canvas.width - player.width)
```

### Difficulty Progression
```
Spawn Rate: Math.max(40, 100 - difficulty * 5) frames
Block Speed: 3 + difficulty * 0.5 pixels/frame
Difficulty Formula: 1 + score / 100
Example:
  - Score 0: difficulty 1.0, spawn every 100 frames, speed 3.0
  - Score 200: difficulty 3.0, spawn every 85 frames, speed 4.5
  - Score 500: difficulty 6.0, spawn every 70 frames, speed 6.0
```

### Scoring
- +10 points for each block successfully dodged (when block exits bottom of canvas)
- No penalty for collisions (instant game over instead)

## MediaPipe Integration Details

### CDN Loading
- Script loaded in `app/layout.tsx`: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/dist/vision_bundle.js`
- Exposes global `window.mediapipe` object
- Vision tasks available at `mediapipe.tasks.vision`

### PoseLandmarker Configuration
```javascript
{
  baseOptions: {
    modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/pose_landmarker_lite.task"
  },
  runningMode: "VIDEO",     // Optimized for video streams
  numPoses: 1                // Detect single person only
}
```

### Landmark Indices Used
- 11: Left Shoulder
- 12: Right Shoulder
- 15: Left Wrist
- 16: Right Wrist
- 23: Left Hip
- 24: Right Hip

Full MediaPipe pose model has 33 landmarks covering full body.

## Design System

### Color Tokens
- `--background`: #000000 (black canvas)
- `--accent`: #0ea5e9 (cyan - player character)
- `--destructive`: #ef4444 (red - blocks)
- `--primary`: #4ade80 (lime green - ground)

### Typography
- All text rendered via HTML/CSS
- Game score rendered via Canvas 2D context
- Sans-serif font for UI elements

## Data Flow Diagram
```
PoseDetector
    ↓
onPoseUpdate (callback)
    ↓
Home Page (setPoseData)
    ↓
poseData state
    ↓
GameCanvas (prop)
    ↓
useEffect → detectPose loop
    ↓
poseData used for jump/dodge calculations
    ↓
Game state updates (blocks, score, collision)
    ↓
Canvas rendering (player, blocks, score)
    ↓
onGameOver callback → Home state update
```

## Performance Considerations
- Game loop runs at 60fps via `requestAnimationFrame`
- MediaPipe pose detection runs in parallel animation frame
- Canvas rendering is synchronous within game loop
- Block array cleaned up when off-screen (prevents memory leaks)
- Video stream tracks properly stopped on component unmount

## Browser Requirements
- Webcam access permission
- Modern browser with WebGL support (for MediaPipe)
- Canvas API support
- MediaStream API (getUserMedia)

## Known Limitations & Future Enhancements
- Single pose detection only (1 player per game)
- No sound effects or background music
- No leaderboard/persistent scoring
- Blocks spawn in 3 fixed lanes (could randomize more)
- No pause/resume functionality
- No accessibility features (screen reader support, keyboard-only mode)

## Exercise Benefits
- **Upper Body**: Jumping mechanics require arm raises above shoulder
- **Lower Body**: Hip movement for dodging engages core and legs
- **Cardio**: Fast-paced gameplay encourages continuous movement
- **Coordination**: Requires synchronization between vision and body movement
- **Reflexes**: Quick reaction time needed as difficulty increases
