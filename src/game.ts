/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from "three";
import { gameAudio } from "./audio";
import { renderer3DGenerator } from "./generator";
import {
  WeatherType,
  GameMode,
  CameraView,
  TransmissionType,
  GameSettings,
  UpgradeState,
  TrafficCar,
  SparkParticle,
  RainParticle,
  ScoreState,
  LeaderboardEntry
} from "./types";

export class HighwayRushEngine {
  // DOM Container
  private container: HTMLDivElement | null = null;

  // Three.js Core
  public scene!: THREE.Scene;
  public camera!: THREE.PerspectiveCamera;
  public renderer!: THREE.WebGLRenderer;
  private clock = new THREE.Clock();
  private animationFrameId: number | null = null;

  // Game Settings & State
  public settings: GameSettings = {
    graphicsQuality: "high",
    transmission: TransmissionType.Automatic,
    trafficDensity: "medium",
    weather: WeatherType.Sunny,
    speedUnit: "kmh",
    soundEnabled: true,
    soundVolume: 0.5,
  };

  public upgrades: UpgradeState = {
    engine: 0,
    tires: 0,
    weightReduction: 0,
  };

  public scoreState: ScoreState = {
    currentScore: 0,
    multiplier: 1,
    highSpeedTime: 0,
    nearMissCount: 0,
    timeRemaining: 60,
    fuelRemaining: 100,
    topSpeedReached: 0,
    totalDistance: 0,
  };

  public currentMode: GameMode = GameMode.Menu;
  public cameraView: CameraView = CameraView.Chase;
  public leaderboards: LeaderboardEntry[] = [];

  // Weather configuration
  private currentAmbientLight!: THREE.AmbientLight;
  private currentSunLight!: THREE.DirectionalLight;
  private fogDensity: number = 0.002;
  private rainParticles: RainParticle[] = [];
  private rainGeometry!: THREE.BufferGeometry;
  private rainPoints!: THREE.Points;

  // Collision Sparks
  private sparkParticles: SparkParticle[] = [];
  private sparkGeometry!: THREE.BufferGeometry;
  private sparkPoints!: THREE.Points;

  // Interactive door/hood showcase angles
  public doorOpenAngle: number = 0; // 0 to 1
  public hoodOpenAngle: number = 0; // 0 to 1
  public carPaintColor: string = "#1d3557"; // Deep Metallic Imperial Blue

  // BMW player nodes
  public playerVehicleGroup!: THREE.Group;
  private frontLeftWheelMesh!: THREE.Group;
  private frontRightWheelMesh!: THREE.Group;
  private rearLeftWheelMesh!: THREE.Group;
  private rearRightWheelMesh!: THREE.Group;
  private steeringWheelGroup!: THREE.Group;

  // Realistic BMW M5 Physics state
  public speed: number = 0; // forward m/s
  public absoluteZ: number = 0; // cumulative forward distance
  public headingAngle: number = 0; // vehicle yaw angle
  public lateralX: number = 0; // position relative to road center (-7.5m to 7.5m)
  public steeringInput: number = 0; // -1 (left) to 1 (right)
  public throttleInput: number = 0; // 0 to 1
  public brakeInput: number = 0; // 0 to 1
  public handbrakeActive: boolean = false;
  public isHornPressed: boolean = false;
  public headlightTrigger: boolean = true;
  private damagePercent: number = 0;

  // Lights
  private headSpotlights: THREE.SpotLight[] = [];
  private brakeLights: THREE.Mesh[] = [];
  private indicatorL: THREE.Mesh | null = null;
  private indicatorR: THREE.Mesh | null = null;
  private indicatorTimer: number = 0;
  private indicatorFlashState: boolean = false;
  public activeIndicator: "none" | "left" | "right" | "hazard" = "none";

  // Gear transmission engine simulation
  public currentGear: number = 1;
  public engineRpm: number = 1000;
  public clutchDisengaged: boolean = false;
  private static GEAR_RATIOS = [0, 4.41, 2.92, 2.01, 1.56, 1.24, 1.0, 0.81, 0.67]; // Gears 1 to 8, 0=neutral

  // Endless Highway Segments Recycling
  private highwaySegments: THREE.Group[] = [];
  private segmentLength = 100; // in meters
  private visibleSegmentCount = 6;
  public activeHighwaySegmentIndex = 0;
  private sceneryDecorations: THREE.Group[] = [];
  private distantCityGroup!: THREE.Group;

  // Traffic AI system
  public trafficCars: TrafficCar[] = [];
  private trafficSpawnTimer: number = 0;
  private trafficDensityMap = { none: 0, low: 0.12, medium: 0.28, high: 0.48 };

  // Inputs configuration
  private keysPressed: { [key: string]: boolean } = {};
  public reactTriggerSet: ((state: any) => void) | null = null;

  constructor() {
    this.loadLeaderboards();
  }

  // Set React callback to stream HUD and panel changes
  public setReactCallback(cb: (state: any) => void) {
    this.reactTriggerSet = cb;
  }

  private notifyReact() {
    if (this.reactTriggerSet) {
      this.reactTriggerSet({
        speed: Math.round(this.speed * 3.6),
        gear: this.currentGear,
        rpm: Math.round(this.engineRpm),
        fuel: Math.round(this.scoreState.fuelRemaining),
        score: Math.round(this.scoreState.currentScore),
        multiplier: this.scoreState.multiplier,
        distance: Math.round(this.absoluteZ),
        damage: Math.round(this.damagePercent),
        weather: this.settings.weather,
        mode: this.currentMode,
        camera: this.cameraView,
        transmission: this.settings.transmission,
        headlights: this.headlightTrigger,
        hazard: this.activeIndicator,
        upgrades: this.upgrades,
        doorOpen: this.doorOpenAngle,
        hoodOpen: this.hoodOpenAngle,
        paint: this.carPaintColor,
        trafficDensity: this.settings.trafficDensity,
        unit: this.settings.speedUnit
      });
    }
  }

  public init(container: HTMLDivElement) {
    this.container = container;

    // Create scene with fog
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x11111a, this.fogDensity);

    // Setup Camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );

    // Setup Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: false });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Clear old canvases
    container.innerHTML = "";
    container.appendChild(this.renderer.domElement);

    // Context loss bounds protection
    this.renderer.domElement.id = "game_webgl_canvas";

    // Setup Lights
    this.setupGlobalLights();

    // Setup Endless highway blocks & backgrounds
    this.setupBackgroundCity();
    this.generateHighwaySegmentsInitial();

    // Construct Player BMW Model
    this.setupPlayerVehicle();

    // Rain Particle Setup
    this.setupRainParticles();

    // Spark Particles Setup
    this.setupSparkParticles();

    // Set interactive initial view position
    this.setCameraPerspective();

    // Bind Controls
    this.bindInputs();

    // Start rendering countdown
    this.clock.getDelta(); // clear initial tick delta
    this.animate();

    // Initialize Synthesized Audio Context
    container.addEventListener("click", () => {
      gameAudio.init();
    });

    this.notifyReact();
  }

  private setupGlobalLights() {
    this.currentAmbientLight = new THREE.AmbientLight(0xffffff, 0.45);
    this.scene.add(this.currentAmbientLight);

    this.currentSunLight = new THREE.DirectionalLight(0xffffff, 1.2);
    this.currentSunLight.position.set(40, 80, 50);
    this.currentSunLight.castShadow = true;
    this.currentSunLight.shadow.mapSize.width = 1024;
    this.currentSunLight.shadow.mapSize.height = 1024;
    this.currentSunLight.shadow.camera.near = 1;
    this.currentSunLight.shadow.camera.far = 300;

    const size = 30;
    this.currentSunLight.shadow.camera.left = -size;
    this.currentSunLight.shadow.camera.right = size;
    this.currentSunLight.shadow.camera.top = size;
    this.currentSunLight.shadow.camera.bottom = -size;

    this.scene.add(this.currentSunLight);

    // Apply Weather Colors Configuration
    this.applyWeatherSettings();
  }

  private applyWeatherSettings() {
    if (!this.scene) return;

    const weather = this.settings.weather;
    let fogColor = 0xb0c4de;
    let sunColor = 0xffffff;
    let ambientColor = 0xe6eefe;
    let sunIntensity = 1.25;
    let ambientIntensity = 0.55;

    this.fogDensity = 0.002;

    switch (weather) {
      case WeatherType.Sunset:
        fogColor = 0x6b4c35;
        sunColor = 0xff5e00;
        ambientColor = 0x3d2745;
        sunIntensity = 0.85;
        ambientIntensity = 0.35;
        this.currentSunLight.position.set(50, 15, 60);
        break;
      case WeatherType.Night:
        fogColor = 0x010103;
        sunColor = 0x8899aa;
        ambientColor = 0x05051a;
        sunIntensity = 0.12; // dim moonlight
        ambientIntensity = 0.08;
        this.currentSunLight.position.set(-30, 45, -20);
        break;
      case WeatherType.Rainy:
        fogColor = 0x424651;
        sunColor = 0x99aab5;
        ambientColor = 0x23272a;
        sunIntensity = 0.45;
        ambientIntensity = 0.28;
        this.fogDensity = 0.006;
        break;
      case WeatherType.Foggy:
        fogColor = 0x737a85;
        sunColor = 0x888888;
        ambientColor = 0x3d4147;
        sunIntensity = 0.25;
        ambientIntensity = 0.4;
        this.fogDensity = 0.024; // Very dense fog! Headlights necessary
        break;
      case WeatherType.Stormy:
        fogColor = 0x1f2129;
        sunColor = 0x4f545c;
        ambientColor = 0x111116;
        sunIntensity = 0.2;
        ambientIntensity = 0.18;
        this.fogDensity = 0.012;
        break;
      case WeatherType.Sunny:
      default:
        fogColor = 0x9be0ff;
        sunColor = 0xfffcf0;
        ambientColor = 0xdeeef7;
        sunIntensity = 1.35;
        ambientIntensity = 0.5;
        this.currentSunLight.position.set(30, 90, 40);
        break;
    }

    // Set Scene background and Fog
    this.scene.background = new THREE.Color(fogColor);
    if (this.scene.fog && this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(fogColor);
      this.scene.fog.density = this.fogDensity;
    }

    this.currentSunLight.color.setHex(sunColor);
    this.currentSunLight.intensity = sunIntensity;

    this.currentAmbientLight.color.setHex(ambientColor);
    this.currentAmbientLight.intensity = ambientIntensity;
  }

  // Set paint color
  public setCarPaintColor(hex: string) {
    this.carPaintColor = hex;
    if (this.playerVehicleGroup) {
      const pMat = renderer3DGenerator.getCarPaintMaterial(hex);
      this.playerVehicleGroup.traverse((node) => {
        if (node instanceof THREE.Mesh && node.name !== "collision_boundary") {
          // If the node's material is part of the custom paint, swap it
          if (node.material && (node.material as THREE.MeshStandardMaterial).name?.startsWith("paint_") || (node.material as THREE.MeshStandardMaterial).color.getHexString() === new THREE.Color(this.carPaintColor).getHexString()) {
            node.material = pMat;
          }
        }
      });
    }
    this.notifyReact();
  }

  public setWeather(weather: WeatherType) {
    this.settings.weather = weather;
    this.applyWeatherSettings();
    this.notifyReact();
  }

  public setGraphicsQuality(quality: "high" | "medium" | "low") {
    this.settings.graphicsQuality = quality;
    if (this.renderer) {
      this.renderer.shadowMap.enabled = quality === "high";
      this.renderer.setPixelRatio(quality === "high" ? Math.min(window.devicePixelRatio, 2) : 1);
    }
    this.notifyReact();
  }

  public setTransmission(trans: TransmissionType) {
    this.settings.transmission = trans;
    this.notifyReact();
  }

  public setTrafficDensity(density: "none" | "low" | "medium" | "high") {
    this.settings.trafficDensity = density;
    // Clear current traffic to reset density
    this.trafficCars.forEach((c) => {
      if (c.mesh) this.scene.remove(c.mesh);
    });
    this.trafficCars = [];
    this.notifyReact();
  }

  public setSpeedUnit(unit: "kmh" | "mph") {
    this.settings.speedUnit = unit;
    this.notifyReact();
  }

  public triggerHeadlightToggle() {
    this.headlightTrigger = !this.headlightTrigger;
    this.updateVehicleHeadlights();
    this.notifyReact();
  }

  public triggerIndicator(mode: "left" | "right" | "hazard" | "none") {
    gameAudio.playClick();
    this.activeIndicator = mode;
    this.notifyReact();
  }

  // Purchase vehicle upgrades
  public buyUpgrade(type: "engine" | "tires" | "weightReduction") {
    if (this.upgrades[type] < 3) {
      this.upgrades[type] += 1;
      this.notifyReact();
    }
  }

  private setupBackgroundCity() {
    this.distantCityGroup = renderer3DGenerator.createDistantCity();
    this.distantCityGroup.position.set(0, 0, 300);
    this.scene.add(this.distantCityGroup);
  }

  private setupPlayerVehicle() {
    // Generate the complex procedural M5 structure using our cached generator
    this.playerVehicleGroup = renderer3DGenerator.createBMWModel(this.carPaintColor);

    // Wheels attachments
    this.frontLeftWheelMesh = renderer3DGenerator.createWheel(true);
    this.frontLeftWheelMesh.position.set(-0.85, 0.32, 1.4);
    this.frontRightWheelMesh = renderer3DGenerator.createWheel(true);
    this.frontRightWheelMesh.position.set(0.85, 0.32, 1.4);
    this.frontRightWheelMesh.rotation.y = Math.PI; // flip right side rim spokes

    this.rearLeftWheelMesh = renderer3DGenerator.createWheel(false);
    this.rearLeftWheelMesh.position.set(-0.85, 0.32, -1.4);
    this.rearRightWheelMesh = renderer3DGenerator.createWheel(false);
    this.rearRightWheelMesh.position.set(0.85, 0.32, -1.4);
    this.rearRightWheelMesh.rotation.y = Math.PI;

    this.playerVehicleGroup.add(
      this.frontLeftWheelMesh,
      this.frontRightWheelMesh,
      this.rearLeftWheelMesh,
      this.rearRightWheelMesh
    );

    // Retrieve steering group wheel
    const sGroup = this.playerVehicleGroup.getObjectByName("steering_wheel");
    if (sGroup) this.steeringWheelGroup = sGroup as THREE.Group;

    // Retrieve indicators
    this.playerVehicleGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.name === "headlight_l") {
          // Attach physical spotlight right into headlights!
          const spot = new THREE.SpotLight(0xfff7e8, 12.0, 100, Math.PI / 4, 0.5, 0.8);
          spot.position.set(0, 0, 0.1);
          spot.target.position.set(0, 0, 15);
          child.add(spot);
          child.add(spot.target);
          this.headSpotlights.push(spot);
        }
        if (child.name === "headlight_r") {
          const spot = new THREE.SpotLight(0xfff7e8, 12.0, 100, Math.PI / 4, 0.5, 0.8);
          spot.position.set(0, 0, 0.1);
          spot.target.position.set(0, 0, 15);
          child.add(spot);
          child.add(spot.target);
          this.headSpotlights.push(spot);
        }
        if (child.name === "taillight_l") this.brakeLights.push(child);
        if (child.name === "taillight_r") this.brakeLights.push(child);
      }
    });

    // Let the car shadow map correctly
    this.playerVehicleGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    this.playerVehicleGroup.position.set(this.lateralX, 0, 0);
    this.scene.add(this.playerVehicleGroup);

    this.updateVehicleHeadlights();
  }

  private updateVehicleHeadlights() {
    const headOn = renderer3DGenerator.getMaterial("lights_head_on");
    const headOff = renderer3DGenerator.getMaterial("lights_head_off");

    this.playerVehicleGroup.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        if (node.name.startsWith("headlight_")) {
          node.material = this.headlightTrigger ? headOn : headOff;
        }
      }
    });

    this.headSpotlights.forEach((spot) => {
      spot.intensity = this.headlightTrigger ? (this.settings.weather === WeatherType.Night || this.settings.weather === WeatherType.Foggy ? 35.0 : 18.0) : 0;
    });
  }

  private setupRainParticles() {
    const rainCount = 1400;
    this.rainGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(rainCount * 3);

    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 40;
      const ry = Math.random() * 20;
      const rz = (Math.random() - 0.5) * 100;
      positions[i * 3] = rx;
      positions[i * 3 + 1] = ry;
      positions[i * 3 + 2] = rz;

      this.rainParticles.push({
        x: rx,
        y: ry,
        z: rz,
        vy: -12.0 - Math.random() * 8.0,
        life: Math.random() * 5.0,
      });
    }

    this.rainGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    // Glowy blue shower droplets
    const rainMaterial = new THREE.PointsMaterial({
      color: 0x90c3ff,
      size: 0.08,
      transparent: true,
      opacity: 0.45,
    });

    this.rainPoints = new THREE.Points(this.rainGeometry, rainMaterial);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  private updateRainSystem(dt: number) {
    const activeWeather = this.settings.weather as WeatherType;
    const isWetted = activeWeather === WeatherType.Rainy || activeWeather === WeatherType.Stormy;
    this.rainPoints.visible = isWetted;

    if (!isWetted) return;

    const coords = this.rainGeometry.attributes.position.array as Float32Array;
    const count = this.rainParticles.length;

    for (let i = 0; i < count; i++) {
      const rain = this.rainParticles[i];
      rain.y += rain.vy * dt;

      // Keep particles centered around player's active visual grid
      if (rain.y < 0) {
        rain.y = 15 + Math.random() * 5;
        rain.x = this.lateralX + (Math.random() - 0.5) * 40;
        rain.z = this.absoluteZ + (Math.random() - 0.5) * 100;
      }

      coords[i * 3] = rain.x;
      coords[i * 3 + 1] = rain.y;
      coords[i * 3 + 2] = rain.z;
    }

    this.rainGeometry.attributes.position.needsUpdate = true;
  }

  private setupSparkParticles() {
    const sparkCount = 200;
    this.sparkGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(sparkCount * 3);

    for (let i = 0; i < sparkCount * 3; i++) {
      positions[i] = 0;
    }

    this.sparkGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const sparkMat = new THREE.PointsMaterial({
      color: 0xffaa00,
      size: 0.16,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });

    this.sparkPoints = new THREE.Points(this.sparkGeometry, sparkMat);
    this.scene.add(this.sparkPoints);
  }

  private emitImpactSparks(originX: number, originY: number, originZ: number, force: number) {
    const count = Math.min(60, Math.round(force * 5));
    for (let i = 0; i < count; i++) {
      // Find inactive spark particle
      const angle = Math.random() * Math.PI * 2;
      const speedRandom = 4.0 + Math.random() * 12.0;

      this.sparkParticles.push({
        x: originX,
        y: originY,
        z: originZ,
        vx: Math.cos(angle) * speedRandom * 0.8,
        vy: 2.0 + Math.random() * 6.0,
        vz: -this.speed * 0.5 + (Math.random() - 0.5) * 8, // spray back relative to car movement
        life: 0.4 + Math.random() * 0.6,
        color: "#ffa500",
      });
    }
  }

  private updateSparkSystem(dt: number) {
    const coords = this.sparkGeometry.attributes.position.array as Float32Array;

    // Reset clean coordinates array
    for (let j = 0; j < coords.length; j++) {
      coords[j] = 0;
    }

    // Filter living sparks
    this.sparkParticles = this.sparkParticles.filter((sp) => {
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      sp.vy -= 9.81 * dt; // gravity deceleration

      if (sp.y < 0.05) {
        sp.y = 0.05;
        sp.vx *= 0.5; // bounce attenuation
        sp.vz *= 0.5;
        sp.vy = -sp.vy * 0.2;
      }
      return sp.life > 0;
    });

    for (let i = 0; i < Math.min(this.sparkParticles.length, 200); i++) {
      const sp = this.sparkParticles[i];
      coords[i * 3] = sp.x;
      coords[i * 3 + 1] = sp.y;
      coords[i * 3 + 2] = sp.z;
    }

    this.sparkGeometry.attributes.position.needsUpdate = true;
  }

  // Generate original infinite highway tiles
  private generateHighwaySegmentsInitial() {
    for (let i = 0; i < this.visibleSegmentCount; i++) {
      this.spawnHighwaySegment(i * this.segmentLength);
    }
  }

  private spawnHighwaySegment(zOffset: number) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, 0, zOffset);
    segGroup.name = `highway_segment_${zOffset}`;

    const asphalt = renderer3DGenerator.getMaterial("asphalt");
    const chrome = renderer3DGenerator.getMaterial("chrome");
    const darkMat = renderer3DGenerator.getMaterial("interior_leather");

    // Main 4-lane Highway road mesh (16m wide: 4 lanes of 3.5m each, plus margins and barriers)
    const roadWidth = 15.0;
    const roadGeo = new THREE.BoxGeometry(roadWidth, 0.2, this.segmentLength);
    const road = new THREE.Mesh(roadGeo, asphalt);
    road.position.set(0, -0.1, this.segmentLength / 2);
    road.receiveShadow = true;
    segGroup.add(road);

    // Left outer concrete barriers (Friction wall)
    const bConcrete = renderer3DGenerator.getMaterial("tunnel_concrete");
    const barrierL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, this.segmentLength), bConcrete);
    barrierL.position.set(-7.75, 0.3, this.segmentLength / 2);
    barrierL.castShadow = true;
    barrierL.receiveShadow = true;

    // Right concrete barrier
    const barrierR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, this.segmentLength), bConcrete);
    barrierR.position.set(7.75, 0.3, this.segmentLength / 2);
    barrierR.castShadow = true;
    barrierR.receiveShadow = true;

    segGroup.add(barrierL, barrierR);

    // Dynamic Lane Dashed markings (yellow outer, white dashed separators)
    const lineMatSolid = new THREE.MeshBasicMaterial({ color: 0xffcc00 }); // Yellow solid shoulder
    const lineMatDash = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Left shoulder line
    const lShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, this.segmentLength), lineMatSolid);
    lShoulder.position.set(-7.0, 0.015, this.segmentLength / 2);
    segGroup.add(lShoulder);

    // Right shoulder line
    const rShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, this.segmentLength), lineMatSolid);
    rShoulder.position.set(7.0, 0.015, this.segmentLength / 2);
    segGroup.add(rShoulder);

    // White dashed separators separating lanes inside: -3.5m, 0m, 3.5m centers
    const dashedPositions = [-3.5, 0, 3.5];
    dashedPositions.forEach((laneX) => {
      // Loop dashed segment strips
      for (let markZ = 5; markZ < this.segmentLength; markZ += 12) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 5.0), lineMatDash);
        stripe.position.set(laneX, 0.015, markZ);
        segGroup.add(stripe);
      }
    });

    // Decorative side grasslands terrain
    const grassMesh = new THREE.Mesh(new THREE.BoxGeometry(200.0, 0.18, this.segmentLength), renderer3DGenerator.getMaterial("terrain_grass"));
    grassMesh.position.set(-107.5, -0.12, this.segmentLength / 2);
    grassMesh.receiveShadow = true;

    const grassMeshR = new THREE.Mesh(new THREE.BoxGeometry(200.0, 0.18, this.segmentLength), renderer3DGenerator.getMaterial("terrain_grass"));
    grassMeshR.position.set(107.5, -0.12, this.segmentLength / 2);
    grassMeshR.receiveShadow = true;

    segGroup.add(grassMesh, grassMeshR);

    // Procedural highway landscape decor (Overpasses, tunnels, structures randomized)
    const randomSeed = Math.random();
    if (zOffset > 150) {
      if (randomSeed < 0.08) {
        // Concrete Overpass Bridge
        const bridge = renderer3DGenerator.createHighwayOverpass();
        bridge.position.set(0, 0, this.segmentLength / 2);
        segGroup.add(bridge);
      } else if (randomSeed >= 0.08 && randomSeed < 0.18) {
        // High visibility overhead gantry exit board
        const gantry = renderer3DGenerator.createOverheadGantry();
        gantry.position.set(0, 0, this.segmentLength / 2);
        segGroup.add(gantry);
      } else if (randomSeed >= 0.18 && randomSeed < 0.40) {
        // Stunning concrete tunnel spanning the segment!
        const tunnel = renderer3DGenerator.createTunnelSection();
        tunnel.position.set(0, 0, this.segmentLength / 2);
        segGroup.add(tunnel);
      }

      // Populate random side Pine tree conifer obstacles
      const forestCount = 4 + Math.floor(Math.random() * 8);
      for (let f = 0; f < forestCount; f++) {
        const treeSide = Math.random() > 0.5 ? 1 : -1;
        const treeX = treeSide * (12.0 + Math.random() * 32.0);
        const treeZ = Math.random() * this.segmentLength;

        const tree = renderer3DGenerator.createPineTree();
        tree.position.set(treeX, 0, treeZ);
        segGroup.add(tree);
      }
    }

    this.scene.add(segGroup);
    this.highwaySegments.push(segGroup);
  }

  private recycleHighwaySegments() {
    // Check if the farthest Z segment is past player viewport threshold
    const playerZ = this.playerVehicleGroup.position.z;

    // As our segments are lined up in positive Z direction (0, 100, 200, 300...)
    // If the player advances past the second visible block, tear down the oldest
    if (playerZ > this.highwaySegments[1].position.z + this.segmentLength) {
      const oldSeg = this.highwaySegments.shift();
      if (oldSeg) {
        this.scene.remove(oldSeg);
        oldSeg.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else if (child.material) {
              child.material.dispose();
            }
          }
        });
      }

      // Add fresh infinitely spawning segment in front
      const nextSpawnZ = this.highwaySegments[this.highwaySegments.length - 1].position.z + this.segmentLength;
      this.spawnHighwaySegment(nextSpawnZ);

      // Increment total distance tally
      this.activeHighwaySegmentIndex++;
    }
  }

  // Spawns AI traffic vehicles
  private spawnTrafficController(dt: number) {
    if (this.currentMode === GameMode.Menu) return;

    this.trafficSpawnTimer += dt;
    const spawnThreshold = 1.6 / (1e-6 + this.trafficDensityMap[this.settings.trafficDensity]);

    // Ensure traffic bounds
    if (this.settings.trafficDensity === "none") return;
    if (this.trafficCars.length >= 18) return;

    if (this.trafficSpawnTimer >= spawnThreshold) {
      this.trafficSpawnTimer = 0;

      // Select randomized properties
      const types: Array<"sedan" | "suv" | "truck" | "bus" | "motorcycle" | "emergency"> = [
        "sedan", "suv", "sedan", "truck", "bus", "motorcycle"
      ];
      // Periodically spawn chasing emergency squads with scrolling sirens
      if (Math.random() < 0.12) {
        types.push("emergency");
      }

      const carType = types[Math.floor(Math.random() * types.length)];
      const colors = ["#e63946", "#f1faee", "#a8dadc", "#457b9d", "#1d3557", "#ffb703", "#74c69d", "#d8f3dc"];
      const carColor = carType === "emergency" ? "#0000ff" : colors[Math.floor(Math.random() * colors.length)];

      // Choose randomized target lane [0, 1, 2, 3]
      const targetLane = Math.floor(Math.random() * 4);
      // Lane coordinates corresponding to -5.25m, -1.75m, 1.75m, 5.25m
      const laneXCoords = [-5.25, -1.75, 1.75, 5.25];
      const spawnX = laneXCoords[targetLane];

      // Spawn either 100m far ahead, OR (if sirens are chasing from background) 60m behind!
      const isPoliceSiren = carType === "emergency";
      const spawnAheadZ = isPoliceSiren && Math.random() > 0.5 ? -60 : 120;
      const spawnZ = this.playerVehicleGroup.position.z + spawnAheadZ;

      // Ensure no collision overlaps during spawn
      const isOverlapping = this.trafficCars.some((c) => Math.abs(c.z - spawnZ) < 22 && c.lane === targetLane);
      if (isOverlapping) return;

      // Define default cruising speed depending on class: trucks/buses cruising slow
      let cruiseSpeed = 22.0 + Math.random() * 12.0; // ~80 to 120 km/h
      let obstacleL = 4.5, obstacleW = 1.8, obstacleH = 1.4;

      if (carType === "truck") {
        cruiseSpeed = 16.0 + Math.random() * 6.0;
        obstacleL = 9.0; obstacleW = 2.4; obstacleH = 3.6;
      } else if (carType === "bus") {
        cruiseSpeed = 18.0 + Math.random() * 5.0;
        obstacleL = 10.5; obstacleW = 2.4; obstacleH = 3.0;
      } else if (carType === "motorcycle") {
        cruiseSpeed = 26.0 + Math.random() * 14.0;
        obstacleL = 2.1; obstacleW = 0.8; obstacleH = 1.1;
      } else if (carType === "emergency") {
        cruiseSpeed = 38.0 + Math.random() * 8.0; // High chasing force
        obstacleL = 4.6; obstacleW = 1.9; obstacleH = 1.5;
      }

      const cMesh = renderer3DGenerator.createTrafficVehicle(carType, carColor);
      cMesh.position.set(spawnX, 0, spawnZ);
      this.scene.add(cMesh);

      this.trafficCars.push({
        id: Math.random().toString(36).substr(2, 9),
        type: carType,
        x: spawnX,
        z: spawnZ,
        lane: targetLane,
        speed: carType === "emergency" && spawnAheadZ < 0 ? this.speed + 10 : cruiseSpeed,
        targetSpeed: cruiseSpeed,
        color: carColor,
        mesh: cMesh,
        length: obstacleL,
        width: obstacleW,
        height: obstacleH,
        laneChanging: false,
        laneChangeTimer: 0,
        laneChangeDirection: 0,
        steeringAngle: 0,
        sirenColorTimer: 0,
      });
    }
  }

  private updateTrafficSystem(dt: number) {
    const playerZ = this.playerVehicleGroup.position.z;
    const laneXCoords = [-5.25, -1.75, 1.75, 5.25];

    let nearestEmergencyDist = 500;
    let approachingSirenSpeed = 0;
    let isEmergencySirenChasing = false;

    this.trafficCars = this.trafficCars.filter((car) => {
      // 1. Garbage collect traffic vehicles far behind or extremely far ahead
      const distanceToPlayer = car.z - playerZ;
      if (distanceToPlayer < -90 || distanceToPlayer > 180) {
        if (car.mesh) {
          this.scene.remove(car.mesh);
          car.mesh.traverse((child: any) => {
            if (child instanceof THREE.Mesh) {
              child.geometry.dispose();
              if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
                else child.material.dispose();
              }
            }
          });
        }
        return false;
      }

      // Track relative Doppler properties for active emergency sirens
      if (car.type === "emergency" && GameMode.Menu !== this.currentMode) {
        isEmergencySirenChasing = true;
        const relativeD = Math.abs(distanceToPlayer);
        if (relativeD < nearestEmergencyDist) {
          nearestEmergencyDist = relativeD;
          approachingSirenSpeed = this.speed - car.speed;
        }

        // Pulse police flashing lights (Red & Blue flashing alternators!)
        car.sirenColorTimer = (car.sirenColorTimer || 0) + dt;
        if (car.sirenColorTimer > 0.12) {
          car.sirenColorTimer = 0;
          const sirenRed = car.mesh.getObjectByName("siren_red");
          const sirenBlue = car.mesh.getObjectByName("siren_blue");
          if (sirenRed && sirenBlue) {
            const toggle = (sirenRed as THREE.Mesh).material instanceof THREE.MeshBasicMaterial &&
              ((sirenRed as THREE.Mesh).material as THREE.MeshBasicMaterial).color.getHex() === 0xff0000;

            if (toggle) {
              ((sirenRed as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0x111111);
              ((sirenBlue as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0x0000ff);
            } else {
              ((sirenRed as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0xff0000);
              ((sirenBlue as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(0x111111);
            }
          }
        }
      }

      // 2. Predictive Car Following AI Behavior
      // Check if there is an obstacle directly in front of this vehicle in the same lane
      const leadObstacle = this.trafficCars.find(
        (other) => other.id !== car.id && other.lane === car.lane && other.z > car.z && other.z - car.z < 28
      );

      if (leadObstacle) {
        // Safe braking deceleration
        car.speed = THREE.MathUtils.lerp(car.speed, leadObstacle.speed - 1, 3.2 * dt);

        // Initiate lane change to dodge slower leadObstacle if possible
        if (!car.laneChanging && Math.random() < 0.05) {
          const alternateLanes = [];
          if (car.lane > 0) alternateLanes.push(car.lane - 1);
          if (car.lane < 3) alternateLanes.push(car.lane + 1);

          if (alternateLanes.length > 0) {
            const chosen = alternateLanes[Math.floor(Math.random() * alternateLanes.length)];
            // Verify chosen lane is clear
            const targetLaneClear = !this.trafficCars.some((other) => other.lane === chosen && Math.abs(other.z - car.z) < 20);

            if (targetLaneClear) {
              car.laneChanging = true;
              car.laneChangeDirection = chosen - car.lane;
              car.laneChangeTimer = 0.65; // half second slide
              car.lane = chosen;
            }
          }
        }
      } else {
        // Accelerate back to target speed
        car.speed = THREE.MathUtils.lerp(car.speed, car.targetSpeed, 0.8 * dt);
      }

      // 3. Handle Active lane change step interpolation
      if (car.laneChanging) {
        car.laneChangeTimer -= dt;
        car.x += car.laneChangeDirection * 5.2 * dt; // slide sideways
        car.steeringAngle = THREE.MathUtils.lerp(car.steeringAngle, car.laneChangeDirection * 0.12, 6 * dt);

        // Terminate slide
        if (car.laneChangeTimer <= 0) {
          car.laneChanging = false;
          car.x = laneXCoords[car.lane];
          car.steeringAngle = 0;
        }
      } else {
        car.steeringAngle = THREE.MathUtils.lerp(car.steeringAngle, 0, 5 * dt);
      }

      // 4. Update Position Coordinates
      car.z += car.speed * dt;

      // Update 3D nodes
      if (car.mesh) {
        car.mesh.position.set(car.x, 0, car.z);
        car.mesh.rotation.y = car.steeringAngle;

        // Front steering tires can pivot nicely
        car.mesh.traverse((node: any) => {
          if (node instanceof THREE.Mesh && node.name === "headlight_l") {
            // activate nighttime lights inside tunnel/headlights
            const isNight = this.settings.weather === WeatherType.Night || this.settings.weather === WeatherType.Foggy;
            node.material = isNight ? renderer3DGenerator.getMaterial("lights_head_on") : renderer3DGenerator.getMaterial("lights_head_off");
          }
        });
      }

      return true;
    });

    // Feed emergency audio Doppler
    gameAudio.updateSiren(isEmergencySirenChasing, nearestEmergencyDist, approachingSirenSpeed);
  }

  // Realistic inputs processing
  private bindInputs() {
    window.addEventListener("keydown", (e) => {
      this.keysPressed[e.key.toLowerCase()] = true;

      // Play click synthesis sound
      if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(e.key.toLowerCase())) {
        gameAudio.init(); // enable ctx
      }

      // Gear changes
      if (e.key === "e" && this.settings.transmission === TransmissionType.Manual) {
        // Manual Clutch-up shifting
        if (this.currentGear < 8) {
          this.currentGear++;
          this.engineRpm = Math.max(1000, this.engineRpm * 0.72);
          gameAudio.playClick();
          this.notifyReact();
        }
      }
      if (e.key === "q" && this.settings.transmission === TransmissionType.Manual) {
        if (this.currentGear > 1) {
          this.currentGear--;
          this.engineRpm = Math.min(8800, this.engineRpm * 1.35);
          gameAudio.playClick();
          this.notifyReact();
        }
      }

      // Indicators toggle triggers
      if (e.key === "z") this.triggerIndicator(this.activeIndicator === "left" ? "none" : "left");
      if (e.key === "c") this.triggerIndicator(this.activeIndicator === "right" ? "none" : "right");
      if (e.key === "x") this.triggerIndicator(this.activeIndicator === "hazard" ? "none" : "hazard");

      // Headlight trigger keyboard hotkey
      if (e.key === "h") this.triggerHeadlightToggle();

      // Handbrake
      if (e.key === " ") {
        this.handbrakeActive = true;
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keysPressed[e.key.toLowerCase()] = false;

      if (e.key === " ") {
        this.handbrakeActive = false;
      }
    });

    // Touch and mouse swipes can be handled in dashboard elements directly via slider setters!
  }

  // High precision dynamic engine simulation math tick
  private processVehiclePhysics(dt: number) {
    // 1. Process Steering input
    let targetSteer = 0;
    if (this.keysPressed["a"] || this.keysPressed["arrowleft"]) targetSteer = -1.0;
    if (this.keysPressed["d"] || this.keysPressed["arrowright"]) targetSteer = 1.0;

    // Smooth joystick filter
    this.steeringInput = THREE.MathUtils.lerp(this.steeringInput, targetSteer, 12 * dt);

    // Dynamic headlights and brake input
    let targetThrot = 0;
    if (this.keysPressed["w"] || this.keysPressed["arrowup"]) targetThrot = 1.0;

    let targetBrake = 0;
    if (this.keysPressed["s"] || this.keysPressed["arrowdown"]) targetBrake = 1.0;

    this.throttleInput = THREE.MathUtils.lerp(this.throttleInput, targetThrot, 15 * dt);
    this.brakeInput = THREE.MathUtils.lerp(this.brakeInput, targetBrake, 20 * dt);

    // Active car horn
    const hornPressed = this.keysPressed["f"];
    if (hornPressed !== this.isHornPressed) {
      this.isHornPressed = hornPressed;
      gameAudio.setHornActive(hornPressed);
    }

    // 2. Engine transmission curves mapping
    // Max engine torque calculations modified by upgrade state
    const engineTierMultiplier = 1.0 + this.upgrades.engine * 0.15;
    const peakPower = 441000 * engineTierMultiplier; // ~600HP base M5 to 870HP maxed!
    const dragCoeff = 0.32 * (1.0 - this.upgrades.weightReduction * 0.1); // weight reduction cuts air resistance
    const weightMass = 1950 * (1.0 - this.upgrades.weightReduction * 0.08); // 1.9 tons lowered to 1.5 tons!

    // Shift automatic gears up/down safely
    if (this.settings.transmission === TransmissionType.Automatic) {
      const redlineThreshold = 7400;
      const downshiftThreshold = 2600;

      if (this.engineRpm > redlineThreshold && this.currentGear < 8) {
        this.currentGear++;
        this.engineRpm = Math.max(1200, this.engineRpm * 0.74);
      } else if (this.engineRpm < downshiftThreshold && this.currentGear > 1) {
        this.currentGear--;
        this.engineRpm = Math.min(6800, this.engineRpm * 1.32);
      }
    }

    // RPM calculations relative to gear ratio and speed wheels (Nvidia PhysX style simplification)
    const activeGearRatio = HighwayRushEngine.GEAR_RATIOS[this.currentGear];
    const wheelDiameter = 0.68;
    const wheelCircumference = Math.PI * wheelDiameter;

    // Calculate simulated engine wheel pairing
    if (this.speed <= 0.1 && this.throttleInput === 0) {
      this.engineRpm = THREE.MathUtils.lerp(this.engineRpm, 1000, 3 * dt);
    } else {
      // Direct mechanical lockup representation
      const rpmFromWheels = (this.speed / wheelCircumference) * 60 * activeGearRatio * 3.45; // final drive
      this.engineRpm = THREE.MathUtils.lerp(this.engineRpm, Math.max(1000, Math.min(8800, rpmFromWheels)), 15 * dt);

      // Bounce rev-limiter redline!
      if (this.engineRpm >= 8600) {
        this.engineRpm = 8300 + Math.random() * 200; // popping bouncy sound!
        this.speed -= 2.0 * dt; // slightly retard speed on fuel cut!
      }
    }

    // 3. Torque Force, Braking and drag equations
    const normalizedPowerRatio = this.engineRpm / 9000;
    const engineTorqueCurve = 1.0 - Math.pow(normalizedPowerRatio - 0.65, 2) * 2; // torque peaks around 65% RPM
    const propulsionLimit = (this.throttleInput * peakPower * engineTorqueCurve) / (1e-6 + this.speed);

    // Limit extreme low-speed divide by zero forces
    const enginePropulsiveForce = Math.min(8400 * engineTierMultiplier, propulsionLimit);

    // Apply Braking & Friction
    const tireGripG = 0.95 + this.upgrades.tires * 0.12; // M5 Michelins
    const dragResistance = dragCoeff * this.speed * this.speed * 0.5;
    const rollingResistance = 0.015 * weightMass * 9.81;

    let brakingForce = this.brakeInput * 16000 * tireGripG;
    if (this.handbrakeActive) {
      brakingForce = 34000 * tireGripG; // skid tire lockup!
    }

    // Net combined forces accelerating vehicle forward
    const netForce = enginePropulsiveForce - brakingForce - dragResistance - rollingResistance;
    const acceleration = netForce / weightMass;

    this.speed += acceleration * dt;
    if (this.speed < 0) this.speed = 0; // lock reverse clamp

    // 4. Dual-Axis Lateral Steering Calculations
    const maxYawRate = 0.16 * tireGripG; // maximum yaw speed rad/s
    const targetHeading = this.steeringInput * maxYawRate * (1.1 - Math.min(this.speed / 65, 0.7)); // limit turning speed at high velocities to prevent flipping

    this.headingAngle = THREE.MathUtils.lerp(this.headingAngle, targetHeading, 6 * dt);
    this.lateralX += this.speed * Math.sin(this.headingAngle) * dt;

    // Rigidly clamp lateralX margins inside highway barricades (-7.35m to 7.35m)
    const barrierLimit = 7.35;
    if (this.lateralX < -barrierLimit) {
      this.lateralX = -barrierLimit;
      this.speed *= 0.88; // grind penalty friction
      this.impactBarricadeDamage(15 * dt); // trigger crash sparks
    } else if (this.lateralX > barrierLimit) {
      this.lateralX = barrierLimit;
      this.speed *= 0.88;
      this.impactBarricadeDamage(15 * dt);
    }

    // Accumulate total forward distance
    this.absoluteZ += this.speed * dt;

    // 5. Apply rotations to visual meshes
    this.playerVehicleGroup.position.set(this.lateralX, 0, this.absoluteZ);
    this.playerVehicleGroup.rotation.y = this.headingAngle;

    // Swivel steering wheels
    const steerAngleMesh = this.steeringInput * 0.45;
    this.frontLeftWheelMesh.rotation.y = steerAngleMesh;
    this.frontRightWheelMesh.rotation.y = Math.PI + steerAngleMesh;

    // Rotate tires proportional to velocity
    const rotationPulse = (this.speed * dt) / (wheelDiameter / 2);
    this.frontLeftWheelMesh.rotation.x += rotationPulse;
    this.frontRightWheelMesh.rotation.x -= rotationPulse; // right wheel rotates inverse due to reverse Y angle
    this.rearLeftWheelMesh.rotation.x += rotationPulse;
    this.rearRightWheelMesh.rotation.x -= rotationPulse;

    // Spin interior dashboard steering wheel!
    if (this.steeringWheelGroup) {
      this.steeringWheelGroup.rotation.z = -this.steeringInput * Math.PI * 0.8;
    }

    // Turn indicator flashing logic (relay sound sync)
    this.indicatorTimer += dt;
    if (this.indicatorTimer > 0.38) {
      this.indicatorTimer = 0;
      this.indicatorFlashState = !this.indicatorFlashState;
      if (this.activeIndicator !== "none" && this.indicatorFlashState) {
        gameAudio.playClick();
      }
    }

    // Toggle emissive lights
    this.updateBrakeIndicatorEmissive();

    // 6. Doppler Audio Engine State sync
    // Slip slip angle screeches
    let slipVal = 0.0;
    if (this.handbrakeActive) slipVal = 0.95;
    else if (Math.abs(this.steeringInput) > 0.6 && this.speed > 25) {
      slipVal = Math.min(1.0, (Math.abs(this.steeringInput) - 0.5) * (this.speed / 45));
    }
    gameAudio.updateState(this.speed, this.engineRpm, this.throttleInput, slipVal);
  }

  private updateBrakeIndicatorEmissive() {
    const brakeOnMat = renderer3DGenerator.getMaterial("lights_brake_on");
    const tailOnMat = renderer3DGenerator.getMaterial("lights_tail_on");
    const tailOffMat = renderer3DGenerator.getMaterial("lights_tail_off");
    const indOnMat = renderer3DGenerator.getMaterial("lights_indicator_on");

    const brakeOn = this.brakeInput > 0.1 || this.handbrakeActive;
    const ambientLightsOn = this.settings.weather === WeatherType.Night || this.settings.weather === WeatherType.Foggy || this.settings.weather === WeatherType.Stormy;

    const baseTailMat = brakeOn ? brakeOnMat : ambientLightsOn ? tailOnMat : tailOffMat;

    this.playerVehicleGroup.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        if (node.name === "taillight_l") {
          const isLFlash = (this.activeIndicator === "left" || this.activeIndicator === "hazard") && this.indicatorFlashState;
          node.material = isLFlash ? indOnMat : baseTailMat;
        }
        if (node.name === "taillight_r") {
          const isRFlash = (this.activeIndicator === "right" || this.activeIndicator === "hazard") && this.indicatorFlashState;
          node.material = isRFlash ? indOnMat : baseTailMat;
        }
      }
    });
  }

  private impactBarricadeDamage(force: number) {
    this.damagePercent = Math.min(100, this.damagePercent + force * 0.44);
    this.emitImpactSparks(
      this.lateralX,
      0.35,
      this.absoluteZ + 1.8, // front headlight corner
      force * 1.5
    );
    if (Math.random() < 0.08) {
      gameAudio.playCrash(force * 5);
    }
    this.notifyReact();
  }

  // Handle high resolution collision queries between player card and traffic meshes
  private checkTrafficCollisions() {
    if (this.currentMode === GameMode.Menu) return;

    const pX = this.lateralX;
    const pZ = this.absoluteZ;
    const pLength = 4.4;
    const pWidth = 1.8;

    this.trafficCars.forEach((car) => {
      const cX = car.x;
      const cZ = car.z;
      const cLength = car.length;
      const cWidth = car.width;

      // Box collider check
      const xOverlap = Math.abs(pX - cX) < (pWidth + cWidth) / 1.95;
      const zOverlap = Math.abs(pZ - cZ) < (pLength + cLength) / 1.95;

      if (xOverlap && zOverlap) {
        // Impact force equals the speed difference vector
        const force = Math.abs(this.speed - car.speed);

        if (force > 3.0) {
          gameAudio.playCrash(force);
          this.damagePercent = Math.min(100, this.damagePercent + force * 2.1);
          this.emitImpactSparks(
            (pX + cX) / 2,
            0.5,
            (pZ + cZ) / 2,
            force * 6.0
          );

          // Bounce physical response (Push away from obstacle)
          if (pX < cX) this.lateralX -= 1.8;
          else this.lateralX += 1.8;

          this.speed *= 0.42; // severe decelerate
          this.notifyReact();

          // End game if vehicle totals
          if (this.damagePercent >= 100) {
            this.endGameMatch();
          }
        }
      }

      // NEAR MISS detection system (Highway traffic rules!)
      // Scored when the player passes close to an AI car (< 2.8m lateral separation, < 4.8m longitudinal overlap) above 130 km/h (36 m/s)
      if (this.speed >= 30 && !car.laneChanging) {
        const lateralD = Math.abs(pX - cX);
        const longD = pZ - cZ; // positive Z means we are passing/ahead

        // Check if passing extremely close
        if (lateralD < 2.5 && longD > -4.5 && longD < 4.5) {
          // Verify trigger is not constant multiple counts
          const nearMissKey = `miss_${car.id}`;
          // Temp register near miss
          // To make scoring fun, near misses increment multiplier combos
          if (!(car as any)[nearMissKey]) {
            (car as any)[nearMissKey] = true;
            this.handleNearMissScore();
          }
        }
      }
    });
  }

  private handleNearMissScore() {
    this.scoreState.nearMissCount++;
    this.scoreState.multiplier += 1;
    this.scoreState.currentScore += 1500 * this.scoreState.multiplier;

    // Alert React to render popups which fade out beautifully
    this.notifyReact();
  }

  // Active game mode challenges update tick
  private updateGameChallengeRules(dt: number) {
    if (this.currentMode === GameMode.Menu) return;

    // Adjust distance stats
    this.scoreState.totalDistance = this.absoluteZ;
    if (this.speed > this.scoreState.topSpeedReached) {
      this.scoreState.topSpeedReached = this.speed;
    }

    // Fuel remaining calculations
    if (this.currentMode === GameMode.DistanceChallenge) {
      // Consumption speed: more drag/throttle/RPM burns fuel exponentially!
      const burnRate = 0.02 * (1.0 + (this.throttleInput * 3.8) + (this.engineRpm / 2000));
      this.scoreState.fuelRemaining = Math.max(0, this.scoreState.fuelRemaining - burnRate * dt);

      if (this.scoreState.fuelRemaining <= 0) {
        this.endGameMatch();
      }
    }

    // Time Trial ticking limits
    if (this.currentMode === GameMode.TimeTrial) {
      this.scoreState.timeRemaining = Math.max(0, this.scoreState.timeRemaining - dt);

      // Procedural checkpoints spaced every 1000m (reaches check point adds 15s!)
      const checkpointLimitZ = 1200;
      const lastCheckpointZ = (this as any).lastDistanceCheckpoint || 0;
      if (this.absoluteZ - lastCheckpointZ > checkpointLimitZ) {
        (this as any).lastDistanceCheckpoint = this.absoluteZ;
        this.scoreState.timeRemaining += 20; // 20 seconds reward!
        this.scoreState.currentScore += 5000;
        this.scoreState.multiplier += 1;
        gameAudio.playClick();
      }

      if (this.scoreState.timeRemaining <= 0) {
        this.endGameMatch();
      }
    }

    // High speed distance score accumulation
    if (this.speed >= 36) { // >130 km/h
      this.scoreState.highSpeedTime += dt;
      this.scoreState.currentScore += Math.round(this.speed * 0.12 * this.scoreState.multiplier);
    }
  }

  // Sets active camera perspective matrix
  public setCameraPerspective() {
    if (!this.playerVehicleGroup) return;

    const carPos = this.playerVehicleGroup.position;
    const viewFactor = this.cameraView;

    switch (viewFactor) {
      case CameraView.Cockpit: {
        // Inside driver seat position pointing forward
        this.camera.position.set(
          this.lateralX - 0.42, // Driver seat LHD offset
          0.92, // Eye-level height
          this.absoluteZ - 0.18 // Sits right in front of headrest
        );
        // Look slightly forward on road ahead
        this.camera.lookAt(this.lateralX - 0.38, 0.85, this.absoluteZ + 45);
        break;
      }
      case CameraView.Hood: {
        // Front bumper view
        this.camera.position.set(this.lateralX, 0.65, this.absoluteZ + 1.85);
        this.camera.lookAt(this.lateralX, 0.55, this.absoluteZ + 60);
        break;
      }
      case CameraView.Drone: {
        // Smooth flying copter perspective
        const orbitZ = this.absoluteZ - 18;
        this.camera.position.set(this.lateralX + 10, 8.0, orbitZ);
        this.camera.lookAt(this.lateralX, 0.8, this.absoluteZ + 25);
        break;
      }
      case CameraView.Free: {
        // Side profiles showcase position
        this.camera.position.set(this.lateralX - 5.5, 1.4, this.absoluteZ - 3.2);
        this.camera.lookAt(this.lateralX, 0.7, this.absoluteZ);
        break;
      }
      case CameraView.Chase:
      default: {
        // High fidelity chase view with minor elasticity scroll dampening
        const lagX = THREE.MathUtils.lerp(this.camera.position.x, this.lateralX, 0.12);
        const heightRig = 1.95 - (this.speed * 0.005); // slightly squat lower at speed representing G forces
        this.camera.position.set(
          lagX,
          heightRig,
          this.absoluteZ - 5.8 // sit 6m behind M5 bumper
        );
        this.camera.lookAt(this.lateralX, 0.68, this.absoluteZ + 35);
        break;
      }
    }
  }

  // Animation Update loop
  private animate = () => {
    this.animationFrameId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.1); // cap physics step to avoid infinite warp bugs

    // Continuous background city backdrop scroll
    if (this.distantCityGroup) {
      this.distantCityGroup.position.z = this.absoluteZ + 400;
    }

    if (this.currentMode !== GameMode.Menu) {
      // 1. Core Physics tick & coordinates displacement
      this.processVehiclePhysics(dt);

      // 2. Spawn and recycle highway tiles
      this.recycleHighwaySegments();

      // 3. Traffic generator & AI lanes changes
      this.spawnTrafficController(dt);
      this.updateTrafficSystem(dt);

      // 4. Hit collisions checklist
      this.checkTrafficCollisions();

      // 5. Rain droplet mechanics
      this.updateRainSystem(dt);

      // 6. Impact steel sparks physics
      this.updateSparkSystem(dt);

      // 7. Active Challenge rules
      this.updateGameChallengeRules(dt);
    } else {
      // Rotate the camera around player vehicle in showcase stand mode!
      const time = this.clock.getElapsedTime();
      const orbitX = this.lateralX + Math.cos(time * 0.15) * 6.5;
      const orbitZ = this.absoluteZ + Math.sin(time * 0.15) * 6.5;

      this.camera.position.set(orbitX, 1.25, orbitZ);
      this.camera.lookAt(this.lateralX, 0.65, this.absoluteZ);

      // Stand mode door/hood hinge animations
      this.updateShowcaseJoints(dt);
    }

    // Set active physical camera location
    if (this.currentMode !== GameMode.Menu) {
      this.setCameraPerspective();
    }

    // Render perspective layer
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }

    // Feed back React UI properties
    this.notifyReact();
  };

  private updateShowcaseJoints(dt: number) {
    // Left Door pivot swing
    const doorL = this.playerVehicleGroup.getObjectByName("door_left");
    if (doorL) {
      doorL.rotation.y = THREE.MathUtils.lerp(doorL.rotation.y, this.doorOpenAngle * 1.1, 5 * dt);
    }
    const doorR = this.playerVehicleGroup.getObjectByName("door_right");
    if (doorR) {
      doorR.rotation.y = THREE.MathUtils.lerp(doorR.rotation.y, -this.doorOpenAngle * 1.1, 5 * dt);
    }

    // Hood hinge swing pivot
    const hood = this.playerVehicleGroup.getObjectByName("car_hood");
    if (hood) {
      hood.rotation.x = THREE.MathUtils.lerp(hood.rotation.x, -this.hoodOpenAngle * 0.75, 5 * dt);
    }
  }

  // Toggles active showcase hinges online
  public setHingeDoors(open: boolean) {
    this.doorOpenAngle = open ? 1 : 0;
    gameAudio.playClick();
    this.notifyReact();
  }

  public setHingeHood(open: boolean) {
    this.hoodOpenAngle = open ? 1 : 0;
    gameAudio.playClick();
    this.notifyReact();
  }

  // Launch fresh game match selection
  public startGameModeMatch(mode: GameMode) {
    gameAudio.init(); // secure audio context initial interaction
    this.currentMode = mode;

    // Reset stats
    this.speed = 0;
    this.absoluteZ = 0;
    this.lateralX = 0;
    this.steeringInput = 0;
    this.damagePercent = 0;
    this.currentGear = 1;

    // Reset indicators
    this.activeIndicator = "none";

    this.scoreState = {
      currentScore: 0,
      multiplier: 1,
      highSpeedTime: 0,
      nearMissCount: 0,
      timeRemaining: mode === GameMode.TimeTrial ? 45 : 0,
      fuelRemaining: 100,
      topSpeedReached: 0,
      totalDistance: 0,
    };

    // Close showcase parts
    this.doorOpenAngle = 0;
    this.hoodOpenAngle = 0;

    // Re-trigger lights
    this.updateVehicleHeadlights();

    // Reset checkpoints
    (this as any).lastDistanceCheckpoint = 0;

    // Delete existing traffic
    this.trafficCars.forEach((c) => {
      if (c.mesh) this.scene.remove(c.mesh);
    });
    this.trafficCars = [];

    this.notifyReact();
  }

  public endGameMatch() {
    // Save locally to Highscores
    this.saveHighscoreEntry();

    this.currentMode = GameMode.Menu;
    gameAudio.updateState(0, 1000, 0, 0); // quiet V8
    gameAudio.updateSiren(false);

    this.notifyReact();
  }

  private saveHighscoreEntry() {
    if (this.scoreState.currentScore < 500) return; // avoid saving short runs

    const entry: LeaderboardEntry = {
      id: Math.random().toString(36).substr(2, 9),
      name: `MDriver_${Math.floor(100 + Math.random() * 900)}`,
      score: this.scoreState.currentScore,
      mode: this.currentMode,
      date: new Date().toISOString().split("T")[0],
    };

    this.leaderboards.push(entry);
    this.leaderboards.sort((a, b) => b.score - a.score);
    this.leaderboards = this.leaderboards.slice(0, 10); // keep top 10

    localStorage.setItem("bmw_rush_leaderboards", JSON.stringify(this.leaderboards));
  }

  private loadLeaderboards() {
    const raw = localStorage.getItem("bmw_rush_leaderboards");
    if (raw) {
      try {
        this.leaderboards = JSON.parse(raw);
      } catch (e) {
        this.leaderboards = this.getDefaultLeaderboard();
      }
    } else {
      this.leaderboards = this.getDefaultLeaderboard();
    }
  }

  private getDefaultLeaderboard(): LeaderboardEntry[] {
    return [
      { id: "1", name: "RingKing_M5", score: 142000, mode: GameMode.TrafficChallenge, date: "2026-05-15" },
      { id: "2", name: "GearShader", score: 98500, mode: GameMode.TimeTrial, date: "2026-05-20" },
      { id: "3", name: "EcoBoosted", score: 76000, mode: GameMode.DistanceChallenge, date: "2026-05-25" },
      { id: "4", name: "MaxSpeed_M", score: 64000, mode: GameMode.TopSpeedChallenge, date: "2026-05-28" }
    ];
  }

  // Graceful cleanup
  public destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    if (this.container) {
      this.container.innerHTML = "";
    }

    // Quiet synthesis loops
    gameAudio.updateState(0, 0, 0, 0);
    gameAudio.updateSiren(false);
  }
}

export const gameEngine = new HighwayRushEngine();
