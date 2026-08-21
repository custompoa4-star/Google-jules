import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Trophy, Sparkles } from 'lucide-react';

interface FallingItem {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  type: 'appalam' | 'vadagam' | 'wheel';
  rotation: number;
  rotationSpeed: number;
}

export const AppalamGame: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [combo, setCombo] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const itemsRef = useRef<FallingItem[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const nextItemIdRef = useRef(1);
  const lastSpawnTimeRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Load persistent high score from localStorage safely
  useEffect(() => {
    try {
      const savedHighScore = localStorage.getItem('appalam_game_high_score');
      if (savedHighScore) {
        setHighScore(parseInt(savedHighScore, 10) || 0);
      }
    } catch {
      // Storage access disabled or restricted context
    }
  }, []);

  // Web Audio API Crunch Sound Synthesizer
  const playCrunchSound = () => {
    if (!soundEnabled) return;

    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          audioCtxRef.current = new AudioContextClass();
        }
      }

      const ctx = audioCtxRef.current;
      if (!ctx) return;

      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Create a short noise buffer for crisp Appalam crunch sound
      const bufferSize = ctx.sampleRate * 0.08; // 80ms
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      // Highpass filter for crisp snap frequency
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 3500;
      filter.Q.value = 3;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
    } catch {
      // Audio context fallback ignored gracefully
    }
  };

  // Start game handler
  const handleStartGame = () => {
    setIsPlaying(true);
    setScore(0);
    setCombo(0);
    itemsRef.current = [];
    lastSpawnTimeRef.current = performance.now();
  };

  // Pause game handler
  const handlePauseGame = () => {
    setIsPlaying(false);
  };

  // Reset high score handler
  const handleResetGame = () => {
    setScore(0);
    setCombo(0);
    itemsRef.current = [];
  };

  // Canvas Game Loop
  useEffect(() => {
    if (!isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    const gameLoop = (timestamp: number) => {
      if (!running) return;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Spawn falling item every 600ms - 900ms
      if (timestamp - lastSpawnTimeRef.current > 700) {
        lastSpawnTimeRef.current = timestamp;

        const types: Array<'appalam' | 'vadagam' | 'wheel'> = ['appalam', 'appalam', 'vadagam', 'wheel'];
        const randomType = types[Math.floor(Math.random() * types.length)];
        const itemSize = randomType === 'vadagam' ? 38 : randomType === 'wheel' ? 44 : 48;
        const padding = itemSize + 10;
        const randomX = padding + Math.random() * (canvas.width - padding * 2);

        itemsRef.current.push({
          id: nextItemIdRef.current++,
          x: randomX,
          y: -itemSize,
          size: itemSize,
          speed: 2 + Math.random() * 2.5,
          type: randomType,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.05
        });
      }

      // Update and draw items
      itemsRef.current = itemsRef.current.filter((item) => {
        item.y += item.speed;
        item.rotation += item.rotationSpeed;

        // If item falls past bottom, remove it
        if (item.y - item.size > canvas.height) {
          return false;
        }

        // Draw item on canvas
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rotation);

        // Shadow
        ctx.beginPath();
        ctx.arc(2, 4, item.size / 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 32, 31, 0.15)';
        ctx.fill();

        if (item.type === 'appalam') {
          // Nice Appalam - Golden Round Wafer
          ctx.beginPath();
          ctx.arc(0, 0, item.size / 2, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(-item.size / 6, -item.size / 6, 2, 0, 0, item.size / 2);
          grad.addColorStop(0, '#F9D788');
          grad.addColorStop(0.6, '#E9B755');
          grad.addColorStop(1, '#B67B1B');
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.strokeStyle = '#FFF3D4';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Blisters
          ctx.beginPath();
          ctx.arc(-item.size / 4, -item.size / 5, item.size / 7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 243, 212, 0.8)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(item.size / 5, item.size / 4, item.size / 8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(150, 97, 14, 0.6)';
          ctx.fill();
        } else if (item.type === 'vadagam') {
          // Onion Vadagam - Textured Brown Ball
          ctx.beginPath();
          ctx.arc(0, 0, item.size / 2, 0, Math.PI * 2);
          const grad = ctx.createRadialGradient(-item.size / 6, -item.size / 6, 2, 0, 0, item.size / 2);
          grad.addColorStop(0, '#D99E5C');
          grad.addColorStop(0.5, '#A86A32');
          grad.addColorStop(1, '#542506');
          ctx.fillStyle = grad;
          ctx.fill();

          // Onion specks
          ctx.fillStyle = '#2E1108';
          ctx.fillRect(-item.size / 4, -item.size / 6, item.size / 3, item.size / 6);
          ctx.fillRect(item.size / 8, item.size / 8, item.size / 4, item.size / 6);
        } else {
          // Wheel Appalam - Spoked Orange Wheel
          ctx.beginPath();
          ctx.arc(0, 0, item.size / 2, 0, Math.PI * 2);
          ctx.strokeStyle = '#ED8F34';
          ctx.lineWidth = item.size / 5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, item.size / 5, 0, Math.PI * 2);
          ctx.fillStyle = '#F9C65F';
          ctx.fill();

          // Spokes
          for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo((Math.cos(angle) * item.size) / 2, (Math.sin(angle) * item.size) / 2);
            ctx.strokeStyle = '#ED8F34';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        }

        ctx.restore();
        return true;
      });

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      running = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying]);

  // Pointer Down / Click / Touch Catch Detection
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const touchX = (e.clientX - rect.left) * (canvas.width / rect.width);
    const touchY = (e.clientY - rect.top) * (canvas.height / rect.height);

    let caught = false;

    itemsRef.current = itemsRef.current.filter((item) => {
      if (caught) return true;

      // Distance check with extra touch-forgiveness radius (+15px for comfortable touch screen tapping)
      const dx = touchX - item.x;
      const dy = touchY - item.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance <= item.size / 2 + 20) {
        caught = true;

        // Increase score & combo
        setScore((prevScore) => {
          const newScore = prevScore + 10;
          setHighScore((prevHigh) => {
            if (newScore > prevHigh) {
              try {
                localStorage.setItem('appalam_game_high_score', newScore.toString());
              } catch {
                // Storage access disabled or restricted context
              }
              return newScore;
            }
            return prevHigh;
          });
          return newScore;
        });

        setCombo((prevCombo) => prevCombo + 1);
        playCrunchSound();
        return false; // Remove caught item
      }

      return true;
    });
  };

  return (
    <section className="py-16 px-4 sm:px-6 max-w-4xl mx-auto my-8">
      <div className="bg-gradient-to-b from-white to-cream rounded-3xl p-6 sm:p-8 border border-charcoal/10 shadow-xl relative overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b border-charcoal/10">
          <div className="text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Fun Snack Break
            </span>
            <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
              Catch the Appalam!
            </h3>
            <p className="text-xs sm:text-sm text-charcoal/60 font-light">
              Tap or click the falling crunchy Appalams to build your high score!
            </p>
          </div>

          {/* Scores & Sound Toggle */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-cream-dark/60 px-4 py-2 rounded-2xl border border-charcoal/5">
              <Trophy className="w-4 h-4 text-gold shrink-0" />
              <div className="text-right">
                <div className="text-[10px] text-charcoal/50 uppercase font-bold tracking-wider">High Score</div>
                <div className="text-sm font-bold text-charcoal">{highScore}</div>
              </div>
            </div>

            <div className="bg-primary/10 px-4 py-2 rounded-2xl border border-primary/20 text-right">
              <div className="text-[10px] text-primary/70 uppercase font-bold tracking-wider">Current</div>
              <div className="text-lg font-black text-primary leading-tight">{score}</div>
            </div>

            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2.5 rounded-xl bg-white border border-charcoal/10 text-charcoal hover:bg-cream transition-colors duration-200"
              title={soundEnabled ? 'Mute Crunch Audio' : 'Enable Crunch Audio'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-charcoal/40" />}
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="relative w-full h-[280px] sm:h-[340px] bg-cream/40 rounded-2xl border-2 border-dashed border-charcoal/15 overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={600}
            height={340}
            onPointerDown={handlePointerDown}
            className={`w-full h-full touch-none select-none cursor-pointer ${
              !isPlaying ? 'pointer-events-none opacity-40' : ''
            }`}
          />

          {/* Start / Pause Overlay when not playing */}
          {!isPlaying && (
            <div className="absolute inset-0 bg-charcoal/20 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-10">
              <div className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center shadow-2xl mb-4 text-2xl animate-bounce">
                🍳
              </div>
              <h4 className="text-xl font-serif font-black text-white drop-shadow mb-2">
                Ready for the Crunch?
              </h4>
              <p className="text-xs text-white/80 max-w-xs mb-6 font-light">
                Catch as many Appalams, Vadagams, and Wheels as you can before they land!
              </p>
              <button
                onClick={handleStartGame}
                className="py-3 px-8 rounded-full bg-white text-charcoal font-bold text-xs uppercase tracking-wider shadow-xl hover:bg-primary hover:text-white transition-all duration-300 flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" /> Start Catching
              </button>
            </div>
          )}

          {/* Controls bar while playing */}
          {isPlaying && (
            <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
              <button
                onClick={handlePauseGame}
                className="p-2 rounded-xl bg-white/90 backdrop-blur-md border border-charcoal/10 text-charcoal text-xs font-bold shadow flex items-center gap-1 hover:bg-white"
              >
                <Pause className="w-3.5 h-3.5" /> Pause
              </button>
              <button
                onClick={handleResetGame}
                className="p-2 rounded-xl bg-white/90 backdrop-blur-md border border-charcoal/10 text-charcoal text-xs font-bold shadow flex items-center gap-1 hover:bg-white"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
          )}

          {/* Combo indicator */}
          {isPlaying && combo > 2 && (
            <div className="absolute bottom-3 left-3 bg-gold text-charcoal px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow animate-pulse">
              🔥 {combo}x Combo!
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
