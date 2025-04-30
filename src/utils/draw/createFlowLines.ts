import * as THREE from "three";
import { MercatorCoordinate, type Map } from "maplibre-gl";

interface FlowLineOptions {
  color?: string;
  speed?: number;
  altitude?: number;
}

export function createFlowLines(
  map: Map,
  center: [number, number],
  targets: [number, number][],
  options: FlowLineOptions = {}
) {
  const { color = "#00ffff", speed = 1.0, altitude = 200 } = options;
  const scene = new THREE.Scene();
  const group = new THREE.Group();
  const animateLines: THREE.Mesh[] = [];

  const centerCoord = MercatorCoordinate.fromLngLat(
    { lng: center[0], lat: center[1] },
    0
  );

  targets.forEach(lnglat => {
    const from = MercatorCoordinate.fromLngLat(
      { lng: center[0], lat: center[1] },
      0
    );
    const to = MercatorCoordinate.fromLngLat(
      { lng: lnglat[0], lat: lnglat[1] },
      0
    );

    // 中点抬高形成曲线
    const mid = new THREE.Vector3(
      (from.x + to.x) / 2,
      (from.y + to.y) / 2,
      altitude / map.transform.height // 抬高的 z 值（相对于 canvas）
    );

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(from.x, from.y, 0),
      mid,
      new THREE.Vector3(to.x, to.y, 0)
    );

    const points = curve.getPoints(100);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    const material = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        time: { value: 0 },
        color: { value: new THREE.Color(color) }
      },
      vertexShader: `
        attribute float aOffset;
        varying float vOffset;
        void main() {
          vOffset = aOffset;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color;
        varying float vOffset;
        void main() {
          float alpha = smoothstep(0.0, 1.0, sin(10.0 * (vOffset - time)) * 0.5 + 0.5);
          gl_FragColor = vec4(color, alpha);
        }
      `
    });

    const aOffset = new Float32Array(points.length);
    for (let i = 0; i < points.length; i++) {
      aOffset[i] = i / points.length;
    }
    geometry.setAttribute("aOffset", new THREE.BufferAttribute(aOffset, 1));

    const mesh = new THREE.Line(geometry, material);
    group.add(mesh);
    animateLines.push(mesh);
  });

  scene.add(group);

  const customLayer = {
    id: "flow-lines-layer",
    type: "custom",
    renderingMode: "3d",
    onAdd: function (_map: Map, gl: WebGLRenderingContext) {
      const renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl
      });
      renderer.autoClear = false;
      (this as any).renderer = renderer;
    },
    render: function (_gl: WebGLRenderingContext, matrix: number[]) {
      const renderer = (this as any).renderer;
      const camera = new THREE.Camera();
      camera.projectionMatrix.fromArray(matrix);

      animateLines.forEach(line => {
        const mat = line.material as THREE.ShaderMaterial;
        mat.uniforms.time.value += 0.01 * speed;
      });

      renderer.state.reset();
      renderer.render(scene, camera);
      map.triggerRepaint();
    }
  };

  map.addLayer(customLayer as any);
}
