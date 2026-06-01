/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  Dribbble, Palette, Settings, Compass, Sun, Moon, 
  CloudRain, Wind, Flame, Zap, Shield, Key, Play 
} from "lucide-react";
import { WeatherType, TransmissionType, GameMode } from "../types";
import { gameEngine } from "../game";

interface ShowcasePanelProps {
  telemetry: any;
  onStartMode: (mode: GameMode) => void;
}

export const ShowcasePanel: React.FC<ShowcasePanelProps> = ({ 
  telemetry, 
  onStartMode 
}) => {
  
  // Custom high precision metallic paint palette
  const paints = [
    { name: "Imperial Blue", hex: "#1d3557" },
    { name: "Frozen Crimson", hex: "#9b2226" },
    { name: "Marina Blue", hex: "#00b4d8" },
    { name: "Austin Gold", hex: "#e5a910" },
    { name: "Nardo Slate", hex: "#adb5bd" },
    { name: "Frozen Carbon Black", hex: "#1a1c23" },
  ];

  const handlePaintSelect = (hex: string) => {
    gameEngine.setCarPaintColor(hex);
  };

  const handleWeatherSelect = (w: WeatherType) => {
    gameEngine.setWeather(w);
  };

  const handleToggleDoors = () => {
    gameEngine.setHingeDoors(telemetry.doorOpen === 0);
  };

  const handleToggleHood = () => {
    gameEngine.setHingeHood(telemetry.hoodOpen === 0);
  };

  const getWeatherIcon = (w: WeatherType) => {
    switch (w) {
      case WeatherType.Sunny: return <Sun className="w-4 h-4 text-amber-400" />;
      case WeatherType.Sunset: return <Compass className="w-4 h-4 text-orange-400" />;
      case WeatherType.Night: return <Moon className="w-4 h-4 text-indigo-400" />;
      case WeatherType.Rainy: return <CloudRain className="w-4 h-4 text-blue-400" />;
      case WeatherType.Foggy: return <Wind className="w-4 h-4 text-slate-300" />;
      case WeatherType.Stormy: return <Flame className="w-4 h-4 text-rose-500 animate-pulse" />;
    }
  };

  return (
    <div id="showcase_inspection_dock" className="absolute left-6 top-8 bottom-8 w-80 bg-slate-950/85 backdrop-blur-lg border border-slate-800/80 rounded-2xl p-5 text-slate-100 shadow-2xl flex flex-col justify-between overflow-y-auto pointer-events-auto z-10 select-none">
      
      {/* HEADER SECTION */}
      <div>
        <div className="flex items-center gap-2 border-b border-slate-900 pb-3 mb-4">
          <Palette className="w-5 h-5 text-cyan-400" />
          <div>
            <h3 className="text-sm font-bold tracking-wider uppercase text-cyan-400">
              BMW Customizer
            </h3>
            <p className="text-[10px] text-slate-400">
              Interactive 3D Showroom Stand
            </p>
          </div>
        </div>

        {/* 1. PAINT FINISHES SELECTOR */}
        <div className="mb-4">
          <label className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase mb-2 block">
            Metallic Paint Shop
          </label>
          <div className="grid grid-cols-6 gap-2">
            {paints.map((p) => (
              <button
                id={`btn_paint_${p.name.replace(/\s+/g, '_')}`}
                key={p.hex}
                onClick={() => handlePaintSelect(p.hex)}
                className={`w-9 h-9 rounded-full border-2 transition-all transform hover:scale-110 flex items-center justify-center relative ${telemetry.paint === p.hex ? "border-cyan-400 scale-105 shadow-lg" : "border-slate-800"}`}
                style={{ backgroundColor: p.hex }}
                title={p.name}
              >
                {telemetry.paint === p.hex && (
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                )}
              </button>
            ))}
          </div>
          <span className="text-[10px] text-cyan-400 mt-2 block font-mono">
            Active: {paints.find(p => p.hex === telemetry.paint)?.name || "Custom Metallic"}
          </span>
        </div>

        {/* 2. BODY SHELL HINGE TRIGGER MODULES */}
        <div className="mb-4 border-t border-slate-900/60 pt-4">
          <label className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase mb-2 block">
            Hinge Shell Controller
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              id="btn_toggle_showroom_doors"
              onClick={handleToggleDoors}
              className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${telemetry.doorOpen > 0 ? "bg-cyan-500 text-slate-950 border-cyan-400 font-extrabold" : "bg-slate-900/80 border-slate-800 text-slate-400 hover:bg-slate-850"}`}
            >
              {telemetry.doorOpen > 0 ? "CLOSE DOORS" : "OPEN DOORS"}
            </button>
            <button
              id="btn_toggle_showroom_hood"
              onClick={handleToggleHood}
              className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${telemetry.hoodOpen > 0 ? "bg-cyan-500 text-slate-950 border-cyan-400 font-extrabold" : "bg-slate-900/80 border-slate-800 text-slate-400 hover:bg-slate-850"}`}
            >
              {telemetry.hoodOpen > 0 ? "CLOSE HOOD" : "OPEN HOOD"}
            </button>
          </div>
        </div>

        {/* 3. CLIMATE & TIME CONTROL ENVIRONMENT */}
        <div className="mb-4 border-t border-slate-900/60 pt-4">
          <label className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase mb-2 block">
            Skybox Climate Preset
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {Object.values(WeatherType).map((w) => (
              <button
                id={`btn_weather_${w}`}
                key={w}
                onClick={() => handleWeatherSelect(w)}
                className={`flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-xl border text-[9px] font-mono capitalize transition-all ${telemetry.weather === w ? "bg-cyan-500/10 border-cyan-500/50 text-cyan-400" : "bg-slate-900/40 border-slate-800 hover:bg-slate-900 text-slate-400"}`}
              >
                {getWeatherIcon(w)}
                <span>{w}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. PERFORMANCE STAGE UPGRADES MODULE */}
        <div className="mb-4 border-t border-slate-900/60 pt-4">
          <label className="text-[10px] font-bold font-mono tracking-widest text-slate-400 uppercase mb-2.5 block">
            BMW Performance M Tuning
          </label>
          <div className="space-y-2">
            
            {/* Engine Upgrades */}
            <div className="bg-slate-900/40 border border-slate-850 p-2.5 rounded-xl">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-bold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-yellow-400" />
                  ECU Stage remap
                </span>
                <span className="text-[10px] font-bold text-cyan-400">
                  {telemetry.upgrades.engine === 3 ? "MAX" : `Stage ${telemetry.upgrades.engine}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden flex gap-0.5">
                  <div className={`flex-1 ${telemetry.upgrades.engine >= 1 ? "bg-cyan-400" : "bg-slate-800"}`} />
                  <div className={`flex-1 ${telemetry.upgrades.engine >= 2 ? "bg-cyan-400" : "bg-slate-800"}`} />
                  <div className={`flex-1 ${telemetry.upgrades.engine >= 3 ? "bg-cyan-400" : "bg-slate-800"}`} />
                </div>
                {telemetry.upgrades.engine < 3 && (
                  <button
                    id="upgrade_btn_engine"
                    onClick={() => gameEngine.buyUpgrade("engine")}
                    className="bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 px-2.5 py-0.5 rounded text-[10px] font-bold font-mono transition-all"
                  >
                    UP
                  </button>
                )}
              </div>
            </div>

            {/* Tires Upgrades */}
            <div className="bg-slate-900/40 border border-slate-850 p-2.5 rounded-xl">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-bold flex items-center gap-1">
                  <Settings className="w-3.5 h-3.5 text-emerald-400" />
                  Michelin Pilot Cup
                </span>
                <span className="text-[10px] font-bold text-cyan-400">
                  {telemetry.upgrades.tires === 3 ? "MAX" : `Stage ${telemetry.upgrades.tires}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden flex gap-0.5">
                  <div className={`flex-1 ${telemetry.upgrades.tires >= 1 ? "bg-cyan-400" : "bg-slate-800"}`} />
                  <div className={`flex-1 ${telemetry.upgrades.tires >= 2 ? "bg-cyan-400" : "bg-slate-800"}`} />
                  <div className={`flex-1 ${telemetry.upgrades.tires >= 3 ? "bg-cyan-400" : "bg-slate-800"}`} />
                </div>
                {telemetry.upgrades.tires < 3 && (
                  <button
                    id="upgrade_btn_tires"
                    onClick={() => gameEngine.buyUpgrade("tires")}
                    className="bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 px-2.5 py-0.5 rounded text-[10px] font-bold font-mono transition-all"
                  >
                    UP
                  </button>
                )}
              </div>
            </div>

            {/* Weight Upgrades */}
            <div className="bg-slate-900/40 border border-slate-850 p-2.5 rounded-xl">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-bold flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-blue-400" />
                  Carbon Reduction
                </span>
                <span className="text-[10px] font-bold text-cyan-400">
                  {telemetry.upgrades.weightReduction === 3 ? "MAX" : `Stage ${telemetry.upgrades.weightReduction}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden flex gap-0.5">
                  <div className={`flex-1 ${telemetry.upgrades.weightReduction >= 1 ? "bg-cyan-400" : "bg-slate-800"}`} />
                  <div className={`flex-1 ${telemetry.upgrades.weightReduction >= 2 ? "bg-cyan-400" : "bg-slate-800"}`} />
                  <div className={`flex-1 ${telemetry.upgrades.weightReduction >= 3 ? "bg-cyan-400" : "bg-slate-800"}`} />
                </div>
                {telemetry.upgrades.weightReduction < 3 && (
                  <button
                    id="upgrade_btn_weight"
                    onClick={() => gameEngine.buyUpgrade("weightReduction")}
                    className="bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 px-2.5 py-0.5 rounded text-[10px] font-bold font-mono transition-all"
                  >
                    UP
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* QUICK GAME MODE INITIALIZER ACTIONS */}
      <div className="border-t border-slate-900/60 pt-4 flex flex-col gap-2">
        <label className="text-[9px] font-bold tracking-widest text-slate-500 uppercase font-mono">
          CHOOSE DRIVING MISSION
        </label>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            id="showcase_start_freeroam"
            onClick={() => onStartMode(GameMode.FreeRoam)}
            className="flex items-center justify-center gap-1.5 hover:scale-102 hover:text-slate-950 bg-cyan-500 text-slate-950 py-2.5 rounded-xl font-bold transition-all shadow-lg active:scale-95"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            FREE ROAM
          </button>
          <button
            id="showcase_start_traffic"
            onClick={() => onStartMode(GameMode.TrafficChallenge)}
            className="flex items-center justify-center gap-1.5 hover:scale-102 hover:text-slate-950 bg-amber-500 text-slate-950 py-2.5 rounded-xl font-bold transition-all shadow-lg active:scale-95"
          >
            <Flame className="w-4 h-4" />
            RUSH HOVER
          </button>
        </div>
      </div>

    </div>
  );
};
