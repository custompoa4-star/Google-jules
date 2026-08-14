import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Trophy, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface FallingAppalam {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
  caught: boolean;
  opacity: number;
}

export const AppalamGame: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [combo, setCombo] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const appalamsRef = useRef<FallingAppalam[]>([]);
  const lastSpawnRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Load high score from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('housewives_appalam_high_score');
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

  // Web Audio crunch sound generator
  const playCrunchSound = () => {
    if (isMuted) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Synthesize a short crunchy noise
      const bufferSize = ctx.sampleRate * 0.08; // 80ms sound
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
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
      // Ignore audio failure
    }
  };

  const startGame = () => {
    setScore(0);
    setCombo(0);
    appalamsRef.current = [];
    setIsPlaying(true);
    lastSpawnRef.current = Date.now();
  };

  const resetGame = () => {
    setIsPlaying(false);
    setScore(0);
    setCombo(0);
    appalamsRef.current = [];
  };

  // Main game loop
  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let idCounter = 0;

    const gameLoop = () => {
      const now = Date.now();

      // Spawn new falling Appalams
      const spawnRate = Math.max(400, 1000 - Math.floor(score / 5) * 50);
      if (now - lastSpawnRef.current > spawnRate) {
        lastSpawnRef.current = now;
        const radius = Math.random() * 12 + 22; // 22 - 34px
        const x = Math.random() * (canvas.width - radius * 2) + radius;
        const speed = Math.random() * 1.5 + 1.8 + Math.min(3, score * 0.05);

        appalamsRef.current.push({
          id: idCounter++,
          x,
          y: -radius,
          radius,
          speed,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.05,
          caught: false,
          opacity: 1
        });
      }

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw subtle background pattern
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Update and draw Appalams
      const remaining: FallingAppalam[] = [];

      for (const appalam of appalamsRef.current) {
        if (appalam.caught) {
          appalam.opacity -= 0.1;
          appalam.radius += 1.5;
          if (appalam.opacity > 0) {
            remaining.push(appalam);

            // Draw pop burst effect
            ctx.save();
            ctx.globalAlpha = appalam.opacity;
            ctx.strokeStyle = '#E05A36';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(appalam.x, appalam.y, appalam.radius * 1.2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          continue;
        }

        appalam.y += appalam.speed;
        appalam.rotation += appalam.rotationSpeed;

        // Check if missed off bottom
        if (appalam.y - appalam.radius > canvas.height) {
          setCombo(0); // Reset combo on miss
          continue;
        }

        remaining.push(appalam);

        // Draw Golden Crisp Appalam
        ctx.save();
        ctx.translate(appalam.x, appalam.y);
        ctx.rotate(appalam.rotation);

        // Shadow
        ctx.shadowColor = 'rgba(34, 32, 31, 0.15)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 4;

        // Outer Appalam circle
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, appalam.radius);
        grad.addColorStop(0, '#F9D788');
        grad.addColorStop(0.5, '#E9B755');
        grad.addColorStop(1, '#B67B1B');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, appalam.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = 'transparent';

        // Blisters/bubbles on Appalam
        ctx.fillStyle = 'rgba(255, 243, 212, 0.8)';
        ctx.beginPath();
        ctx.arc(-appalam.radius * 0.3, -appalam.radius * 0.3, appalam.radius * 0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(150, 97, 14, 0.5)';
        ctx.beginPath();
        ctx.arc(appalam.radius * 0.3, appalam.radius * 0.2, appalam.radius * 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Edge stroke
        ctx.strokeStyle = '#9E690E';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      }

      appalamsRef.current = remaining;
      animFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animFrameRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isPlaying, score]);

  // Handle tap/click on canvas
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    if (!isPlaying || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = (clientX - rect.left) * (canvasRef.current.width / rect.width);
    const clickY = (clientY - rect.top) * (canvasRef.current.height / rect.height);

    let caught = false;

    for (const appalam of appalamsRef.current) {
      if (appalam.caught) continue;
      const dist = Math.hypot(clickX - appalam.x, clickY - appalam.y);
      if (dist <= appalam.radius + 15) { // Generous hit radius for touch target comfort
        appalam.caught = true;
        caught = true;
        playCrunchSound();

        setScore(prev => {
          const newScore = prev + 1;
          if (newScore > highScore) {
            setHighScore(newScore);
            localStorage.setItem('housewives_appalam_high_score', newScore.toString());
          }
          return newScore;
        });

        setCombo(prev => prev + 1);
        break;
      }
    }

    if (!caught) {
      setCombo(0);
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

  // Adjust canvas size
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        const container = canvasRef.current.parentElement;
        if (container) {
          canvasRef.current.width = container.clientWidth;
          canvasRef.current.height = 320;
        }
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <section id="game" className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto scroll-mt-20">
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-charcoal/5 relative overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <div className="text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-3 py-1 rounded-full mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Interactive Mini Game
            </span>
            <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
              Catch the Appalam!
            </h3>
            <p className="text-xs text-charcoal/60 mt-1 font-light">
              Tap or click the falling golden Appalams to crunch them before they land!
            </p>
          </div>

          {/* Stats & Audio controls */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cream border border-charcoal/10 text-xs font-bold text-charcoal">
              <Trophy className="w-4 h-4 text-gold fill-gold" />
              <span>Best: {highScore}</span>
            </div>

            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-full bg-cream hover:bg-cream-dark text-charcoal transition-colors duration-200"
              aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Canvas Game Box */}
        <div className="relative w-full h-[320px] rounded-2xl overflow-hidden border border-charcoal/10 shadow-inner bg-[#FAF7F2]">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            className="w-full h-full cursor-pointer touch-none block"
          />

          {/* Score overlay inside canvas */}
          {isPlaying && (
            <div className="absolute top-4 left-4 pointer-events-none flex items-center gap-3">
              <div className="bg-charcoal/80 backdrop-blur-md text-cream text-sm font-bold px-3 py-1 rounded-xl shadow">
                Score: <span className="text-primary font-black text-base">{score}</span>
              </div>
              {combo > 2 && (
                <div className="bg-primary text-white text-xs font-bold px-2.5 py-1 rounded-xl animate-bounce">
                  {combo}x Combo! 🔥
                </div>
              )}
            </div>
          )}

          {/* Overlay when game is NOT running */}
          {!isPlaying && (
            <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-white z-10">
              <div className="w-16 h-16 rounded-full bg-primary/90 text-white flex items-center justify-center mb-4 text-2xl shadow-xl animate-pulse">
                🍳
              </div>
              <h4 className="font-serif font-black text-2xl mb-2">Ready for a quick Crunch?</h4>
              <p className="text-xs text-cream/80 max-w-xs mb-6">
                Test your reflexes by catching as many falling Appalams as you can!
              </p>
              <button
                onClick={startGame}
                className="px-6 py-3 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-primary-dark transition-all duration-300 active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Start Playing
              </button>
            </div>
          )}
        </div>

        {/* Footer controls when game is active */}
        {isPlaying && (
          <div className="mt-4 flex justify-between items-center text-xs">
            <span className="text-charcoal/60 font-medium">Keep tapping the Appalams!</span>
            <button
              onClick={resetGame}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream border border-charcoal/10 text-charcoal font-bold hover:bg-cream-dark transition-colors duration-200"
            >
              <RotateCcw className="w-3.5 h-3.5" /> End Game
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
