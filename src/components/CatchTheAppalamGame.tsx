import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Award } from 'lucide-react';

interface FallingItem {
  id: number;
  x: number; // percentage 0 to 100
  y: number; // pixels from top
  speed: number;
  size: number;
  type: 'appalam' | 'vadagam' | 'wheel';
  angle: number;
  spin: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

export const CatchTheAppalamGame: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [gameOver, setGameOver] = useState(false);

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number | null>(null);
  const lastSpawnTime = useRef<number>(0);
  const itemIdCounter = useRef<number>(0);
  const particleIdCounter = useRef<number>(0);

  // Load High Score
  useEffect(() => {
    const savedHighScore = localStorage.getItem('catch_appalam_high_score');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Update High Score on Game Over
  useEffect(() => {
    if (gameOver && score > highScore) {
      setHighScore(score);
      localStorage.setItem('catch_appalam_high_score', score.toString());
    }
  }, [gameOver, score, highScore]);

  // Game timer countdown
  useEffect(() => {
    let timer: number | undefined;
    if (isPlaying && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsPlaying(false);
            setGameOver(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) window.clearInterval(timer);
    };
  }, [isPlaying, timeLeft]);

  // Main Game Loop using requestAnimationFrame for perfect 60fps performance
  const updateGame = (time: number) => {
    if (!isPlaying) return;

    // 1. Spawn Items
    const spawnInterval = Math.max(400, 1000 - score * 10); // Spawn faster as score increases
    if (time - lastSpawnTime.current > spawnInterval) {
      const types: ('appalam' | 'vadagam' | 'wheel')[] = ['appalam', 'vadagam', 'wheel'];
      const randomType = types[Math.floor(Math.random() * types.length)];

      const newItem: FallingItem = {
        id: itemIdCounter.current++,
        x: Math.random() * 85 + 5, // Keep within 5% - 90% bounds
        y: -50,
        speed: Math.random() * 2.5 + 2.5 + (score * 0.05), // Speeds up as score increases
        size: Math.random() * 20 + 45, // 45px to 65px
        type: randomType,
        angle: Math.random() * 360,
        spin: (Math.random() - 0.5) * 4,
      };

      setItems((prev) => [...prev, newItem]);
      lastSpawnTime.current = time;
    }

    // 2. Move Items and detect boundary leaks
    setItems((prevItems) => {
      const updated: FallingItem[] = [];
      const areaHeight = gameAreaRef.current?.clientHeight || 500;

      for (const item of prevItems) {
        const nextY = item.y + item.speed;
        // Keep item if it hasn't fallen off screen
        if (nextY < areaHeight + 50) {
          updated.push({
            ...item,
            y: nextY,
            angle: item.angle + item.spin,
          });
        }
      }
      return updated;
    });

    // 3. Move Particles
    setParticles((prevParticles) => {
      const updated: Particle[] = [];
      for (const p of prevParticles) {
        const nextY = p.y + p.vy;
        const nextX = p.x + p.vx;
        const nextVy = p.vy + 0.15; // Gravity effect
        if (p.size > 0.5) {
          updated.push({
            ...p,
            x: nextX,
            y: nextY,
            vy: nextVy,
            size: p.size * 0.95, // Shrink
          });
        }
      }
      return updated;
    });

    requestRef.current = requestAnimationFrame(updateGame);
  };

  // Start & Stop Game loop listeners
  useEffect(() => {
    if (isPlaying) {
      lastSpawnTime.current = performance.now();
      requestRef.current = requestAnimationFrame(updateGame);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    }
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying]);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setItems([]);
    setParticles([]);
    setGameOver(false);
    setIsPlaying(true);
  };

  const handleItemCatch = (e: React.MouseEvent | React.TouchEvent, item: FallingItem) => {
    e.preventDefault();
    e.stopPropagation();

    // Remove item
    setItems((prev) => prev.filter((i) => i.id !== item.id));

    // Calculate score add-ons based on rarity/difficulty
    let points = 10;
    let particleColor = '#E9B755'; // Golden/Appalam color

    if (item.type === 'vadagam') {
      points = 20;
      particleColor = '#9C5D24'; // Vadagam brown
    } else if (item.type === 'wheel') {
      points = 15;
      particleColor = '#ED8F34'; // Wheel orange
    }

    setScore((prev) => prev + points);

    // Create pop particles
    const areaRect = gameAreaRef.current?.getBoundingClientRect();
    if (areaRect) {
      // Get click/touch coordinate relative to game area
      let clientX = 0;
      let clientY = 0;

      if ('touches' in e && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else if ('clientX' in e) {
        clientX = e.clientX;
        clientY = e.clientY;
      }

      const relativeX = clientX - areaRect.left;
      const relativeY = clientY - areaRect.top;

      const newParticles: Particle[] = Array.from({ length: 8 }).map(() => {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 2;
        return {
          id: particleIdCounter.current++,
          x: relativeX,
          y: relativeY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2, // Slight upward burst
          color: particleColor,
          size: Math.random() * 4 + 4,
        };
      });

      setParticles((prev) => [...prev, ...newParticles]);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-charcoal/5 overflow-hidden select-none">
      <div className="flex justify-between items-center mb-4 border-b border-charcoal/5 pb-4">
        <div>
          <h4 className="font-serif font-black text-xl text-charcoal flex items-center gap-2">
            <span>🎮</span> Catch the Appalam
          </h4>
          <p className="text-[11px] text-charcoal/50 uppercase tracking-widest font-bold">
            Interactive Mini-Game
          </p>
        </div>
        <div className="flex gap-4 items-center">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-charcoal/40 block">Time Left</span>
            <span className={`text-xl font-bold font-mono ${timeLeft <= 5 ? 'text-primary animate-pulse' : 'text-charcoal'}`}>
              {timeLeft}s
            </span>
          </div>
          <div className="text-right border-l border-charcoal/10 pl-4">
            <span className="text-[10px] uppercase font-bold text-charcoal/40 block">High Score</span>
            <span className="text-xl font-bold text-gold flex items-center gap-1 justify-end">
              <Award className="w-4 h-4" /> {highScore}
            </span>
          </div>
        </div>
      </div>

      {/* Game Play Area container */}
      <div
        ref={gameAreaRef}
        className="h-80 w-full bg-cream-dark/30 rounded-2xl relative overflow-hidden border border-charcoal/10 cursor-crosshair touch-none"
      >
        {/* Soft background grid pattern */}
        <div className="absolute inset-0 opacity-5 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]" />

        {/* Start Game Overlay */}
        {!isPlaying && !gameOver && (
          <div className="absolute inset-0 bg-charcoal/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 z-30">
            <div className="space-y-4 max-w-sm">
              <span className="text-4xl block animate-bounce">🍳</span>
              <h5 className="font-serif font-bold text-cream text-2xl">
                Ready, Chef?
              </h5>
              <p className="text-xs text-cream/75 leading-relaxed">
                Appalams, Vadagams, and Wheels are falling! Tap or click on them to crisp them up and score points before the time runs out!
              </p>
              <div className="flex justify-center gap-6 py-2 text-[10px] font-bold text-cream-dark uppercase tracking-wider">
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-gold" /> Appalam (10pts)</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Wheel (15pts)</span>
                <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-800" /> Vadagam (20pts)</span>
              </div>
              <button
                onClick={startGame}
                className="mx-auto py-3 px-6 rounded-full bg-primary text-white font-bold text-sm uppercase tracking-wider shadow-lg hover:bg-primary-dark transition-all duration-200 flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Start Cooking!
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 bg-charcoal/90 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 z-30">
            <div className="space-y-4">
              <span className="text-4xl block">🏆</span>
              <h5 className="font-serif font-black text-cream text-3xl">
                Time's Up!
              </h5>
              <p className="text-xs text-cream/70">
                You've fried some standard quality delicacies.
              </p>
              <div className="bg-white/10 rounded-2xl p-4 inline-block border border-white/10">
                <span className="text-[10px] text-cream/55 uppercase tracking-widest font-bold block">Final Score</span>
                <span className="text-4xl font-black text-gold">{score}</span>
                {score >= highScore && score > 0 && (
                  <span className="text-[9px] bg-gold text-charcoal font-bold px-2 py-0.5 rounded-full block mt-2 uppercase tracking-wider">
                    🎉 New High Score!
                  </span>
                )}
              </div>
              <div>
                <button
                  onClick={startGame}
                  className="mx-auto py-3 px-6 rounded-full bg-primary text-white font-bold text-sm uppercase tracking-wider shadow-lg hover:bg-primary-dark transition-all duration-200 flex items-center gap-2 active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Try Again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Falling items rendering */}
        {items.map((item) => (
          <div
            key={item.id}
            onMouseDown={(e) => handleItemCatch(e, item)}
            onTouchStart={(e) => handleItemCatch(e, item)}
            style={{
              position: 'absolute',
              left: `${item.x}%`,
              top: `${item.y}px`,
              width: `${item.size}px`,
              height: `${item.size}px`,
              transform: `rotate(${item.angle}deg)`,
              cursor: 'pointer',
              zIndex: 10,
            }}
            className="select-none active:scale-90 transition-transform duration-75"
          >
            {item.type === 'appalam' && (
              <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="filter drop-shadow-md">
                <circle cx="50" cy="50" r="45" fill="#E9B755" stroke="#9E690E" strokeWidth="2" />
                <circle cx="50" cy="50" r="40" fill="#F9D788" opacity="0.4" />
                <circle cx="35" cy="35" r="5" fill="#FFF3D4" opacity="0.6" />
                <circle cx="65" cy="45" r="4" fill="#FFF3D4" opacity="0.6" />
                <circle cx="48" cy="68" r="6" fill="#FFF3D4" opacity="0.6" />
              </svg>
            )}

            {item.type === 'vadagam' && (
              <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="filter drop-shadow-md">
                <path d="M50 5 C75 5, 95 25, 95 50 C95 75, 75 95, 50 95 C25 95, 5 75, 5 50 C5 25, 25 5, 50 5 Z" fill="#9C5D24" stroke="#4A2004" strokeWidth="2" />
                <rect x="25" y="30" width="15" height="6" rx="1.5" transform="rotate(15 25 30)" fill="#6C2E1A" />
                <rect x="55" y="60" width="18" height="7" rx="2" transform="rotate(-35 55 60)" fill="#6C2E1A" />
                <circle cx="45" cy="40" r="4" fill="#1C140E" />
                <circle cx="58" cy="32" r="3" fill="#1C140E" />
              </svg>
            )}

            {item.type === 'wheel' && (
              <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="filter drop-shadow-md">
                <circle cx="50" cy="50" r="44" stroke="#ED8F34" strokeWidth="6" fill="none" />
                <circle cx="50" cy="50" r="14" stroke="#ED8F34" strokeWidth="4" fill="none" />
                <line x1="50" y1="6" x2="50" y2="94" stroke="#ED8F34" strokeWidth="6" />
                <line x1="6" y1="50" x2="94" y2="50" stroke="#ED8F34" strokeWidth="6" />
                <line x1="18.5" y1="18.5" x2="81.5" y2="81.5" stroke="#ED8F34" strokeWidth="5" />
                <line x1="18.5" y1="81.5" x2="81.5" y2="18.5" stroke="#ED8F34" strokeWidth="5" />
              </svg>
            )}
          </div>
        ))}

        {/* Particles rendering */}
        {particles.map((p) => (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: `${p.x}px`,
              top: `${p.y}px`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              borderRadius: '50%',
              pointerEvents: 'none',
              transform: 'translate(-50%, -50%)',
              zIndex: 20,
            }}
          />
        ))}

        {/* Bottom instructions overlay during gameplay */}
        {isPlaying && (
          <div className="absolute bottom-2 left-0 right-0 text-center pointer-events-none">
            <span className="text-[10px] bg-charcoal/60 text-cream px-3 py-1 rounded-full backdrop-blur-md uppercase tracking-wider font-bold">
              ⚡ Tap elements to fry! ⚡
            </span>
          </div>
        )}
      </div>

      {/* Score Tracker Board */}
      <div className="mt-4 flex justify-between items-center bg-cream/50 rounded-xl p-3 border border-charcoal/5">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔥</span>
          <span className="text-xs text-charcoal/70 font-semibold uppercase tracking-wider">Current Score</span>
        </div>
        <span className="text-2xl font-black text-primary font-mono">{score}</span>
      </div>
    </div>
  );
};
