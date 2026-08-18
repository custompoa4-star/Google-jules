import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Trophy, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface FallingItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
  type: 'nice' | 'vadagam' | 'wheel';
  points: number;
}

interface ClickPop {
  id: number;
  x: number;
  y: number;
  text: string;
  opacity: number;
}

export const AppalamGame: React.FC = () => {
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'ended'>('idle');
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [clickPops, setClickPops] = useState<ClickPop[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const itemsRef = useRef<FallingItem[]>([]);
  const nextItemIdRef = useRef<number>(1);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Load High Score on Mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('housewives_appalam_game_high_score');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Web Audio API crunch sound synthesizer
  const playCrunchSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Generate a short crunchy pop noise
      const bufferSize = ctx.sampleRate * 0.08; // 80ms
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 3;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
    } catch {
      // Audio fallback silent
    }
  }, [soundEnabled]);

  // Spawn new Appalam item
  const spawnItem = useCallback((canvasWidth: number): FallingItem => {
    const types: ('nice' | 'vadagam' | 'wheel')[] = ['nice', 'vadagam', 'wheel'];
    const chosenType = types[Math.floor(Math.random() * types.length)];
    const radius = Math.floor(Math.random() * 8) + 24; // 24 - 32px
    const speed = Math.random() * 1.8 + 1.2; // 1.2 - 3.0 px/frame

    let points = 10;
    if (chosenType === 'vadagam') points = 15;
    if (chosenType === 'wheel') points = 20;

    return {
      id: nextItemIdRef.current++,
      x: Math.random() * (canvasWidth - radius * 2) + radius,
      y: -radius - 10,
      radius,
      speed,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.04,
      type: chosenType,
      points
    };
  }, []);

  // Timer Countdown Effect
  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setGameState('ended');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  // Update High Score on Game End
  useEffect(() => {
    if (gameState === 'ended') {
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('housewives_appalam_game_high_score', score.toString());
      }
    }
  }, [gameState, score, highScore]);

  // Draw Appalam item on Canvas
  const drawItem = (ctx: CanvasRenderingContext2D, item: FallingItem) => {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);

    if (item.type === 'nice') {
      // Nice Appalam - Golden Round Wafer
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, item.radius * 0.2, 0, 0, item.radius);
      grad.addColorStop(0, '#F9D788');
      grad.addColorStop(0.7, '#E9B755');
      grad.addColorStop(1, '#B67B1B');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = '#FFF3D4';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Blister dots
      ctx.fillStyle = '#96610E';
      ctx.beginPath();
      ctx.arc(-item.radius * 0.3, -item.radius * 0.2, 3, 0, Math.PI * 2);
      ctx.arc(item.radius * 0.4, item.radius * 0.2, 2.5, 0, Math.PI * 2);
      ctx.arc(0, item.radius * 0.4, 2, 0, Math.PI * 2);
      ctx.fill();

    } else if (item.type === 'vadagam') {
      // Onion Vadagam - Dark Golden/Brown Irregular Sphere
      ctx.beginPath();
      ctx.arc(0, 0, item.radius * 0.85, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, item.radius * 0.1, 0, 0, item.radius * 0.85);
      grad.addColorStop(0, '#C28947');
      grad.addColorStop(0.6, '#9C5D24');
      grad.addColorStop(1, '#542506');
      ctx.fillStyle = grad;
      ctx.fill();

      // Flakes
      ctx.fillStyle = '#2E1108';
      ctx.fillRect(-6, -4, 5, 3);
      ctx.fillRect(2, 3, 6, 3);

    } else {
      // Wheel Appalam - Spoked Orange Wheel
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#ED8F34';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, item.radius * 0.35, 0, Math.PI * 2);
      ctx.strokeStyle = '#ED8F34';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Spokes
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * item.radius * 0.35, Math.sin(angle) * item.radius * 0.35);
        ctx.lineTo(Math.cos(angle) * item.radius, Math.sin(angle) * item.radius);
        ctx.strokeStyle = '#F9C65F';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    const render = () => {
      if (!running) return;

      // Match canvas resolution to element bounding box
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (gameState === 'playing') {
        // Maintain 5 active falling items
        while (itemsRef.current.length < 5) {
          itemsRef.current.push(spawnItem(canvas.width));
        }

        // Update & Draw Items
        itemsRef.current.forEach(item => {
          item.y += item.speed;
          item.rotation += item.rotationSpeed;

          // Respawn if falls off screen bottom
          if (item.y - item.radius > canvas.height) {
            item.y = -item.radius - 10;
            item.x = Math.random() * (canvas.width - item.radius * 2) + item.radius;
          }

          drawItem(ctx, item);
        });
      }

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      running = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [gameState, spawnItem]);

  // Handle Touch/Click on Canvas to Catch Appalams
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    if (gameState !== 'playing') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;

    let caughtIndex = -1;
    for (let i = itemsRef.current.length - 1; i >= 0; i--) {
      const item = itemsRef.current[i];
      const dist = Math.hypot(clickX - item.x, clickY - item.y);
      if (dist <= item.radius + 12) { // 12px touch padding for comfortable tapping
        caughtIndex = i;
        break;
      }
    }

    if (caughtIndex !== -1) {
      const caughtItem = itemsRef.current[caughtIndex];
      setScore(prev => prev + caughtItem.points);
      playCrunchSound();

      // Floating Score pop effect
      const popId = Date.now() + Math.random();
      setClickPops(prev => [
        ...prev,
        { id: popId, x: clickX, y: clickY, text: `+${caughtItem.points}`, opacity: 1 }
      ]);

      setTimeout(() => {
        setClickPops(prev => prev.filter(p => p.id !== popId));
      }, 700);

      // Respawn caught item
      itemsRef.current[caughtIndex] = spawnItem(canvas.width);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    handleCanvasInteraction(e.clientX, e.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      handleCanvasInteraction(touch.clientX, touch.clientY);
    }
  };

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    itemsRef.current = [];
    setGameState('playing');
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-charcoal/10 relative overflow-hidden">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-charcoal/10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-gold-dark font-bold text-xs uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Interactive Mini-Game
            </div>
            <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
              Catch the Appalam! 🍳
            </h3>
            <p className="text-xs sm:text-sm text-charcoal/60 font-light mt-1">
              Tap or click falling Appalams & Vadagams before time runs out!
            </p>
          </div>

          {/* Game Controls & Sound Toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2.5 rounded-full bg-cream hover:bg-cream-dark text-charcoal transition-colors duration-200"
              title={soundEnabled ? "Mute Game Sound" : "Enable Game Sound"}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5 text-primary" /> : <VolumeX className="w-5 h-5 text-charcoal/40" />}
            </button>

            <div className="flex items-center gap-2 bg-cream px-4 py-2 rounded-full border border-charcoal/5">
              <Trophy className="w-4 h-4 text-gold" />
              <span className="text-xs font-bold text-charcoal">High: {highScore}</span>
            </div>
          </div>
        </div>

        {/* Score & Timer Dashboard */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-cream/50 rounded-2xl p-4 text-center border border-charcoal/5">
            <span className="text-xs uppercase tracking-wider text-charcoal/50 font-bold block">Score</span>
            <span className="text-3xl font-serif font-black text-primary">{score}</span>
          </div>
          <div className="bg-cream/50 rounded-2xl p-4 text-center border border-charcoal/5">
            <span className="text-xs uppercase tracking-wider text-charcoal/50 font-bold block">Time Left</span>
            <span className={`text-3xl font-serif font-black ${timeLeft <= 5 ? 'text-primary animate-pulse' : 'text-charcoal'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>

        {/* Game Canvas Box */}
        <div className="relative w-full h-72 sm:h-80 bg-gradient-to-b from-[#FAF7F2] to-[#EFECE6] rounded-2xl border-2 border-dashed border-charcoal/15 overflow-hidden flex items-center justify-center">
          {/* Active Interactive Canvas */}
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            className="absolute inset-0 w-full h-full cursor-pointer touch-none z-10"
          />

          {/* Floating Score Popups */}
          {clickPops.map(pop => (
            <div
              key={pop.id}
              style={{ top: pop.y - 20, left: pop.x - 10 }}
              className="absolute z-20 pointer-events-none font-serif font-black text-lg text-primary animate-bounce"
            >
              {pop.text}
            </div>
          ))}

          {/* Game Over Overlay */}
          {gameState === 'idle' && (
            <div className="relative z-20 text-center p-6 space-y-4">
              <span className="text-5xl block">🍳</span>
              <h4 className="font-serif font-bold text-xl text-charcoal">Ready to Test Your Crunch Speed?</h4>
              <button
                onClick={startGame}
                className="px-8 py-3.5 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-primary-dark transition-all duration-300 flex items-center gap-2 mx-auto cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Start Game
              </button>
            </div>
          )}

          {gameState === 'ended' && (
            <div className="relative z-20 text-center p-6 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-charcoal/10 max-w-sm mx-auto space-y-4">
              <span className="text-4xl block">🎉</span>
              <h4 className="font-serif font-black text-2xl text-charcoal">Time's Up!</h4>
              <p className="text-sm text-charcoal/70">
                You scored <strong className="text-primary font-bold">{score} points</strong>!
              </p>
              {score > 0 && score >= highScore && (
                <div className="p-2 rounded-xl bg-gold/15 text-gold-dark font-bold text-xs">
                  🏆 New High Score Recorded!
                </div>
              )}
              <button
                onClick={startGame}
                className="w-full py-3 rounded-full bg-charcoal text-cream font-bold text-xs uppercase tracking-wider hover:bg-primary hover:text-white transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
