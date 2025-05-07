import type { Map, CustomLayerInterface } from "maplibre-gl";

export interface WindLayerOption {
  id: string;
  windyOptions?: Partial<WindyOptions>;
  data?: Record<string, any>;
  visible?: boolean;
  /**
   * 渲染模式
   */
  renderingMode?: "2d" | "3d";
}

export interface WindyOptions {
  /**
   * 粒子强度最小时的速率（m/s） 默认值：0
   */
  minVelocity?: number;
  /**
   * 粒子强度最大时的速率（m/s） 默认值：10
   */
  maxVelocity?: number;
  /**
   * 风速的缩放比例（完全随意——这个值看起来不错） 默认值：0.005
   */
  velocityScale?: number;
  /**
   * 粒子在重新生成前绘制的最大帧数 默认值：90
   */
  particleAge?: number;
  /**
   * 绘制粒子的线宽 默认值：1
   */
  lineWidth?: number;
  /**
   * 粒子数量的缩放比例（完全随意——这个值看起来不错）
   * 默认值：1/300
   * 这个值越大，粒子越密集，反之越稀疏
   * */
  particleMultiplier?: number;
  /**
   * 透明度 默认值：0.97
   */
  opacity?: number;
  /**
   * 帧率 默认值：15
   */
  frameRate?: number;
  /**
   * 自定义颜色组
   */
  colorScale?: string[];
}

declare global {
  interface Window {
    Windy: any;
  }
}

export default class MyWindLayer implements CustomLayerInterface {
  private id: string;
  private type: "custom" = "custom";
  private renderingMode: "2d" | "3d" = "2d";

  private map: Map | undefined;
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D | null;
  private windy: any = null;
  private data: any;
  private timer: any;
  public visible = true;
  public windyOptions: WindyOptions;

  constructor(options: WindLayerOption) {
    this.id = options.id;
    this.renderingMode = options.renderingMode || "2d";
    this.data = options.data;
    this.windyOptions = options.windyOptions || {};
    this.canvas = document.createElement("canvas");
    this.context = this.canvas.getContext("2d");
  }

  onAdd(map: Map, _gl: WebGLRenderingContext) {
    this.map = map;

    this._createLayerContainer();
    this._initWind();

    map.on("move", this._refreshWindy);
    map.on("resize", this._refreshWindy);
  }

  onRemove() {
    if (this.map) {
      this.map.off("move", this._refreshWindy);
      this.map.off("resize", this._refreshWindy);
    }
    this._removeLayerContainer();
    this.clearWind();
  }

  render() {
    if (!this.visible || !this.windy) return;
    this._refreshWindy();
  }

  private _createLayerContainer() {
    if (!this.map) return;

    const container = this.map.getCanvasContainer();
    this.canvas.style.position = "absolute";
    this.canvas.style.top = "0px";
    this.canvas.style.left = "0px";
    this.canvas.style.pointerEvents = "none";
    this.canvas.width = this.map.getCanvas().width;
    this.canvas.height = this.map.getCanvas().height;

    container.appendChild(this.canvas);
  }

  private _removeLayerContainer() {
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }

  private _initWind() {
    if (!this.data || typeof window.Windy !== "function") return;

    this.windy = new (window as any).Windy({
      canvas: this.canvas,
      data: this.data,
      ...this.windyOptions
    });

    this._refreshWindy();
  }

  _refreshWindy = () => {
    if (!this.windy || !this.map) return;

    const bounds = this.map.getBounds();
    const width = this.map.getCanvas().width;
    const height = this.map.getCanvas().height;

    this.canvas.width = width;
    this.canvas.height = height;

    const extent = [
      [bounds.getWest(), bounds.getSouth()],
      [bounds.getEast(), bounds.getNorth()]
    ];

    this.windy.stop();

    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.windy.start(
        [
          [0, 0],
          [width, height]
        ],
        width,
        height,
        extent
      );
    }, 300);
  };

  clearWind = () => {
    this.windy?.stop?.();
    this.windy = null;
  };

  setVisible(flag: boolean) {
    this.visible = flag;
    this.canvas.style.display = flag ? "block" : "none";
    if (flag) this._refreshWindy();
    else this.clearWind();
  }

  setData(data: any) {
    this.data = data;
    if (this.windy) {
      this.windy.setData(data);
      this._refreshWindy();
    } else {
      this._initWind();
    }
  }

  setWindyOptions(options: WindyOptions) {
    this.windyOptions = options;
    this._initWind();
  }
}
