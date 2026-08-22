import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Trophy, Sparkles } from 'lucide-react';

interface FallingItem {
  id: number;
  x: number; // Percentage 5..95
  y: number; // Pixels from top
  speed: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  type: 'appalam' | 'golden' | 'spice';
}

export const AppalamGame: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lives, setLives] = useState(5);
  const [gameOver, setGameOver] = useState(false);

  const [items, setItems] = useState<FallingItem[]>([]);
  const itemsRef = useRef<FallingItem[]>([]);
  itemsRef.current = items;

  const animFrameRef = useRef<number | null>(null);
  const lastSpawnRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);
  const gameAreaRef = useRef<HTMLDivElement>(null);

  // Safely load high score from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('appalam_game_high_score');
      if (saved) {
        setHighScore(parseInt(saved, 10) || 0);
      }
    } catch {
      // Ignore localStorage errors in restricted environments
    }
  }, []);

  // Web Audio API pop sound generator
  const playCatchSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {
      // Ignore audio context errors
    }
  }, [soundEnabled]);

  const startGame = () => {
    setScore(0);
    setLives(5);
    setGameOver(false);
    setItems([]);
    itemsRef.current = [];
    setIsPlaying(true);
    lastSpawnRef.current = performance.now();
  };

  // Main Game Loop
  useEffect(() => {
    if (!isPlaying || gameOver) return;

    const updateGame = (now: number) => {
      const gameHeight = gameAreaRef.current?.clientHeight || 400;
      let localItems = [...itemsRef.current];

      // Spawn items
      if (now - lastSpawnRef.current > Math.max(400, 1200 - score * 15)) {
        lastSpawnRef.current = now;
        const newItem: FallingItem = {
          id: nextIdRef.current++,
          x: Math.floor(Math.random() * 80) + 10, // 10% to 90%
          y: -40,
          speed: 1.8 + Math.random() * 2 + Math.min(score * 0.1, 3),
          size: Math.floor(Math.random() * 15) + 45, // 45px to 60px
          rotation: Math.random() * 360,
          rotSpeed: (Math.random() - 0.5) * 4,
          type: Math.random() > 0.85 ? 'golden' : 'appalam'
        };
        localItems.push(newItem);
      }

      // Move items & check boundaries
      let missedCount = 0;
      const nextItems: FallingItem[] = [];

      for (const item of localItems) {
        const nextY = item.y + item.speed;
        if (nextY > gameHeight - 20) {
          // Item missed at bottom
          missedCount++;
        } else {
          nextItems.push({
            ...item,
            y: nextY,
            rotation: item.rotation + item.rotSpeed
          });
        }
      }

      if (missedCount > 0) {
        setLives(prev => {
          const newLives = prev - missedCount;
          if (newLives <= 0) {
            setGameOver(true);
            setIsPlaying(false);
            return 0;
          }
          return newLives;
        });
      }

      itemsRef.current = nextItems;
      setItems(nextItems);

      if (isPlaying && !gameOver) {
        animFrameRef.current = requestAnimationFrame(updateGame);
      }
    };

    animFrameRef.current = requestAnimationFrame(updateGame);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [isPlaying, gameOver, score]);

  // Update High Score if needed
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      try {
        localStorage.setItem('appalam_game_high_score', score.toString());
      } catch {
        // Ignore localStorage errors
      }
    }
  }, [score, highScore]);

  // Click or Touch item to catch
  const handleCatchItem = (id: number, type: 'appalam' | 'golden' | 'spice', e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (!isPlaying || gameOver) return;

    playCatchSound();

    const points = type === 'golden' ? 25 : 10;
    setScore(prev => prev + points);

    // Remove caught item
    setItems(prev => prev.filter(item => item.id !== id));
  };

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-charcoal/5 relative overflow-hidden">
        {/* Header bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6 border-b border-charcoal/10 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 text-charcoal font-bold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5 text-gold" /> Interactive Mini Game
            </span>
            <h3 className="text-2xl font-serif font-black text-charcoal">Catch the Appalam!</h3>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold">
            <div className="flex items-center gap-1.5 bg-cream px-3.5 py-2 rounded-xl text-charcoal">
              <Trophy className="w-4 h-4 text-gold" />
              <span>High Score: {highScore}</span>
            </div>

            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-xl bg-cream hover:bg-cream-dark transition-colors duration-200 text-charcoal cursor-pointer"
              title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
              aria-label="Toggle Game Sound"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 opacity-50" />}
            </button>
          </div>
        </div>

        {/* Game Stats display when playing */}
        <div className="flex justify-between items-center px-4 py-2 bg-cream/50 rounded-xl mb-4 text-xs font-bold text-charcoal">
          <div>Score: <span className="text-primary text-base ml-1">{score}</span></div>
          <div>
            Lives:{' '}
            <span className="ml-1 text-base">
              {'❤️'.repeat(Math.max(0, lives))}
              {'🖤'.repeat(Math.max(0, 5 - lives))}
            </span>
          </div>
        </div>

        {/* Game Interactive Area */}
        <div
          ref={gameAreaRef}
          className="relative w-full h-[320px] sm:h-[380px] bg-gradient-to-b from-cream-dark/30 to-cream-dark/80 rounded-2xl overflow-hidden border-2 border-dashed border-charcoal/10 touch-none select-none flex items-center justify-center"
        >
          {!isPlaying && !gameOver && (
            <div className="text-center p-6 space-y-4 z-10 max-w-sm">
              <div className="w-16 h-16 rounded-full bg-gold/20 flex items-center justify-center text-3xl mx-auto shadow-inner">
                🫓
              </div>
              <p className="text-xs sm:text-sm text-charcoal/80 leading-relaxed font-light">
                Tap or click the falling golden Appalams as they drop from the sky to collect points!
              </p>
              <button
                onClick={startGame}
                className="px-6 py-3 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider hover:bg-primary-dark transition-all duration-300 shadow-md flex items-center gap-2 mx-auto cursor-pointer active:scale-95"
              >
                <Play className="w-4 h-4 fill-white" /> Start Playing
              </button>
            </div>
          )}

          {gameOver && (
            <div className="text-center p-6 space-y-4 z-10 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-charcoal/10 max-w-xs">
              <div className="text-4xl">💥</div>
              <h4 className="font-serif font-bold text-xl text-charcoal">Game Over!</h4>
              <p className="text-xs text-charcoal/70">
                You scored <span className="font-bold text-primary text-sm">{score}</span> points!
              </p>
              <button
                onClick={startGame}
                className="px-6 py-2.5 rounded-full bg-primary text-white font-bold text-xs uppercase tracking-wider hover:bg-primary-dark transition-all duration-300 shadow flex items-center gap-2 mx-auto cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Play Again
              </button>
            </div>
          )}

          {/* Render Falling Items */}
          {isPlaying &&
            items.map(item => (
              <button
                key={item.id}
                onMouseDown={(e) => handleCatchItem(item.id, item.type, e)}
                onTouchStart={(e) => handleCatchItem(item.id, item.type, e)}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}px`,
                  width: `${item.size}px`,
                  height: `${item.size}px`,
                  transform: `rotate(${item.rotation}deg)`,
                }}
                className="absolute cursor-pointer transform -translate-x-1/2 transition-transform active:scale-125 focus:outline-none"
                aria-label="Catch Appalam"
              >
                {item.type === 'golden' ? (
                  <div className="w-full h-full rounded-full bg-gradient-to-tr from-gold to-yellow-300 shadow-lg border-2 border-white flex items-center justify-center font-bold text-xs text-charcoal animate-pulse">
                    ✨
                  </div>
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-md border border-amber-600/30 flex items-center justify-center font-bold text-[10px] text-amber-900/70">
                    🫓
                  </div>
                )}
              </button>
            ))}
        </div>
      </div>
    </section>
  );
};
