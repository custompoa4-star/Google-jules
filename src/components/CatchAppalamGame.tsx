import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, Trophy, Heart, Volume2, VolumeX } from 'lucide-react';

interface GameItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  type: 'nice' | 'onion' | 'wheel' | 'burnt';
  angle: number;
  rotationSpeed: number;
  wobbleSpeed?: number;
  wobbleAmount?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  opacity: number;
  life: number;
  maxLife: number;
}

export const CatchAppalamGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Refs for game loop state
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const itemsRef = useRef<GameItem[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextItemIdRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const animationFrameIdRef = useRef<number | null>(null);
  const soundEnabledRef = useRef(true);

  // Sync sound setting ref
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Load high score
  useEffect(() => {
    const savedHighScore = localStorage.getItem('housewives_foods_game_highscore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Sync state with refs for the animation loop
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    livesRef.current = lives;
  }, [lives]);

  // Handle high score updates
  const updateHighScore = (newScore: number) => {
    if (newScore > highScore) {
      setHighScore(newScore);
      localStorage.setItem('housewives_foods_game_highscore', newScore.toString());
    }
  };

  // Synthesize game sounds using Web Audio API (no external assets needed)
  const playSynthesizedSound = (type: 'catch' | 'hurt' | 'gameover' | 'start') => {
    if (!soundEnabledRef.current) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();

      if (type === 'catch') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === 'hurt') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.25);

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'gameover') {
        const notes = [300, 240, 180];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.15);
          gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.15);
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + idx * 0.15 + 0.2);
          osc.start(ctx.currentTime + idx * 0.15);
          osc.stop(ctx.currentTime + idx * 0.15 + 0.2);
        });
      } else if (type === 'start') {
        const notes = [200, 300, 400, 600];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);
          gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + idx * 0.1 + 0.15);
          osc.start(ctx.currentTime + idx * 0.1);
          osc.stop(ctx.currentTime + idx * 0.1 + 0.15);
        });
      }
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  };

  // Start/Restart Game
  const startGame = () => {
    scoreRef.current = 0;
    livesRef.current = 3;
    setScore(0);
    setLives(3);
    itemsRef.current = [];
    particlesRef.current = [];
    setGameOver(false);
    setGameStarted(true);
    playSynthesizedSound('start');
  };

  // Handle Game Over
  const triggerGameOver = () => {
    setGameOver(true);
    setGameStarted(false);
    updateHighScore(scoreRef.current);
    playSynthesizedSound('gameover');
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
    }
  };

  // Generate Splatter particles
  const spawnSplatter = (x: number, y: number, color: string) => {
    const particleCount = 12;
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 2;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1, // slight upward launch bias
        radius: Math.random() * 4 + 2,
        color,
        opacity: 1,
        life: 0,
        maxLife: Math.random() * 20 + 15
      });
    }
  };

  // Core touch/click handler
  const handleInput = (clientX: number, clientY: number) => {
    if (!gameStarted || gameOver || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    // Exact mapping to Canvas logical coordinate space
    const clickX = (clientX - rect.left) * (canvas.width / rect.width);
    const clickY = (clientY - rect.top) * (canvas.height / rect.height);

    // Filter items in reverse to catch front-most items first
    const updatedItems = itemsRef.current.filter((item) => {
      const dist = Math.hypot(item.x - clickX, item.y - clickY);
      if (dist <= item.radius + 15) { // generous padding for touch screens
        if (item.type === 'burnt') {
          // Hurt player
          const nextLives = livesRef.current - 1;
          setLives(nextLives);
          livesRef.current = nextLives;
          playSynthesizedSound('hurt');
          spawnSplatter(item.x, item.y, '#3A1E14'); // Burnt ash splatter

          if (nextLives <= 0) {
            triggerGameOver();
          }
        } else {
          // Caught successfully
          let points = 10;
          let color = '#E9B755'; // Nice Appalam golden

          if (item.type === 'onion') {
            points = 20;
            color = '#9C5D24'; // Onion Vadagam deep brown
          } else if (item.type === 'wheel') {
            points = 15;
            color = '#ED8F34'; // Wheel Appalam orange
          }

          const nextScore = scoreRef.current + points;
          setScore(nextScore);
          scoreRef.current = nextScore;
          playSynthesizedSound('catch');
          spawnSplatter(item.x, item.y, color);
        }
        return false; // Remove item from play
      }
      return true;
    });

    itemsRef.current = updatedItems;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handleInput(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    // Prevent zoom/scroll on touch inside the game arena
    e.preventDefault();
    if (e.touches && e.touches[0]) {
      handleInput(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  // Canvas drawing & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle canvas resolution resizing and matching styling
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Keep state stable reference inside loop closure to avoid linter exhaustive-deps re-trigger
    const loopGameStarted = gameStarted;
    const loopGameOver = gameOver;

    // Game loop definition
    const updateAndDraw = () => {
      const logicalWidth = canvas.width / (window.devicePixelRatio || 1);
      const logicalHeight = canvas.height / (window.devicePixelRatio || 1);

      // Clear canvas
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      if (loopGameStarted && !loopGameOver) {
        // Spawn mechanism
        spawnTimerRef.current += 1;
        // Adjust spawning rate based on score
        const spawnInterval = Math.max(30, 80 - Math.floor(scoreRef.current / 50) * 8);

        if (spawnTimerRef.current >= spawnInterval) {
          spawnTimerRef.current = 0;
          const id = nextItemIdRef.current++;
          const radius = Math.random() * 8 + 16; // 16 to 24 logical px radius
          const x = Math.random() * (logicalWidth - radius * 2) + radius;

          // Weighted item type generation
          const rand = Math.random();
          let type: 'nice' | 'onion' | 'wheel' | 'burnt' = 'nice';
          if (rand > 0.85) {
            type = 'burnt'; // 15% burnt
          } else if (rand > 0.65) {
            type = 'onion'; // 20% Vadagam
          } else if (rand > 0.4) {
            type = 'wheel'; // 25% Wheel
          } // Remaining 40% is Nice Appalam

          // Speed escalates with score
          const baseSpeed = Math.random() * 1.5 + 1.5;
          const speedMultiplier = 1 + (scoreRef.current / 150) * 0.25;
          const speed = baseSpeed * speedMultiplier;

          itemsRef.current.push({
            id,
            x,
            y: -radius,
            radius,
            speed,
            type,
            angle: Math.random() * Math.PI,
            rotationSpeed: (Math.random() - 0.5) * 0.05,
            wobbleSpeed: type === 'wheel' ? Math.random() * 0.08 + 0.05 : 0,
            wobbleAmount: type === 'wheel' ? Math.random() * 2 + 1.5 : 0
          });
        }

        // Draw and update active items
        const remainingItems: GameItem[] = [];
        itemsRef.current.forEach((item) => {
          // Physics updates
          item.y += item.speed;
          item.angle += item.rotationSpeed;

          // Special movement patterns (Wheel Appalam wobbles sideways)
          if (item.type === 'wheel' && item.wobbleSpeed && item.wobbleAmount) {
            item.x += Math.sin(item.y * item.wobbleSpeed) * item.wobbleAmount;
            // Bound boundaries
            if (item.x < item.radius) item.x = item.radius;
            if (item.x > logicalWidth - item.radius) item.x = logicalWidth - item.radius;
          }

          // Check boundary crash
          if (item.y - item.radius > logicalHeight) {
            // If user let a good item fall, lose a life
            if (item.type !== 'burnt') {
              const nextLives = livesRef.current - 1;
              setLives(nextLives);
              livesRef.current = nextLives;
              playSynthesizedSound('hurt');
              if (nextLives <= 0) {
                triggerGameOver();
              }
            }
            // Just drop item, don't push to remaining
          } else {
            remainingItems.push(item);

            // DRAW ITEM
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.angle);

            if (item.type === 'nice') {
              // Draw Nice Appalam (Golden-Yellow uneven wafer)
              ctx.beginPath();
              ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
              ctx.fillStyle = '#E9B755';
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = '#D89D31';
              ctx.stroke();

              // Highlight blisters
              ctx.beginPath();
              ctx.arc(-item.radius * 0.3, -item.radius * 0.2, item.radius * 0.3, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255, 243, 212, 0.6)';
              ctx.fill();

              ctx.beginPath();
              ctx.arc(item.radius * 0.4, item.radius * 0.3, item.radius * 0.25, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255, 243, 212, 0.5)';
              ctx.fill();

              // Fine brown toasted specs
              ctx.fillStyle = '#80500B';
              ctx.fillRect(-item.radius * 0.1, -item.radius * 0.4, 2, 2);
              ctx.fillRect(item.radius * 0.2, -item.radius * 0.1, 1.5, 1.5);
              ctx.fillRect(-item.radius * 0.4, item.radius * 0.2, 2, 2);
            } else if (item.type === 'onion') {
              // Draw Onion Vadagam (Brownish textured ball)
              ctx.beginPath();
              ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
              ctx.fillStyle = '#9C5D24';
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = '#70360D';
              ctx.stroke();

              // Darker caramelized onion flakes
              ctx.fillStyle = '#4A2004';
              ctx.fillRect(-item.radius * 0.4, -item.radius * 0.3, item.radius * 0.5, item.radius * 0.2);
              ctx.fillRect(item.radius * 0.1, item.radius * 0.2, item.radius * 0.4, item.radius * 0.2);
              ctx.fillRect(-item.radius * 0.2, item.radius * 0.3, item.radius * 0.3, item.radius * 0.25);

              // Little green curry leaf spec
              ctx.beginPath();
              ctx.ellipse(item.radius * 0.2, -item.radius * 0.2, item.radius * 0.25, item.radius * 0.12, Math.PI / 4, 0, Math.PI * 2);
              ctx.fillStyle = '#3D5425';
              ctx.fill();
            } else if (item.type === 'wheel') {
              // Draw Wheel Appalam (Spoked orange wheel)
              ctx.beginPath();
              ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
              ctx.lineWidth = 4;
              ctx.strokeStyle = '#ED8F34';
              ctx.stroke();

              // Hub
              ctx.beginPath();
              ctx.arc(0, 0, item.radius * 0.25, 0, Math.PI * 2);
              ctx.fillStyle = '#ED8F34';
              ctx.fill();

              // Spokes
              for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * item.radius, Math.sin(a) * item.radius);
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#ED8F34';
                ctx.stroke();
              }
            } else if (item.type === 'burnt') {
              // Draw Burnt Appalam (Charcoal black/dark grey wafer - avoid!)
              ctx.beginPath();
              ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
              ctx.fillStyle = '#3A2E2B';
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = '#1C1615';
              ctx.stroke();

              // Crack lines
              ctx.beginPath();
              ctx.moveTo(-item.radius * 0.6, -item.radius * 0.2);
              ctx.lineTo(item.radius * 0.6, item.radius * 0.3);
              ctx.strokeStyle = '#1C1615';
              ctx.lineWidth = 1.5;
              ctx.stroke();

              // Scary red glow outline
              ctx.beginPath();
              ctx.arc(0, 0, item.radius * 0.8, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(224, 90, 54, 0.4)';
              ctx.lineWidth = 1;
              ctx.stroke();
            }

            ctx.restore();
          }
        });
        itemsRef.current = remainingItems;
      }

      // Draw and update active splatter particles
      const remainingParticles: Particle[] = [];
      particlesRef.current.forEach((p) => {
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08; // gravity
        p.opacity = 1 - p.life / p.maxLife;

        if (p.life < p.maxLife) {
          remainingParticles.push(p);

          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fill();
          ctx.restore();
        }
      });
      particlesRef.current = remainingParticles;

      // Draw instruction if game not started
      if (!loopGameStarted && !loopGameOver) {
        ctx.fillStyle = 'rgba(34, 32, 31, 0.6)';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Tap Play to Begin Appalam Frenzy!', logicalWidth / 2, logicalHeight / 2);
      }

      // Keep calling loop
      animationFrameIdRef.current = requestAnimationFrame(updateAndDraw);
    };

    updateAndDraw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [gameStarted, gameOver]);

  return (
    <div className="w-full bg-[#FAF7F2] rounded-3xl p-6 border border-charcoal/5 shadow-xl relative overflow-hidden flex flex-col items-center">
      <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 mb-4 pb-4 border-b border-charcoal/5">
        <div className="text-center sm:text-left">
          <h3 className="text-2xl font-serif font-black text-charcoal flex items-center gap-2 justify-center sm:justify-start">
            🏺 Catch the Appalam
          </h3>
          <p className="text-xs text-charcoal/60">
            Catch falling crispy treats! Avoid burnt charred ones.
          </p>
        </div>

        {/* Scoreboard and Sound Toggle */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-xl bg-white border border-charcoal/5 hover:bg-cream-dark transition-colors duration-200 text-charcoal"
            title={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-charcoal/5 shadow-sm text-xs font-bold text-charcoal">
            <Trophy className="w-3.5 h-3.5 text-gold" />
            <span>High Score: {highScore}</span>
          </div>
        </div>
      </div>

      {/* Main Game Frame Container */}
      <div className="w-full max-w-xl aspect-[4/3] bg-cream rounded-2xl relative border border-charcoal/10 overflow-hidden shadow-inner flex items-center justify-center">
        {/* Canvas Arena */}
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          className="absolute inset-0 w-full h-full cursor-pointer touch-none"
        />

        {/* Active Game HUD overlay */}
        {gameStarted && !gameOver && (
          <div className="absolute top-4 left-4 right-4 flex justify-between items-center pointer-events-none z-10 select-none">
            {/* Live score indicator */}
            <div className="px-3 py-1.5 rounded-xl bg-charcoal/90 text-cream font-bold text-sm tracking-wider shadow">
              SCORE: {score}
            </div>

            {/* Lives Remaining */}
            <div className="flex gap-1.5 bg-white/95 px-3 py-1.5 rounded-xl shadow border border-charcoal/5">
              {[...Array(3)].map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 transition-all duration-300 ${
                    idx < lives ? 'text-primary fill-primary scale-100' : 'text-charcoal/20 scale-90'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Overlay screens: Start / GameOver */}
        <AnimatePresence>
          {!gameStarted && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#1C1A19]/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center p-6 text-center"
            >
              {!gameOver ? (
                // Start screen
                <div className="space-y-6 max-w-md">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-4xl mx-auto border border-primary/20 animate-bounce">
                    🍳
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-2xl font-serif font-black text-cream">Appalam Frenzy Frenzy!</h4>
                    <p className="text-xs text-cream/70 leading-relaxed">
                      Tap falling <span className="text-gold font-bold">Nice Appalams (+10)</span>, <span className="text-gold font-bold">Wheel Appalams (+15)</span> and <span className="text-gold font-bold">Onion Vadagams (+20)</span>. Don't let them drop, and absolutely do NOT tap <span className="text-primary font-bold">Burnt Appalams</span>!
                    </p>
                  </div>
                  <button
                    onClick={startGame}
                    className="px-6 py-3 rounded-full bg-primary text-white font-bold text-sm tracking-wider uppercase flex items-center gap-2 hover:bg-primary-dark transition-all duration-300 shadow-lg shadow-primary/20 cursor-pointer mx-auto"
                  >
                    Play Game <Play className="w-4 h-4 fill-white stroke-none" />
                  </button>
                </div>
              ) : (
                // Game Over Screen
                <div className="space-y-6 max-w-md">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-4xl mx-auto border border-primary/20">
                    🥀
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-3xl font-serif font-black text-primary">Game Over!</h4>
                    <p className="text-sm text-cream/80">
                      Your score: <span className="font-bold text-gold text-lg">{score}</span>
                    </p>
                    {score >= highScore && score > 0 && (
                      <p className="text-xs text-green font-bold flex items-center gap-1 justify-center">
                        🏆 NEW PERSONAL BEST!
                      </p>
                    )}
                  </div>
                  <button
                    onClick={startGame}
                    className="px-6 py-3 rounded-full bg-cream text-charcoal font-bold text-sm tracking-wider uppercase flex items-center gap-2 hover:bg-white transition-all duration-300 shadow-lg cursor-pointer mx-auto"
                  >
                    Play Again <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="text-[10px] text-charcoal/40 mt-3 italic text-center">
        This is a lightweight optional experience. Scroll down or click navigation to complete order submission.
      </p>
    </div>
  );
};
