import * as THREE from "three";
import { Camera, Group, MathUtils, Matrix4, Quaternion, Vector3 } from "three";

import { LngLat, MercatorCoordinate } from "maplibre-gl";
import type { LngLatLike, Map as SCMap } from "maplibre-gl";

export enum SourceOrientation {
  X_UP = 1,
  Y_UP = 2,
  Z_UP = 3
}

/**
 * ThreeJS 集成图层
 * */
export class SC3DModelLayer {
  private __EPSILON = 0.01;

  private __id: string;

  declare protected __gl: WebGL2RenderingContext;
  private __map: SCMap;

  private __camera: THREE.Camera;
  private __scene: THREE.Scene;
  private __renderer: THREE.WebGLRenderer;
  private __world: Group;
  private __modelLocations = [];
  private readonly __items3D = new Map<string, any>();

  private __viewCenter: LngLatLike;
  private __viewCenterMercator: MercatorCoordinate;

  private __onrender: (camera: THREE.Camera) => void;
  private __onselected: (model: any) => void;

  private __readyResolve: () => void;
  public ready: Promise<void>;

  public get type() {
    return "custom";
  }

  public get renderingMode() {
    return "3d";
  }

  public get id() {
    return this.__id;
  }

  public get world() {
    return this.__world;
  }

  public get scene() {
    return this.__scene;
  }

  public get camera() {
    return this.__camera;
  }

  public get renderer() {
    return this.__renderer;
  }

  /**
   * @param id 图层ID
   * @param viewCenter
   * @param onRender
   * */
  constructor(id: string, viewCenter: LngLatLike, onRender: () => void) {
    this.__id = id;
    this.__viewCenter = viewCenter;
    this.__viewCenterMercator = MercatorCoordinate.fromLngLat(
      this.__viewCenter
    );
    this.__onrender = onRender;
    this.ready = new Promise(resolve => {
      this.__readyResolve = resolve;
    });
  }

  private __helper: THREE.CameraHelper;
  public onAdd(map: SCMap, gl: WebGL2RenderingContext) {
    this.__gl = gl;
    this.__map = map;

    // this.__camera =
    //     new THREE.PerspectiveCamera(
    //     75,
    //     // this.__map.transform.width / this.__map.transform.height,
    //     this.__map.getCanvas().width / this.__map.getCanvas().height,
    //     0.1,
    //     1000
    // )

    this.__camera = new Camera();

    this.__scene = new THREE.Scene();
    // this.__scene.scale.multiply(new THREE.Vector3(1, 1, -1));

    this.__helper = new THREE.CameraHelper(this.__camera);

    const directionalLight = new THREE.DirectionalLight(0xffffff);
    directionalLight.position.set(0, -70, 100).normalize();
    this.__scene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff);
    directionalLight2.position.set(0, 70, 100).normalize();
    this.__scene.add(directionalLight2);

    this.__renderer = new THREE.WebGLRenderer({
      canvas: this.__map.getCanvas(),
      context: this.__gl,
      antialias: true
    });
    //@ts-ignore
    this.__renderer.outputEncoding = THREE.sRGBEncoding;
    this.__renderer.autoClear = false;
    this.__renderer.setSize(
      this.__map.getCanvas().width,
      this.__map.getCanvas().height
    );

    this.__world = new Group();
    this.__world.name = "world";
    this.__scene.add(this.__world);

    this.__helper.visible = false;
    this.__scene.add(this.__helper);
    this.__readyResolve();
  }

  public onRemove(_map: SCMap, _gl: WebGL2RenderingContext) {
    this.__map = null;
    this.__gl = null;
    this.__modelLocations = null;

    delete this.__gl;
    delete this.__map;
  }

  public render(painter, args) {
    if (this.__onrender) {
      this.__onrender(this.__camera);
    }

    const mapCenter = this.__map.getCenter();

    const sceneOrigin = new LngLat(
      mapCenter.lng + this.__EPSILON,
      mapCenter.lat + this.__EPSILON
    );
    const sceneElevation = this.__map.queryTerrainElevation(sceneOrigin) || 0;

    const sceneMatrixData = this.__map.transform.getMatrixForModel(
      sceneOrigin,
      sceneElevation
    );
    const sceneMatrix = new Matrix4().fromArray(sceneMatrixData);
    const sceneInverseMatrix = sceneMatrix.clone().invert();

    for (const [_, item] of this.__items3D) {
      const model = item.mesh;

      if (model !== null) {
        let modelAltitude = item.altitude;
        const modelMatrixData = this.__map.transform.getMatrixForModel(
          item.lngLat,
          modelAltitude
        );
        const modelMatrix = new Matrix4()
          .fromArray(modelMatrixData)
          .multiply(item.additionalTransformationMatrix)
          .premultiply(sceneInverseMatrix);

        model.matrix = modelMatrix;
      }
    }

    const m = new THREE.Matrix4().fromArray(
      args.defaultProjectionData.mainMatrix
    );
    this.__camera.projectionMatrix = m.multiply(sceneMatrix);

    this.__helper.update();

    this.__renderer.resetState();
    this.__renderer.render(this.__scene, this.__camera);

    this.__map.triggerRepaint();
  }

  /**
   * 添加由 GLTLoader、OBLoader 等加载器加载后的模型
   *
   * @param model 模型的URL
   * @param lngLat 模型的位置
   * */

  public addModel(model: any, lngLat: LngLat) {
    const sceneElevation =
      this.__map.queryTerrainElevation(this.__viewCenter) || 0;
    const modelElevation = this.__map.queryTerrainElevation(lngLat) || 0;
    const modelup = modelElevation - sceneElevation;
    const modelMercator = MercatorCoordinate.fromLngLat(lngLat);

    const { dEastMeter: modeleast, dNorthMeter: modelnorth } =
      this.calculateDistanceMercatorToMeters(
        this.__viewCenterMercator,
        modelMercator
      );

    model.position.set(modeleast, modelup, modelnorth);

    this.__world.add(model);
    this.__modelLocations.push(lngLat);
  }

  public addModel3D(model: any, lngLat: LngLat, options: any = {}) {
    const sourceOrientation =
      options.sourceOrientation ?? SourceOrientation.Y_UP;
    const heading = options.heading ?? 0;
    const pitch = options.pitch ?? 0;
    const roll = options.roll ?? 0;
    const scale = options.scale ?? 1;
    const id = options.id;
    const altitude = options.altitude;

    const additionalTransformationMatrix = this.getTransformationMatrix(
      scale,
      heading,
      pitch,
      roll,
      sourceOrientation
    );
    const elevation = this.__map.queryTerrainElevation(lngLat) || 0;

    const item: any = {
      id,
      altitude: altitude ?? elevation,
      lngLat: LngLat.convert(lngLat),
      scale,
      sourceOrientation,
      heading,
      pitch,
      roll,
      mesh: model,
      opacity: 1,
      pointSize: 1,
      additionalTransformationMatrix,
      elevation
    };

    this.__items3D.set(id, item);

    model.matrixAutoUpdate = false;
    model.visible = true;
    this.scene.add(model);

    this.__map.triggerRepaint();
  }

  /**
   * 更新 addModel3D 添加的模型参数（位置、朝向、缩放、高度）
   * */
  public updateModel3D(
    id: string,
    options: {
      lngLat?: LngLatLike;
      heading?: number;
      pitch?: number;
      roll?: number;
      scale?: number;
      altitude?: number;
      sourceOrientation?: SourceOrientation;
    }
  ) {
    const item = this.__items3D.get(id);
    if (!item) return false;

    if (options.lngLat) {
      item.lngLat = LngLat.convert(options.lngLat);
      item.elevation = this.__map.queryTerrainElevation(item.lngLat) || 0;
      if (options.altitude === undefined) {
        item.altitude = item.elevation;
      }
    }

    if (options.heading !== undefined) {
      item.heading = options.heading;
    }

    if (options.scale !== undefined) {
      item.scale = options.scale;
    }

    if (options.pitch !== undefined) {
      item.pitch = options.pitch;
    }

    if (options.roll !== undefined) {
      item.roll = options.roll;
    }

    if (options.altitude !== undefined) {
      item.altitude = options.altitude;
    }

    if (options.sourceOrientation !== undefined) {
      item.sourceOrientation = options.sourceOrientation;
    }

    item.additionalTransformationMatrix = this.getTransformationMatrix(
      item.scale,
      item.heading,
      item.pitch ?? 0,
      item.roll ?? 0,
      item.sourceOrientation
    );

    this.__map.triggerRepaint();
    return true;
  }

  /**
   * 尽可能调整模型贴地效果。
   * */
  private adjustModelUP() {
    const mapBounds = this.__map.getBounds();

    for (let i = 0; i < this.__world.children.length; i++) {
      const model = this.__world.children[i];
      const lngLat = this.__modelLocations[i];

      if (lngLat && !mapBounds.contains(lngLat)) {
        continue;
      }

      model.position.y = this.__map.queryTerrainElevation(lngLat) || 0;
    }
  }

  private calculateDistanceMercatorToMeters(from, to) {
    const mercatorPerMeter = from.meterInMercatorCoordinateUnits();
    // mercator x: 0=west, 1=east
    const dEast = to.x - from.x;
    const dEastMeter = dEast / mercatorPerMeter;
    // mercator y: 0=north, 1=south
    const dNorth = from.y - to.y;
    const dNorthMeter = dNorth / mercatorPerMeter;
    return { dEastMeter, dNorthMeter };
  }

  private getTransformationMatrix(
    scale: number,
    heading: number,
    pitch: number,
    roll: number,
    orientation: SourceOrientation
  ) {
    const scaleMatrix = new Matrix4().makeScale(scale, scale, scale);
    const orientationMatrix = new Matrix4().makeRotationFromQuaternion(
      this.sourceOrientationToQuaternion(orientation)
    );
    const headingMatrix = new Matrix4().makeRotationY(
      MathUtils.degToRad(-heading)
    );
    const pitchMatrix = new Matrix4().makeRotationX(MathUtils.degToRad(pitch));
    const rollMatrix = new Matrix4().makeRotationZ(MathUtils.degToRad(roll));

    return new Matrix4()
      .multiply(scaleMatrix)
      .multiply(orientationMatrix)
      .multiply(headingMatrix)
      .multiply(pitchMatrix)
      .multiply(rollMatrix);
  }

  private sourceOrientationToQuaternion(
    so: SourceOrientation | undefined
  ): Quaternion {
    const quaternion = new Quaternion();

    switch (so) {
      case SourceOrientation.X_UP:
        quaternion.setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2);
        break;

      case SourceOrientation.Y_UP:
        quaternion.identity();
        break;

      case SourceOrientation.Z_UP:
        quaternion.setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
        break;
    }

    return quaternion;
  }
}
