// 风场数据接口定义
interface WindData {
  width: number;
  height: number;
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  image: Uint8Array | HTMLImageElement | ImageBitmap;
}

// 风场颜色渐变配置
interface ColorRamp {
  [key: string]: string;
}

// 风场图层选项
interface WindLayerOptions {
  id: string;
  source?: any;
  data?: WindData;
  fadeOpacity?: number;
  speedFactor?: number;
  dropRate?: number;
  dropRateBump?: number;
  colorRamp?: ColorRamp;
  numParticles?: number;
}

// WindGL类型声明
declare class WindGL {
  constructor(gl: WebGLRenderingContext | WebGL2RenderingContext);

  resize(): void;

  setColorRamp(colors: ColorRamp): void;

  setWind(windData: WindData): void;

  draw(): void;

  numParticles: number;
  fadeOpacity: number;
  speedFactor: number;
  dropRate: number;
  dropRateBump: number;
}

/**
 * 风场图层类 - 用于在MapLibre GL中显示风场动画
 */
class WindLayerGL {
  id: string;
  type: string = "custom";
  renderingMode: string = "2d";

  private map: any;
  private gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  private windGL: WindGL | null = null;
  private options: WindLayerOptions;
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;
  private frameRate: number = 60; // 控制帧率
  private isInitialized: boolean = false;

  /**
   * 创建风场图层
   * @param options 图层选项
   */
  constructor(options: WindLayerOptions) {
    this.options = {
      fadeOpacity: 0.996,
      speedFactor: 0.25,
      dropRate: 0.003,
      dropRateBump: 0.01,
      colorRamp: {
        0.0: "#3288bd",
        0.1: "#66c2a5",
        0.2: "#abdda4",
        0.3: "#e6f598",
        0.4: "#fee08b",
        0.5: "#fdae61",
        0.6: "#f46d43",
        1.0: "#d53e4f"
      },
      numParticles: 5000,
      ...options
    };

    this.id = options.id;
  }

  /**
   * MapLibre 添加图层时调用
   * @param map MapLibre GL 地图实例
   * @param gl WebGL上下文
   */
  onAdd(map: any, gl: WebGLRenderingContext | WebGL2RenderingContext): this {
    this.map = map;
    this.gl = gl;

    // 创建WindGL实例
    this.windGL = new WindGL(gl);

    // 设置参数
    this.windGL.numParticles = this.options.numParticles || 5000;
    this.windGL.fadeOpacity = this.options.fadeOpacity || 0.996;
    this.windGL.speedFactor = this.options.speedFactor || 0.25;
    this.windGL.dropRate = this.options.dropRate || 0.003;
    this.windGL.dropRateBump = this.options.dropRateBump || 0.01;

    // 设置颜色渐变
    if (this.options.colorRamp) {
      this.windGL.setColorRamp(this.options.colorRamp);
    }

    // 设置风场数据
    if (this.options.data) {
      this.setData(this.options.data);
    }

    // 处理地图resize事件
    this.map.on("resize", this.resize.bind(this));

    return this;
  }

  /**
   * MapLibre 移除图层时调用
   */
  onRemove(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // 移除resize事件监听
    if (this.map) {
      this.map.off("resize", this.resize);
    }

    this.gl = null;
    this.windGL = null;
    this.isInitialized = false;
  }

  /**
   * 处理地图大小变化
   */
  resize(): void {
    if (this.windGL) {
      this.windGL.resize();
    }
  }

  /**
   * 预处理风场数据，确保图像数据格式正确
   * @param data 风场数据
   */
  private preprocessWindData(data: WindData): WindData {
    const { image } = data;

    // 如果已经是Uint8Array格式，直接返回
    if (image instanceof Uint8Array) {
      return data;
    }

    // 处理ImageBitmap或HTMLImageElement
    if (
      (image instanceof ImageBitmap || image instanceof HTMLImageElement) &&
      this.gl
    ) {
      // 创建临时canvas
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("Could not get 2D context for wind data preprocessing");
      }

      // 设置canvas尺寸
      canvas.width = data.width;
      canvas.height = data.height;

      // 绘制图像到canvas
      ctx.drawImage(image, 0, 0);

      // 获取像素数据
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      // 创建新的风场数据对象
      return {
        ...data,
        image: new Uint8Array(imageData.data)
      };
    }

    return data;
  }

  /**
   * 设置风场数据
   * @param data 风场数据
   */
  setData(data: WindData): void {
    if (this.windGL) {
      try {
        // 预处理数据，确保格式正确
        // const processedData = this.preprocessWindData(data);
        this.windGL.setWind(data);
        this.isInitialized = true;
      } catch (error) {
        console.error("Error setting wind data:", error);
      }
    }
  }

  /**
   * 设置颜色渐变
   * @param colorRamp 颜色渐变配置
   */
  setColorRamp(colorRamp: ColorRamp): void {
    if (this.windGL) {
      this.windGL.setColorRamp(colorRamp);
    }
  }

  /**
   * 设置粒子数量
   * @param numParticles 粒子数量
   */
  setParticleCount(numParticles: number): void {
    if (this.windGL) {
      this.windGL.numParticles = numParticles;
    }
  }

  /**
   * 设置风场参数
   * @param options 风场参数
   */
  setOptions(options: Partial<WindLayerOptions>): void {
    if (!this.windGL) return;

    this.options = { ...this.options, ...options };

    if (options.fadeOpacity !== undefined) {
      this.windGL.fadeOpacity = options.fadeOpacity;
    }

    if (options.speedFactor !== undefined) {
      this.windGL.speedFactor = options.speedFactor;
    }

    if (options.dropRate !== undefined) {
      this.windGL.dropRate = options.dropRate;
    }

    if (options.dropRateBump !== undefined) {
      this.windGL.dropRateBump = options.dropRateBump;
    }

    if (options.colorRamp) {
      this.windGL.setColorRamp(options.colorRamp);
    }

    if (options.numParticles !== undefined) {
      this.windGL.numParticles = options.numParticles;
    }

    if (options.data) {
      this.setData(options.data);
    }
  }

  /**
   * MapLibre 渲染循环中调用
   * @param gl WebGL上下文
   */
  render(_gl: WebGLRenderingContext | WebGL2RenderingContext): void {
    if (!this.isInitialized || !this.windGL) return;

    const now = performance.now();
    const frameInterval = 1000 / this.frameRate;

    // 控制帧率，避免过度渲染
    if (now - this.lastFrameTime >= frameInterval) {
      this.windGL.draw();
      this.lastFrameTime = now;
    }

    // 请求下一帧动画
    this.animationFrameId = requestAnimationFrame(() => {
      if (this.map) {
        this.map.triggerRepaint();
      }
    });
  }

  /**
   * 启动动画
   */
  start(): void {
    if (!this.animationFrameId && this.map) {
      this.map.triggerRepaint();
    }
  }

  /**
   * 停止动画
   */
  stop(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * 设置动画帧率
   * @param fps 每秒帧数
   */
  setFrameRate(fps: number): void {
    this.frameRate = Math.max(1, Math.min(60, fps));
  }
}

export default WindLayerGL;
