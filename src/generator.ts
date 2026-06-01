/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from "three";

export class Procedural3DGenerator {
  // PBR Texture/Material Library
  private materialsCache: { [key: string]: THREE.Material } = {};

  constructor() {}

  // PBR Metallic Car Paint Material
  public getCarPaintMaterial(colorHex: string): THREE.MeshPhysicalMaterial {
    const key = `paint_${colorHex}`;
    if (!this.materialsCache[key]) {
      this.materialsCache[key] = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.12,
        metalness: 0.95,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      });
    }
    return this.materialsCache[key] as THREE.MeshPhysicalMaterial;
  }

  // Get other basic materials
  public getMaterial(name: string): THREE.Material {
    if (this.materialsCache[name]) {
      return this.materialsCache[name];
    }

    let mat: THREE.Material;
    switch (name) {
      case "chrome":
        mat = new THREE.MeshStandardMaterial({
          color: 0xe0e0e0,
          roughness: 0.05,
          metalness: 1.0,
        });
        break;
      case "carbon":
        mat = new THREE.MeshStandardMaterial({
          color: 0x1a1a1a,
          roughness: 0.7,
          metalness: 0.2,
        });
        break;
      case "tire_rubber":
        mat = new THREE.MeshStandardMaterial({
          color: 0x111111,
          roughness: 0.85,
          metalness: 0.05,
        });
        break;
      case "glass":
        mat = new THREE.MeshStandardMaterial({
          color: 0x88bbff,
          roughness: 0.05,
          metalness: 0.9,
          transparent: true,
          opacity: 0.6,
        });
        break;
      case "interior_leather":
        mat = new THREE.MeshStandardMaterial({
          color: 0x242424,
          roughness: 0.75,
          metalness: 0.1,
        });
        break;
      case "lights_head_off":
        mat = new THREE.MeshStandardMaterial({
          color: 0xddddf5,
          roughness: 0.1,
          metalness: 0.9,
        });
        break;
      case "lights_head_on":
        mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xffffff,
          emissiveIntensity: 5.0,
          roughness: 0.1,
        });
        break;
      case "lights_tail_off":
        mat = new THREE.MeshStandardMaterial({
          color: 0x660000,
          roughness: 0.2,
          metalness: 0.8,
        });
        break;
      case "lights_tail_on":
        mat = new THREE.MeshStandardMaterial({
          color: 0xff0000,
          emissive: 0xff0000,
          emissiveIntensity: 6.0,
          roughness: 0.1,
        });
        break;
      case "lights_brake_on":
        mat = new THREE.MeshStandardMaterial({
          color: 0xff3333,
          emissive: 0xff0000,
          emissiveIntensity: 12.0,
          roughness: 0.1,
        });
        break;
      case "lights_indicator_on":
        mat = new THREE.MeshStandardMaterial({
          color: 0xffaa00,
          emissive: 0xffaa00,
          emissiveIntensity: 5.0,
          roughness: 0.1,
        });
        break;
      case "neon_sign":
        mat = new THREE.MeshStandardMaterial({
          color: 0x00ff00,
          emissive: 0x01cb01,
          emissiveIntensity: 4.0,
        });
        break;
      case "asphalt":
        mat = new THREE.MeshStandardMaterial({
          color: 0x2c2c2f,
          roughness: 0.85,
          metalness: 0.1,
        });
        break;
      case "terrain_grass":
        mat = new THREE.MeshStandardMaterial({
          color: 0x1f3c1d,
          roughness: 0.95,
          metalness: 0.05,
        });
        break;
      case "bark":
        mat = new THREE.MeshStandardMaterial({
          color: 0x3d2817,
          roughness: 0.9,
          metalness: 0.05,
        });
        break;
      case "foliage":
        mat = new THREE.MeshStandardMaterial({
          color: 0x1b4315,
          roughness: 0.9,
          metalness: 0.01,
        });
        break;
      case "tunnel_concrete":
        mat = new THREE.MeshStandardMaterial({
          color: 0x5a5a5c,
          roughness: 0.75,
          metalness: 0.15,
        });
        break;
      default:
        mat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa });
    }

    this.materialsCache[name] = mat;
    return mat;
  }

  /**
   * Generates a procedurally crafted, high fidelity BMW M5 Competition 3D model.
   * Includes structural sub-components (doors, hood, interior dashboard, steering wheel).
   * @param colorHex Paint hex code
   */
  public createBMWModel(colorHex: string): THREE.Group {
    const carGroup = new THREE.Group();
    carGroup.name = "player_bmw";

    // Obtain Materials
    const paint = this.getCarPaintMaterial(colorHex);
    const chrome = this.getMaterial("chrome");
    const carbon = this.getMaterial("carbon");
    const blackPlast = this.getMaterial("interior_leather");
    const glass = this.getMaterial("glass");
    const headOff = this.getMaterial("lights_head_off");
    const tailOff = this.getMaterial("lights_tail_off");

    // 1. CAR CORE CHASSIS FRAME & FLOATING FLOOR
    const floorGeo = new THREE.BoxGeometry(1.8, 0.1, 4.4);
    const floorMesh = new THREE.Mesh(floorGeo, blackPlast);
    floorMesh.position.y = 0.15;
    floorMesh.receiveShadow = true;
    floorMesh.castShadow = true;
    carGroup.add(floorMesh);

    // 2. MAIN CAR BODY LOWER CABIN
    const bodyLowerGeo = new THREE.BoxGeometry(1.82, 0.45, 4.5);
    const bodyLower = new THREE.Mesh(bodyLowerGeo, paint);
    bodyLower.position.set(0, 0.425, 0);
    bodyLower.castShadow = true;
    bodyLower.receiveShadow = true;
    carGroup.add(bodyLower);

    // 3. FRONT SPORT bumper / hood air scoops
    const bumperGeo = new THREE.BoxGeometry(1.82, 0.35, 0.6);
    const bumper = new THREE.Mesh(bumperGeo, paint);
    bumper.position.set(0, 0.3, 2.25);
    bumper.castShadow = true;
    carGroup.add(bumper);

    const grilleGeo = new THREE.BoxGeometry(0.7, 0.18, 0.1);
    const grille = new THREE.Mesh(grilleGeo, chrome);
    grille.position.set(0, 0.38, 2.56);
    // Double kidney grille splits
    const grilleSplitL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.05), blackPlast);
    grilleSplitL.position.set(-0.17, 0.38, 2.59);
    const grilleSplitR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.05), blackPlast);
    grilleSplitR.position.set(0.17, 0.38, 2.59);
    carGroup.add(grille, grilleSplitL, grilleSplitR);

    // 4. UPPER CABIN / ROOF & WINDOWS (Sleek Coupe silhouette)
    const roofGroup = new THREE.Group();
    roofGroup.name = "windows_roof";

    const roofGeo = new THREE.BoxGeometry(1.4, 0.05, 1.8);
    const roof = new THREE.Mesh(roofGeo, carbon); // Carbon roof standard in Competition
    roof.position.set(0, 1.25, -0.2);
    roof.castShadow = true;
    roofGroup.add(roof);

    // Windshield (Front glass) angled
    const windshieldGeo = new THREE.BufferGeometry();
    const wPoints = new Float32Array([
      -0.7,  0.65,  1.1,  // bottom left front (relative to cabin offset)
       0.7,  0.65,  1.1,  // bottom right front
      -0.65, 1.25,  0.7,  // top left front
       0.65, 1.25,  0.7,  // top right front
    ]);
    const indices = [
      0, 1, 2,  1, 3, 2
    ];
    windshieldGeo.setAttribute("position", new THREE.BufferAttribute(wPoints, 3));
    windshieldGeo.setIndex(indices);
    windshieldGeo.computeVertexNormals();
    const windshield = new THREE.Mesh(windshieldGeo, glass);
    windshield.castShadow = true;
    roofGroup.add(windshield);

    // Back windshield (Rear glass) angled
    const rearGlassGeo = new THREE.BufferGeometry();
    const rgPoints = new Float32Array([
      -0.7,  0.65, -1.8,
       0.7,  0.65, -1.8,
      -0.65, 1.25, -1.1,
       0.65, 1.25, -1.1,
    ]);
    const rgIndices = [
      1, 0, 3,  0, 2, 3
    ];
    rearGlassGeo.setAttribute("position", new THREE.BufferAttribute(rgPoints, 3));
    rearGlassGeo.setIndex(rgIndices);
    rearGlassGeo.computeVertexNormals();
    const rearGlass = new THREE.Mesh(rearGlassGeo, glass);
    rearGlass.castShadow = true;
    roofGroup.add(rearGlass);

    // Side windows back and front
    const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.58, 1.76), glass);
    sideGlassL.position.set(-0.7, 0.95, -0.2);
    const sideGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.58, 1.76), glass);
    sideGlassR.position.set(0.7, 0.95, -0.2);
    roofGroup.add(sideGlassL, sideGlassR);

    // Support pillars (A, B, C pillars)
    const pillarAL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), carbon);
    pillarAL.position.set(-0.68, 0.95, 0.9);
    pillarAL.rotation.x = 0.4;
    const pillarAR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), carbon);
    pillarAR.position.set(0.68, 0.95, 0.9);
    pillarAR.rotation.x = 0.4;
    roofGroup.add(pillarAL, pillarAR);

    roofGroup.position.set(0, 0, 0);
    carGroup.add(roofGroup);

    // 5. HOOD (POPS UP!)
    const hoodGroup = new THREE.Group();
    hoodGroup.name = "car_hood";
    // Pivot at backend of hood near windshield
    hoodGroup.position.set(0, 0.65, 0.5);

    const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 1.7), paint);
    hoodMesh.position.set(0, 0, 0.85); // shift center forward from pivot
    hoodMesh.castShadow = true;
    hoodGroup.add(hoodMesh);

    // BMW Roundel Emblem on Hood
    const emblemGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.01, 12);
    const emblem = new THREE.Mesh(emblemGeo, new THREE.MeshBasicMaterial({ color: 0x00a8e8 }));
    emblem.position.set(0, 0.025, 1.6);
    emblem.rotation.x = Math.PI / 2;
    hoodGroup.add(emblem);

    // Procedural layout of the M5 V8 Engine underneath!
    const engineBlockGroup = new THREE.Group();
    engineBlockGroup.name = "engine_under_hood";
    engineBlockGroup.position.set(0, -0.15, 1.1); // sits below the hood

    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.90), blackPlast);
    engineBlock.position.set(0, 0, 0);
    const engineCovers = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.6), chrome);
    engineCovers.position.set(0, 0.2, 0);

    // Dual air intakes (Carbon-fiber piping)
    const intakeL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4), carbon);
    intakeL.position.set(-0.25, 0.15, 0.4);
    intakeL.rotation.z = Math.PI / 4;
    const intakeR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4), carbon);
    intakeR.position.set(0.25, 0.15, 0.4);
    intakeR.rotation.z = -Math.PI / 4;

    engineBlockGroup.add(engineBlock, engineCovers, intakeL, intakeR);
    carGroup.add(engineBlockGroup);
    carGroup.add(hoodGroup);

    // 6. SWING DOORS (Left / Right) - Pivot at front
    const doorLGroup = new THREE.Group();
    doorLGroup.name = "door_left";
    doorLGroup.position.set(-0.91, 0.425, 0.85); // hinge at front-left

    const doorLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.45, 1.3), paint);
    doorLMesh.position.set(0, 0, -0.65); // center offset from pivot
    doorLMesh.castShadow = true;
    doorLGroup.add(doorLMesh);

    // Handle and side rearview mirror
    const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.14), paint);
    mirrorL.position.set(-0.1, 0.28, -0.05);
    const mirrorGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.08, 0.12), chrome);
    mirrorGlassL.position.set(-0.22, 0.28, -0.05);
    doorLGroup.add(mirrorL, mirrorGlassL);
    carGroup.add(doorLGroup);

    const doorRGroup = new THREE.Group();
    doorRGroup.name = "door_right";
    doorRGroup.position.set(0.91, 0.425, 0.85); // hinge at front-right

    const doorRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.45, 1.3), paint);
    doorRMesh.position.set(0, 0, -0.65);
    doorRMesh.castShadow = true;
    doorRGroup.add(doorRMesh);

    const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.14), paint);
    mirrorR.position.set(0.1, 0.28, -0.05);
    const mirrorGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.08, 0.12), chrome);
    mirrorGlassR.position.set(0.22, 0.28, -0.05);
    doorRGroup.add(mirrorR, mirrorGlassR);
    carGroup.add(doorRGroup);

    // 7. LIGHT FIXTURES
    // Headlights
    const hLightGeo = new THREE.BoxGeometry(0.3, 0.08, 0.08);
    const hLightL = new THREE.Mesh(hLightGeo, headOff);
    hLightL.name = "headlight_l";
    hLightL.position.set(-0.64, 0.44, 2.2);
    hLightL.rotation.y = -0.15;
    const hLightR = new THREE.Mesh(hLightGeo, headOff);
    hLightR.name = "headlight_r";
    hLightR.position.set(0.64, 0.44, 2.2);
    hLightR.rotation.y = 0.15;
    carGroup.add(hLightL, hLightR);

    // Taillights (Glowing signature LED strip)
    const tLightGeo = new THREE.BoxGeometry(0.35, 0.08, 0.05);
    const tLightL = new THREE.Mesh(tLightGeo, tailOff);
    tLightL.name = "taillight_l";
    tLightL.position.set(-0.62, 0.52, -2.25);
    const tLightR = new THREE.Mesh(tLightGeo, tailOff);
    tLightR.name = "taillight_r";
    tLightR.position.set(0.62, 0.52, -2.25);
    carGroup.add(tLightL, tLightR);

    // Exhaust tailpipes
    const pipeGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8);
    const pipeOuterL = new THREE.Mesh(pipeGeo, chrome);
    pipeOuterL.position.set(-0.55, 0.15, -2.24);
    pipeOuterL.rotation.x = Math.PI / 2;
    const pipeOuterR = new THREE.Mesh(pipeGeo, chrome);
    pipeOuterR.position.set(0.55, 0.15, -2.24);
    pipeOuterR.rotation.x = Math.PI / 2;
    carGroup.add(pipeOuterL, pipeOuterR);

    // 8. LUXURY SPORTS INTERIOR COCKPIT
    const dashGroup = new THREE.Group();
    dashGroup.name = "interior_dash";
    dashGroup.position.set(0, 0.5, 0.4); // Sits inside cabin

    // Dashboard slab
    const dashGeo = new THREE.BoxGeometry(1.68, 0.28, 0.45);
    const dashSlab = new THREE.Mesh(dashGeo, blackPlast);
    dashSlab.position.set(0, 0.18, 0);
    dashGroup.add(dashSlab);

    // Infotainment digital screen
    const screenGeo = new THREE.BoxGeometry(0.34, 0.14, 0.02);
    const navigationScreen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ color: 0x072b40 }));
    navigationScreen.position.set(0, 0.35, -0.15);
    dashGroup.add(navigationScreen);

    // Interactive Steering wheel! Spins!
    const steerWheelGroup = new THREE.Group();
    steerWheelGroup.name = "steering_wheel";
    steerWheelGroup.position.set(-0.42, 0.28, -0.22); // Shifted to standard Left Hand Drive (LHD)
    steerWheelGroup.rotation.x = -0.4; // angled sporty

    // Steering ring
    const ringGeo = new THREE.TorusGeometry(0.15, 0.02, 8, 24);
    const steerRing = new THREE.Mesh(ringGeo, blackPlast);
    const spokeGeo = new THREE.BoxGeometry(0.04, 0.28, 0.03);
    const spoke = new THREE.Mesh(spokeGeo, chrome);
    const centerGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8);
    const steeringCenter = new THREE.Mesh(centerGeo, blackPlast);
    steeringCenter.rotation.x = Math.PI / 2;

    steerWheelGroup.add(steerRing, spoke, steeringCenter);
    dashGroup.add(steerWheelGroup);

    // Front custom leather seats
    const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.65, 0.56), blackPlast);
    seatL.position.set(-0.42, 0.2, -0.45);
    const seatR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.65, 0.56), blackPlast);
    seatR.position.set(0.42, 0.2, -0.45);
    dashGroup.add(seatL, seatR);

    carGroup.add(dashGroup);

    // 9. COLLISION BOX SENSOR (invisible helper representation for hit testing)
    const boundsGeo = new THREE.BoxGeometry(1.9, 1.4, 4.6);
    const boundsMat = new THREE.MeshBasicMaterial({ visible: false });
    const colBounds = new THREE.Mesh(boundsGeo, boundsMat);
    colBounds.name = "collision_boundary";
    colBounds.position.set(0, 0.7, 0);
    carGroup.add(colBounds);

    return carGroup;
  }

  /**
   * Generates rotatable alloy wheel assembly for sport driving.
   */
  public createWheel(isFront: boolean): THREE.Group {
    const wheelGroup = new THREE.Group();
    wheelGroup.name = isFront ? "front_wheel" : "rear_wheel";

    const rubberMat = this.getMaterial("tire_rubber");
    const chromeMat = this.getMaterial("chrome");
    const brakeMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.3 }); // Glowing M brakes

    // Tire tread cylinder
    const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 18);
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    // Chrome spoke rim insert
    const centerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.29, 16), chromeMat);
    centerRim.rotation.z = Math.PI / 2;
    wheelGroup.add(centerRim);

    // Brake disc inside
    const discGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.05, 12);
    const discMesh = new THREE.Mesh(discGeo, new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.9, roughness: 0.2 }));
    discMesh.position.x = -0.11; // slide inside center
    discMesh.rotation.z = Math.PI / 2;
    wheelGroup.add(discMesh);

    // Bright calipers (Red brake calipers!)
    const caliperGeo = new THREE.BoxGeometry(0.06, 0.12, 0.08);
    const caliperMesh = new THREE.Mesh(caliperGeo, brakeMat);
    caliperMesh.position.set(-0.1, 0.16, 0.0);
    wheelGroup.add(caliperMesh);

    return wheelGroup;
  }

  /**
   * Generates realistic traffic vehicles with varied meshes and lights.
   */
  public createTrafficVehicle(type: string, colorHex: string): THREE.Group {
    const obstacleGroup = new THREE.Group();
    obstacleGroup.name = `traffic_${type}_${colorHex}`;

    const chassisColor = new THREE.Color(colorHex);
    const paint = new THREE.MeshStandardMaterial({
      color: chassisColor,
      roughness: 0.2,
      metalness: 0.7,
    });
    const glass = this.getMaterial("glass");
    const blackPlast = this.getMaterial("interior_leather");
    const chrome = this.getMaterial("chrome");
    const wheelRubber = this.getMaterial("tire_rubber");

    let boundW = 1.8, boundH = 1.4, boundL = 4.5;

    if (type === "truck") {
      boundW = 2.4; boundH = 3.6; boundL = 9.0;

      // 1. Cab and engine box
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 2.5), paint);
      cab.position.set(0, 1.6, 2.8);
      cab.castShadow = true;
      obstacleGroup.add(cab);

      // Cab windshield
      const cabWind = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 0.1), glass);
      cabWind.position.set(0, 1.9, 4.06);
      obstacleGroup.add(cabWind);

      // Chrome vertical exhaust stack
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), chrome);
      stack.position.set(-1.0, 2.2, 1.4);
      obstacleGroup.add(stack);

      // 2. Large rear cargo container bed
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 5.8), new THREE.MeshStandardMaterial({ color: 0xddeeee, roughness: 0.4 }));
      cargo.position.set(0, 1.9, -1.35);
      cargo.castShadow = true;
      cargo.receiveShadow = true;
      obstacleGroup.add(cargo);

      // Heavy wheels (Double back wheels)
      const wheelPositions = [
        [-1.0, 0.4, 2.8], [1.0, 0.4, 2.8], // Front wheel steering positions
        [-1.0, 0.4, -0.6], [1.0, 0.4, -0.6], // Back dual axes
        [-1.0, 0.4, -2.6], [1.0, 0.4, -2.6],
      ];

      wheelPositions.forEach((pos) => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 12), wheelRubber);
        wMesh.position.set(pos[0], pos[1], pos[2]);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.castShadow = true;
        obstacleGroup.add(wMesh);
      });

    } else if (type === "bus") {
      boundW = 2.4; boundH = 3.0; boundL = 10.5;

      // Long bus frame design
      const busBody = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.4, 10.2), paint);
      busBody.position.set(0, 1.45, 0);
      busBody.castShadow = true;
      busBody.receiveShadow = true;
      obstacleGroup.add(busBody);

      // Rows of glass windows
      for (let zOffset = -4.0; zOffset <= 4.0; zOffset += 1.8) {
        const winL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 1.1), glass);
        winL.position.set(-1.2, 1.8, zOffset);
        const winR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 1.1), glass);
        winR.position.set(1.2, 1.8, zOffset);
        obstacleGroup.add(winL, winR);
      }

      // Bus heavy wheels
      const wheelPositions = [
        [-1.05, 0.4, 3.8], [1.05, 0.4, 3.8],
        [-1.05, 0.4, -3.8], [1.05, 0.4, -3.8],
      ];
      wheelPositions.forEach((pos) => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), wheelRubber);
        wMesh.position.set(pos[0], pos[1], pos[2]);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.castShadow = true;
        obstacleGroup.add(wMesh);
      });

    } else if (type === "motorcycle") {
      boundW = 0.8; boundH = 1.1; boundL = 2.1;

      // Chrome wheels
      const fWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10), wheelRubber);
      fWheel.position.set(0, 0.32, 0.95);
      fWheel.rotation.z = Math.PI / 2;
      fWheel.castShadow = true;

      const rWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 10), wheelRubber);
      rWheel.position.set(0, 0.32, -0.95);
      rWheel.rotation.z = Math.PI / 2;
      rWheel.castShadow = true;
      obstacleGroup.add(fWheel, rWheel);

      // Frame and Gas tank
      const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 1.25), chrome);
      mainFrame.position.set(0, 0.55, 0.0);
      const gasTank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.62), paint);
      gasTank.position.set(0, 0.8, 0.2);
      gasTank.castShadow = true;

      // Rider helmet styling
      const riderHelm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffdd00 }));
      riderHelm.position.set(0, 0.98, -0.15);
      obstacleGroup.add(mainFrame, gasTank, riderHelm);

    } else if (type === "emergency") {
      boundW = 1.9; boundH = 1.5; boundL = 4.6;

      // Classic Sedan frame
      const emergencyBody = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.5, 4.5), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8, roughness: 0.1 }));
      emergencyBody.position.set(0, 0.4, 0);
      emergencyBody.castShadow = true;
      obstacleGroup.add(emergencyBody);

      // Police white side panel wraps
      const policeWrapL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.45, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      policeWrapL.position.set(-0.92, 0.4, 0);
      const policeWrapR = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.45, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      policeWrapR.position.set(0.92, 0.4, 0);
      obstacleGroup.add(policeWrapL, policeWrapR);

      // Cabin
      const cabGeo = new THREE.BoxGeometry(1.3, 0.55, 1.8);
      const cabin = new THREE.Mesh(cabGeo, glass);
      cabin.position.set(0, 0.92, -0.2);
      cabin.castShadow = true;
      obstacleGroup.add(cabin);

      // Siren lightbars (Red & Blue!)
      const lightbarBase = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.12), chrome);
      lightbarBase.position.set(0, 1.25, -0.1);

      const sLightL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.1), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
      sLightL.name = "siren_red";
      sLightL.position.set(-0.2, 1.32, -0.1);
      const sLightR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.1), new THREE.MeshBasicMaterial({ color: 0x0000ff }));
      sLightR.name = "siren_blue";
      sLightR.position.set(0.2, 1.32, -0.1);

      obstacleGroup.add(lightbarBase, sLightL, sLightR);

      // Wheels
      const whPositions = [
        [-0.8, 0.32, 1.4], [0.8, 0.32, 1.4],
        [-0.8, 0.32, -1.4], [0.8, 0.32, -1.4]
      ];
      whPositions.forEach((pos) => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), wheelRubber);
        wMesh.position.set(pos[0], pos[1], pos[2]);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.castShadow = true;
        obstacleGroup.add(wMesh);
      });

    } else {
      // standard SEDAN / SUV
      const isSuv = type === "suv";
      boundW = 1.82; boundH = isSuv ? 1.62 : 1.38; boundL = 4.45;

      const bodyGeo = new THREE.BoxGeometry(1.8, isSuv ? 0.72 : 0.45, 4.4);
      const body = new THREE.Mesh(bodyGeo, paint);
      body.position.set(0, isSuv ? 0.58 : 0.42, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      obstacleGroup.add(body);

      // Cabin top
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.36, isSuv ? 0.62 : 0.52, 1.9), glass);
      cab.position.set(0, isSuv ? 1.25 : 0.95, -0.1);
      cab.castShadow = true;
      obstacleGroup.add(cab);

      // front grill
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.06), chrome);
      gMesh.position.set(0, isSuv ? 0.48 : 0.32, 2.21);
      obstacleGroup.add(gMesh);

      // Passenger Sedan Wheels
      const whs = [
        [-0.84, 0.32, 1.35], [0.84, 0.32, 1.35],
        [-0.84, 0.32, -1.35], [0.84, 0.32, -1.35]
      ];
      whs.forEach((pos) => {
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), wheelRubber);
        wMesh.position.set(pos[0], pos[1], pos[2]);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.castShadow = true;
        obstacleGroup.add(wMesh);
      });
    }

    // Static front taillights for night visible
    const tLGeom = new THREE.BoxGeometry(0.24, 0.08, 0.04);
    const headOffMat = this.getMaterial("lights_head_off");
    const tailOffMat = this.getMaterial("lights_tail_off");

    const obstHeadL = new THREE.Mesh(tLGeom, headOffMat);
    obstHeadL.name = "headlight_l";
    obstHeadL.position.set(-0.62, boundH * 0.32, boundL / 2 - 0.05);

    const obstHeadR = new THREE.Mesh(tLGeom, headOffMat);
    obstHeadR.name = "headlight_r";
    obstHeadR.position.set(0.62, boundH * 0.32, boundL / 2 - 0.05);

    const obstTailL = new THREE.Mesh(tLGeom, tailOffMat);
    obstTailL.name = "taillight_l";
    obstTailL.position.set(-0.62, boundH * 0.38, -boundL / 2 + 0.05);

    const obstTailR = new THREE.Mesh(tLGeom, tailOffMat);
    obstTailR.name = "taillight_r";
    obstTailR.position.set(0.62, boundH * 0.38, -boundL / 2 + 0.05);

    obstacleGroup.add(obstHeadL, obstHeadR, obstTailL, obstTailR);

    // Attach invisible bounding mesh container
    const hBoxGeo = new THREE.BoxGeometry(boundW + 0.1, boundH + 0.1, boundL + 0.2);
    const hBoxMesh = new THREE.Mesh(hBoxGeo, new THREE.MeshBasicMaterial({ visible: false }));
    hBoxMesh.name = "collision_boundary";
    hBoxMesh.position.set(0, boundH / 2, 0);
    obstacleGroup.add(hBoxMesh);

    return obstacleGroup;
  }

  /**
   * Generates realistic highway overpass concrete bridge.
   */
  public createHighwayOverpass(): THREE.Group {
    const group = new THREE.Group();
    const concrete = this.getMaterial("tunnel_concrete");

    // Horizontal concrete span
    const span = new THREE.Mesh(new THREE.BoxGeometry(32.0, 1.4, 5.0), concrete);
    span.position.set(0, 6.4, 0);
    span.castShadow = true;
    span.receiveShadow = true;

    // Left pillar base
    const pillL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.0, 4.0), concrete);
    pillL.position.set(-11.5, 3.5, 0);
    pillL.receiveShadow = true;
    pillL.castShadow = true;

    // Right pillar base
    const pillR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.0, 4.0), concrete);
    pillR.position.set(11.5, 3.5, 0);
    pillR.receiveShadow = true;
    pillR.castShadow = true;

    group.add(span, pillL, pillR);
    return group;
  }

  /**
   * Generates highly detailed green highway gantry signs.
   */
  public createOverheadGantry(): THREE.Group {
    const group = new THREE.Group();
    const steel = this.getMaterial("chrome");
    const darkL = this.getMaterial("interior_leather");

    // Frame pillars
    const pillL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.4, 8), steel);
    pillL.position.set(-8.8, 3.2, 0);
    pillL.castShadow = true;

    const pillR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6.4, 8), steel);
    pillR.position.set(8.8, 3.2, 0);
    pillR.castShadow = true;

    // Cross beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.22, 0.22), steel);
    beam.position.set(0, 6.0, 0);
    beam.castShadow = true;

    // Neon Green directional board
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.8, 0.08), new THREE.MeshStandardMaterial({ color: 0x054a29, roughness: 0.1 }));
    signBoard.position.set(-2.0, 5.2, 0.12);
    signBoard.castShadow = true;

    const neonBorder = new THREE.Mesh(new THREE.BoxGeometry(6.62, 1.92, 0.02), this.getMaterial("neon_sign"));
    neonBorder.position.set(-2.0, 5.2, 0.08);

    // Tiny arrows and writing simulation
    const writeLine1 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    writeLine1.position.set(-2.2, 5.5, 0.18);
    const writeLine2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    writeLine2.position.set(-2.2, 5.25, 0.18);
    const arrowSim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    arrowSim.position.set(0.6, 5.25, 0.18);
    arrowSim.rotation.z = Math.PI / 4;

    group.add(pillL, pillR, beam, signBoard, neonBorder, writeLine1, writeLine2, arrowSim);
    return group;
  }

  /**
   * Generates modular high-performance continuous tunnel segments with fan and lighting mounts.
   */
  public createTunnelSection(): THREE.Group {
    const group = new THREE.Group();
    const concrete = this.getMaterial("tunnel_concrete");
    const darkMat = this.getMaterial("interior_leather");

    // Wall arching geometries (assembled with flat boxes for fast physics and light baking)
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 25.0), concrete);
    wallLeft.position.set(-9.5, 3.1, 0);
    wallLeft.receiveShadow = true;

    const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 25.0), concrete);
    wallRight.position.set(9.5, 3.1, 0);
    wallRight.receiveShadow = true;

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.6, 25.0), concrete);
    ceiling.position.set(0, 6.2, 0);
    ceiling.receiveShadow = true;

    // Arch brackets (Beveling effect)
    const bevelL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 25.0), concrete);
    bevelL.position.set(-8.4, 5.8, 0);
    bevelL.rotation.z = Math.PI / 6;
    bevelL.receiveShadow = true;

    const bevelR = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 25.0), concrete);
    bevelR.position.set(8.4, 5.8, 0);
    bevelR.rotation.z = -Math.PI / 6;
    bevelR.receiveShadow = true;

    group.add(wallLeft, wallRight, ceiling, bevelL, bevelR);

    // Glowing yellow overhead sodium tube bulbs inside tunnel
    const fixtureGeo = new THREE.BoxGeometry(0.4, 0.12, 12.0);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffaa00,
      emissive: 0xff8800,
      emissiveIntensity: 3.5,
    });
    const lampCenter = new THREE.Mesh(fixtureGeo, bulbMat);
    lampCenter.position.set(0, 5.8, 0);
    group.add(lampCenter);

    // Dynamic industrial air exhaust blowers hanging inside tunnel
    const blowerGroup = new THREE.Group();
    blowerGroup.position.set(0, 5.1, 2.0);

    const blowerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.45, 10), darkMat);
    blowerBody.rotation.x = Math.PI / 2;
    blowerBody.castShadow = true;

    const suspensionStruts = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.8), darkMat);
    suspensionStruts.position.set(0, 0.7, 0);

    blowerGroup.add(blowerBody, suspensionStruts);
    group.add(blowerGroup);

    return group;
  }

  /**
   * Generates a high fidelity evergreen pine tree.
   */
  public createPineTree(): THREE.Group {
    const group = new THREE.Group();
    const bark = this.getMaterial("bark");
    const foliage = this.getMaterial("foliage");

    // Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 2.8, 8), bark);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    // Staggered conifer clusters
    const foliageHeights = [ 1.25, 2.35, 3.25, 3.95 ];
    const foliageSizes = [ 1.45, 1.15, 0.85, 0.55 ];

    for (let i = 0; i < foliageHeights.length; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(foliageSizes[i], 1.25, 8), foliage);
      cone.position.y = 1.4 + foliageHeights[i];
      cone.castShadow = true;
      cone.receiveShadow = true;
      group.add(cone);
    }

    return group;
  }

  /**
   * Generates glowing blocks simulating a city skyline.
   */
  public createDistantCity(): THREE.Group {
    const cityGroup = new THREE.Group();
    cityGroup.name = "distant_city_backdrop";

    // Build standard skyscraper prisms on grid layout
    const count = 35;
    for (let i = 0; i < count; i++) {
      const w = 15 + Math.random() * 25;
      const h = 80 + Math.random() * 180;
      const d = 15 + Math.random() * 25;

      // Dark blue/purple monolith color
      const color = new THREE.Color().setHSL(0.6 + Math.random() * 0.1, 0.5, 0.08 + Math.random() * 0.08);
      const buildingMat = new THREE.MeshBasicMaterial({ color });

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
      mesh.position.set(
        (Math.random() - 0.5) * 850,
        h / 2 - 30, // let them sit deep on horizon
        (Math.random() - 0.5) * 650
      );
      cityGroup.add(mesh);

      // Add a couple of glowing high-rise beacons on roof (Simulating aircraft warning lights)
      if (Math.random() > 0.4) {
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(2.0, 4, 4),
          new THREE.MeshBasicMaterial({ color: 0xff0000 })
        );
        beacon.position.set(mesh.position.x, mesh.position.y + h / 2, mesh.position.z);
        cityGroup.add(beacon);
      }
    }

    return cityGroup;
  }
}

export const renderer3DGenerator = new Procedural3DGenerator();
