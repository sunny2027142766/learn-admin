export default class Matrix4 {
  // 构造函数 - 接受16个参数或二维数组
  elements: any[];

  constructor(...args) {
    if (args.length === 1 && Array.isArray(args[0])) {
      // 传入二维数组
      this.elements = args[0].flat();
    } else if (args.length === 16) {
      // 传入16个数值
      this.elements = [...args];
    } else {
      // 默认单位矩阵
      this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    }
  }

  // 创建单位矩阵
  static identity() {
    return new Matrix4(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  // 创建零矩阵
  static zero() {
    return new Matrix4(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  }

  // 获取矩阵元素 (行, 列) - 从0开始
  get(row, col) {
    return this.elements[row * 4 + col];
  }

  // 设置矩阵元素
  set(row, col, value) {
    this.elements[row * 4 + col] = value;
    return this;
  }

  // 转换为二维数组表示
  toArray() {
    return [
      [this.elements[0], this.elements[1], this.elements[2], this.elements[3]],
      [this.elements[4], this.elements[5], this.elements[6], this.elements[7]],
      [
        this.elements[8],
        this.elements[9],
        this.elements[10],
        this.elements[11]
      ],
      [
        this.elements[12],
        this.elements[13],
        this.elements[14],
        this.elements[15]
      ]
    ];
  }

  // 矩阵加法
  add(other) {
    const result = new Matrix4();
    for (let i = 0; i < 16; i++) {
      result.elements[i] = this.elements[i] + other.elements[i];
    }
    return result;
  }

  // 矩阵减法
  subtract(other) {
    const result = new Matrix4();
    for (let i = 0; i < 16; i++) {
      result.elements[i] = this.elements[i] - other.elements[i];
    }
    return result;
  }

  // 矩阵数乘
  multiplyScalar(scalar) {
    const result = new Matrix4();
    for (let i = 0; i < 16; i++) {
      result.elements[i] = this.elements[i] * scalar;
    }
    return result;
  }

  // 矩阵乘法
  multiply(other) {
    const result = new Matrix4();
    const b = this.elements;
    const a = other.elements;

    result.elements[0] = a[0] * b[0] + a[1] * b[4] + a[2] * b[8] + a[3] * b[12];
    result.elements[1] = a[0] * b[1] + a[1] * b[5] + a[2] * b[9] + a[3] * b[13];
    result.elements[2] =
      a[0] * b[2] + a[1] * b[6] + a[2] * b[10] + a[3] * b[14];
    result.elements[3] =
      a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3] * b[15];

    result.elements[4] = a[4] * b[0] + a[5] * b[4] + a[6] * b[8] + a[7] * b[12];
    result.elements[5] = a[4] * b[1] + a[5] * b[5] + a[6] * b[9] + a[7] * b[13];
    result.elements[6] =
      a[4] * b[2] + a[5] * b[6] + a[6] * b[10] + a[7] * b[14];
    result.elements[7] =
      a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7] * b[15];

    result.elements[8] =
      a[8] * b[0] + a[9] * b[4] + a[10] * b[8] + a[11] * b[12];
    result.elements[9] =
      a[8] * b[1] + a[9] * b[5] + a[10] * b[9] + a[11] * b[13];
    result.elements[10] =
      a[8] * b[2] + a[9] * b[6] + a[10] * b[10] + a[11] * b[14];
    result.elements[11] =
      a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11] * b[15];

    result.elements[12] =
      a[12] * b[0] + a[13] * b[4] + a[14] * b[8] + a[15] * b[12];
    result.elements[13] =
      a[12] * b[1] + a[13] * b[5] + a[14] * b[9] + a[15] * b[13];
    result.elements[14] =
      a[12] * b[2] + a[13] * b[6] + a[14] * b[10] + a[15] * b[14];
    result.elements[15] =
      a[12] * b[3] + a[13] * b[7] + a[14] * b[11] + a[15] * b[15];

    return result;
  }

  // 矩阵转置
  transpose() {
    const a = this.elements;
    return new Matrix4(
      a[0],
      a[4],
      a[8],
      a[12],
      a[1],
      a[5],
      a[9],
      a[13],
      a[2],
      a[6],
      a[10],
      a[14],
      a[3],
      a[7],
      a[11],
      a[15]
    );
  }

  // 克隆矩阵
  clone() {
    return new Matrix4(...this.elements);
  }

  // 判断矩阵相等
  equals(other, tolerance = 1e-10) {
    for (let i = 0; i < 16; i++) {
      if (Math.abs(this.elements[i] - other.elements[i]) > tolerance) {
        return false;
      }
    }
    return true;
  }

  // 格式化输出
  toString(precision = 4) {
    const arr = this.toArray();
    return arr
      .map(
        row =>
          "[ " +
          row.map(val => val.toFixed(precision).padStart(8)).join(", ") +
          " ]"
      )
      .join("\n");
  }

  // 创建旋转矩阵 (绕X轴旋转，角度为弧度)
  static rotationX(angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Matrix4(1, 0, 0, 0, 0, cos, sin, 0, 0, -sin, cos, 0, 0, 0, 0, 1);
  }

  // 创建旋转矩阵 (绕Y轴旋转，角度为弧度)
  static rotationY(angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Matrix4(cos, 0, -sin, 0, 0, 1, 0, 0, sin, 0, cos, 0, 0, 0, 0, 1);
  }

  // 创建旋转矩阵 (绕Z轴旋转，角度为弧度)
  static rotationZ(angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Matrix4(cos, sin, 0, 0, -sin, cos, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  }

  // 创建缩放矩阵
  static scale(sx, sy, sz, sw = 1) {
    return new Matrix4(sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, 0, 0, 0, sw);
  }

  // 创建平移矩阵（齐次坐标系下的2D平移）
  static translation(tx, ty, tz) {
    return new Matrix4(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1);
  }

  static projection(width, height, depth) {
    // 注意：这个矩阵翻转了 Y 轴，所以 0 在上方
    return new Matrix4(
      2 / width,
      0,
      0,
      0,
      0,
      -2 / height,
      0,
      0,
      0,
      0,
      2 / depth,
      0,
      -1,
      1,
      0,
      1
    );
  }

  static makeZToWMatrix(fudgeFactor) {
    return new Matrix4(
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      fudgeFactor,
      0,
      0,
      0,
      1
    );
  }

  static perspective(fovRadians, aspect, near, far) {
    const f = Math.tan(Math.PI * 0.5 - 0.5 * fovRadians);
    const rangeInv = 1.0 / (near - far);

    return new Matrix4(
      f / aspect,
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      0,
      0,
      (near + far) * rangeInv,
      -1,
      0,
      0,
      near * far * rangeInv * 2,
      0
    );
  }
}
