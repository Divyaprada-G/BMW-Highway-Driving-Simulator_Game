/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from "react";
import { 
  Zap, Gauge, Compass, ShieldAlert, Navigation, 
  Flame, HelpCircle, Trophy, Lightbulb, Play, AlertCircle 
} from "lucide-react";
import { GameMode, CameraView, TransmissionType } from "../types";
import { gameEngine } from "../game";

interface DashboardProps {
  telemetry: any;
  onExitMode: () => void;
  onCameraChange: (cam: CameraView) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  telemetry, 
  onExitMode, 
  onCameraChange 
}) => {
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const nearMissTimerRef = useRef<number | null>(null);
  const [showNearMissAlert, setShowNearMissAlert] = useState(false);
  const [prevNearMissCount, setPrevNearMissCount] = useState(0);

  // Near miss combo trigger watcher
  useEffect(() => {
    if (telemetry.nearMissCount > prevNearMissCount) {
      setPrevNearMissCount(telemetry.nearMissCount);
      setShowNearMissAlert(true);

      if (nearMissTimerRef.current) clearTimeout(nearMissTimerRef.current);
      nearMissTimerRef.current = window.setTimeout(() => {
        setShowNearMissAlert(false);
      }, 1500);
    }
  }, [telemetry.nearMissCount, prevNearMissCount]);

  // Mini-map rendering loop on canvas
  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frameId: number;

    const drawMap = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw map background
      ctx.fillStyle = "rgba(10, 15, 30, 0.75)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw highway lane boundaries (centered)
      const roadW = 110;
      const startX = (canvas.width - roadW) / 2;
      ctx.strokeStyle = "rgba(40, 150, 255, 0.45)";
      ctx.lineWidth = 2.5;

      // Solid outer borders
      ctx.strokeRect(startX, -5, roadW, canvas.height + 10);

      // Lane dividers (X positions relative to lane index)
      const laneWidth = roadW / 4;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 12]);

      for (let i = 1; i < 4; i++) {
        const dividerX = startX + i * laneWidth;
        ctx.beginPath();
        ctx.moveTo(dividerX, 0);
        ctx.lineTo(dividerX, canvas.height);
        ctx.stroke();
      }
      ctx.setLineDash([]); // Reset line dash

      // Player Arrow Position (fixed visually in lower-third)
      const playerY = canvas.height * 0.78;
      // Map player position
      const pX = startX + roadW / 2 + (gameEngine.lateralX / 7.5) * (roadW / 2);

      // Draw glowing pulse for player
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#38bdf8";

      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(pX, playerY - 8);
      ctx.lineTo(pX - 6, playerY + 6);
      ctx.lineTo(pX, playerY + 3);
      ctx.lineTo(pX + 6, playerY + 6);
      ctx.closePath();
      ctx.fill();

      // Draw Traffic Obstacles relative to player position
      gameEngine.trafficCars.forEach((car) => {
        const carDistZ = car.z - gameEngine.absoluteZ; // delta meters
        // Scale distance to map pixels (e.g. 1m = 1.2px)
        const carY = playerY - carDistZ * 1.35;

        // Skip rendering if far outside map box
        if (carY < 0 || carY > canvas.height) return;

        // Map lateral coordinate
        const carX = startX + roadW / 2 + (car.x / 7.5) * (roadW / 2);

        // Draw car indicators
        ctx.shadowBlur = 6;
        ctx.shadowColor = car.type === "emergency" ? "#ef4444" : "#f97316";
        ctx.fillStyle = car.type === "emergency" ? "#ef4444" : "#f59e0b";

        ctx.fillRect(carX - 4, carY - 6, 8, 12);
      });

      // Clear shadows
      ctx.shadowBlur = 0;

      frameId = requestAnimationFrame(drawMap);
    };

    drawMap();

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div id="game_dashboard_panel" className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 font-sans text-slate-100 z-10 select-none">
      
      {/* 1. TOP HEADER INFORMATION BAR */}
      <div className="flex justify-between items-start w-full">
        <div className="flex flex-col gap-1 pointer-events-auto bg-slate-950/80 backdrop-blur-md px-5 py-3 rounded-xl border border-slate-800/80 shadow-2xl">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <h2 className="text-sm font-semibold tracking-wider text-cyan-400 uppercase">
              BMW M5 Competition
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono tracking-tight">
            SYSTEM STATUS: ONLINE
          </span>
        </div>

        {/* Challenge Stats HUD */}
        {telemetry.mode !== GameMode.Menu && (
          <div className="flex items-center gap-4 bg-slate-950/85 backdrop-blur-md px-6 py-3 rounded-2xl border border-slate-800 shadow-2xl">
            {/* Score info */}
            <div className="flex flex-col text-right pr-4 border-r border-slate-800">
              <span className="text-xs text-slate-500 font-mono tracking-wider uppercase">Score</span>
              <span className="text-xl font-bold font-mono text-cyan-400">
                {telemetry.score.toLocaleString()}
              </span>
            </div>

            {/* Score multiplier */}
            <div className="flex flex-col text-center pr-4 border-r border-slate-800">
              <span className="text-xs text-slate-500 font-mono tracking-wider uppercase">Combo</span>
              <span className={`text-xl font-black font-mono transition-transform duration-100 ${telemetry.multiplier > 1 ? "text-emerald-400 scale-110" : "text-slate-400"}`}>
                x{telemetry.multiplier}
              </span>
            </div>

            {/* Special Mode Counter Rules */}
            {telemetry.mode === GameMode.TimeTrial && (
              <div className="flex flex-col pl-1 items-center">
                <span className="text-xs text-slate-500 font-mono tracking-wider uppercase">Time Limit</span>
                <span className={`text-xl font-bold font-mono ${gameEngine.scoreState.timeRemaining <= 10 ? "text-rose-500 animate-pulse" : "text-amber-400"}`}>
                  {Math.round(gameEngine.scoreState.timeRemaining)}s
                </span>
              </div>
            )}

            {telemetry.mode === GameMode.DistanceChallenge && (
              <div className="flex flex-col pl-1 items-center">
                <span className="text-xs text-slate-500 font-mono tracking-wider uppercase">Fuel Liter</span>
                <div className="flex items-center gap-2">
                  <Flame className={`w-4 h-4 ${telemetry.fuel < 20 ? "text-rose-500 animate-bounce" : "text-orange-400"}`} />
                  <span className={`text-xl font-bold font-mono ${telemetry.fuel < 20 ? "text-rose-500" : "text-orange-400"}`}>
                    {telemetry.fuel}%
                  </span>
                </div>
              </div>
            )}

            <button 
              id="btn_quit_game"
              onClick={onExitMode}
              className="pointer-events-auto ml-4 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-4 py-2 border border-rose-500/20 rounded-xl text-xs font-bold transition-all"
            >
              QUIT MATCH
            </button>
          </div>
        )}
      </div>

      {/* 2. DYNAMIC CENTER HUD ALERTS */}
      <div className="self-center flex flex-col items-center gap-3">
        {showNearMissAlert && (
          <div className="animate-bounce bg-amber-500/90 text-slate-950 px-6 py-2.5 rounded-full border border-amber-400 shadow-2xl flex items-center gap-2">
            <Zap className="w-5 h-5 fill-slate-950" />
            <span className="font-sans font-black text-xs tracking-widest uppercase">
              NEAR MISS COMBO! +1,500 (x{telemetry.multiplier})
            </span>
          </div>
        )}

        {/* Hazard/Indicator flashing status indicators */}
        <div className="flex gap-4">
          <div className={`p-1.5 rounded-full bg-slate-900/60 border ${telemetry.hazard === "left" || telemetry.hazard === "hazard" ? "text-green-400 border-green-500 bg-green-500/10 animate-pulse" : "text-slate-600 border-slate-800"}`}>
            ◀
          </div>
          <div className={`p-1.5 rounded-full bg-slate-900/60 border ${telemetry.headlights ? "text-cyan-400 border-cyan-500 bg-cyan-500/10" : "text-slate-600 border-slate-800"}`}>
            <Lightbulb className="w-4 h-4" />
          </div>
          <div className={`p-1.5 rounded-full bg-slate-900/60 border ${telemetry.hazard === "right" || telemetry.hazard === "hazard" ? "text-green-400 border-green-500 bg-green-500/10 animate-pulse" : "text-slate-600 border-slate-800"}`}>
            ▶
          </div>
        </div>
      </div>

      {/* 3. LOWER REGION TELEMETRY HUB (Left, center, right layouts) */}
      <div className="flex justify-between items-end w-full gap-8">
        
        {/* Left widget: 2D MINI-MAP & VEHICLE STATS */}
        <div className="flex flex-col gap-3 max-w-[200px]">
          {/* Mini-map Card */}
          <div className="pointer-events-auto bg-slate-950/80 backdrop-blur-md p-2 rounded-2xl border border-slate-800/80 shadow-2xl">
            <div className="flex items-center gap-1.5 px-2 py-1 border-b border-slate-800">
              <Navigation className="w-3.5 h-3.5 text-sky-400 fill-sky-400" />
              <span className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase">
                COCKPIT CO-DRIVE
              </span>
            </div>
            <canvas 
              id="minimap_canvas"
              ref={mapCanvasRef} 
              width={160} 
              height={140} 
              className="rounded-lg mt-1 w-full"
            />
          </div>

          {/* Quick HUD controls overlay */}
          <div className="pointer-events-auto flex gap-1.5 bg-slate-950/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-800/80">
            <button 
              id="camera_btn_chase"
              onClick={() => onCameraChange(CameraView.Chase)}
              className={`flex-1 py-1 px-1 rounded text-[10px] font-bold ${telemetry.camera === CameraView.Chase ? "bg-cyan-500 text-slate-950" : "bg-slate-900 hover:bg-slate-800 text-slate-400"}`}
            >
              CHASE
            </button>
            <button 
              id="camera_btn_cockpit"
              onClick={() => onCameraChange(CameraView.Cockpit)}
              className={`flex-1 py-1 px-1 rounded text-[10px] font-bold ${telemetry.camera === CameraView.Cockpit ? "bg-cyan-500 text-slate-950" : "bg-slate-900 hover:bg-slate-800 text-slate-400"}`}
            >
              COCKPIT
            </button>
            <button 
              id="camera_btn_hood"
              onClick={() => onCameraChange(CameraView.Hood)}
              className={`flex-1 py-1 px-1 rounded text-[10px] font-bold ${telemetry.camera === CameraView.Hood ? "bg-cyan-500 text-slate-950" : "bg-slate-900 hover:bg-slate-800 text-slate-400"}`}
            >
              HOOD
            </button>
          </div>
        </div>

        {/* Center widget: AMAZING HIGH FIDELITY BMW TWIN-DIAL HEADUP GEAR BOX */}
        <div id="telemetry_twin_dials" className="flex items-center gap-6 bg-slate-950/85 backdrop-blur-md px-8 py-5 rounded-[40px] border border-slate-800 shadow-2xl relative">
          
          {/* SKELETON DAMAGE ICON ON BACKGROUND OVERLAY */}
          <div className="absolute top-2.5 right-6 flex items-center gap-1.5">
            <ShieldAlert className={`w-3.5 h-3.5 ${telemetry.damage > 45 ? "text-rose-500 animate-pulse" : "text-slate-500"}`} />
            <span className={`text-[10px] font-bold font-mono ${telemetry.damage > 45 ? "text-rose-500" : "text-slate-400"}`}>
              DAMAGE: {telemetry.damage}%
            </span>
          </div>

          {/* LEFT GAUGE: SPEEDOMETER */}
          <div className="flex flex-col items-center">
            <div className="relative w-28 h-28 flex items-center justify-center">
              {/* Radial gradient backing representing dial */}
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle 
                  cx="56" 
                  cy="56" 
                  r="45" 
                  fill="none" 
                  stroke="#1c1d24" 
                  strokeWidth="8" 
                />
                <circle 
                  cx="56" 
                  cy="56" 
                  r="45" 
                  fill="none" 
                  stroke="url(#speedGlow)" 
                  strokeWidth="8" 
                  strokeDasharray={`${2 * Math.PI * 45}`}
                  // speed dial peaks at 340 Km/h
                  strokeDashoffset={`${2 * Math.PI * 45 * (1 - Math.min(telemetry.speed / 340, 1))}`}
                />
                <defs>
                  <linearGradient id="speedGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00b4d8" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
              </svg>
              {/* Needle center reading */}
              <div className="flex flex-col items-center z-10">
                <span className="text-3xl font-black font-mono leading-none tracking-tighter text-slate-100">
                  {telemetry.speed}
                </span>
                <span className="text-[10px] font-bold text-cyan-400 font-mono tracking-widest uppercase">
                  {telemetry.unit === "kmh" ? "km/h" : "mph"}
                </span>
              </div>
            </div>
          </div>

          {/* DRIVER ACTIVE GEAR DESIGN */}
          <div className="flex flex-col items-center px-4 bg-slate-900/60 rounded-2xl py-3 border border-slate-800/80 min-w-[70px]">
            <span className="text-[9px] font-bold tracking-widest text-slate-500 uppercase">
              GEAR
            </span>
            <span className="text-4xl font-extrabold font-mono text-cyan-400 leading-none py-1 filter drop-shadow-[0_0_8px_rgba(56,189,248,0.3)]">
              {telemetry.gear === 0 ? "N" : telemetry.gear === 9 ? "R" : telemetry.gear}
            </span>
            <span className="text-[9px] font-bold font-mono text-slate-400">
              {telemetry.transmission === TransmissionType.Automatic ? "AUTO" : "MANUAL"}
            </span>
          </div>

          {/* RIGHT GAUGE: TACHOMETER (RPM METER) */}
          <div className="flex flex-col items-center">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90">
                <circle 
                  cx="56" 
                  cy="56" 
                  r="45" 
                  fill="none" 
                  stroke="#1c1d24" 
                  strokeWidth="8" 
                />
                <circle 
                  cx="56" 
                  cy="56" 
                  r="45" 
                  fill="none" 
                  stroke={telemetry.rpm > 7000 ? "#f43f5e" : "#eab308"} 
                  strokeWidth="8" 
                  strokeDasharray={`${2 * Math.PI * 45}`}
                  strokeDashoffset={`${2 * Math.PI * 45 * (1 - Math.min(telemetry.rpm / 9000, 1))}`}
                />
              </svg>
              <div className="flex flex-col items-center z-10">
                <span className={`text-2xl font-black font-mono leading-none tracking-tight ${telemetry.rpm > 7000 ? "text-rose-500 animate-pulse" : "text-amber-400"}`}>
                  {telemetry.rpm}
                </span>
                <span className="text-[10px] font-bold text-slate-400 font-mono tracking-widest uppercaseScale">
                  R.P.M
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Right widget: CONTROLS & COMPANION HUD GUIDE */}
        <div className="flex flex-col gap-3 min-w-[210px] pointer-events-auto">
          {/* Controls diagnostic card */}
          <div className="bg-slate-950/80 backdrop-blur-md p-4 rounded-2xl border border-slate-800/80 shadow-2xl">
            <h4 className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase mb-2 border-b border-slate-800 pb-1 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-cyan-400" />
              PILOT DESK GUIDE
            </h4>

            <div className="grid grid-cols-2 gap-y-1.5 gap-x-3 text-[10px] font-mono text-slate-400">
              <div className="flex justify-between border-b border-slate-900 pb-1">
                <span className="text-slate-500">Accelerate</span>
                <kbd className="bg-slate-800 text-slate-200 px-1 rounded font-bold">W / ▲</kbd>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1">
                <span className="text-slate-500">Steer L/R</span>
                <kbd className="bg-slate-800 text-slate-200 px-1 rounded font-bold">A/D</kbd>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1">
                <span className="text-slate-500">Indicators</span>
                <kbd className="bg-slate-800 text-slate-200 px-1 rounded font-bold">Z / C</kbd>
              </div>
              <div className="flex justify-between border-b border-slate-900 pb-1">
                <span className="text-slate-500">Hazard</span>
                <kbd className="bg-slate-800 text-slate-200 px-1 rounded font-bold">X</kbd>
              </div>
              {telemetry.transmission === TransmissionType.Manual ? (
                <>
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-300 font-bold">Gear Up</span>
                    <kbd className="bg-cyan-500/15 text-cyan-400 px-1 rounded font-bold">E</kbd>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-300 font-bold">Gear Down</span>
                    <kbd className="bg-cyan-500/15 text-cyan-400 px-1 rounded font-bold">Q</kbd>
                  </div>
                </>
              ) : (
                <div className="col-span-2 text-[9px] text-zinc-500 italic pb-1">
                  Automatic Gear shift enabled.
                </div>
              )}
              <div className="flex justify-between col-span-2 border-b border-slate-900 pb-1">
                <span className="text-slate-500">Headlights Toggle</span>
                <kbd className="bg-slate-800 text-slate-200 px-1 rounded font-bold">H</kbd>
              </div>
            </div>
          </div>

          {/* Travel Stats block */}
          <div className="bg-slate-950/80 backdrop-blur-md p-3.5 rounded-2xl border border-slate-800/80 shadow-2xl">
            <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
              <span>Trip Range:</span>
              <span className="font-bold text-slate-100">
                {(telemetry.distance / 1000).toFixed(2)} Km
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
