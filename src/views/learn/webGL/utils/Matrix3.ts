export default class Matrix3 {
  // 构造函数 - 接受9个参数或二维数组
  elements: any[];

  constructor(...args) {
    if (args.length === 1 && Array.isArray(args[0])) {
      // 传入二维数组
      this.elements = args[0].flat();
    } else if (args.length === 9) {
      // 传入9个数值
      this.elements = [...args];
    } else {
      // 默认单位矩阵
      this.elements = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    }
  }

  // 创建单位矩阵
  static identity() {
    return new Matrix3(1, 0, 0, 0, 1, 0, 0, 0, 1);
  }

  // 创建零矩阵
  static zero() {
    return new Matrix3(0, 0, 0, 0, 0, 0, 0, 0, 0);
  }

  // 获取矩阵元素 (行, 列) - 从0开始
  get(row, col) {
    return this.elements[row * 3 + col];
  }

  // 设置矩阵元素
  set(row, col, value) {
    this.elements[row * 3 + col] = value;
    return this;
  }

  // 转换为二维数组表示
  toArray() {
    return [
      [this.elements[0], this.elements[1], this.elements[2]],
      [this.elements[3], this.elements[4], this.elements[5]],
      [this.elements[6], this.elements[7], this.elements[8]]
    ];
  }

  // 矩阵加法
  add(other) {
    const result = new Matrix3();
    for (let i = 0; i < 9; i++) {
      result.elements[i] = this.elements[i] + other.elements[i];
    }
    return result;
  }

  // 矩阵减法
  subtract(other) {
    const result = new Matrix3();
    for (let i = 0; i < 9; i++) {
      result.elements[i] = this.elements[i] - other.elements[i];
    }
    return result;
  }

  // 矩阵数乘
  multiplyScalar(scalar) {
    const result = new Matrix3();
    for (let i = 0; i < 9; i++) {
      result.elements[i] = this.elements[i] * scalar;
    }
    return result;
  }

  // 矩阵乘法
  multiply(other) {
    const result = new Matrix3();
    const b = this.elements;
    const a = other.elements;

    result.elements[0] = a[0] * b[0] + a[1] * b[3] + a[2] * b[6];
    result.elements[1] = a[0] * b[1] + a[1] * b[4] + a[2] * b[7];
    result.elements[2] = a[0] * b[2] + a[1] * b[5] + a[2] * b[8];

    result.elements[3] = a[3] * b[0] + a[4] * b[3] + a[5] * b[6];
    result.elements[4] = a[3] * b[1] + a[4] * b[4] + a[5] * b[7];
    result.elements[5] = a[3] * b[2] + a[4] * b[5] + a[5] * b[8];

    result.elements[6] = a[6] * b[0] + a[7] * b[3] + a[8] * b[6];
    result.elements[7] = a[6] * b[1] + a[7] * b[4] + a[8] * b[7];
    result.elements[8] = a[6] * b[2] + a[7] * b[5] + a[8] * b[8];

    return result;
  }

  // 矩阵转置
  transpose() {
    const a = this.elements;
    return new Matrix3(a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]);
  }

  // 计算行列式
  determinant() {
    const a = this.elements;
    return (
      a[0] * (a[4] * a[8] - a[5] * a[7]) -
      a[1] * (a[3] * a[8] - a[5] * a[6]) +
      a[2] * (a[3] * a[7] - a[4] * a[6])
    );
  }

  // 计算逆矩阵
  inverse() {
    const det = this.determinant();
    if (Math.abs(det) < 1e-10) {
      throw new Error("矩阵不可逆（行列式为0）");
    }

    const a = this.elements;
    const invDet = 1 / det;

    return new Matrix3(
      (a[4] * a[8] - a[5] * a[7]) * invDet,
      (a[2] * a[7] - a[1] * a[8]) * invDet,
      (a[1] * a[5] - a[2] * a[4]) * invDet,

      (a[5] * a[6] - a[3] * a[8]) * invDet,
      (a[0] * a[8] - a[2] * a[6]) * invDet,
      (a[2] * a[3] - a[0] * a[5]) * invDet,

      (a[3] * a[7] - a[4] * a[6]) * invDet,
      (a[1] * a[6] - a[0] * a[7]) * invDet,
      (a[0] * a[4] - a[1] * a[3]) * invDet
    );
  }

  // 矩阵与向量相乘
  multiplyVector(vector) {
    const [x, y, z] = vector;
    const a = this.elements;

    return [
      a[0] * x + a[1] * y + a[2] * z,
      a[3] * x + a[4] * y + a[5] * z,
      a[6] * x + a[7] * y + a[8] * z
    ];
  }

  // 克隆矩阵
  clone() {
    return new Matrix3(...this.elements);
  }

  // 判断矩阵相等
  equals(other, tolerance = 1e-10) {
    for (let i = 0; i < 9; i++) {
      if (Math.abs(this.elements[i] - other.elements[i]) > tolerance) {
        return false;
      }
    }
    return true;
  }

  // 格式化输出
  toString(precision = 3) {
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

  // 创建旋转矩阵 (绕Z轴旋转，角度为弧度)
  static rotationZ(angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Matrix3(cos, -sin, 0, sin, cos, 0, 0, 0, 1);
  }

  // 创建缩放矩阵
  static scale(sx, sy, sz = 1) {
    return new Matrix3(sx, 0, 0, 0, sy, 0, 0, 0, sz);
  }

  // 创建平移矩阵（齐次坐标系下的2D平移）
  static translation(tx, ty) {
    return new Matrix3(1, 0, 0, 0, 1, 0, tx, ty, 1);
  }

  static projection(width, height) {
    // 注意：这个矩阵翻转了 Y 轴，所以 0 在上方
    return new Matrix3(2 / width, 0, 0, 0, -2 / height, 0, -1, 1, 1);
  }
}
