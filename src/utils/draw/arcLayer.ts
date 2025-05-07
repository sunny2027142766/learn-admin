import * as THREE from "three";
import type { Map } from "maplibre-gl";

export class ThreeArcLayer {
  private map: Map;
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private renderer: THREE.WebGLRenderer;
  private arcs: Array<{ source: [number, number]; target: [number, number] }> =
    [];
  private container: HTMLElement;

  constructor(
    map: Map,
    arcs: Array<{ source: [number, number]; target: [number, number] }>
  ) {
    this.map = map;
    this.arcs = arcs;
    this.container = map.getCanvasContainer();
    this.initThree();
    this.animate();
  }

  private initThree() {
    this.scene = new THREE.Scene();

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    this.camera = new THREE.PerspectiveCamera(60, width / height, 1, 10000);
    this.renderer = new THREE.WebGLRenderer({ alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);

    this.container.appendChild(this.renderer.domElement);

    this.map.on("move", () => this.updateArcs());
    this.updateArcs();
  }

  private createCurveMesh(
    from: [number, number],
    to: [number, number]
  ): THREE.Line {
    const start = this.map.project(from);
    const end = this.map.project(to);

    const midZ = 100; // 控制弧度高度
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(start.x, start.y, 0),
      new THREE.Vector3((start.x + end.x) / 2, (start.y + end.y) / 2, midZ),
      new THREE.Vector3(end.x, end.y, 0)
    );

    const points = curve.getPoints(50);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0x00ffff });

    return new THREE.Line(geometry, material);
  }

  private updateArcs() {
    // 清除旧的
    while (this.scene.children.length) {
      this.scene.remove(this.scene.children[0]);
    }

    for (const arc of this.arcs) {
      const mesh = this.createCurveMesh(arc.source, arc.target);
      this.scene.add(mesh);
    }
  }

  private animate = () => {
    requestAnimationFrame(this.animate);
    this.renderer.render(this.scene, this.camera);
  };
}
