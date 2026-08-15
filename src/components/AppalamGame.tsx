import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, RotateCcw, Trophy, Sparkles } from 'lucide-react';

interface AppalamItem {
  id: number;
  x: number;
  y: number;
  speed: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  type: 'nice' | 'onion' | 'wheel';
}

export const AppalamGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);

  const itemsRef = useRef<AppalamItem[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const lastSpawnTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);

  // Load High Score from localStorage on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('appalam_game_highscore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Web Audio API sound synthesizer for catchy interaction
  const playCatchSound = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch {
      // Audio context ignored if user hasn't interacted or audio unsupported
    }
  }, []);

  // Draw an Appalam item on canvas
  const drawItem = (ctx: CanvasRenderingContext2D, item: AppalamItem) => {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);

    const radius = item.size / 2;

    if (item.type === 'nice') {
      // Nice Appalam (Golden circle with spots)
      const grad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
      grad.addColorStop(0, '#F9D788');
      grad.addColorStop(0.6, '#E9B755');
      grad.addColorStop(1, '#B67B1B');

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fill();

      // Blister spots
      ctx.fillStyle = 'rgba(150, 97, 14, 0.6)';
      ctx.beginPath();
      ctx.arc(-radius * 0.3, -radius * 0.2, radius * 0.2, 0, Math.PI * 2);
      ctx.arc(radius * 0.3, radius * 0.3, radius * 0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'onion') {
      // Onion Vadagam (Brown textured fritter)
      const grad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
      grad.addColorStop(0, '#D99E5C');
      grad.addColorStop(0.5, '#A86A32');
      grad.addColorStop(1, '#542506');

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fill();

      // Onion flakes
      ctx.fillStyle = '#2E1108';
      ctx.fillRect(-radius * 0.4, -radius * 0.2, radius * 0.5, radius * 0.25);
      ctx.fillRect(radius * 0.1, radius * 0.2, radius * 0.4, radius * 0.2);
    } else {
      // Wheel Appalam (Spoked wheel)
      ctx.strokeStyle = '#ED8F34';
      ctx.lineWidth = radius * 0.25;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;

      // Outer rim
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
      ctx.stroke();

      // Hub
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#ED8F34';
      ctx.fill();

      // Spokes
      ctx.lineWidth = radius * 0.15;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * radius * 0.8, Math.sin(angle) * radius * 0.8);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // Main game loop
  useEffect(() => {
    if (!isPlaying) return;
    isPlayingRef.current = true;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let nextId = 1;

    const gameLoop = (timestamp: number) => {
      if (!isPlayingRef.current) return;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Spawn new Appalam every 500-800ms
      if (timestamp - lastSpawnTimeRef.current > 600) {
        lastSpawnTimeRef.current = timestamp;
        const types: ('nice' | 'onion' | 'wheel')[] = ['nice', 'onion', 'wheel'];
        const randomType = types[Math.floor(Math.random() * types.length)];
        const size = Math.floor(Math.random() * 20) + 48; // 48px to 68px

        itemsRef.current.push({
          id: nextId++,
          x: Math.random() * (canvas.width - size * 2) + size,
          y: -size,
          speed: Math.random() * 2.5 + 2.5,
          size,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.05,
          type: randomType,
        });
      }

      // Update & draw items
      itemsRef.current.forEach((item) => {
        item.y += item.speed;
        item.rotation += item.rotSpeed;
        drawItem(ctx, item);
      });

      // Filter out items that reached bottom
      itemsRef.current = itemsRef.current.filter((item) => item.y < canvas.height + item.size);

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      isPlayingRef.current = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  // Countdown timer
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying]);

  // Update High score on game end
  useEffect(() => {
    if (!isPlaying && score > 0) {
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('appalam_game_highscore', score.toString());
      }
    }
  }, [isPlaying, score, highScore]);

  // Start / Restart Game
  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    itemsRef.current = [];
    setIsPlaying(true);
  };

  // Canvas click/touch interaction handler
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    if (!isPlaying || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    const clickX = (clientX - rect.left) * scaleX;
    const clickY = (clientY - rect.top) * scaleY;

    // Check hit collision with any Appalam item
    let hitFound = false;
    itemsRef.current = itemsRef.current.filter((item) => {
      if (hitFound) return true;

      const dx = clickX - item.x;
      const dy = clickY - item.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Generous hit box (1.2x radius)
      if (distance < (item.size / 2) * 1.3) {
        hitFound = true;
        setScore((s) => s + 10);
        playCatchSound();
        return false; // remove item
      }
      return true;
    });
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-charcoal/5 relative overflow-hidden text-center">
        {/* Decorative badge */}
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gold/15 text-gold-dark font-bold text-xs uppercase tracking-wider mb-4">
          <Sparkles className="w-3.5 h-3.5 text-gold" /> Mini Game Break
        </div>

        <h3 className="text-3xl font-serif font-black text-charcoal mb-2">
          Catch the Appalam!
        </h3>
        <p className="text-sm text-charcoal/70 max-w-md mx-auto mb-6 font-light">
          Tap or click the falling crunchy Appalams & Vadagams before time runs out!
        </p>

        {/* Score & Timer Dashboard */}
        <div className="flex items-center justify-center gap-6 mb-6">
          <div className="bg-cream px-5 py-2.5 rounded-2xl border border-charcoal/5 flex items-center gap-2">
            <span className="text-xs uppercase font-bold text-charcoal/50">Score</span>
            <span className="text-2xl font-serif font-black text-primary">{score}</span>
          </div>

          <div className="bg-cream px-5 py-2.5 rounded-2xl border border-charcoal/5 flex items-center gap-2">
            <span className="text-xs uppercase font-bold text-charcoal/50">Time</span>
            <span className={`text-2xl font-serif font-black ${timeLeft <= 5 ? 'text-primary animate-pulse' : 'text-charcoal'}`}>
              {timeLeft}s
            </span>
          </div>

          <div className="bg-cream px-5 py-2.5 rounded-2xl border border-charcoal/5 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-gold shrink-0" />
            <span className="text-xs uppercase font-bold text-charcoal/50">Best</span>
            <span className="text-2xl font-serif font-black text-gold">{highScore}</span>
          </div>
        </div>

        {/* Game Canvas Container */}
        <div className="relative w-full max-w-lg h-72 mx-auto bg-cream-dark/50 rounded-2xl border-2 border-dashed border-charcoal/15 overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={480}
            height={288}
            className="w-full h-full cursor-pointer touch-none"
            onClick={(e) => handleCanvasInteraction(e.clientX, e.clientY)}
            onTouchStart={(e) => {
              if (e.touches[0]) {
                handleCanvasInteraction(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
          />

          {/* Overlay when game is not active */}
          {!isPlaying && (
            <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-white">
              {timeLeft === 0 ? (
                <div className="space-y-3">
                  <p className="text-2xl font-serif font-bold text-gold">Great Crunching!</p>
                  <p className="text-sm text-cream/80">You scored <span className="font-bold text-white">{score}</span> points!</p>
                  <button
                    onClick={startGame}
                    className="px-6 py-3 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 mx-auto shadow-lg hover:bg-primary-dark transition-all active:scale-95 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Play Again
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-lg font-serif font-bold">Ready to catch some Appalams?</p>
                  <button
                    onClick={startGame}
                    className="px-8 py-3.5 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 mx-auto shadow-xl hover:bg-primary-dark transition-all active:scale-95 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white" /> Start Game
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
