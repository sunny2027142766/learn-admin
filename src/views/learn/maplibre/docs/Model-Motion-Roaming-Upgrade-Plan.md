# 模型运动系统升级方案（飞行漫游级）

## 1. 目标与范围

本次升级目标：将当前“模型沿固定轨迹运动 + 简单跟随相机”升级为**飞行漫游级系统**，满足：

1. 用户可自定义轨迹（编辑、插入、更新、重规划）。
2. 多视角飞行体验（第一人称、第三人称、自由观测、电影镜头）。
3. 电影级相机漫游（连续自然、长时间稳定运行、复杂镜头语言）。
4. 运行时控制（暂停、改速、跳转、插入新路径）且**不重启动画系统**。
5. 统一时间轴驱动（`globalTime`），暂停=冻结时间而非停渲染。

非目标（本阶段不做）：

- 完整剪辑器 UI（复杂时间线编辑器）。
- 多模型编队协同控制（可作为后续扩展）。

---

## 2. 总体架构

采用“内核 + 策略 + 适配层”分层：

1. `MotionCore`（时钟与状态内核）

- 统一 `globalTime`、`playbackRate`、`paused`。
- 维护 `simTime` 与 `realTime` 解耦。
- 所有运动/相机/特效仅读取 `simTime` 计算。

2. `TrajectorySystem`（轨迹系统）

- 支持轨迹数据模型、采样、平滑重建、在线插入/替换。
- 产出任意 `t` 时刻的目标位姿基线（位置、航向、曲率）。

3. `VehicleMotionSystem`（模型运动系统）

- 将轨迹采样转换为模型姿态（heading/pitch/roll/altitude）。
- 支持姿态策略插拔（飞行器、车辆、普通模型）。

4. `CameraMotionSystem`（相机运动系统）

- 基于“目标状态 + 阻尼/样条”连续计算相机。
- 视角模式：FPV/TPV/Cinematic/Free。
- 支持镜头段（Shot）编排与混合过渡。

5. `RuntimeControl`（运行时控制接口）

- 对外统一命令：`pause/setSpeed/seek/insertPath/replacePath/switchView`。
- 命令作用于内核状态，不重建渲染对象，不重启动画循环。

6. `RenderAdapter`（MapLibre/Three 适配）

- 负责图层、模型、轨迹渲染绑定。
- 对上层屏蔽 MapLibre/Three 细节。

---

## 3. 数据模型设计

### 3.1 轨迹点（用户可编辑）

```ts
type Vec3LLA = {
  lng: number; // 经度
  lat: number; // 纬度
  alt: number; // 海拔/相对高度（米）
};

type Waypoint = {
  id: string;
  p: Vec3LLA;
  t?: number; // 可选：目标到达时间（秒）
  v?: number; // 可选：目标速度（m/s）
  easing?: "linear" | "smooth" | "easeInOut";
};
```

### 3.2 轨迹段与采样缓存

```ts
type TrajectorySegment = {
  id: string;
  from: Waypoint;
  to: Waypoint;
  lengthMeters: number;
  durationSec: number;
  curveType: "geodesic" | "bezier3" | "catmull-rom";
};

type TrajectorySample = {
  s: number; // 轨迹累计弧长
  time: number; // 轨迹时间
  pos: Vec3LLA; // 位置
  tangent: [number, number, number];
  curvature: number;
};
```

### 3.3 全局运行态

```ts
type RuntimeState = {
  playing: boolean;
  paused: boolean;
  playbackRate: number; // 0.1 ~ 8
  globalTime: number; // 实时秒
  simTime: number; // 仿真秒（所有动画基于此）
  loop: boolean;
};
```

---

## 4. 相机系统设计（电影级）

## 4.1 视角模式

1. FirstPerson（第一人称）

- 相机绑定在模型头部/驾驶舱参考点。
- 小幅前瞻 + 高频抖动抑制。

2. ThirdPerson（第三人称）

- 相机跟随模型后上方偏置。
- 根据速度与转弯动态调整距离与俯仰。

3. Cinematic（电影镜头）

- 支持 Shot 序列（追踪、绕飞、侧拍、拉远、推近）。
- Shot 之间支持 blend（时间混合）。

4. Free（自由观察）

- 用户手动操作优先，系统只维持目标参考。

## 4.2 平滑与连续

核心原则：

- 不使用离散 `flyTo` 跳点驱动。
- 每帧按 `simTime` 计算目标相机，再做阻尼跟踪：
  - 位置：`exp smooth / critically damped spring`
  - 朝向：`slerp + shortest-angle`
  - FOV：渐变插值，避免突变。

## 4.3 长时间稳定运行（大屏级）

1. 双时钟机制：`real dt` -> `sim dt = real dt * playbackRate`。
2. 防漂移：固定步长积分 + 残差累计（推荐 60Hz 内部步进）。
3. 低 GC：复用向量对象、采样缓存、避免每帧 new。
4. 限幅：相机参数变化速度与角速度限制，避免突发抖动。

---

## 5. 运行时控制（不中断系统）

## 5.1 命令接口

```ts
interface RuntimeControlAPI {
  play(): void;
  pause(): void; // 冻结 simTime，渲染循环继续
  setSpeed(rate: number): void;
  seek(simTime: number): void;
  seekProgress(p: number): void;
  insertWaypoints(index: number, points: Waypoint[]): void;
  replaceTrajectory(points: Waypoint[]): void;
  switchView(mode: "fpv" | "tpv" | "cinematic" | "free"): void;
}
```

## 5.2 不重启动画系统的关键

1. 渲染循环常驻（`requestAnimationFrame` 不销毁）。
2. 所有状态变化通过“命令队列”在帧边界原子应用。
3. 轨迹更新触发局部重建（采样缓存增量更新），不重建地图层。

---

## 6. 封装边界（避免一锅端）

1. `SCModelMotionController`：仅负责“模型姿态更新 + 轨迹渲染 + 基础相机跟随”。
2. `FlightProfileStrategy`：飞行语义（起飞/巡航/降落）放策略层，不放控制器内核。
3. `CameraDirector`：电影镜头语言独立模块。
4. 页面组件：只做 UI 绑定与用户输入，不持有核心算法。

---

## 7. 易用性与扩展性设计

## 7.1 易用 API（默认开箱）

```ts
const controller = new SCModelMotionController({...});
await controller.start();
controller.play();
controller.setSpeed(1.5);
controller.switchView?.("tpv");
```

## 7.2 可扩展点

1. `poseResolver`：不同模型可替换姿态规则。
2. `cameraModeResolver`：可注册新视角模式。
3. `trajectoryBuilder`：支持手绘轨迹、GeoJSON、外部导航数据。
4. `eventBus`：`on("phaseChange") / on("shotStart") / on("routePatched")`。

---

## 8. 分阶段落地计划

## Phase A：内核与轨迹升级（先稳定）

- 引入 `globalTime/simTime`。
- 改为时间轴驱动（暂停冻结 simTime）。
- 轨迹支持替换与插入（不重启循环）。

## Phase B：多视角系统

- FPV/TPV 基础模式。
- 模式切换平滑过渡。

## Phase C：电影相机系统

- `CameraDirector + Shot` 时间片。
- 支持长时间自动运行与镜头序列。

## Phase D：用户自定义轨迹能力

- 轨迹编辑数据结构 + API。
- 基础交互（增删点、拖拽点、重采样）。

---

## 9. 验收标准（关键）

1. 连续性：相机和模型运动无突跳、无明显抖动。
2. 控制性：暂停/改速/跳转/插入路径均不重建主循环。
3. 可扩展：新增模型类型只需替换 `poseResolver`。
4. 可维护：业务语义（phase、镜头语言）不污染内核。

---

## 10. 本项目建议的下一步实现顺序

1. 先实现 `globalTime/simTime + RuntimeControlAPI`（最高优先级）。
2. 然后把现有相机逻辑拆为 `CameraMotionSystem`（FPV/TPV）。
3. 最后接入 `CameraDirector` 做电影镜头编排。
