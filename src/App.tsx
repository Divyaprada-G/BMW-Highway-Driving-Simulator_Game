/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from "react";
import { gameEngine } from "./game";
import { MainMenu } from "./components/MainMenu";
import { Dashboard } from "./components/Dashboard";
import { ShowcasePanel } from "./components/ShowcasePanel";
import { GameMode, CameraView } from "./types";
import { AlertCircle, HelpCircle } from "lucide-react";

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Stream active telemetry states out of RequestAnimationFrame loop
  const [telemetry, setTelemetry] = useState<any>({
    speed: 0,
    gear: 1,
    rpm: 1000,
    fuel: 100,
    score: 0,
    multiplier: 1,
    distance: 0,
    damage: 0,
    weather: "sunny",
    mode: GameMode.Menu,
    camera: CameraView.Chase,
    transmission: "automatic",
    headlights: true,
    hazard: "none",
    paint: "#1d3557",
    trafficDensity: "medium",
    unit: "kmh",
    doorOpen: 0,
    hoodOpen: 0,
    upgrades: { engine: 0, tires: 0, weightReduction: 0 }
  });

  // Toggle general controls cheatsheet
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Stream state bindings
    gameEngine.setReactCallback((activeState) => {
      setTelemetry((prev: any) => ({ ...prev, ...activeState }));
    });

    // Initialize 3D Engine
    gameEngine.init(container);

    // Dynamic scale observer (Vite resize guideline compliant)
    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (gameEngine.renderer && gameEngine.camera) {
        gameEngine.camera.aspect = width / height;
        gameEngine.camera.updateProjectionMatrix();
        gameEngine.renderer.setSize(width, height);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    window.addEventListener("resize", handleResize);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      gameEngine.destroy();
    };
  }, []);

  const handleStartGame = (mode: GameMode) => {
    gameEngine.startGameModeMatch(mode);
  };

  const handleExitMatch = () => {
    gameEngine.endGameMatch();
  };

  const handleCameraChange = (cam: CameraView) => {
    gameEngine.cameraView = cam;
    gameEngine.setCameraPerspective();
  };

  return (
    <main id="app_main_layout" className="relative w-screen h-screen overflow-hidden bg-slate-950 flex select-none">
      
      {/* 1. SOLID THREE.JS CANVAS HOST VIEWPORT */}
      <div 
        id="webgl_canvas_container"
        ref={containerRef} 
        className="absolute inset-0 w-full h-full z-0 pointer-events-auto"
      />

      {/* 2. OVERLAY HUD AND LEADERBOARD SCREENS */}
      {telemetry.mode === GameMode.Menu ? (
        <>
          {/* Active 3D Customizer dock on Left */}
          <ShowcasePanel 
            telemetry={telemetry} 
            onStartMode={handleStartGame} 
          />

          {/* Intro Lobby Mission Lobby on Right Center */}
          <MainMenu 
            telemetry={telemetry} 
            onStartGame={handleStartGame} 
            onSetSettings={() => {}}
          />
        </>
      ) : (
        /* Active telemetry instruments overlay when speeding */
        <Dashboard 
          telemetry={telemetry} 
          onExitMode={handleExitMatch}
          onCameraChange={handleCameraChange}
        />
      )}

      {/* 3. FLOATING DIAGNOSTICS & TIPS HELPER */}
      <div className="absolute right-6 top-6 z-35 flex gap-2 pointer-events-auto">
        <button
          id="btn_help_guide"
          onClick={() => setShowGuide(!showGuide)}
          className="bg-slate-950/85 hover:bg-slate-900 border border-slate-800 p-2.5 rounded-xl text-slate-400 hover:text-slate-100 transition-all shadow-lg flex items-center justify-center"
          title="Controls Help Info"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      {/* FLOATING CONTROLS INSTRUCTIONS POPUP OVERLAY */}
      {showGuide && (
        <div id="controls_modal_overlay" className="absolute inset-0 bg-slate-950/90 z-40 backdrop-blur-md flex items-center justify-center p-6 pointer-events-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 text-slate-300 shadow-2xl relative">
            <h3 className="text-lg font-bold text-slate-100 border-b border-slate-800 pb-2 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-cyan-400" />
              BMW PILOT CONTROLS CHEATSHEET
            </h3>

            <div className="space-y-3.5 text-xs font-mono">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>Steer Lateral:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">A / D</kbd>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>Accelerate / Brake / Reverse:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">W / S</kbd>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>E-Handbrake & Hard Brake Drift:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">Space bar</kbd>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>Manual Gear Shifts:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">Q (Down) / E (Up)</kbd>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>Turn Signal Flashing:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">Z (L) / C (R) / X (Hazard)</kbd>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>Headlight High-Beam Toggle:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">H</kbd>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
                <span>Electric Horn:</span>
                <kbd className="bg-neutral-800 text-slate-100 px-2 py-0.5 rounded border border-neutral-700 font-bold">F</kbd>
              </div>
            </div>

            <button
              id="btn_close_help_guide"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-sans font-bold rounded-xl transition-all font-extrabold cursor-pointer"
            >
              CLOSE USER MANUAL
            </button>
          </div>
        </div>
      )}

    </main>
  );
}
