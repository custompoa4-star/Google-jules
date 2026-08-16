import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Trophy, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface GameItem {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  type: 'appalam' | 'vadagam' | 'wheel';
  points: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  alpha: number;
}

export const AppalamGame: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const itemsRef = useRef<GameItem[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const nextItemIdRef = useRef(1);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Load high score from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('housewives_appalam_high_score');
    if (saved) {
      setHighScore(parseInt(saved, 10) || 0);
    }
  }, []);

  // Web Audio API crunch sound generator
  const playCrunchSound = useCallback(() => {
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

      // Generate a short crunchy noise
      const bufferSize = ctx.sampleRate * 0.08; // 80ms sound
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      whiteNoise.start();
    } catch {
      // Audio fallback silent fail
    }
  }, [soundEnabled]);

  // Start game
  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setIsPlaying(true);
    itemsRef.current = [];
    floatingTextsRef.current = [];
  };

  // Timer Countdown loop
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

  // Update high score on game end
  useEffect(() => {
    if (!isPlaying && score > 0) {
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('housewives_appalam_high_score', score.toString());
      }
    }
  }, [isPlaying, score, highScore]);

  // Draw an item on canvas
  const drawItem = (ctx: CanvasRenderingContext2D, item: GameItem) => {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);

    if (item.type === 'appalam') {
      // Nice Appalam - Golden Round Disc with blisters
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#E9B755';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#B67B1B';
      ctx.stroke();

      // Blisters
      ctx.fillStyle = 'rgba(255, 243, 212, 0.8)';
      ctx.beginPath();
      ctx.arc(-item.radius * 0.3, -item.radius * 0.2, item.radius * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(item.radius * 0.3, item.radius * 0.3, item.radius * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'vadagam') {
      // Onion Vadagam - Darker brown textured ball
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#9C5D24';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#542506';
      ctx.stroke();

      // Onion flakes
      ctx.fillStyle = '#4A2004';
      ctx.fillRect(-item.radius * 0.4, -item.radius * 0.2, item.radius * 0.5, item.radius * 0.25);
      ctx.fillRect(item.radius * 0.1, item.radius * 0.1, item.radius * 0.4, item.radius * 0.25);
    } else {
      // Wheel Appalam - Spoked orange wheel
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.lineWidth = item.radius * 0.25;
      ctx.strokeStyle = '#ED8F34';
      ctx.stroke();

      // Center hub
      ctx.beginPath();
      ctx.arc(0, 0, item.radius * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ED8F34';
      ctx.fill();

      // Spokes
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * item.radius, Math.sin(angle) * item.radius);
        ctx.lineWidth = item.radius * 0.15;
        ctx.strokeStyle = '#ED8F34';
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // Main Canvas Render & Animation Loop
  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let spawnTimer = 0;

    const gameLoop = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Spawn items
      spawnTimer++;
      if (spawnTimer % 22 === 0) {
        const types: ('appalam' | 'vadagam' | 'wheel')[] = ['appalam', 'appalam', 'vadagam', 'wheel'];
        const selectedType = types[Math.floor(Math.random() * types.length)];
        const radius = selectedType === 'appalam' ? 26 : selectedType === 'vadagam' ? 22 : 28;
        const points = selectedType === 'appalam' ? 10 : selectedType === 'vadagam' ? 15 : 20;

        itemsRef.current.push({
          id: nextItemIdRef.current++,
          x: radius + Math.random() * (canvas.width - radius * 2),
          y: -radius,
          radius,
          speed: 2 + Math.random() * 2.5,
          type: selectedType,
          points,
          color: selectedType === 'appalam' ? '#E9B755' : selectedType === 'vadagam' ? '#9C5D24' : '#ED8F34',
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.05
        });
      }

      // Update & Draw Items
      for (let i = itemsRef.current.length - 1; i >= 0; i--) {
        const item = itemsRef.current[i];
        item.y += item.speed;
        item.rotation += item.rotationSpeed;

        drawItem(ctx, item);

        // Remove offscreen items
        if (item.y - item.radius > canvas.height) {
          itemsRef.current.splice(i, 1);
        }
      }

      // Update & Draw Floating Texts (+10, +15, etc.)
      for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
        const ft = floatingTextsRef.current[i];
        ft.y -= 1.5;
        ft.alpha -= 0.03;

        if (ft.alpha <= 0) {
          floatingTextsRef.current.splice(i, 1);
        } else {
          ctx.save();
          ctx.globalAlpha = ft.alpha;
          ctx.fillStyle = '#E05A36';
          ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }
      }

      animFrameIdRef.current = requestAnimationFrame(gameLoop);
    };

    animFrameIdRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [isPlaying]);

  // Handle User Click / Touch on Canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isPlaying || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clickX = 0;
    let clickY = 0;

    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clickX = (e.touches[0].clientX - rect.left) * scaleX;
      clickY = (e.touches[0].clientY - rect.top) * scaleY;
    } else {
      clickX = (e.clientX - rect.left) * scaleX;
      clickY = (e.clientY - rect.top) * scaleY;
    }

    // Check hit collision with items
    for (let i = itemsRef.current.length - 1; i >= 0; i--) {
      const item = itemsRef.current[i];
      const dist = Math.hypot(clickX - item.x, clickY - item.y);

      // Hit allowance slightly larger than radius for comfortable mobile tapping
      if (dist <= item.radius * 1.4) {
        // Hit!
        setScore((prev) => prev + item.points);
        playCrunchSound();

        // Add floating score popup text
        floatingTextsRef.current.push({
          id: Math.random(),
          x: item.x - 10,
          y: item.y,
          text: `+${item.points}`,
          alpha: 1
        });

        // Remove caught item
        itemsRef.current.splice(i, 1);
        break;
      }
    }
  };

  return (
    <section id="game" className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto scroll-mt-20">
      <div className="bg-white rounded-[32px] p-6 sm:p-10 shadow-xl border border-charcoal/5 relative overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 border-b border-charcoal/10 pb-4">
          <div>
            <span className="inline-flex items-center gap-1 text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-3 py-1 rounded-full mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Mini Game
            </span>
            <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
              Catch The Appalam!
            </h3>
            <p className="text-xs text-charcoal/60 mt-1 font-light">
              Tap or click the falling delicacies before time runs out.
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Audio Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2.5 rounded-full bg-cream hover:bg-cream-dark text-charcoal transition-colors duration-200"
              title={soundEnabled ? 'Mute Crunch Sound' : 'Enable Crunch Sound'}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5 text-primary" /> : <VolumeX className="w-5 h-5 text-charcoal/40" />}
            </button>

            {/* High Score Badge */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gold/15 text-charcoal font-bold text-xs">
              <Trophy className="w-4 h-4 text-gold fill-gold" />
              <span>High: {highScore}</span>
            </div>
          </div>
        </div>

        {/* Game Canvas Container */}
        <div className="relative w-full aspect-[4/3] max-h-[420px] bg-gradient-to-b from-[#FFFDF9] to-[#F7F3EB] rounded-2xl border border-charcoal/10 overflow-hidden flex flex-col items-center justify-center">
          <canvas
            ref={canvasRef}
            width={600}
            height={400}
            onClick={handleCanvasClick}
            onTouchStart={handleCanvasClick}
            className="w-full h-full cursor-pointer touch-none"
          />

          {/* Game Score Overlay Top-Left */}
          {isPlaying && (
            <div className="absolute top-4 left-4 flex gap-3 pointer-events-none">
              <div className="px-3.5 py-1.5 rounded-xl bg-charcoal/80 backdrop-blur-md text-cream font-bold text-xs">
                Score: <span className="text-primary font-mono text-sm">{score}</span>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-charcoal/80 backdrop-blur-md text-cream font-bold text-xs">
                Time: <span className="text-gold font-mono text-sm">{timeLeft}s</span>
              </div>
            </div>
          )}

          {/* Game Start / GameOver Overlay */}
          {!isPlaying && (
            <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-cream">
              {timeLeft === 0 ? (
                <div className="space-y-3 animate-fade-in">
                  <span className="text-4xl">🎉</span>
                  <h4 className="text-2xl font-serif font-black">Time's Up!</h4>
                  <p className="text-sm font-light text-cream/80">
                    You scored <strong className="text-gold font-bold text-lg">{score}</strong> points!
                  </p>
                  <button
                    onClick={startGame}
                    className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-primary-dark active:scale-95 transition-all duration-200 cursor-pointer"
                  >
                    Play Again <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4 max-w-sm">
                  <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 text-primary flex items-center justify-center mx-auto text-2xl">
                    ⏱️
                  </div>
                  <h4 className="text-2xl font-serif font-black">Ready for a Crunch Challenge?</h4>
                  <p className="text-xs text-cream/80 leading-relaxed font-light">
                    Catch Nice Appalams (+10), Onion Vadagams (+15), and Wheel Appalams (+20) as they fall.
                  </p>
                  <button
                    onClick={startGame}
                    className="mt-2 inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-widest shadow-xl hover:bg-primary-dark active:scale-95 transition-all duration-200 cursor-pointer"
                  >
                    Start Game <Play className="w-4 h-4 fill-white" />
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
