import { LngLat } from "maplibre-gl";
import type maplibregl from "maplibre-gl";
import { destination } from "@turf/turf";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { SC3DModelLayer, SourceOrientation } from "./SC3DModelLayer";

export type RoutePoint = [number, number];
export type CameraViewMode = "fpv" | "tpv" | "cinematic" | "free";

export interface MotionSample {
  index: number;
  from: RoutePoint;
  to: RoutePoint;
  position: RoutePoint;
}

/**
 * 某一时刻的模型姿态。
 * `heading/pitch/roll` 单位为角度（degree）。
 */
export interface MotionPose {
  lngLat: RoutePoint;
  altitude: number;
  heading: number;
  pitch?: number;
  roll?: number;
}

/**
 * 由业务层提供的姿态计算函数。
 * 底层控制器只负责时间驱动、图层渲染、相机跟随，不负责业务运动规则本身。
 */
export type MotionPoseResolver = (
  progress: number,
  ctx: {
    sample: MotionSample;
    previousPose: MotionPose | null;
    deltaSeconds: number;
    headingAdjust: number;
  }
) => MotionPose;

export interface MotionRouteStyle {
  fullColor?: string;
  fullWidth?: number;
  doneColor?: string;
  doneWidth?: number;
  fullOpacity?: number;
  doneOpacity?: number;
  minAltitudeColor?: string;
  maxAltitudeColor?: string;
}

export interface MotionCameraOptions {
  enabled?: boolean;
  centerSmoothing?: number;
  bearingSmoothing?: number;
  pitchSmoothing?: number;
  targetPitch?: number;
  bearingOffset?: number;
}

export interface MotionFlightProfile {
  takeoffEnd?: number;
  cruiseEnd?: number;
  groundAlt?: number;
  cruiseAlt?: number;
  cruiseWave?: number;
  maxRoll?: number;
  pitchTakeoff?: number;
  pitchLanding?: number;
  headingWindowBack?: number;
  headingWindowForward?: number;
  rollWindowBack?: number;
  rollWindowForward?: number;
  headingSmoothing?: number;
  rollSmoothing?: number;
  rollFactor?: number;
}

/**
 * 控制器构造参数
 *
 * - `map`: maplibre 实例
 * - `id`: 图层/数据源 ID 前缀，保证多实例不冲突
 * - `modelUrl`: glb/gltf 模型地址
 * - `route`: 运动路径（经纬度数组，至少 2 个点）
 * - `poseResolver`: 可选，业务层姿态计算函数；不传则使用内置飞行策略
 * - `sourceOrientation`: 模型坐标系方向，默认 `Y_UP`
 * - `modelScale`: 模型缩放，默认 `1`
 * - `speed`: 进度速度（每秒推进进度，0~1），默认 `0.02`
 * - `progress`: 初始进度，默认 `0`
 * - `headingAdjust`: 航向校准角，默认 `0`
 * - `camera`: 跟随相机配置
 * - `routeStyle`: 航迹样式配置
 */
export interface ModelMotionControllerOptions {
  map: maplibregl.Map;
  id: string;
  modelUrl: string;
  route: RoutePoint[];
  poseResolver?: MotionPoseResolver;
  sourceOrientation?: SourceOrientation;
  modelScale?: number;
  speed?: number;
  progress?: number;
  headingAdjust?: number;
  camera?: MotionCameraOptions;
  routeStyle?: MotionRouteStyle;
  flightProfile?: MotionFlightProfile;
  routeAltitudeResolver?: (progress: number) => number;
}

/**
 * 面向上层 UI/业务的控制状态快照。
 */
export interface ModelMotionState {
  playing: boolean;
  trackCamera: boolean;
  speed: number;
  progress: number;
  headingAdjust: number;
  viewMode: CameraViewMode;
  globalTime: number;
  simTime: number;
  pose: MotionPose | null;
}

interface RuntimeState {
  paused: boolean;
  playbackRate: number;
  globalTime: number;
  simTime: number;
  loop: boolean;
  durationSec: number;
}

type RuntimeCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "setSpeed"; rate: number }
  | { type: "seek"; simTime: number }
  | { type: "seekProgress"; progress: number };

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wrapAngle = (deg: number) => ((deg % 360) + 360) % 360;
const shortestAngleDelta = (from: number, to: number) => {
  let delta = wrapAngle(to) - wrapAngle(from);
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta;
};
const lerpAngle = (from: number, to: number, alpha: number) => {
  return wrapAngle(from + shortestAngleDelta(from, to) * alpha);
};

export class SCModelMotionController {
  private readonly map: maplibregl.Map;
  private readonly modelUrl: string;
  private route: RoutePoint[];
  private readonly poseResolver?: MotionPoseResolver;
  private readonly sourceOrientation: SourceOrientation;
  private readonly modelScale: number;

  private readonly ids: Record<string, string>;
  private readonly listeners = new Set<(state: ModelMotionState) => void>();

  private readonly routeStyle: Required<MotionRouteStyle>;
  private readonly cameraOptions: Required<MotionCameraOptions>;
  private readonly flightProfile: Required<MotionFlightProfile>;
  private readonly routeAltitudeResolver: (progress: number) => number;
  private readonly commandQueue: RuntimeCommand[] = [];

  private layer: SC3DModelLayer | null = null;
  private layerReady = false;
  private frameId = 0;
  private lastFrameTime = 0;
  private simCarry = 0;
  private lastDoneIndex = -1;

  private followCenter: RoutePoint | null = null;
  private followBearing = 0;
  private followPitch = 60;
  private followZoom = 10.8;
  private smoothedHeading: number | null = null;
  private smoothedRoll = 0;

  private state: ModelMotionState = {
    playing: false,
    trackCamera: true,
    speed: 1,
    progress: 0,
    headingAdjust: 0,
    viewMode: "tpv",
    globalTime: 0,
    simTime: 0,
    pose: null
  };

  private runtime: RuntimeState = {
    paused: true,
    playbackRate: 1,
    globalTime: 0,
    simTime: 0,
    loop: true,
    durationSec: 35
  };

  constructor(options: ModelMotionControllerOptions) {
    if (!options.route || options.route.length < 2) {
      throw new Error("SCModelMotionController: `route` 至少需要 2 个点");
    }

    this.map = options.map;
    this.modelUrl = options.modelUrl;
    this.route = options.route;
    this.poseResolver = options.poseResolver;
    this.sourceOrientation =
      options.sourceOrientation ?? SourceOrientation.Y_UP;
    this.modelScale = options.modelScale ?? 1;

    this.runtime.playbackRate = options.speed ?? 1;
    this.state.speed = this.runtime.playbackRate;
    this.state.progress = clamp01(options.progress ?? 0);
    this.runtime.simTime = this.state.progress * this.runtime.durationSec;
    this.state.simTime = this.runtime.simTime;
    this.state.headingAdjust = options.headingAdjust ?? 0;
    this.runtime.durationSec = this.getRouteDuration(this.route);

    this.routeStyle = {
      fullColor: options.routeStyle?.fullColor ?? "#94a3b8",
      fullWidth: options.routeStyle?.fullWidth ?? 4,
      doneColor: options.routeStyle?.doneColor ?? "#22d3ee",
      doneWidth: options.routeStyle?.doneWidth ?? 5.5,
      fullOpacity: options.routeStyle?.fullOpacity ?? 0.62,
      doneOpacity: options.routeStyle?.doneOpacity ?? 0.95,
      minAltitudeColor: options.routeStyle?.minAltitudeColor ?? "#22d3ee",
      maxAltitudeColor: options.routeStyle?.maxAltitudeColor ?? "#a78bfa"
    };
    this.flightProfile = {
      takeoffEnd: options.flightProfile?.takeoffEnd ?? 0.24,
      cruiseEnd: options.flightProfile?.cruiseEnd ?? 0.76,
      groundAlt: options.flightProfile?.groundAlt ?? 80,
      cruiseAlt: options.flightProfile?.cruiseAlt ?? 4600,
      cruiseWave: options.flightProfile?.cruiseWave ?? 260,
      maxRoll: options.flightProfile?.maxRoll ?? 22,
      pitchTakeoff: options.flightProfile?.pitchTakeoff ?? -6,
      pitchLanding: options.flightProfile?.pitchLanding ?? 7,
      headingWindowBack: options.flightProfile?.headingWindowBack ?? 2,
      headingWindowForward: options.flightProfile?.headingWindowForward ?? 6,
      rollWindowBack: options.flightProfile?.rollWindowBack ?? 10,
      rollWindowForward: options.flightProfile?.rollWindowForward ?? 10,
      headingSmoothing: options.flightProfile?.headingSmoothing ?? 0.18,
      rollSmoothing: options.flightProfile?.rollSmoothing ?? 0.12,
      rollFactor: options.flightProfile?.rollFactor ?? 1.1
    };
    this.routeAltitudeResolver =
      options.routeAltitudeResolver ?? this.defaultAltitudeByProgress;

    this.cameraOptions = {
      enabled: options.camera?.enabled ?? true,
      centerSmoothing: options.camera?.centerSmoothing ?? 0.14,
      bearingSmoothing: options.camera?.bearingSmoothing ?? 0.12,
      pitchSmoothing: options.camera?.pitchSmoothing ?? 0.1,
      targetPitch: options.camera?.targetPitch ?? 62,
      bearingOffset: options.camera?.bearingOffset ?? -25
    };

    this.ids = {
      layer: `${options.id}-model-layer`,
      fullRouteLayer: `${options.id}-route-full-layer`,
      doneRouteLayer: `${options.id}-route-done-layer`,
      fullRouteSource: `${options.id}-route-full-source`,
      doneRouteSource: `${options.id}-route-done-source`,
      model: `${options.id}-model`
    };
  }

  public subscribe(listener: (state: ModelMotionState) => void) {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  public getState(): ModelMotionState {
    return {
      ...this.state,
      pose: this.state.pose ? { ...this.state.pose } : null
    };
  }

  public async start() {
    this.clearMapBindings();
    this.ensureRouteLayers();
    this.resetFollowCameraState();
    await this.createModelLayer();
    this.updateFrame(0);
    this.startRuntimeLoop();
    this.play();
  }

  public play() {
    this.enqueue({ type: "play" });
  }

  public pause() {
    this.enqueue({ type: "pause" });
  }

  public reset() {
    this.state.progress = 0;
    this.lastDoneIndex = -1;
    this.smoothedHeading = null;
    this.smoothedRoll = 0;
    this.updateFrame(0);
  }

  public setSpeed(value: number) {
    this.enqueue({ type: "setSpeed", rate: value });
  }

  public setProgress(value: number) {
    this.enqueue({ type: "seekProgress", progress: value });
  }

  public seek(simTime: number) {
    this.enqueue({ type: "seek", simTime });
  }

  public seekProgress(progress: number) {
    this.enqueue({ type: "seekProgress", progress });
  }

  public setTrackCamera(enabled: boolean) {
    this.state.trackCamera = enabled;
    if (!enabled) {
      this.followCenter = null;
    }
    this.emit();
  }

  public setHeadingAdjust(value: number) {
    this.state.headingAdjust = value;
    this.updateFrame(0);
  }

  public switchView(mode: CameraViewMode) {
    this.state.viewMode = mode;
    this.resetFollowCameraState();
    this.emit();
  }

  public replaceRoute(points: RoutePoint[]) {
    if (!points || points.length < 2) {
      throw new Error(
        "SCModelMotionController: `replaceRoute` 至少需要 2 个点"
      );
    }
    this.route = [...points];
    this.runtime.durationSec = this.getRouteDuration(this.route);
    this.state.progress = clamp01(this.state.progress);
    this.runtime.simTime = this.normalizeSimTime(
      this.state.progress * this.runtime.durationSec
    );
    this.state.simTime = this.runtime.simTime;
    this.smoothedHeading = null;
    this.smoothedRoll = 0;
    this.refreshRouteData();
    this.lastDoneIndex = -1;
    this.updateFrame(0);
  }

  public insertWaypoints(index: number, points: RoutePoint[]) {
    if (!points?.length) return;

    const safeIndex = Math.max(0, Math.min(index, this.route.length));
    this.route.splice(safeIndex, 0, ...points);

    if (this.route.length < 2) {
      throw new Error(
        "SCModelMotionController: 轨迹点数量不足，无法插入后构成有效轨迹"
      );
    }

    this.runtime.durationSec = this.getRouteDuration(this.route);
    this.runtime.simTime = this.normalizeSimTime(
      this.state.progress * this.runtime.durationSec
    );
    this.state.simTime = this.runtime.simTime;
    this.refreshRouteData();
    this.lastDoneIndex = -1;
    this.smoothedHeading = null;
    this.smoothedRoll = 0;
    this.updateFrame(0);
  }

  public destroy() {
    this.runtime.paused = true;
    this.clearMapBindings();
    this.listeners.clear();
  }

  private emit() {
    for (const listener of this.listeners) listener(this.getState());
  }

  private sample(progress: number): MotionSample {
    const p = clamp01(progress);
    const lastIndex = this.route.length - 1;
    const idx = p * lastIndex;
    const currentIndex = Math.floor(idx);
    const nextIndex = Math.min(currentIndex + 1, lastIndex);
    const ratio = idx - currentIndex;
    const a = this.route[currentIndex];
    const b = this.route[nextIndex];

    return {
      index: currentIndex,
      from: a,
      to: b,
      position: [lerp(a[0], b[0], ratio), lerp(a[1], b[1], ratio)]
    };
  }

  private ensureRouteLayers() {
    const fullFeatures = this.buildRouteSegments(this.route.length - 1);
    const doneFeatures = this.buildRouteSegments(1);

    if (!this.map.getSource(this.ids.fullRouteSource)) {
      this.map.addSource(this.ids.fullRouteSource, {
        type: "geojson",
        data: fullFeatures as any
      });
    }

    if (!this.map.getSource(this.ids.doneRouteSource)) {
      this.map.addSource(this.ids.doneRouteSource, {
        type: "geojson",
        data: doneFeatures as any
      });
    }

    if (!this.map.getLayer(this.ids.fullRouteLayer)) {
      this.map.addLayer({
        id: this.ids.fullRouteLayer,
        type: "line",
        source: this.ids.fullRouteSource,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": this.routeStyle.fullColor,
          "line-width": this.routeStyle.fullWidth,
          "line-opacity": this.routeStyle.fullOpacity
        }
      } as any);
    }

    if (!this.map.getLayer(this.ids.doneRouteLayer)) {
      this.map.addLayer({
        id: this.ids.doneRouteLayer,
        type: "line",
        source: this.ids.doneRouteSource,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "altitude"], 0],
            0,
            this.routeStyle.minAltitudeColor,
            5000,
            this.routeStyle.maxAltitudeColor
          ] as any,
          "line-width": this.routeStyle.doneWidth,
          "line-opacity": this.routeStyle.doneOpacity
        }
      } as any);
    }

    this.updateDoneRoute(true);
  }

  private updateDoneRoute(force = false) {
    const doneSource = this.map.getSource(
      this.ids.doneRouteSource
    ) as maplibregl.GeoJSONSource;
    if (!doneSource) return;

    const currentIndex = Math.floor(
      this.state.progress * (this.route.length - 1)
    );
    if (!force && currentIndex === this.lastDoneIndex) return;

    this.lastDoneIndex = currentIndex;
    doneSource.setData(
      this.buildRouteSegments(Math.max(currentIndex, 1)) as any
    );
  }

  private refreshRouteData() {
    const fullSource = this.map.getSource(
      this.ids.fullRouteSource
    ) as maplibregl.GeoJSONSource;
    const doneSource = this.map.getSource(
      this.ids.doneRouteSource
    ) as maplibregl.GeoJSONSource;

    if (fullSource) {
      fullSource.setData(this.buildRouteSegments(this.route.length - 1) as any);
    }
    if (doneSource) {
      doneSource.setData(this.buildRouteSegments(1) as any);
    }
  }

  private buildRouteSegments(endSegmentIndex: number) {
    const safeEnd = Math.max(
      1,
      Math.min(endSegmentIndex, this.route.length - 1)
    );
    const features = [];

    for (let i = 0; i < safeEnd; i++) {
      const a = this.route[i];
      const b = this.route[i + 1];
      const progress = (i + 0.5) / (this.route.length - 1);
      const altitude = this.routeAltitudeResolver(progress);

      features.push({
        type: "Feature",
        properties: {
          altitude
        },
        geometry: {
          type: "LineString",
          coordinates: [a, b]
        }
      });
    }

    return {
      type: "FeatureCollection",
      features
    };
  }

  private async createModelLayer() {
    const layer = new SC3DModelLayer(this.ids.layer, this.route[0], () => {});
    this.map.addLayer(layer as any);
    this.layer = layer;
    await layer.ready;

    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(this.modelUrl);

    layer.addModel3D(
      gltf.scene,
      new LngLat(this.route[0][0], this.route[0][1]),
      {
        id: this.ids.model,
        scale: this.modelScale,
        heading: 0,
        pitch: 0,
        roll: 0,
        altitude: 0,
        sourceOrientation: this.sourceOrientation
      }
    );

    this.layerReady = true;
  }

  private updateFrame(deltaSeconds: number) {
    if (!this.layer || !this.layerReady) return;

    const sample = this.sample(this.state.progress);
    const pose = this.resolvePose(this.state.progress, sample, deltaSeconds);

    this.layer.updateModel3D(this.ids.model, {
      lngLat: pose.lngLat,
      altitude: pose.altitude,
      heading: pose.heading,
      pitch: pose.pitch ?? 0,
      roll: pose.roll ?? 0
    });

    this.state.pose = pose;
    this.updateDoneRoute();
    this.updateCamera(pose);
    this.map.triggerRepaint();
    this.emit();
  }

  private updateCamera(pose: MotionPose) {
    if (!this.state.trackCamera || !this.cameraOptions.enabled) return;
    const target = this.getCameraTargetByMode(pose);
    if (!target) return;
    const fpvMode = this.state.viewMode === "fpv";
    const centerSmoothing = fpvMode ? 0.48 : this.cameraOptions.centerSmoothing;
    const bearingSmoothing = fpvMode
      ? 0.55
      : this.cameraOptions.bearingSmoothing;
    const pitchSmoothing = fpvMode ? 0.5 : this.cameraOptions.pitchSmoothing;

    if (!this.followCenter) {
      const center = this.map.getCenter();
      this.followCenter = [center.lng, center.lat];
      this.followBearing = this.map.getBearing();
      this.followPitch = this.map.getPitch();
      this.followZoom = this.map.getZoom();
    }

    this.followBearing = lerpAngle(
      this.followBearing,
      target.bearing,
      bearingSmoothing
    );
    this.followPitch = lerp(this.followPitch, target.pitch, pitchSmoothing);
    this.followZoom = lerp(this.followZoom, target.zoom, centerSmoothing);

    this.followCenter = [
      lerp(this.followCenter[0], target.center[0], centerSmoothing),
      lerp(this.followCenter[1], target.center[1], centerSmoothing)
    ];

    this.map.jumpTo({
      center: this.followCenter,
      bearing: this.followBearing,
      pitch: this.followPitch,
      zoom: this.followZoom
    });
  }

  private resetFollowCameraState() {
    this.followCenter = null;
    this.followBearing = this.map.getBearing();
    this.followPitch = this.map.getPitch();
    this.followZoom = this.map.getZoom();
    this.lastDoneIndex = -1;
  }

  private clearMapBindings() {
    this.stopRuntimeLoop();
    this.layer = null;
    this.layerReady = false;
    this.state.pose = null;
    this.followCenter = null;
    this.smoothedHeading = null;
    this.smoothedRoll = 0;

    if (this.map.getLayer(this.ids.doneRouteLayer)) {
      this.map.removeLayer(this.ids.doneRouteLayer);
    }
    if (this.map.getLayer(this.ids.fullRouteLayer)) {
      this.map.removeLayer(this.ids.fullRouteLayer);
    }
    if (this.map.getLayer(this.ids.layer)) {
      this.map.removeLayer(this.ids.layer);
    }
    if (this.map.getSource(this.ids.doneRouteSource)) {
      this.map.removeSource(this.ids.doneRouteSource);
    }
    if (this.map.getSource(this.ids.fullRouteSource)) {
      this.map.removeSource(this.ids.fullRouteSource);
    }
  }

  private enqueue(command: RuntimeCommand) {
    this.commandQueue.push(command);
  }

  private flushCommands() {
    while (this.commandQueue.length) {
      const command = this.commandQueue.shift();
      if (!command) return;

      switch (command.type) {
        case "play":
          this.runtime.paused = false;
          break;
        case "pause":
          this.runtime.paused = true;
          this.simCarry = 0;
          break;
        case "setSpeed":
          this.runtime.playbackRate = clamp(command.rate, 0.1, 8);
          this.state.speed = this.runtime.playbackRate;
          break;
        case "seek":
          this.runtime.simTime = this.normalizeSimTime(command.simTime);
          this.simCarry = 0;
          break;
        case "seekProgress":
          this.runtime.simTime = this.normalizeSimTime(
            clamp01(command.progress) * this.runtime.durationSec
          );
          this.simCarry = 0;
          break;
        default:
          break;
      }
    }
  }

  private startRuntimeLoop() {
    if (this.frameId) return;
    this.lastFrameTime = 0;
    this.simCarry = 0;
    this.frameId = requestAnimationFrame(this.runtimeTick);
  }

  private stopRuntimeLoop() {
    if (!this.frameId) return;
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.lastFrameTime = 0;
    this.simCarry = 0;
  }

  private runtimeTick = (time: number) => {
    if (!this.layer || !this.layerReady) return;

    if (!this.lastFrameTime) {
      this.lastFrameTime = time;
    }
    const realDelta = Math.min((time - this.lastFrameTime) / 1000, 0.25);
    this.lastFrameTime = time;

    this.runtime.globalTime += realDelta;
    this.flushCommands();

    if (!this.runtime.paused) {
      this.simCarry += realDelta * this.runtime.playbackRate;
      while (this.simCarry >= 1 / 60) {
        this.runtime.simTime = this.normalizeSimTime(
          this.runtime.simTime + 1 / 60
        );
        this.simCarry -= 1 / 60;
      }
    }

    const renderSimTime = this.runtime.paused
      ? this.runtime.simTime
      : this.normalizeSimTime(this.runtime.simTime + this.simCarry);

    this.state.playing = !this.runtime.paused;
    this.state.globalTime = this.runtime.globalTime;
    this.state.simTime = this.runtime.simTime;
    this.state.progress = clamp01(renderSimTime / this.runtime.durationSec);

    this.updateFrame(realDelta);
    this.frameId = requestAnimationFrame(this.runtimeTick);
  };

  private normalizeSimTime(value: number) {
    if (this.runtime.durationSec <= 0) return 0;
    if (this.runtime.loop) {
      const mod = value % this.runtime.durationSec;
      return mod < 0 ? mod + this.runtime.durationSec : mod;
    }
    return clamp(value, 0, this.runtime.durationSec);
  }

  private getRouteDuration(route: RoutePoint[]) {
    return Math.max(12, route.length * 0.036);
  }

  private getCameraTargetByMode(pose: MotionPose) {
    switch (this.state.viewMode) {
      case "fpv": {
        // FPV 基于航迹前向，不使用模型朝向校准角，避免“看向外侧”。
        const forwardHeading = wrapAngle(
          pose.heading - this.state.headingAdjust
        );
        // 按高度拉大前视距离，模拟高空飞行观察范围。
        // const lookAhead = clamp(1.8 + pose.altitude * 0.0015, 2.5, 6);

        // 高度越高，zoom 越小，保持“机身高度感”。
        // const zoom = clamp(
        //   16.9 - Math.log2(1 + Math.max(0, pose.altitude) / 120),
        //   10.8,
        //   16.9
        // );
        const lookAhead = clamp(2.2 + pose.altitude * 0.0005, 2, 5.5);
        const zoom = clamp(
          16.95 - Math.log2(1 + Math.max(0, pose.altitude) / 100),
          10.8,
          16.95
        );

        return {
          center: this.offsetLngLat(pose.lngLat, lookAhead, forwardHeading),
          bearing: forwardHeading,
          pitch: 82,
          zoom
        };
      }
      case "cinematic": {
        const orbit = Math.sin(this.state.simTime * 0.22) * 72;
        return {
          center: this.offsetLngLat(
            pose.lngLat,
            180 + Math.sin(this.state.simTime * 0.53) * 70,
            pose.heading + 95
          ),
          bearing: wrapAngle(pose.heading + orbit - 18),
          pitch: 52 + Math.sin(this.state.simTime * 0.35) * 9,
          zoom: 11.2 + Math.sin(this.state.simTime * 0.18) * 0.45
        };
      }
      case "free":
        return null;
      case "tpv":
      default:
        return {
          center: pose.lngLat,
          bearing: wrapAngle(pose.heading - 20),
          pitch: 64,
          zoom: 10.8
        };
    }
  }

  private offsetLngLat(
    center: RoutePoint,
    distanceMeters: number,
    bearingDeg: number
  ): RoutePoint {
    const p = destination(center, distanceMeters / 1000, bearingDeg, {
      units: "kilometers"
    });
    return p.geometry.coordinates as RoutePoint;
  }

  private resolvePose(
    progress: number,
    sample: MotionSample,
    deltaSeconds: number
  ): MotionPose {
    if (this.poseResolver) {
      return this.poseResolver(progress, {
        sample,
        previousPose: this.state.pose,
        deltaSeconds,
        headingAdjust: this.state.headingAdjust
      });
    }

    const p = this.flightProfile;
    const altitude = this.routeAltitudeResolver(progress);

    const headingStart = this.getRoutePoint(sample.index - p.headingWindowBack);
    const headingEnd = this.getRoutePoint(
      sample.index + p.headingWindowForward
    );
    const rawHeading = wrapAngle(
      (Math.atan2(
        headingEnd[0] - headingStart[0],
        headingEnd[1] - headingStart[1]
      ) *
        180) /
        Math.PI
    );
    this.smoothedHeading =
      this.smoothedHeading == null
        ? rawHeading
        : lerpAngle(this.smoothedHeading, rawHeading, p.headingSmoothing);

    const trackHeading = this.smoothedHeading;
    const heading = wrapAngle(trackHeading + this.state.headingAdjust);

    const rollStart = this.getRoutePoint(sample.index - p.rollWindowBack);
    const rollEnd = this.getRoutePoint(sample.index + p.rollWindowForward);
    const coarseTrackHeading = wrapAngle(
      (Math.atan2(rollEnd[0] - rollStart[0], rollEnd[1] - rollStart[1]) * 180) /
        Math.PI
    );
    const turn = shortestAngleDelta(trackHeading, coarseTrackHeading);
    const rolloutGain = progress < p.takeoffEnd ? progress / p.takeoffEnd : 1;
    const targetRoll = Math.max(
      -p.maxRoll,
      Math.min(p.maxRoll, -turn * p.rollFactor * rolloutGain)
    );
    this.smoothedRoll = lerp(this.smoothedRoll, targetRoll, p.rollSmoothing);

    return {
      lngLat: sample.position,
      altitude,
      heading,
      pitch:
        progress < p.takeoffEnd
          ? p.pitchTakeoff
          : progress > p.cruiseEnd
            ? p.pitchLanding
            : 0,
      roll: this.smoothedRoll
    };
  }

  private getRoutePoint(index: number): RoutePoint {
    const safeIndex = Math.max(0, Math.min(index, this.route.length - 1));
    return this.route[safeIndex];
  }

  private defaultAltitudeByProgress = (progress: number) => {
    const p = this.flightProfile;
    if (progress < p.takeoffEnd) {
      return lerp(
        p.groundAlt,
        p.cruiseAlt,
        this.smoothStep(progress / Math.max(p.takeoffEnd, 0.001))
      );
    }

    if (progress < p.cruiseEnd) {
      const c = (progress - p.takeoffEnd) / (p.cruiseEnd - p.takeoffEnd);
      return (
        p.cruiseAlt +
        Math.sin(c * Math.PI * 2) * p.cruiseWave +
        Math.sin(c * Math.PI * 6) * (p.cruiseWave * 0.25)
      );
    }

    return lerp(
      p.cruiseAlt,
      p.groundAlt,
      this.smoothStep((progress - p.cruiseEnd) / (1 - p.cruiseEnd))
    );
  };

  private smoothStep(t: number) {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
  }
}
