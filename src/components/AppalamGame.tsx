import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Trophy, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface AppalamItem {
  id: number;
  x: number;
  y: number;
  speed: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  points: number;
  caught: boolean;
}

export const AppalamGame: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [gameEnded, setGameEnded] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const itemsRef = useRef<AppalamItem[]>([]);
  const lastSpawnRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);

  // Load high score from localStorage
  useEffect(() => {
    const savedHighScore = localStorage.getItem('appalam_game_highscore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Web Audio API sound synthesis for crunchy feedback
  const playCrunchSound = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Noise buffer for crunchy pop sound
      const bufferSize = ctx.sampleRate * 0.08;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1200;
      filter.Q.value = 3;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
    } catch {
      // Ignore audio context autoplay restriction errors
    }
  };

  const endGame = useCallback(() => {
    setIsPlaying(false);
    setGameEnded(true);
    if (scoreRef.current > highScore) {
      setHighScore(scoreRef.current);
      localStorage.setItem('appalam_game_highscore', scoreRef.current.toString());
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
  }, [highScore]);

  // Timer countdown
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (isPlaying && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isPlaying && timeLeft === 0) {
      endGame();
    }
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft, endGame]);

  const startGame = () => {
    setIsPlaying(true);
    setGameEnded(false);
    setScore(0);
    scoreRef.current = 0;
    setTimeLeft(30);
    itemsRef.current = [];
    lastSpawnRef.current = Date.now();
  };

  // Canvas render & animation loop
  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle canvas resizing
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resizeCanvas();

    const spawnAppalam = () => {
      const width = canvas.width || 300;
      const size = Math.random() * 20 + 35; // Size between 35 and 55
      itemsRef.current.push({
        id: Math.random(),
        x: Math.random() * (width - size * 2) + size,
        y: -size,
        speed: Math.random() * 2 + 2,
        size,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.05,
        points: Math.round(55 - size) + 10, // Smaller appalams give higher points
        caught: false
      });
    };

    let lastTime = Date.now();

    const updateAndDraw = () => {
      const now = Date.now();
      const dt = now - lastTime;
      lastTime = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Spawn check every ~400-600ms
      if (now - lastSpawnRef.current > 450) {
        spawnAppalam();
        lastSpawnRef.current = now;
      }

      // Update and draw each Appalam
      itemsRef.current.forEach((item) => {
        if (!item.caught) {
          item.y += item.speed * (dt / 16);
          item.rotation += item.rotSpeed;

          // Draw Appalam on Canvas
          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(item.rotation);

          // Golden Appalam Disc
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, item.size / 2);
          grad.addColorStop(0, '#F9D788');
          grad.addColorStop(0.5, '#E9B755');
          grad.addColorStop(1, '#B67B1B');

          ctx.beginPath();
          ctx.arc(0, 0, item.size / 2, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.shadowColor = 'rgba(0,0,0,0.2)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 4;
          ctx.fill();

          // Blisters/Dots
          ctx.fillStyle = 'rgba(255, 243, 212, 0.7)';
          ctx.beginPath();
          ctx.arc(-item.size * 0.2, -item.size * 0.2, item.size * 0.15, 0, Math.PI * 2);
          ctx.arc(item.size * 0.25, item.size * 0.1, item.size * 0.12, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(120, 75, 10, 0.4)';
          ctx.beginPath();
          ctx.arc(0, item.size * 0.2, item.size * 0.08, 0, Math.PI * 2);
          ctx.arc(-item.size * 0.25, item.size * 0.15, item.size * 0.06, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      });

      // Filter out off-screen items
      itemsRef.current = itemsRef.current.filter(item => item.y < canvas.height + item.size && !item.caught);

      animFrameRef.current = requestAnimationFrame(updateAndDraw);
    };

    animFrameRef.current = requestAnimationFrame(updateAndDraw);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isPlaying]);

  // Handle User Canvas Tap / Click
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    if (!isPlaying || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const touchX = clientX - rect.left;
    const touchY = clientY - rect.top;

    // Check hit collision with falling Appalams
    itemsRef.current.forEach((item) => {
      if (item.caught) return;
      const dx = touchX - item.x;
      const dy = touchY - item.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= item.size) {
        item.caught = true;
        scoreRef.current += item.points;
        setScore(scoreRef.current);
        playCrunchSound();
      }
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    handleCanvasInteraction(e.clientX, e.clientY);
  };

  return (
    <section className="py-16 px-4 max-w-5xl mx-auto my-8">
      <div className="bg-white rounded-[32px] p-6 sm:p-10 shadow-2xl border border-charcoal/5 relative overflow-hidden text-charcoal">
        {/* Header Title */}
        <div className="text-center max-w-xl mx-auto mb-6">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gold/15 text-gold-dark font-bold text-xs uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Mini-Game
          </span>
          <h3 className="text-3xl sm:text-4xl font-serif font-black text-charcoal">
            Catch the Appalam! 🍳
          </h3>
          <p className="text-sm text-charcoal/70 mt-1 font-light">
            Tap or click the crispy falling Appalams before time runs out!
          </p>
        </div>

        {/* Game Stats Bar */}
        <div className="flex items-center justify-between max-w-md mx-auto bg-cream/60 rounded-2xl px-6 py-3 mb-6 border border-charcoal/5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-gold" />
            <span className="text-xs uppercase font-bold text-charcoal/60">High Score:</span>
            <span className="font-bold text-sm font-mono text-charcoal">{highScore}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-bold text-charcoal/60">Score:</span>
            <span className="font-bold text-lg font-mono text-primary">{score}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-bold text-charcoal/60">Time:</span>
            <span className={`font-bold text-sm font-mono ${timeLeft <= 5 ? 'text-primary animate-ping' : 'text-charcoal'}`}>
              {timeLeft}s
            </span>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1.5 rounded-lg hover:bg-cream transition-colors text-charcoal/70"
            title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Canvas Game Stage Area */}
        <div className="relative h-[320px] sm:h-[380px] bg-gradient-to-b from-cream/40 to-cream/80 rounded-2xl border border-charcoal/10 overflow-hidden touch-none select-none flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            className="absolute inset-0 w-full h-full cursor-pointer z-10"
          />

          {/* Start Screen Overlay */}
          {!isPlaying && !gameEnded && (
            <div className="relative z-20 text-center p-6 bg-white/90 backdrop-blur-md rounded-3xl border border-charcoal/10 shadow-xl max-w-sm mx-auto">
              <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center text-3xl mx-auto mb-4 animate-bounce">
                🫓
              </div>
              <h4 className="font-serif font-black text-xl text-charcoal mb-2">Ready to test your speed?</h4>
              <p className="text-xs text-charcoal/70 mb-6 font-light">
                Tap as many falling golden Appalams as you can in 30 seconds!
              </p>
              <button
                onClick={startGame}
                className="w-full py-3.5 px-6 rounded-2xl bg-primary text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all duration-200 active:scale-95"
              >
                <Play className="w-4 h-4 fill-white" /> Start Game
              </button>
            </div>
          )}

          {/* Game Over Screen Overlay */}
          {gameEnded && (
            <div className="relative z-20 text-center p-6 bg-white/95 backdrop-blur-md rounded-3xl border border-charcoal/10 shadow-xl max-w-sm mx-auto">
              <span className="text-4xl block mb-2">🎉</span>
              <h4 className="font-serif font-black text-2xl text-charcoal mb-1">Time's Up!</h4>
              <p className="text-xs text-charcoal/60 mb-4">You scored</p>
              <div className="text-4xl font-black font-mono text-primary mb-2">{score} pts</div>
              {score >= highScore && score > 0 && (
                <div className="inline-block px-3 py-1 rounded-full bg-gold/20 text-gold-dark font-bold text-[10px] uppercase tracking-wider mb-4">
                  🏆 New Personal Record!
                </div>
              )}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={startGame}
                  className="flex-1 py-3 px-4 rounded-xl bg-charcoal text-cream font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-primary transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Play Again
                </button>
                <a
                  href="#order"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="flex-1 py-3 px-4 rounded-xl bg-primary text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 shadow hover:bg-primary-dark transition-colors"
                >
                  Order Appalam
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
