import React, { useRef, useEffect, useState } from 'react';
import { Play, RotateCcw, Trophy, Volume2, VolumeX, ShieldAlert } from 'lucide-react';

interface GameObject {
  id: number;
  x: number;
  y: number;
  radius: number;
  type: 'nice' | 'onion' | 'wheel';
  speed: number;
  rotation: number;
  rotationSpeed: number;
  pulse: number;
  pulsing: boolean;
}

// Main Canvas drawing helpers to render lovely tactile 2D vectors of our products
const drawAppalam = (ctx: CanvasRenderingContext2D, obj: GameObject) => {
  ctx.save();
  ctx.translate(obj.x, obj.y);
  ctx.rotate(obj.rotation);

  // Apply scale pulsation for extra juice
  const currentRadius = obj.radius * (1 + Math.sin(obj.pulse) * 0.05);

  // Shadow Layer
  ctx.beginPath();
  ctx.arc(0, 8, currentRadius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(34, 32, 31, 0.15)';
  ctx.fill();

  if (obj.type === 'nice') {
    // Nice Appalam: Golden thin wavy wafer
    ctx.beginPath();
    // Bumpy irregular circle using bezier curves
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const angle = (i * Math.PI * 2) / points;
      const offset = Math.sin(angle * 3) * 2;
      const r = currentRadius + offset;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();

    // Golden gradient fill
    const grad = ctx.createRadialGradient(-currentRadius / 3, -currentRadius / 3, 5, 0, 0, currentRadius);
    grad.addColorStop(0, '#F9D788');
    grad.addColorStop(0.5, '#E9B755');
    grad.addColorStop(1, '#D89D31');
    ctx.fillStyle = grad;
    ctx.fill();

    // Border highlight
    ctx.strokeStyle = '#FFF8E7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Blister Details
    ctx.beginPath();
    ctx.arc(-10, -10, currentRadius * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 243, 212, 0.45)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(15, 8, currentRadius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(150, 97, 14, 0.35)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-8, 12, currentRadius * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 243, 212, 0.45)';
    ctx.fill();

  } else if (obj.type === 'onion') {
    // Onion Vadagam: Lumpy textured spice sphere
    ctx.beginPath();
    const points = 10;
    for (let i = 0; i <= points; i++) {
      const angle = (i * Math.PI * 2) / points;
      const offset = Math.sin(angle * 5) * 3;
      const r = currentRadius + offset;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();

    // Dark golden brown gradient fill
    const grad = ctx.createRadialGradient(-currentRadius / 4, -currentRadius / 4, 3, 0, 0, currentRadius);
    grad.addColorStop(0, '#C28947');
    grad.addColorStop(0.5, '#9C5D24');
    grad.addColorStop(1, '#70360D');
    ctx.fillStyle = grad;
    ctx.fill();

    // Onion flakes / details
    ctx.fillStyle = '#4A2004';
    ctx.fillRect(-12, -8, 8, 4);
    ctx.fillRect(5, 5, 10, 4);
    ctx.fillRect(-6, 10, 6, 8);

    // Mustard seeds
    ctx.beginPath();
    ctx.arc(5, -12, 3, 0, Math.PI * 2);
    ctx.arc(-10, 5, 2.5, 0, Math.PI * 2);
    ctx.arc(10, -5, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#1C140E';
    ctx.fill();

  } else if (obj.type === 'wheel') {
    // Wheel Appalam: Orange spoke wheel
    const outerR = currentRadius;
    const innerR = currentRadius * 0.3;

    // Outer Rim
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.strokeStyle = '#ED8F34';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Hub
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#ED8F34';
    ctx.fill();
    ctx.strokeStyle = '#DC6C1A';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spokes
    const spokes = 6;
    ctx.strokeStyle = '#ED8F34';
    ctx.lineWidth = 5;
    for (let i = 0; i < spokes; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const angle = (i * Math.PI * 2) / spokes;
      ctx.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR);
      ctx.stroke();
    }

    // Air bubbles
    ctx.beginPath();
    ctx.arc(Math.cos(0.5) * outerR, Math.sin(0.5) * outerR, 4, 0, Math.PI * 2);
    ctx.arc(Math.cos(2.2) * outerR, Math.sin(2.2) * outerR, 5, 0, Math.PI * 2);
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF2D4';
    ctx.fill();
  }

  ctx.restore();
};

export const AppalamGame: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);

  // Game state
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    try {
      const stored = localStorage.getItem('appalam_catch_high_score');
      return stored ? parseInt(stored, 10) : 0;
    } catch {
      return 0;
    }
  });
  const [lives, setLives] = useState(5);
  const [isGameOver, setIsGameOver] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // References to keep state available inside the high-frequency animation loop
  const stateRef = useRef({
    isPlaying: false,
    objects: [] as GameObject[],
    nextId: 1,
    score: 0,
    lives: 5,
    isGameOver: false,
    spawnTimer: 0,
    spawnInterval: 1200, // milliseconds
    lastTime: 0,
    canvasWidth: 600,
    canvasHeight: 400
  });

  // Load sound effects using web audio API to synthesize standard pleasant classic web-game sounds (avoids external asset dependency)
  const audioContextRef = useRef<AudioContext | null>(null);

  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  const playSound = React.useCallback((type: 'catch' | 'miss' | 'gameover' | 'start') => {
    if (!soundEnabled) return;
    try {
      initAudio();
      const ctx = audioContextRef.current;
      if (!ctx || ctx.state === 'suspended') return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'catch') {
        // High pleasant pitch blip
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === 'miss') {
        // Low dull warning tone
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else if (type === 'start') {
        // Upward sound sweep
        osc.frequency.setValueAtTime(330, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'gameover') {
        // Downward failure tone
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      }
    } catch {
      // Audio context block or not supported
    }
  }, [soundEnabled]);

  // Sync state reference on configuration change
  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.score = score;
    stateRef.current.lives = lives;
    stateRef.current.isGameOver = isGameOver;
  }, [isPlaying, score, lives, isGameOver]);

  // Adapt canvas sizing
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();

      canvas.width = rect.width * dpr;
      canvas.height = 400 * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `400px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }

      stateRef.current.canvasWidth = rect.width;
      stateRef.current.canvasHeight = 400;
    };

    window.addEventListener('resize', handleResize);
    // Execute immediately to set first sizing
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Canvas Core loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        requestRef.current = requestAnimationFrame(loop);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        requestRef.current = requestAnimationFrame(loop);
        return;
      }

      const dt = time - lastTime;
      lastTime = time;

      const state = stateRef.current;

      // Clear Screen
      ctx.clearRect(0, 0, state.canvasWidth, state.canvasHeight);

      // Draw dashed line representing catcher limit line at the bottom
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(224, 90, 54, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, state.canvasHeight - 65);
      ctx.lineTo(state.canvasWidth, state.canvasHeight - 65);
      ctx.stroke();
      ctx.restore();

      if (state.isPlaying && !state.isGameOver) {
        // Spawn Objects logic
        state.spawnTimer += dt;
        if (state.spawnTimer >= state.spawnInterval) {
          state.spawnTimer = 0;

          // Increase speed/difficulty gradually based on score
          const speedMultiplier = 1 + Math.min(state.score / 25, 1.2);
          const baseSpeed = (1.5 + Math.random() * 2) * speedMultiplier;

          const types: ('nice' | 'onion' | 'wheel')[] = ['nice', 'onion', 'wheel'];
          const randomType = types[Math.floor(Math.random() * types.length)];
          const size = randomType === 'nice' ? 38 : randomType === 'onion' ? 28 : 34;

          const newObj: GameObject = {
            id: state.nextId++,
            x: size + Math.random() * (state.canvasWidth - size * 2),
            y: -size,
            radius: size,
            type: randomType,
            speed: baseSpeed,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.03,
            pulse: Math.random() * Math.PI,
            pulsing: true
          };

          state.objects.push(newObj);

          // Slowly shorten spawn interval for intense dynamic game over time
          state.spawnInterval = Math.max(550, 1200 - state.score * 12);
        }

        // Update Position & Draw
        const remainingObjects: GameObject[] = [];

        state.objects.forEach((obj) => {
          obj.y += obj.speed;
          obj.rotation += obj.rotationSpeed;
          obj.pulse += 0.08;

          // Draw item
          drawAppalam(ctx, obj);

          // Check if missed (crossed boundary)
          if (obj.y - obj.radius > state.canvasHeight - 35) {
            // Player lost a life
            const nextLives = state.lives - 1;
            state.lives = nextLives;
            setLives(nextLives);
            playSound('miss');

            if (nextLives <= 0) {
              state.isGameOver = true;
              state.isPlaying = false;
              setIsGameOver(true);
              setIsPlaying(false);
              playSound('gameover');

              // Save High Score
              if (state.score > highScore) {
                setHighScore(state.score);
                try {
                  localStorage.setItem('appalam_catch_high_score', state.score.toString());
                } catch {
                  // LocalStorage block or sandbox restriction
                }
              }
            }
          } else {
            remainingObjects.push(obj);
          }
        });

        state.objects = remainingObjects;
      } else {
        // Just draw static decorative appalams drifting in background when paused / start screen
        if (state.objects.length === 0) {
          // pre-spawn 3 pretty decorative floating appalams
          state.objects = [
            { id: -1, x: state.canvasWidth * 0.25, y: 150, radius: 36, type: 'nice', speed: 0.2, rotation: 0.5, rotationSpeed: 0.002, pulse: 1, pulsing: true },
            { id: -2, x: state.canvasWidth * 0.75, y: 120, radius: 30, type: 'onion', speed: 0.1, rotation: 1.2, rotationSpeed: -0.001, pulse: 2, pulsing: true },
            { id: -3, x: state.canvasWidth * 0.5, y: 240, radius: 34, type: 'wheel', speed: 0.15, rotation: 2.5, rotationSpeed: 0.001, pulse: 3, pulsing: true }
          ];
        }

        state.objects.forEach((obj) => {
          // Drifting floating animation
          obj.y += Math.sin(time / 2000 + obj.id) * 0.2;
          obj.rotation += obj.rotationSpeed;
          obj.pulse += 0.02;
          drawAppalam(ctx, obj);
        });
      }

      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [highScore, playSound]);

  // Click / Touch Catcher event handler
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !isPlaying || isGameOver) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;

    const state = stateRef.current;
    let hitIndex = -1;

    // Check hit detections
    for (let i = state.objects.length - 1; i >= 0; i--) {
      const obj = state.objects[i];
      const dist = Math.hypot(clickX - obj.x, clickY - obj.y);

      // Increase click target area slightly to be extremely responsive and comfortable on mobile touch screens
      const clickTolerance = obj.radius * 1.5;

      if (dist <= clickTolerance) {
        hitIndex = i;
        break;
      }
    }

    if (hitIndex !== -1) {
      // Score point!
      const hitObj = state.objects[hitIndex];
      state.objects.splice(hitIndex, 1);

      let points = 1;
      if (hitObj.type === 'onion') points = 2; // Harder to hit, premium points
      if (hitObj.type === 'wheel') points = 3;

      const nextScore = score + points;
      setScore(nextScore);
      state.score = nextScore;
      playSound('catch');
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handleCanvasInteraction(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length > 0) {
      handleCanvasInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  // Start game handler
  const startGame = () => {
    initAudio();
    const state = stateRef.current;
    state.score = 0;
    state.lives = 5;
    state.objects = [];
    state.spawnInterval = 1200;
    state.spawnTimer = 0;
    state.isGameOver = false;

    setScore(0);
    setLives(5);
    setIsGameOver(false);
    setIsPlaying(true);
    playSound('start');
  };

  // Toggle Sound handler
  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
  };

  return (
    <div
      ref={containerRef}
      className="relative bg-[#FAF7F2] border border-charcoal/5 rounded-3xl overflow-hidden shadow-xl max-w-2xl mx-auto flex flex-col items-stretch"
    >
      {/* Game Header Panel with warm traditional aesthetic */}
      <div className="bg-[#1C1A19] text-cream px-6 py-4 flex items-center justify-between border-b border-white/5 z-10">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏆</span>
          <div>
            <h3 className="font-serif font-black text-sm tracking-wide text-white">Catch the Appalam</h3>
            <p className="text-[10px] text-cream/60">Tap/Click falling items to score</p>
          </div>
        </div>

        {/* Live HUD statistics */}
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-1.5 font-bold">
            <Trophy className="w-4 h-4 text-gold" />
            <span className="text-xs text-cream/70 uppercase">High:</span>
            <span className="text-gold font-mono">{highScore}</span>
          </div>

          <div className="font-bold">
            <span className="text-xs text-cream/70 uppercase">Score:</span>
            <span className="text-primary font-mono ml-1.5 text-base">{score}</span>
          </div>

          <div className="flex items-center gap-1 font-bold text-red-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className={`text-base leading-none transition-opacity duration-200 ${i < lives ? 'opacity-100' : 'opacity-20'}`}>
                ❤️
              </span>
            ))}
          </div>

          {/* Sound volume controls */}
          <button
            onClick={toggleSound}
            className="p-1 rounded hover:bg-white/10 text-cream/80 transition-colors"
            title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Game Screen Canvas */}
      <div className="relative h-[400px] w-full select-none overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          className="absolute inset-0 block cursor-crosshair z-0"
        />

        {/* Play/Start UI overlays */}
        {!isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-cream/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl mb-4 animate-bounce">
              🍳
            </div>
            <h4 className="text-2xl font-serif font-black text-charcoal mb-2">Ready to test your speed?</h4>
            <p className="text-sm text-charcoal/70 max-w-sm mb-6 leading-relaxed">
              Nice Appalams (1 pt), Onion Vadagams (2 pts), and Wheel Appalams (3 pts) are falling from our traditional terrace! Tap them before they hit the ground.
            </p>

            <button
              onClick={startGame}
              className="py-3 px-8 rounded-full bg-primary text-white font-bold tracking-wider text-xs uppercase flex items-center gap-2 hover:bg-primary-dark transition-colors duration-200 shadow-md active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" /> Start Mini-Game
            </button>
          </div>
        )}

        {/* Game Over UI Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-[#1C1A19]/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10 text-cream">
            <span className="text-4xl mb-4">🍂</span>
            <h4 className="text-3xl font-serif font-black text-primary mb-2">Game Over!</h4>
            <p className="text-sm text-cream/70 max-w-xs mb-1">You missed too many precious delicacies!</p>
            <div className="flex gap-4 my-6 bg-white/5 border border-white/10 px-6 py-3 rounded-2xl">
              <div className="text-center border-r border-white/10 pr-6">
                <span className="text-[10px] text-cream/50 uppercase tracking-widest block">Your Score</span>
                <span className="text-2xl font-black text-primary font-mono">{score}</span>
              </div>
              <div className="text-center">
                <span className="text-[10px] text-cream/50 uppercase tracking-widest block">High Score</span>
                <span className="text-2xl font-black text-gold font-mono">{highScore}</span>
              </div>
            </div>

            <button
              onClick={startGame}
              className="py-3 px-8 rounded-full bg-primary text-white font-bold tracking-wider text-xs uppercase flex items-center gap-2 hover:bg-primary-dark transition-colors duration-200 shadow-lg active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
          </div>
        )}
      </div>

      {/* Game Footer banner */}
      <div className="bg-[#FAF7F2] border-t border-charcoal/5 px-6 py-3.5 flex items-center justify-between text-[11px] text-charcoal/60 z-10 font-medium">
        <span className="flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5 text-primary" /> Optional lightweight experience.
        </span>
        <span className="text-charcoal/50">Does not interrupt the checkout flow.</span>
      </div>
    </div>
  );
};
