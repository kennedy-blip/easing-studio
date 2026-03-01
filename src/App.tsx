import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Grid3X3, Layers, Move, Copy, Check } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type Point = { x: number; y: number };
type EasingPreset = {
  name: string;
  points: Point;
  description: string;
};

// --- Constants ---
const PRESETS: EasingPreset[] = [
  { name: 'Linear', points: { x: 0, y: 0 }, description: 'Constant speed' },
  { name: 'Ease', points: { x: 0.25, y: 0.1 }, description: 'Standard smooth' },
  { name: 'Ease In', points: { x: 0.42, y: 0 }, description: 'Slow start' },
  { name: 'Ease Out', points: { x: 0, y: 0.58 }, description: 'Slow end' },
  { name: 'Ease In Out', points: { x: 0.42, y: 0 }, description: 'Slow start & end' },
  { name: 'Back In', points: { x: 0.6, y: -0.28 }, description: 'Overshoot start' },
  { name: 'Back Out', points: { x: 0.175, y: 0.885 }, description: 'Overshoot end' },
  { name: 'Elastic', points: { x: 0.68, y: -0.55 }, description: 'Bouncy' },
  { name: 'Bounce', points: { x: 0.34, y: 1.56 }, description: 'Gravity bounce' },
];

const CANVAS_SIZE = 280;
const PADDING = 20;
const GRAPH_SIZE = CANVAS_SIZE - PADDING * 2;

// --- Helper Functions ---
const cubicBezier = (t: number, p0: number, p1: number, p2: number, p3: number) => {
  const oneMinusT = 1 - t;
  return (
    Math.pow(oneMinusT, 3) * p0 +
    3 * Math.pow(oneMinusT, 2) * t * p1 +
    3 * oneMinusT * Math.pow(t, 2) * p2 +
    Math.pow(t, 3) * p3
  );
};

// --- Components ---

const Header = () => (
  <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
        <Move className="w-5 h-5 text-white" />
      </div>
      <div>
        <h1 className="text-lg font-bold text-white tracking-tight">Motion Curves</h1>
        <p className="text-xs text-zinc-500">Cubic-Bezier Studio</p>
      </div>
    </div>
    <div className="flex items-center gap-4">
      <a href="#" className="text-sm text-zinc-400 hover:text-white transition-colors">Documentation</a>
      <a href="#" className="text-sm text-zinc-400 hover:text-white transition-colors">Presets</a>
      <button className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-all">
        Export CSS
      </button>
    </div>
  </header>
);

const CurveEditor = ({
  p1,
  p2,
  onChange,
}: {
  p1: Point;
  p2: Point;
  onChange: (p1: Point, p2: Point) => void;
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<'p1' | 'p2' | null>(null);

  const handleMouseMove = useCallback(
    (e: MouseEvent | React.MouseEvent) => {
      if (!dragging || !svgRef.current) return;

      const rect = svgRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left - PADDING;
      const y = e.clientY - rect.top - PADDING;

      // Clamp values to 0-1 range for the bezier logic, but allow visual overflow slightly if desired
      // Strict clamping for CSS compatibility
      const normalizedX = Math.max(0, Math.min(1, x / GRAPH_SIZE));
      const normalizedY = Math.max(0, Math.min(1, 1 - y / GRAPH_SIZE)); // Invert Y for standard math coords

      const newPoint = { x: normalizedX, y: normalizedY };

      if (dragging === 'p1') onChange(newPoint, p2);
      else onChange(p1, newPoint);
    },
    [dragging, p1, p2, onChange]
  );

  const handleMouseUp = useCallback(() => {
    setDragging(null);
  }, []);

  useEffect(() => {
    if (dragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, handleMouseMove, handleMouseUp]);

  // Calculate path
  const p1x = p1.x * GRAPH_SIZE + PADDING;
  const p1y = (1 - p1.y) * GRAPH_SIZE + PADDING;
  const p2x = p2.x * GRAPH_SIZE + PADDING;
  const p2y = (1 - p2.y) * GRAPH_SIZE + PADDING;

  const pathD = `M ${PADDING} ${CANVAS_SIZE - PADDING} C ${p1x} ${p1y}, ${p2x} ${p2y}, ${CANVAS_SIZE - PADDING} ${PADDING}`;

  return (
    <div className="relative select-none">
      <svg
        ref={svgRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="overflow-visible cursor-crosshair"
        onMouseMove={handleMouseMove}
      >
        {/* Grid */}
        <defs>
          <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-zinc-800" />
          </pattern>
        </defs>
        <rect width={CANVAS_SIZE} height={CANVAS_SIZE} fill="url(#grid)" />
        
        {/* Axis */}
        <line x1={PADDING} y1={CANVAS_SIZE - PADDING} x2={CANVAS_SIZE - PADDING} y2={CANVAS_SIZE - PADDING} stroke="currentColor" strokeWidth="2" className="text-zinc-600" />
        <line x1={PADDING} y1={CANVAS_SIZE - PADDING} x2={PADDING} y2={PADDING} stroke="currentColor" strokeWidth="2" className="text-zinc-600" />
        
        {/* Labels */}
        <text x={PADDING - 5} y={PADDING} className="text-[10px] fill-zinc-500">1.0</text>
        <text x={PADDING - 5} y={CANVAS_SIZE - PADDING + 10} className="text-[10px] fill-zinc-500">0.0</text>
        <text x={CANVAS_SIZE - PADDING - 10} y={CANVAS_SIZE - PADDING + 20} className="text-[10px] fill-zinc-500">1.0</text>
        <text x={PADDING - 15} y={CANVAS_SIZE - PADDING + 5} className="text-[10px] fill-zinc-500">0.0</text>

        {/* Curve */}
        <path d={pathD} fill="none" stroke="currentColor" strokeWidth="3" className="text-indigo-500 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]" strokeLinecap="round" />

        {/* Control Lines */}
        <line x1={PADDING} y1={CANVAS_SIZE - PADDING} x2={p1x} y2={p1y} stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" className="text-zinc-600" />
        <line x1={CANVAS_SIZE - PADDING} y1={PADDING} x2={p2x} y2={p2y} stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" className="text-zinc-600" />

        {/* Control Points */}
        <circle
          cx={p1x}
          cy={p1y}
          r="8"
          className="fill-zinc-900 stroke-indigo-500 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
          strokeWidth="2"
          onMouseDown={() => setDragging('p1')}
        />
        <circle
          cx={p2x}
          cy={p2y}
          r="8"
          className="fill-zinc-900 stroke-indigo-500 cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
          strokeWidth="2"
          onMouseDown={() => setDragging('p2')}
        />
      </svg>
    </div>
  );
};

const AnimationPreview = ({
  p1,
  p2,
  isPlaying,
  duration,
  showTrail,
  onTrailUpdate,
}: {
  p1: Point;
  p2: Point;
  isPlaying: boolean;
  duration: number;
  showTrail: boolean;
  onTrailUpdate?: (points: Point[]) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);
  const trailRef = useRef<Point[]>([]);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      return;
    }

    const animate = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;
      
      // Normalize time to 0-1 range based on duration
      let progress = (elapsed % duration) / duration;
      
      // Calculate eased value
      // p0 = (0,0), p3 = (1,1)
      const easedProgress = cubicBezier(progress, 0, p1.y, p2.y, 1);
      
      if (ballRef.current) {
        const translateX = easedProgress * 100; // Move 0-100%
        ballRef.current.style.transform = `translateX(${translateX}%)`;
        
        // Record trail
        if (showTrail && elapsed % 5 < 1) { // Sample every few frames
             // We need the actual pixel position
             const containerWidth = containerRef.current?.offsetWidth || 0;
             const ballSize = 32;
             const x = (easedProgress * (containerWidth - ballSize)) + (ballSize/2);
             
             // Add to trail (simple limit for performance)
             if (trailRef.current.length > 50) trailRef.current.shift();
             trailRef.current.push({ x, y: 0 }); // Y is constant in this 1D movement, but we could add 2D later
             
             if (onTrailUpdate) {
                 onTrailUpdate([...trailRef.current]);
             }
        }
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, duration, p1, p2, showTrail, onTrailUpdate]);

  // Reset when curve changes
  useEffect(() => {
    if (ballRef.current) {
       ballRef.current.style.transition = 'none';
       ballRef.current.style.transform = 'translateX(0%)';
    }
    trailRef.current = [];
    if (onTrailUpdate) onTrailUpdate([]);
    lastTimeRef.current = 0;
  }, [p1, p2, onTrailUpdate]);

  return (
    <div ref={containerRef} className="relative h-32 bg-zinc-900/50 rounded-xl border border-zinc-800 overflow-hidden">
      <div className="absolute inset-0 flex items-center px-4">
        <div className="w-full h-0.5 bg-zinc-800 relative">
             {/* Grid lines for preview */}
             <div className="absolute inset-0 flex justify-between px-0">
                 {[...Array(5)].map((_, i) => (
                     <div key={i} className="w-px h-2 bg-zinc-700 -mt-1" />
                 ))}
             </div>
        </div>
      </div>
      <div
        ref={ballRef}
        className="absolute left-4 top-1/2 -mt-4 w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 shadow-lg shadow-indigo-500/30 will-change-transform"
        style={{ marginLeft: '-16px' }} // Center the ball on the start line
      />
    </div>
  );
};

const PresetCard = ({ preset, onClick, isActive }: { preset: EasingPreset; onClick: () => void; isActive: boolean }) => (
  <button
    onClick={onClick}
    className={cn(
      "flex flex-col items-start p-4 rounded-xl border text-left transition-all duration-200 group hover:border-zinc-600",
      isActive ? "bg-zinc-800/50 border-indigo-500/50" : "bg-zinc-900/30 border-zinc-800 hover:bg-zinc-800/30"
    )}
  >
    <div className="flex items-center justify-between w-full mb-2">
      <span className="font-medium text-zinc-200 group-hover:text-white">{preset.name}</span>
      {isActive && <div className="w-2 h-2 rounded-full bg-indigo-500" />}
    </div>
    <div className="text-xs text-zinc-500 mb-3">{preset.description}</div>
    
    {/* Mini Curve Visual */}
    <svg width="100%" height="40" viewBox="0 0 100 100" preserveAspectRatio="none" className="overflow-visible opacity-50 group-hover:opacity-100 transition-opacity">
        <path 
            d={`M 0 100 C ${preset.points.x * 100} ${(1 - preset.points.y) * 100}, ${(1 - preset.points.x) * 100} ${preset.points.y * 100}, 100 0`} 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="4" 
            className="text-indigo-500"
            vectorEffect="non-scaling-stroke"
        />
    </svg>
  </button>
);

export default function App() {
  const [p1, setP1] = useState<Point>({ x: 0.25, y: 0.1 });
  const [p2, setP2] = useState<Point>({ x: 0.25, y: 1.0 });
  const [isPlaying, setIsPlaying] = useState(true);
  const [duration, setDuration] = useState(2000);
  const [showTrail, setShowTrail] = useState(true);
  const [trailPoints, setTrailPoints] = useState<Point[]>([]);
  const [activePreset, setActivePreset] = useState<string>('Custom');
  const [copied, setCopied] = useState(false);

  const handleCurveChange = (newP1: Point, newP2: Point) => {
    setP1(newP1);
    setP2(newP2);
    setActivePreset('Custom');
  };

  const applyPreset = (preset: EasingPreset) => {
    // Standard CSS cubic-bezier usually maps P1 and P2 to the control points relative to start (0,0) and end (1,1)
    // But standard notation is `cubic-bezier(x1, y1, x2, y2)` where P0=(0,0) and P3=(1,1).
    // The PRESET data structure currently just stores one point to simplify, let's adjust logic.
    // Actually, standard presets have specific values.
    
    // Let's define full P1/P2 for presets to be accurate
    const fullPresets: Record<string, { p1: Point; p2: Point }> = {
      'Linear': { p1: { x: 0, y: 0 }, p2: { x: 1, y: 1 } },
      'Ease': { p1: { x: 0.25, y: 0.1 }, p2: { x: 0.25, y: 1.0 } },
      'Ease In': { p1: { x: 0.42, y: 0 }, p2: { x: 1, y: 1 } },
      'Ease Out': { p1: { x: 0, y: 0 }, p2: { x: 0.58, y: 1 } },
      'Ease In Out': { p1: { x: 0.42, y: 0 }, p2: { x: 0.58, y: 1 } },
      'Back In': { p1: { x: 0.6, y: -0.28 }, p2: { x: 0.735, y: 0.045 } }, // Approx
      'Back Out': { p1: { x: 0.175, y: 0.885 }, p2: { x: 0.32, y: 1.275 } }, // Approx
      'Elastic': { p1: { x: 0.68, y: -0.55 }, p2: { x: 0.265, y: 1.55 } },
      'Bounce': { p1: { x: 0.34, y: 1.56 }, p2: { x: 0.64, y: 1 } },
    };

    const target = fullPresets[preset.name] || { p1: { x: 0, y: 0 }, p2: { x: 1, y: 1 } };
    setP1(target.p1);
    setP2(target.p2);
    setActivePreset(preset.name);
  };

  const cssValue = `cubic-bezier(${p1.x.toFixed(2)}, ${p1.y.toFixed(2)}, ${p2.x.toFixed(2)}, ${p2.y.toFixed(2)})`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(`transition-timing-function: ${cssValue};`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 font-sans selection:bg-indigo-500/30">
      <Header />

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Editor & Visuals */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Curve Editor Card */}
          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                <Grid3X3 className="w-5 h-5 text-indigo-400" />
                Curve Editor
              </h2>
              <div className="flex gap-2">
                 <button 
                    onClick={() => { setP1({x:0.25, y:0.1}); setP2({x:0.25, y:1}); setActivePreset('Ease'); }}
                    className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
                    title="Reset"
                 >
                    <RotateCcw className="w-4 h-4" />
                 </button>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-8 items-center justify-center">
              <div className="relative">
                <CurveEditor p1={p1} p2={p2} onChange={handleCurveChange} />
              </div>
              
              <div className="w-full md:w-48 space-y-4">
                <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">X1</label>
                    <input 
                        type="number" 
                        step="0.01" 
                        value={p1.x.toFixed(2)} 
                        onChange={(e) => handleCurveChange({ ...p1, x: parseFloat(e.target.value) }, p2)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Y1</label>
                    <input 
                        type="number" 
                        step="0.01" 
                        value={p1.y.toFixed(2)} 
                        onChange={(e) => handleCurveChange({ ...p1, y: parseFloat(e.target.value) }, p2)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">X2</label>
                    <input 
                        type="number" 
                        step="0.01" 
                        value={p2.x.toFixed(2)} 
                        onChange={(e) => handleCurveChange(p1, { ...p2, x: parseFloat(e.target.value) })}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Y2</label>
                    <input 
                        type="number" 
                        step="0.01" 
                        value={p2.y.toFixed(2)} 
                        onChange={(e) => handleCurveChange(p1, { ...p2, y: parseFloat(e.target.value) })}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>
              </div>
            </div>
          </section>

          {/* Preview Section */}
          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    <Play className="w-5 h-5 text-indigo-400" />
                    Live Preview
                </h2>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => setIsPlaying(!isPlaying)}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                            isPlaying ? "bg-indigo-600 text-white hover:bg-indigo-500" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                        )}
                    >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        {isPlaying ? 'Pause' : 'Play'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Custom Curve Preview */}
                <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-zinc-400">Custom Curve</span>
                        <span className="font-mono text-indigo-400">{duration}ms</span>
                    </div>
                    <AnimationPreview 
                        p1={p1} 
                        p2={p2} 
                        isPlaying={isPlaying} 
                        duration={duration}
                        showTrail={showTrail}
                        onTrailUpdate={setTrailPoints}
                    />
                    {/* Trail Visualization */}
                    {showTrail && (
                        <div className="h-2 w-full bg-zinc-900/50 rounded-full overflow-hidden relative">
                            <div className="absolute inset-0 flex">
                                {trailPoints.map((pt, i) => (
                                    <div 
                                        key={i} 
                                        className="absolute w-1 h-full bg-indigo-500/30"
                                        style={{ left: `${(pt.x / 400) * 100}%` }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Linear Comparison */}
                <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-zinc-400">Linear (Reference)</span>
                        <span className="font-mono text-zinc-500">{duration}ms</span>
                    </div>
                    <AnimationPreview 
                        p1={{x:0, y:0}} 
                        p2={{x:1, y:1}} 
                        isPlaying={isPlaying} 
                        duration={duration}
                        showTrail={false}
                    />
                </div>
            </div>

            {/* Trail Toggle */}
            <div className="mt-6 flex items-center gap-3">
                <button 
                    onClick={() => setShowTrail(!showTrail)}
                    className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors border",
                        showTrail 
                            ? "bg-indigo-500/10 border-indigo-500/50 text-indigo-400" 
                            : "bg-zinc-800 border-zinc-700 text-zinc-400"
                    )}
                >
                    <Layers className="w-3.5 h-3.5" />
                    Motion Trails
                </button>
                <input 
                    type="range" 
                    min="500" 
                    max="5000" 
                    step="100" 
                    value={duration} 
                    onChange={(e) => setDuration(parseInt(e.target.value))}
                    className="w-32 accent-indigo-500"
                />
                <span className="text-xs text-zinc-500">Speed Control</span>
            </div>
          </section>
        </div>

        {/* Right Column: Presets & Code */}
        <div className="lg:col-span-5 space-y-8">
            
            {/* CSS Output */}
            <section className="bg-gradient-to-br from-zinc-900 to-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4">CSS Output</h2>
                <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl opacity-20 group-hover:opacity-40 transition duration-500 blur"></div>
                    <div className="relative bg-zinc-950 rounded-xl p-4 font-mono text-sm text-indigo-300 overflow-x-auto">
                        <code>transition-timing-function: {cssValue};</code>
                        <button 
                            onClick={copyToClipboard}
                            className="absolute top-3 right-3 p-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                    <div className="bg-zinc-900/50 rounded-lg p-3 border border-zinc-800/50">
                        <div className="text-xs text-zinc-500 mb-1">Duration</div>
                        <div className="text-white font-medium">{duration}ms</div>
                    </div>
                    <div className="bg-zinc-900/50 rounded-lg p-3 border border-zinc-800/50">
                        <div className="text-xs text-zinc-500 mb-1">Active Preset</div>
                        <div className="text-white font-medium">{activePreset}</div>
                    </div>
                </div>
            </section>

            {/* Presets Grid */}
            <section>
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-zinc-400" />
                    Presets
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PRESETS.map((preset) => (
                        <PresetCard 
                            key={preset.name} 
                            preset={preset} 
                            isActive={activePreset === preset.name}
                            onClick={() => applyPreset(preset)} 
                        />
                    ))}
                </div>
            </section>
        </div>
      </main>
    </div>
  );
}
