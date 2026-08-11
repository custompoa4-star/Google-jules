import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Play, RotateCcw, Trophy, Sparkles } from 'lucide-react';

interface FallingItem {
  id: number;
  x: number; // percentage (0 - 100)
  y: number; // percentage (-10 to 110)
  speed: number;
  type: 'appalam' | 'onion' | 'wheel';
  size: number;
  rotation: number;
  rotationSpeed: number;
}

export const CatchTheAppalam: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [timeLeft, setTimeLeft] = useState(30);

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number | null>(null);
  const lastSpawnTime = useRef<number>(0);
  const nextId = useRef<number>(1);

  // Load High Score on Mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('appalam_game_high_score');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Update Countdown Timer
  useEffect(() => {
    if (!isPlaying) return;

    if (timeLeft <= 0) {
      setIsPlaying(false);
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem('appalam_game_high_score', score.toString());
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, timeLeft, score, highScore]);

  // Main Game loop
  useEffect(() => {
    if (!isPlaying) {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      setItems([]);
      return;
    }

    const updateGame = (time: number) => {
      // Spawn items
      if (time - lastSpawnTime.current > 600) {
        const types: ('appalam' | 'onion' | 'wheel')[] = ['appalam', 'onion', 'wheel'];
        const randomType = types[Math.floor(Math.random() * types.length)];
        const newItem: FallingItem = {
          id: nextId.current++,
          x: Math.random() * 85 + 5, // Keep within readable boundaries
          y: -10,
          speed: Math.random() * 1.5 + 1.2,
          type: randomType,
          size: Math.random() * 20 + 45, // Touch-friendly target size
          rotation: Math.random() * 360,
          rotationSpeed: Math.random() * 2 - 1,
        };
        setItems((prev) => [...prev, newItem]);
        lastSpawnTime.current = time;
      }

      // Move items downwards
      setItems((prevItems) => {
        return prevItems
          .map((item) => ({
            ...item,
            y: item.y + item.speed,
            rotation: item.rotation + item.rotationSpeed,
          }))
          .filter((item) => item.y < 110);
      });

      animationFrameId.current = requestAnimationFrame(updateGame);
    };

    animationFrameId.current = requestAnimationFrame(updateGame);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [isPlaying]);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setItems([]);
    setIsPlaying(true);
    lastSpawnTime.current = performance.now();
  };

  const handleCatchItem = (id: number, type: 'appalam' | 'onion' | 'wheel') => {
    let points = 10;
    if (type === 'onion') points = 15;
    if (type === 'wheel') points = 20;

    setScore((prev) => prev + points);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Render appetizing styled SVGs inside the game
  const renderItemSVG = (type: 'appalam' | 'onion' | 'wheel') => {
    if (type === 'appalam') {
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <circle cx="50" cy="50" r="45" fill="#E9B755" stroke="#B67B1B" strokeWidth="2" />
          <circle cx="35" cy="35" r="5" fill="#FFF3D4" opacity="0.8" />
          <circle cx="65" cy="45" r="4" fill="#FFF3D4" opacity="0.8" />
          <circle cx="50" cy="65" r="6" fill="#FFF3D4" opacity="0.8" />
          <circle cx="45" cy="48" r="1.5" fill="#5F3A06" opacity="0.6" />
          <circle cx="60" cy="60" r="1.2" fill="#5F3A06" opacity="0.6" />
        </svg>
      );
    }
    if (type === 'onion') {
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
          <circle cx="50" cy="50" r="42" fill="#9C5D24" stroke="#4A2004" strokeWidth="2.5" />
          <path d="M30 40 Q 50 30 70 40" stroke="#F5D0A9" strokeWidth="2" fill="none" opacity="0.6" />
          <circle cx="50" cy="50" r="12" fill="#6C2E1A" />
          <circle cx="40" cy="65" r="3" fill="#1C140E" />
          <circle cx="60" cy="62" r="3" fill="#1C140E" />
        </svg>
      );
    }
    // wheel
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md">
        <circle cx="50" cy="50" r="44" stroke="#ED8F34" strokeWidth="7" fill="none" />
        <circle cx="50" cy="50" r="12" stroke="#ED8F34" strokeWidth="5" fill="none" />
        <line x1="50" y1="6" x2="50" y2="94" stroke="#ED8F34" strokeWidth="5" />
        <line x1="6" y1="50" x2="94" y2="50" stroke="#ED8F34" strokeWidth="5" />
        <line x1="19" y1="19" x2="81" y2="81" stroke="#ED8F34" strokeWidth="4" />
        <line x1="19" y1="81" x2="81" y2="19" stroke="#ED8F34" strokeWidth="4" />
      </svg>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-[#FAF7F2] rounded-3xl p-6 sm:p-8 border border-charcoal/5 shadow-xl relative overflow-hidden select-none">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-charcoal/10 pb-6 mb-6">
        <div>
          <span className="inline-flex items-center gap-1 text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Play
          </span>
          <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
            Catch the Appalam!
          </h3>
          <p className="text-xs text-charcoal/60 font-light mt-1">
            Tap or click falling delicacies to increase your score before time runs out.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-white px-4 py-2 rounded-2xl border border-charcoal/5 shadow-sm flex items-center gap-2">
            <Trophy className="w-4 h-4 text-gold" />
            <div className="text-left">
              <p className="text-[10px] text-charcoal/50 uppercase font-bold tracking-widest leading-none">Best</p>
              <p className="font-mono font-black text-charcoal text-base">{highScore}</p>
            </div>
          </div>

          <div className="bg-white px-4 py-2 rounded-2xl border border-charcoal/5 shadow-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-primary" />
            <div className="text-left">
              <p className="text-[10px] text-charcoal/50 uppercase font-bold tracking-widest leading-none">Score</p>
              <p className="font-mono font-black text-primary text-base">{score}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Game Area */}
      <div
        ref={gameAreaRef}
        className="w-full h-[400px] bg-white rounded-2xl relative border border-charcoal/10 overflow-hidden shadow-inner flex items-center justify-center cursor-crosshair touch-none"
      >
        <AnimatePresence>
          {isPlaying && (
            <div className="absolute top-4 right-4 bg-charcoal/80 backdrop-blur text-white font-mono font-bold text-sm px-3 py-1.5 rounded-full z-20">
              ⏱️ {timeLeft}s
            </div>
          )}
        </AnimatePresence>

        {!isPlaying ? (
          <div className="text-center z-10 p-6 space-y-4 max-w-md">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto shadow animate-pulse">
              🍳
            </div>
            {timeLeft <= 0 ? (
              <div className="space-y-2">
                <h4 className="font-serif font-black text-xl text-charcoal">Game Over!</h4>
                <p className="text-sm text-charcoal/70">
                  Great job! You caught {score} points worth of sun-dried goodness!
                </p>
                {score >= highScore && score > 0 && (
                  <p className="text-xs text-gold font-bold flex items-center justify-center gap-1.5">
                    👑 New Personal Best!
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-charcoal/70 font-light leading-relaxed">
                Experience the satisfying crunch interactively! Catch as many Appalams and Vadagams as possible in 30 seconds. Perfect for quick finger exercise!
              </p>
            )}

            <button
              onClick={startGame}
              className="px-6 py-3 bg-primary text-white font-bold text-sm rounded-full tracking-wider uppercase transition-all duration-300 hover:bg-primary-dark shadow-md flex items-center gap-2 mx-auto active:scale-95 cursor-pointer"
            >
              {timeLeft <= 0 ? (
                <>
                  Play Again <RotateCcw className="w-4 h-4" />
                </>
              ) : (
                <>
                  Start Catching <Play className="w-4 h-4 fill-white stroke-none" />
                </>
              )}
            </button>
          </div>
        ) : (
          /* Falling items */
          <div className="absolute inset-0 overflow-hidden">
            {items.map((item) => (
              <motion.button
                key={item.id}
                onPointerDown={() => handleCatchItem(item.id, item.type)}
                style={{
                  position: 'absolute',
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: item.size,
                  height: item.size,
                  transform: `rotate(${item.rotation}deg)`,
                }}
                className="focus:outline-none transition-transform duration-75 active:scale-90"
                aria-label={`Catch falling ${item.type}`}
              >
                {renderItemSVG(item.type)}
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-center gap-6 mt-4 text-[10px] text-charcoal/50 uppercase font-bold tracking-wider">
        <span className="flex items-center gap-1.5">🟡 Nice Appalam (10 pts)</span>
        <span className="flex items-center gap-1.5">🟤 Onion Vadagam (15 pts)</span>
        <span className="flex items-center gap-1.5">🟠 Wheel Appalam (20 pts)</span>
      </div>
    </div>
  );
};
