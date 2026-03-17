/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Trophy, Play, RotateCcw, Pause, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Constants
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const MIN_SPEED = 60;
const SPEED_INCREMENT = 5;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [gameStarted, setGameStarted] = useState(false);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem('snakeHighScore');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  // Save high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('snakeHighScore', score.toString());
    }
  }, [score, highScore]);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Check if food spawned on snake
      const onSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood({ x: 5, y: 5 });
    setDirection('RIGHT');
    setIsGameOver(false);
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setIsPaused(false);
    setGameStarted(true);
  };

  const moveSnake = useCallback(() => {
    if (isPaused || isGameOver) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check wall collision
      if (
        newHead.x < 0 || 
        newHead.x >= GRID_SIZE || 
        newHead.y < 0 || 
        newHead.y >= GRID_SIZE
      ) {
        setIsGameOver(true);
        return prevSnake;
      }

      // Check self collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
        setSpeed(prev => Math.max(MIN_SPEED, INITIAL_SPEED - Math.floor(score / 50) * SPEED_INCREMENT));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, generateFood, score]);

  // Game Loop
  useEffect(() => {
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [moveSnake, speed]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': setIsPaused(p => !p); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  // Draw Game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear background
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines (subtle)
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw Food
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff4444';
    ctx.fillStyle = '#ff4444';
    ctx.beginPath();
    ctx.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      cellSize / 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Draw Snake
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      ctx.shadowBlur = isHead ? 20 : 10;
      ctx.shadowColor = '#00ff88';
      ctx.fillStyle = isHead ? '#00ff88' : '#00cc6a';
      
      // Rounded rectangle for snake segments
      const x = segment.x * cellSize + 2;
      const y = segment.y * cellSize + 2;
      const size = cellSize - 4;
      const radius = isHead ? 6 : 4;
      
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.fill();

      // Eyes for the head
      if (isHead) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#000';
        const eyeSize = 2;
        if (direction === 'RIGHT' || direction === 'LEFT') {
          ctx.fillRect(x + size * 0.7, y + size * 0.2, eyeSize, eyeSize);
          ctx.fillRect(x + size * 0.7, y + size * 0.7, eyeSize, eyeSize);
        } else {
          ctx.fillRect(x + size * 0.2, y + size * 0.2, eyeSize, eyeSize);
          ctx.fillRect(x + size * 0.7, y + size * 0.2, eyeSize, eyeSize);
        }
      }
    });

    // Reset shadow for other drawings
    ctx.shadowBlur = 0;
  }, [snake, food, direction]);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans flex flex-col items-center justify-center p-4">
      {/* Header */}
      <div className="w-full max-w-md flex justify-between items-end mb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter italic text-transparent bg-clip-text bg-gradient-to-r from-[#00ff88] to-[#00cc6a] uppercase">
            Neon Snake
          </h1>
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40">Retro Pro Edition</p>
        </div>
        <div className="flex gap-4">
          <div className="text-right">
            <p className="text-[10px] font-mono uppercase text-white/40 mb-1">Score</p>
            <p className="text-2xl font-mono leading-none">{score.toString().padStart(4, '0')}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-mono uppercase text-white/40 mb-1 flex items-center justify-end gap-1">
              <Trophy size={10} /> High
            </p>
            <p className="text-2xl font-mono leading-none text-[#00ff88]">{highScore.toString().padStart(4, '0')}</p>
          </div>
        </div>
      </div>

      {/* Game Container */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-[#00ff88] to-[#00cc6a] rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
        <div className="relative bg-[#0a0a0a] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="max-w-full h-auto aspect-square"
          />

          {/* Overlays */}
          <AnimatePresence>
            {(!gameStarted || isGameOver || isPaused) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-8 text-center"
              >
                {!gameStarted ? (
                  <>
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="mb-8"
                    >
                      <div className="w-20 h-20 rounded-full border-2 border-[#00ff88] flex items-center justify-center mb-4 mx-auto">
                        <Play size={32} className="text-[#00ff88] ml-1" />
                      </div>
                      <h2 className="text-2xl font-bold mb-2">Ready to Strike?</h2>
                      <p className="text-white/60 text-sm max-w-[200px]">Use arrow keys to move. Eat red dots to grow.</p>
                    </motion.div>
                    <button
                      onClick={resetGame}
                      className="px-8 py-3 bg-[#00ff88] text-black font-bold rounded-full hover:scale-105 active:scale-95 transition-transform"
                    >
                      START GAME
                    </button>
                  </>
                ) : isGameOver ? (
                  <>
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="mb-8"
                    >
                      <h2 className="text-4xl font-black text-[#ff4444] mb-2 italic uppercase">Game Over</h2>
                      <p className="text-white/60 mb-4">Final Score: {score}</p>
                      {score >= highScore && score > 0 && (
                        <p className="text-[#00ff88] text-sm font-bold flex items-center justify-center gap-2">
                          <Trophy size={16} /> NEW HIGH SCORE!
                        </p>
                      )}
                    </motion.div>
                    <button
                      onClick={resetGame}
                      className="flex items-center gap-2 px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 active:scale-95 transition-transform"
                    >
                      <RotateCcw size={20} /> TRY AGAIN
                    </button>
                  </>
                ) : isPaused ? (
                  <>
                    <h2 className="text-3xl font-black mb-6 italic uppercase">Paused</h2>
                    <button
                      onClick={() => setIsPaused(false)}
                      className="px-8 py-3 bg-[#00ff88] text-black font-bold rounded-full hover:scale-105 active:scale-95 transition-transform"
                    >
                      RESUME
                    </button>
                  </>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Controls / Footer */}
      <div className="w-full max-w-md mt-8 grid grid-cols-2 gap-8">
        {/* Mobile/Visual Controls */}
        <div className="flex flex-col items-center">
          <p className="text-[10px] font-mono uppercase text-white/20 mb-4 tracking-widest">Controls</p>
          <div className="grid grid-cols-3 gap-2">
            <div />
            <ControlButton icon={<ChevronUp />} onClick={() => direction !== 'DOWN' && setDirection('UP')} />
            <div />
            <ControlButton icon={<ChevronLeft />} onClick={() => direction !== 'RIGHT' && setDirection('LEFT')} />
            <ControlButton icon={<Pause />} onClick={() => setIsPaused(p => !p)} />
            <ControlButton icon={<ChevronRight />} onClick={() => direction !== 'LEFT' && setDirection('RIGHT')} />
            <div />
            <ControlButton icon={<ChevronDown />} onClick={() => direction !== 'UP' && setDirection('DOWN')} />
            <div />
          </div>
        </div>

        {/* Stats */}
        <div className="flex flex-col justify-center border-l border-white/10 pl-8">
          <div className="mb-4">
            <p className="text-[10px] font-mono uppercase text-white/40 mb-1">Speed</p>
            <div className="flex items-center gap-2">
              <div className="h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-[#00ff88]"
                  initial={{ width: 0 }}
                  animate={{ width: `${((INITIAL_SPEED - speed) / (INITIAL_SPEED - MIN_SPEED)) * 100}%` }}
                />
              </div>
              <span className="text-xs font-mono text-[#00ff88]">LVL {Math.floor(score / 50) + 1}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase text-white/40 mb-1">Status</p>
            <p className={`text-xs font-mono ${isPaused ? 'text-yellow-400' : 'text-[#00ff88]'}`}>
              {isPaused ? 'PAUSED' : 'ACTIVE'}
            </p>
          </div>
        </div>
      </div>

      <footer className="mt-12 text-[10px] font-mono text-white/20 uppercase tracking-[0.3em]">
        Designed for Google AI Studio
      </footer>
    </div>
  );
}

function ControlButton({ icon, onClick }: { icon: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-12 h-12 flex items-center justify-center bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 active:scale-90 transition-all text-white/60 hover:text-white"
    >
      {icon}
    </button>
  );
}
