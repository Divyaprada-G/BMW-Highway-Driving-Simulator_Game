/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum WeatherType {
  Sunny = "sunny",
  Sunset = "sunset",
  Night = "night",
  Rainy = "rainy",
  Foggy = "foggy",
  Stormy = "stormy"
}

export enum GameMode {
  Menu = "menu",
  FreeRoam = "freeroam",
  TrafficChallenge = "traffic",
  TimeTrial = "timetrial",
  DistanceChallenge = "distance",
  TopSpeedChallenge = "topspeed"
}

export enum CameraView {
  Chase = "chase",
  Cockpit = "cockpit",
  Hood = "hood",
  Drone = "drone",
  Free = "free"
}

export enum TransmissionType {
  Automatic = "automatic",
  Manual = "manual"
}

export interface GameSettings {
  graphicsQuality: "high" | "medium" | "low";
  transmission: TransmissionType;
  trafficDensity: "none" | "low" | "medium" | "high";
  weather: WeatherType;
  speedUnit: "kmh" | "mph";
  soundEnabled: boolean;
  soundVolume: number;
}

export interface UpgradeState {
  engine: number; // 0 to 3
  tires: number; // 0 to 3
  weightReduction: number; // 0 to 3
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  mode: GameMode;
  date: string;
}

export interface TrafficCar {
  id: string;
  type: "sedan" | "suv" | "truck" | "bus" | "motorcycle" | "emergency";
  x: number; // lateral coordinate relative to lane centers (-1.5 to 1.5 where 0 is center)
  z: number; // forward coordinate (meters)
  lane: number; // index of active lane: 0 (left-most) to 3 (right-most)
  speed: number; // m/s
  targetSpeed: number; // m/s
  color: string;
  mesh?: any; // reference to ThreeJS Mesh
  length: number;
  width: number;
  height: number;
  laneChanging: boolean;
  laneChangeTimer: number;
  laneChangeDirection: number;
  steeringAngle: number;
  sirenColorTimer?: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  color: string;
}

export interface RainParticle {
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
}

export interface ScoreState {
  currentScore: number;
  multiplier: number;
  highSpeedTime: number; // time spent above 150 km/h
  nearMissCount: number;
  timeRemaining: number;
  fuelRemaining: number; // 0 to 100
  topSpeedReached: number; // m/s
  totalDistance: number; // in meters
}
