import { ArcLayer, type ArcLayerProps } from "@deck.gl/layers";
import type { Accessor, DefaultProps } from "@deck.gl/core";

import type { ShaderModule } from "@luma.gl/shadertools";

const uniformBlock = `\
uniform tripsUniforms {
  vec2 timeRange;
} trips;
`;

export type TripsProps = {
  timeRange: [number, number];
};

export const tripsUniforms = {
  name: "trips",
  vs: uniformBlock,
  fs: uniformBlock,
  uniformTypes: {
    timeRange: "vec2<f32>"
  }
} as const satisfies ShaderModule<TripsProps>;

export type AnimatedArcLayerProps<DataT = any> = _AnimatedArcLayerProps<DataT> &
  ArcLayerProps<DataT>;

type _AnimatedArcLayerProps<DataT = any> = {
  getSourceTimestamp?: Accessor<DataT, number>;
  getTargetTimestamp?: Accessor<DataT, number>;
  timeRange?: [number, number];
};

const defaultProps: DefaultProps<_AnimatedArcLayerProps> = {
  getSourceTimestamp: { type: "accessor", value: 0 },
  getTargetTimestamp: { type: "accessor", value: 1 },
  timeRange: { type: "array", compare: true, value: [0, 1] }
};

export default class AnimatedArcLayer<DataT = any, ExtraProps> extends ArcLayer<
  DataT,
  ExtraProps & Required<_AnimatedArcLayerProps>
> {
  layerName = "AnimatedArcLayer";
  defaultProps = defaultProps;

  getShaders() {
    const shaders = super.getShaders();
    shaders.inject = {
      // 顶点着色器声明额外属性
      "vs:#decl": `\
in float instanceSourceTimestamp;
in float instanceTargetTimestamp;
out float vTimestamp;
`,

      "vs:#main-end": `\
vTimestamp = mix(instanceSourceTimestamp, instanceTargetTimestamp, segmentRatio);
`,

      // 片元着色器声明
      "fs:#decl": `\
in float vTimestamp;
`,

      // 扫光计算逻辑（修复后的 alpha 声明）
      "fs:#main-start": `\
float head = trips.timeRange.y;
float tail = trips.timeRange.x;
float width = 0.1; // 扫光宽度
float alpha = smoothstep(tail, tail + width, vTimestamp) * smoothstep(head, head - width, vTimestamp);
if (vTimestamp < tail || vTimestamp > head) {
  discard;
}
`,

      // 调整颜色强度
      "fs:DECKGL_FILTER_COLOR": `\
float head = trips.timeRange.y;
float tail = trips.timeRange.x;
float width = 0.1;
float alpha = smoothstep(tail, tail + width, vTimestamp) * smoothstep(head, head - width, vTimestamp);
color.a *= alpha;
color.rgb += vec3(0.5 * alpha);
`
    };

    shaders.modules = [...shaders.modules, tripsUniforms];
    return shaders;
  }

  initializeState() {
    super.initializeState();
    this.getAttributeManager().addInstanced({
      instanceSourceTimestamp: {
        size: 1,
        accessor: "getSourceTimestamp"
      },
      instanceTargetTimestamp: {
        size: 1,
        accessor: "getTargetTimestamp"
      }
    });
  }

  draw(params) {
    const { timeRange } = this.props;
    const tripsProps: TripsProps = { timeRange };
    const model = this.state.model!;
    model.shaderInputs.setProps({ trips: tripsProps });
    super.draw(params);
  }
}
