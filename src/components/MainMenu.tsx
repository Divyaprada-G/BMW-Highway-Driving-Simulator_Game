/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState } from "react";
import { 
  Play, Shield, Trophy, HelpCircle, Flame, 
  Clock, Compass, Lightbulb, Settings, Volume2, VolumeX, BarChart
} from "lucide-react";
import { GameMode, WeatherType, TransmissionType, GameSettings } from "../types";
import { gameEngine } from "../game";

interface MainMenuProps {
  telemetry: any;
  onStartGame: (mode: GameMode) => void;
  onSetSettings: (settings: GameSettings) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ 
  telemetry, 
  onStartGame, 
  onSetSettings 
}) => {
  const [activeTab, setActiveTab] = useState<"missions" | "settings" | "leaderboard">("missions");

  // Local state copy of sound variables
  const [soundOn, setSoundOn] = useState(telemetry.soundEnabled ?? true);

  const missions = [
    {
      id: GameMode.FreeRoam,
      name: "Free Roam M-Drive",
      desc: "Drive infinitely along the multi-lane highway. Full access to weather climates, car customization, paint finishers, and adjustable traffic density. Zero bounds limits.",
      icon: <Compass className="w-6 h-6 text-cyan-400" />,
      color: "border-cyan-500 hover:bg-cyan-950/20",
    },
    {
      id: GameMode.TrafficChallenge,
      name: "Highway Traffic Rush",
      desc: "Gridlocks are dense! Squeeze through traffic at high speeds to rack up scoring Combos on Near Misses. Avoid collisions at all costs to avoid totaling the V8.",
      icon: <Flame className="w-6 h-6 text-amber-500" />,
      color: "border-amber-500 hover:bg-amber-950/20",
    },
    {
      id: GameMode.TimeTrial,
      name: "Checkpoint Time Trial",
      desc: "Clock is ticking down! Weave past other road commuters and drive through procedural neon checkpoint grids to add +20 seconds to your survival timer.",
      icon: <Clock className="w-6 h-6 text-indigo-400" />,
      color: "border-indigo-500 hover:bg-indigo-950/20",
    },
    {
      id: GameMode.DistanceChallenge,
      name: "Eco-Fuel Challenge",
      desc: "Deliver optimal throttle management on exactly 10 litres of fuel. Over-acceleration or bouncing the RPM redlines will fuel-starve your BMW prematurely. Reach far range.",
      icon: <Settings className="w-6 h-6 text-emerald-400" />,
      color: "border-emerald-500 hover:bg-emerald-950/20",
    }
  ];

  const handleToggleSound = () => {
    const nextVal = !soundOn;
    setSoundOn(nextVal);
    gameEngine.settings.soundEnabled = nextVal;
    gameEngine.settings.soundVolume = nextVal ? 0.5 : 0;
    // Set engine volume directly
    const g = nextVal ? 0.5 : 0;
    gameEngine.settings.soundVolume = g;
    gameEngine.settings.soundEnabled = nextVal;
    gameEngine.settings.soundVolume = nextVal ? 0.5 : 0;
    gameEngine.settings.soundEnabled = nextVal;
    gameEngine.settings.soundEnabled = nextVal;
    
    // Call setEnabled directly
    gameEngine.settings.soundEnabled = nextVal;
    // Trigger on inner audio subclass
    import("../audio").then((m) => {
      m.gameAudio.setEnabled(nextVal);
    });
  };

  return (
    <div id="game_lobby_menu" className="absolute inset-x-0 bottom-0 top-0 flex flex-col justify-center items-center p-6 bg-slate-950/80 backdrop-blur-md z-20 pointer-events-auto select-none overflow-y-auto">
      
      {/* 3D WEBGL CONTAINER BACKDROP TITLE CHASSIS */}
      <div className="max-w-4xl w-full flex flex-col items-center gap-6">
        
        {/* BMW BADGE HEADER TITLE */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2 mb-2">
            <svg viewBox="0 0 100 100" className="w-12 h-12 fill-slate-100">
              {/* BMW programmatic vector ring */}
              <circle cx="50" cy="50" r="48" stroke="#ffffff" strokeWidth="3" fill="none" />
              <circle cx="50" cy="50" r="45" fill="#000000" />
              <path d="M 50 5 A 45 45 0 0 1 95 50 L 50 50 Z" fill="#00b4d8" />
              <path d="M 50 5 A 45 45 0 0 0 5 50 L 50 50 Z" fill="#ffffff" />
              <path d="M 50 95 A 45 45 0 0 1 5 50 L 50 50 Z" fill="#00b4d8" />
              <path d="M 50 95 A 45 45 0 0 0 95 50 L 50 50 Z" fill="#ffffff" />
              <circle cx="50" cy="50" r="30" fill="#000000" />
              <text x="50" y="32" fill="#ffffff" fontSize="14" fontWeight="bold" textAnchor="middle">M</text>
            </svg>
            <h1 className="text-4xl font-extrabold tracking-wider font-sans text-slate-100">
              BMW <span className="text-cyan-400">HIGHWAY RUSH</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 font-mono tracking-widest uppercase">
            ULTRA REALISTIC 3D M-SERIES DRIVING SIMULATOR
          </p>
        </div>

        {/* LOBBY WIDGET NAVIGATION BAR */}
        <div className="flex gap-2.5 bg-slate-900 border border-slate-800 rounded-xl p-1 w-full max-w-md">
          <button
            id="tab_btn_missions"
            onClick={() => setActiveTab("missions")}
            className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "missions" ? "bg-cyan-500 text-slate-950 font-extrabold" : "text-slate-400 hover:text-slate-100"}`}
          >
            <Compass className="w-4 h-4" />
            MISSIONS
          </button>
          <button
            id="tab_btn_settings"
            onClick={() => setActiveTab("settings")}
            className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "settings" ? "bg-cyan-500 text-slate-950 font-extrabold" : "text-slate-400 hover:text-slate-100"}`}
          >
            <Settings className="w-4 h-4" />
            DRIVE SETTINGS
          </button>
          <button
            id="tab_btn_leaderboard"
            onClick={() => setActiveTab("leaderboard")}
            className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "leaderboard" ? "bg-cyan-500 text-slate-950 font-extrabold" : "text-slate-400 hover:text-slate-100"}`}
          >
            <Trophy className="w-4 h-4" />
            HIGHSCORES
          </button>
        </div>

        {/* ACTIVE MODULE CONTAINER VIEW */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full min-h-[290px] shadow-2xl flex flex-col justify-between">
          
          {/* TAB 1: MISSIONS CAMPAIGN LIST */}
          {activeTab === "missions" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {missions.map((m) => (
                <button
                  id={`mission_btn_${m.id}`}
                  key={m.id}
                  onClick={() => onStartGame(m.id)}
                  className={`text-left p-4 rounded-xl border bg-slate-900/40 hover:scale-[1.02] hover:-translate-y-0.5 transition-all flex flex-col justify-between group ${m.color}`}
                >
                  <div className="flex gap-3 mb-2">
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      {m.icon}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-100 group-hover:text-cyan-400">
                        {m.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 leading-normal mt-1 pr-2">
                        {m.desc}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-cyan-400 self-end font-mono">
                    LAUNCH DRIVING ENGINE <Play className="w-3.5 h-3.5 fill-cyan-400" />
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* TAB 2: SYSTEM OPTIONS & PREFERENCES */}
          {activeTab === "settings" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-2">
              
              {/* Left Settings list */}
              <div className="space-y-4">
                {/* Transmission Switch */}
                <div className="flex justify-between items-center bg-slate-900/50 border border-slate-850 p-3 rounded-xl">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-200">Transmission</span>
                    <span className="text-[10px] text-slate-400">Shift layout controls</span>
                  </div>
                  <div className="flex gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                    <button
                      id="opt_transmission_auto"
                      onClick={() => gameEngine.setTransmission(TransmissionType.Automatic)}
                      className={`px-3 py-1 text-[10px] font-bold rounded ${telemetry.transmission === TransmissionType.Automatic ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-100"}`}
                    >
                      AUTOMATIC
                    </button>
                    <button
                      id="opt_transmission_manual"
                      onClick={() => gameEngine.setTransmission(TransmissionType.Manual)}
                      className={`px-3 py-1 text-[10px] font-bold rounded ${telemetry.transmission === TransmissionType.Manual ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-slate-100"}`}
                    >
                      MANUAL [Q/E]
                    </button>
                  </div>
                </div>

                {/* Speed Dial Units */}
                <div className="flex justify-between items-center bg-slate-900/50 border border-slate-850 p-3 rounded-xl">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-200">Speedometer Metric</span>
                    <span className="text-[10px] text-slate-400">Telemetry velocity multiplier</span>
                  </div>
                  <div className="flex gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                    <button
                      id="opt_unit_kmh"
                      onClick={() => gameEngine.setSpeedUnit("kmh")}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded ${telemetry.unit === "kmh" ? "bg-cyan-500 text-slate-950" : "text-slate-400"}`}
                    >
                      KM/H
                    </button>
                    <button
                      id="opt_unit_mph"
                      onClick={() => gameEngine.setSpeedUnit("mph")}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded ${telemetry.unit === "mph" ? "bg-cyan-500 text-slate-950" : "text-slate-400"}`}
                    >
                      M.P.H
                    </button>
                  </div>
                </div>

                {/* Highway Traffic density setter */}
                <div className="flex justify-between items-center bg-slate-900/50 border border-slate-850 p-3 rounded-xl">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-200">Highway Gridlock Density</span>
                    <span className="text-[10px] text-slate-400">Total commuting traffic volume</span>
                  </div>
                  <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    {["none", "low", "medium", "high"].map((dens) => (
                      <button
                        id={`opt_density_${dens}`}
                        key={dens}
                        onClick={() => gameEngine.setTrafficDensity(dens as any)}
                        className={`px-2 py-1 text-[9px] font-bold rounded uppercase capitalize ${telemetry.trafficDensity === dens ? "bg-cyan-500 text-slate-950" : "text-slate-400"}`}
                      >
                        {dens}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Settings list */}
              <div className="space-y-4">
                {/* Graphics Quality */}
                <div className="flex justify-between items-center bg-slate-900/50 border border-slate-850 p-3 rounded-xl">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-200">Graphics Quality</span>
                    <span className="text-[10px] text-slate-400">PBR dynamic shadow maps</span>
                  </div>
                  <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    {["low", "medium", "high"].map((q) => (
                      <button
                        id={`opt_graphics_${q}`}
                        key={q}
                        onClick={() => gameEngine.setGraphicsQuality(q as any)}
                        className={`px-2.5 py-1 text-[10px] font-bold rounded uppercase ${telemetry.graphicsQuality === q || (q === "high" && !telemetry.graphicsQuality) ? "bg-cyan-500 text-slate-950" : "text-slate-400"}`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Synthesis Synthesizer sound trigger */}
                <div className="flex justify-between items-center bg-slate-900/50 border border-slate-850 p-3 rounded-xl">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-200">Web Audio Synthesizer</span>
                    <span className="text-[10px] text-slate-400">Procedural exhaust V8 & sirens</span>
                  </div>
                  <button
                    id="opt_toggle_sound"
                    onClick={handleToggleSound}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${soundOn ? "bg-cyan-500/15 text-cyan-400 border-cyan-500/40" : "bg-rose-500/10 text-rose-400 border-rose-500/20"}`}
                  >
                    {soundOn ? (
                      <>
                        <Volume2 className="w-4 h-4 animate-pulse" /> SOUND ACTIVE
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-4 h-4" /> AUDIO MUTED
                      </>
                    )}
                  </button>
                </div>

                {/* Reset local data helper */}
                <div className="flex justify-between items-center p-3">
                  <span className="text-[11px] text-slate-500 italic">
                    All parameters sync immediately to WebGL loop.
                  </span>
                  <button
                    id="btn_reset_upgrades"
                    onClick={() => {
                      gameEngine.upgrades = { engine: 0, tires: 0, weightReduction: 0 };
                      gameEngine.setHingeDoors(false);
                      gameEngine.setHingeHood(false);
                      localStorage.removeItem("bmw_rush_leaderboards");
                    }}
                    className="text-[10px] bg-slate-900 hover:bg-slate-800 font-bold border border-slate-800 text-slate-400 py-1.5 px-3.5 rounded-xl transition-all"
                  >
                    RESET STATS & HIGH SCORES
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HIGHSCORES LEADERBOARDS LIST */}
          {activeTab === "leaderboard" && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-1 border-b border-slate-900 pb-2 mb-1">
                <BarChart className="w-4 h-4 text-cyan-400" />
                <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase font-mono">
                  M PILOTS LOCAL HALL OF FAME
                </span>
              </div>
              <div className="space-y-1.5 max-h-[190px] overflow-y-auto pr-1">
                {gameEngine.leaderboards.map((entry, index) => (
                  <div
                    key={entry.id}
                    className="flex justify-between items-center bg-slate-900/50 border border-slate-850 p-2.5 rounded-xl font-mono text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-5 text-center font-black ${index === 0 ? "text-yellow-400 text-sm" : index === 1 ? "text-slate-300" : index === 2 ? "text-amber-600" : "text-slate-500"}`}>
                        {index + 1}
                      </span>
                      <div>
                        <span className="font-bold text-slate-200">{entry.name}</span>
                        <span className="text-[9px] text-slate-500 ml-2 capitalize bg-slate-950 px-1.5 py-0.5 rounded border border-slate-900">
                          {entry.mode}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-cyan-400">
                        {entry.score.toLocaleString()} PTS
                      </span>
                      <span className="text-[9px] text-slate-500 block">
                        {entry.date}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BACKDROP HELP INSTRUCTION COCKPIT BAR */}
          <div className="mt-4 border-t border-slate-900 pt-3 text-[10px] text-slate-400 flex items-center justify-between font-mono">
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" /> Orbitaround vehicle model when inside lobby
            </span>
            <span>
              SYSTEM BUILD: 2026_M5_COMP
            </span>
          </div>

        </div>

      </div>

    </div>
  );
};
