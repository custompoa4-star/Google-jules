import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Trophy, Heart } from 'lucide-react';

interface FallingItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
  isSpecial: boolean;
}

interface FloatingScore {
  id: number;
  x: number;
  y: number;
  text: string;
  opacity: number;
}

export const AppalamGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Sound synthesis using Web Audio API
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playCatchSound = useCallback((isSpecial = false) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isSpecial ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isSpecial ? 587.33 : 440, ctx.currentTime); // D5 or A4
      osc.frequency.exponentialRampToValueAtTime(isSpecial ? 880 : 660, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // Audio Context disabled or restricted on browser
    }
  }, [soundEnabled]);

  const playMissSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.2);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {
      // Audio context error
    }
  }, [soundEnabled]);

  // Load High Score on mount
  useEffect(() => {
    const savedScore = localStorage.getItem('housewives_appalam_high_score');
    if (savedScore) {
      setHighScore(parseInt(savedScore, 10));
    }
  }, []);

  // Update High Score if needed
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('housewives_appalam_high_score', score.toString());
    }
  }, [score, highScore]);

  // Game loop references
  const itemsRef = useRef<FallingItem[]>([]);
  const floatingScoresRef = useRef<FloatingScore[]>([]);
  const nextItemIdRef = useRef(0);
  const nextScoreIdRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);

  // Start game
  const startGame = () => {
    setScore(0);
    setLives(3);
    itemsRef.current = [];
    floatingScoresRef.current = [];
    setGameState('playing');
  };

  // Main Canvas render loop
  useEffect(() => {
    if (gameState !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const render = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // Handle canvas resize dynamically
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Spawn new Appalams
      spawnTimerRef.current += dt;
      if (spawnTimerRef.current > 0.85) {
        spawnTimerRef.current = 0;
        const radius = Math.floor(Math.random() * 12) + 24; // 24 to 36px
        const isSpecial = Math.random() < 0.25; // 25% golden wheel appalam
        itemsRef.current.push({
          id: nextItemIdRef.current++,
          x: Math.random() * (width - radius * 2) + radius,
          y: -radius,
          radius,
          speed: Math.random() * 80 + 120, // 120 to 200 px/sec
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 2,
          isSpecial
        });
      }

      // Update & draw falling items
      const remainingItems: FallingItem[] = [];
      for (const item of itemsRef.current) {
        item.y += item.speed * dt;
        item.rotation += item.rotationSpeed * dt;

        // Check if missed (fell past bottom)
        if (item.y - item.radius > height) {
          playMissSound();
          setLives(prev => {
            const next = prev - 1;
            if (next <= 0) {
              setGameState('gameover');
            }
            return next;
          });
        } else {
          remainingItems.push(item);

          // Draw Appalam on Canvas
          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(item.rotation);

          // Shadow
          ctx.beginPath();
          ctx.arc(2, item.radius * 0.2, item.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
          ctx.fill();

          // Outer Body
          ctx.beginPath();
          ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(-item.radius * 0.3, -item.radius * 0.3, 2, 0, 0, item.radius);
          if (item.isSpecial) {
            // Golden Wheel Appalam
            grad.addColorStop(0, '#FFE082');
            grad.addColorStop(0.5, '#FFB300');
            grad.addColorStop(1, '#E65100');
          } else {
            // Nice Appalam
            grad.addColorStop(0, '#FFF3D4');
            grad.addColorStop(0.5, '#E0AC43');
            grad.addColorStop(1, '#B67B1B');
          }
          ctx.fillStyle = grad;
          ctx.fill();

          // Border edge
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = item.isSpecial ? '#FF6D00' : '#8D5B0F';
          ctx.stroke();

          // Blister spots on Appalam
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.beginPath();
          ctx.arc(-item.radius * 0.3, -item.radius * 0.3, item.radius * 0.25, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(120, 70, 10, 0.3)';
          ctx.beginPath();
          ctx.arc(item.radius * 0.3, item.radius * 0.2, item.radius * 0.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }
      itemsRef.current = remainingItems;

      // Draw Floating "+10" / "+25" scores
      const remainingScores: FloatingScore[] = [];
      for (const fs of floatingScoresRef.current) {
        fs.y -= 30 * dt;
        fs.opacity -= 1.2 * dt;

        if (fs.opacity > 0) {
          ctx.save();
          ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = `rgba(224, 90, 54, ${Math.max(0, fs.opacity)})`;
          ctx.textAlign = 'center';
          ctx.fillText(fs.text, fs.x, fs.y);
          ctx.restore();
          remainingScores.push(fs);
        }
      }
      floatingScoresRef.current = remainingScores;

      if (gameState === 'playing') {
        animFrameRef.current = requestAnimationFrame(render);
      }
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [gameState, playMissSound]);

  // Click/Tap handling to catch Appalam
  const handleCanvasPointer = (clientX: number, clientY: number) => {
    if (gameState !== 'playing' || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Check hit collision with falling items
    let caughtIndex = -1;
    for (let i = itemsRef.current.length - 1; i >= 0; i--) {
      const item = itemsRef.current[i];
      const dist = Math.hypot(item.x - x, item.y - y);
      if (dist <= item.radius + 15) { // Generous 15px touch padding for mobile responsiveness
        caughtIndex = i;
        break;
      }
    }

    if (caughtIndex !== -1) {
      const item = itemsRef.current[caughtIndex];
      const points = item.isSpecial ? 25 : 10;
      playCatchSound(item.isSpecial);

      setScore(prev => prev + points);

      // Add floating score animation
      floatingScoresRef.current.push({
        id: nextScoreIdRef.current++,
        x: item.x,
        y: item.y,
        text: `+${points}`,
        opacity: 1.0
      });

      // Remove caught item
      itemsRef.current.splice(caughtIndex, 1);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto my-16 px-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-charcoal/5 relative overflow-hidden">
        {/* Game Title Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b border-charcoal/10">
          <div>
            <span className="text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-3 py-1 rounded-full inline-block mb-1">
              Optional Mini Game
            </span>
            <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
              Catch the Appalam!
            </h3>
            <p className="text-xs text-charcoal/60 font-light mt-0.5">
              Tap or click the falling golden Appalams to build your score!
            </p>
          </div>

          {/* Game Stats & Controls Header */}
          <div className="flex items-center gap-4">
            {/* Lives Display */}
            <div className="flex items-center gap-1 bg-cream px-3 py-1.5 rounded-full border border-charcoal/10">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 transition-colors ${
                    i < lives ? 'fill-primary text-primary' : 'text-charcoal/20'
                  }`}
                />
              ))}
            </div>

            {/* Score Display */}
            <div className="text-right">
              <div className="text-xs text-charcoal/50 font-bold uppercase tracking-wider">Score</div>
              <div className="text-xl font-mono font-black text-primary">{score}</div>
            </div>

            {/* High Score */}
            <div className="flex items-center gap-1.5 bg-gold/15 text-gold-dark px-3 py-1.5 rounded-full font-bold text-xs">
              <Trophy className="w-3.5 h-3.5 fill-gold text-gold" />
              <span>{highScore}</span>
            </div>

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-full bg-cream hover:bg-cream-dark transition-colors duration-200 text-charcoal/70"
              title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
              aria-label="Toggle game audio"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Canvas & Overlay Wrapper */}
        <div
          ref={containerRef}
          className="relative w-full h-[320px] sm:h-[380px] bg-gradient-to-b from-cream/40 to-cream/80 rounded-2xl border-2 border-dashed border-charcoal/15 overflow-hidden select-none touch-none"
        >
          {/* Canvas */}
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => handleCanvasPointer(e.clientX, e.clientY)}
            className="w-full h-full cursor-pointer block"
          />

          {/* Start Screen Overlay */}
          {gameState === 'idle' && (
            <div className="absolute inset-0 bg-charcoal/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-cream z-20">
              <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 text-3xl flex items-center justify-center mb-4 animate-bounce">
                🍳
              </div>
              <h4 className="text-2xl font-serif font-bold mb-2">Ready to Catch?</h4>
              <p className="text-xs text-cream/70 max-w-xs mb-6">
                Tap falling Appalams before they hit the ground. Golden ones give +25 points!
              </p>
              <button
                onClick={startGame}
                className="px-6 py-3 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-primary-dark transition-all duration-200 flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Start Playing
              </button>
            </div>
          )}

          {/* Game Over Screen Overlay */}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 bg-charcoal/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-cream z-20">
              <h4 className="text-3xl font-serif font-black text-primary mb-1">Game Over!</h4>
              <p className="text-sm text-cream/80 mb-4">You scored <span className="font-mono font-bold text-gold text-lg">{score}</span> points!</p>

              {score >= highScore && score > 0 && (
                <div className="mb-6 px-4 py-1.5 rounded-full bg-gold/20 border border-gold/40 text-gold text-xs font-bold flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> New High Score!
                </div>
              )}

              <button
                onClick={startGame}
                className="px-6 py-3 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-primary-dark transition-all duration-200 flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
