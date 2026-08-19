import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Trophy, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface GameItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  type: 'appalam' | 'vadagam' | 'wheel';
  points: number;
  rotation: number;
  rotationSpeed: number;
}

export const AppalamGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(30);

  const requestRef = useRef<number | null>(null);
  const itemsRef = useRef<GameItem[]>([]);
  const nextItemIdRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Load high score from localStorage on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('appalam_game_highscore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Web Audio sound generator for catch sound effect
  const playCatchSound = (points: number) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = points > 15 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(points > 15 ? 587.33 : 440, ctx.currentTime); // D5 or A4
      osc.frequency.exponentialRampToValueAtTime(points > 15 ? 880 : 660, ctx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // Audio context fallback ignored
    }
  };

  // Start / Reset Game
  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setGameOver(false);
    itemsRef.current = [];
    setIsPlaying(true);
  };

  // Game Loop
  useEffect(() => {
    if (!isPlaying) return;

    const timerInterval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          setGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [isPlaying]);

  // Update high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('appalam_game_highscore', score.toString());
    }
  }, [score, highScore]);

  // Canvas render & physics animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastSpawnTime = Date.now();

    const render = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw subtle background pattern
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (isPlaying) {
        // Spawn items periodically
        const now = Date.now();
        if (now - lastSpawnTime > 600) {
          lastSpawnTime = now;
          const types: ('appalam' | 'vadagam' | 'wheel')[] = ['appalam', 'appalam', 'vadagam', 'wheel'];
          const selectedType = types[Math.floor(Math.random() * types.length)];
          const radius = selectedType === 'appalam' ? 24 : selectedType === 'vadagam' ? 20 : 26;
          const points = selectedType === 'appalam' ? 10 : selectedType === 'vadagam' ? 20 : 15;

          itemsRef.current.push({
            id: nextItemIdRef.current++,
            x: Math.random() * (canvas.width - radius * 2) + radius,
            y: -radius,
            radius,
            speed: Math.random() * 2 + 2,
            type: selectedType,
            points,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.05
          });
        }

        // Update and draw items
        itemsRef.current.forEach((item) => {
          item.y += item.speed;
          item.rotation += item.rotationSpeed;

          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(item.rotation);

          // Draw item shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
          ctx.beginPath();
          ctx.ellipse(2, item.radius + 6, item.radius * 0.8, item.radius * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();

          if (item.type === 'appalam') {
            // Golden Appalam
            ctx.fillStyle = '#E9B755';
            ctx.beginPath();
            ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#B67B1B';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Inner blisters
            ctx.fillStyle = '#FFF3D4';
            ctx.beginPath();
            ctx.arc(-item.radius * 0.3, -item.radius * 0.2, item.radius * 0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(item.radius * 0.3, item.radius * 0.3, item.radius * 0.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (item.type === 'vadagam') {
            // Textured Onion Vadagam
            ctx.fillStyle = '#9C5D24';
            ctx.beginPath();
            ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#542506';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Onion specks
            ctx.fillStyle = '#4A2004';
            ctx.beginPath();
            ctx.rect(-item.radius * 0.4, -item.radius * 0.2, item.radius * 0.4, item.radius * 0.2);
            ctx.fill();
            ctx.fillStyle = '#3D5025'; // Curry leaf bit
            ctx.beginPath();
            ctx.arc(item.radius * 0.2, item.radius * 0.2, item.radius * 0.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Wheel Appalam
            ctx.strokeStyle = '#ED8F34';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, item.radius * 0.3, 0, Math.PI * 2);
            ctx.stroke();

            // Spokes
            for (let i = 0; i < 6; i++) {
              const angle = (i * Math.PI) / 3;
              ctx.beginPath();
              ctx.moveTo(Math.cos(angle) * item.radius * 0.3, Math.sin(angle) * item.radius * 0.3);
              ctx.lineTo(Math.cos(angle) * item.radius, Math.sin(angle) * item.radius);
              ctx.stroke();
            }
          }

          ctx.restore();
        });

        // Filter out off-screen items
        itemsRef.current = itemsRef.current.filter((item) => item.y - item.radius < canvas.height);
      } else {
        // Draw idle message on canvas when not playing
        ctx.fillStyle = '#1C1A19';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        if (gameOver) {
          ctx.fillText(`Game Over! Final Score: ${score}`, canvas.width / 2, canvas.height / 2 - 10);
          ctx.font = '13px sans-serif';
          ctx.fillStyle = '#E05A36';
          ctx.fillText('Tap "Play Again" to challenge your score!', canvas.width / 2, canvas.height / 2 + 15);
        } else {
          ctx.fillText('Tap "Start Game" to catch falling Appalams!', canvas.width / 2, canvas.height / 2);
        }
      }

      requestRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, gameOver, score]);

  // Click / Tap handler
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clickX = (clientX - rect.left) * scaleX;
    const clickY = (clientY - rect.top) * scaleY;

    // Check hit on items (from top rendered to bottom)
    for (let i = itemsRef.current.length - 1; i >= 0; i--) {
      const item = itemsRef.current[i];
      const dx = clickX - item.x;
      const dy = clickY - item.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Comfortable hit region (extra tolerance for touchscreen taps)
      if (distance <= item.radius + 12) {
        playCatchSound(item.points);
        setScore((prev) => prev + item.points);
        itemsRef.current.splice(i, 1);
        break;
      }
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-charcoal/5 max-w-2xl mx-auto my-12 text-charcoal">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Mini Game
          </span>
          <h3 className="text-2xl font-serif font-black text-charcoal">Catch the Appalam!</h3>
          <p className="text-xs text-charcoal/60 mt-1">
            Tap or click the falling delicacies before time runs out!
          </p>
        </div>

        <div className="flex items-center gap-3 bg-cream/50 px-4 py-2 rounded-2xl border border-charcoal/5">
          <div className="text-center px-2">
            <span className="text-[10px] uppercase font-bold text-charcoal/50 block">Score</span>
            <span className="text-xl font-bold font-mono text-primary">{score}</span>
          </div>
          <div className="h-6 w-[1px] bg-charcoal/10" />
          <div className="text-center px-2">
            <span className="text-[10px] uppercase font-bold text-charcoal/50 block">Best</span>
            <span className="text-xl font-bold font-mono text-gold flex items-center gap-1">
              <Trophy className="w-4 h-4 inline" /> {highScore}
            </span>
          </div>
          <div className="h-6 w-[1px] bg-charcoal/10" />
          <div className="text-center px-2">
            <span className="text-[10px] uppercase font-bold text-charcoal/50 block">Time</span>
            <span className={`text-xl font-bold font-mono ${timeLeft <= 5 ? 'text-primary animate-pulse' : 'text-charcoal'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>
      </div>

      {/* Canvas viewport */}
      <div className="relative rounded-2xl overflow-hidden border border-charcoal/10 shadow-inner bg-[#FAF7F2]">
        <canvas
          ref={canvasRef}
          width={600}
          height={320}
          onClick={handleCanvasClick}
          onTouchStart={handleCanvasClick}
          className="w-full h-64 sm:h-72 cursor-pointer touch-none block"
        />
      </div>

      {/* Game controls */}
      <div className="flex justify-between items-center mt-6">
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-2.5 rounded-xl border border-charcoal/10 text-charcoal/70 hover:text-charcoal hover:bg-cream transition-colors duration-200"
          aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
        >
          {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-charcoal/40" />}
        </button>

        {!isPlaying ? (
          <button
            onClick={startGame}
            className="px-6 py-3 rounded-2xl bg-primary text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all duration-200 active:scale-95 cursor-pointer"
          >
            {gameOver ? (
              <>
                <RotateCcw className="w-4 h-4" /> Play Again
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> Start Game
              </>
            )}
          </button>
        ) : (
          <button
            onClick={() => setIsPlaying(false)}
            className="px-6 py-3 rounded-2xl bg-charcoal text-cream font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-charcoal/90 transition-all duration-200 active:scale-95 cursor-pointer"
          >
            Pause
          </button>
        )}
      </div>
    </div>
  );
};
