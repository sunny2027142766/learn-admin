import { addMarkersFromGeoJSON } from "@/utils/svgMarker";
import { LineLayer, Map, Scene } from "@antv/l7";

// 添加 L7 线图层
export const cityGeoJSON = {
  type: "FeatureCollection",
  features: [
    // Points
    {
      type: "Feature",
      properties: { name: "郑州", value: "27.1GB→21MB" },
      geometry: {
        type: "Point",
        coordinates: [113.63420948334027, 34.722505012304964]
      }
    },
    {
      type: "Feature",
      properties: { name: "洛阳", value: "27.1GB→21MB" },
      geometry: {
        type: "Point",
        coordinates: [111.58855899044386, 33.99457933479026]
      }
    },
    {
      type: "Feature",
      properties: { name: "南阳", value: "27.1GB→21MB" },
      geometry: {
        type: "Point",
        coordinates: [112.853780219329, 33.38942352155681]
      }
    },
    {
      type: "Feature",
      properties: { name: "周口", value: "27.1GB→21MB" },
      geometry: {
        type: "Point",
        coordinates: [114.44466108211128, 33.442559768271124]
      }
    },
    {
      type: "Feature",
      properties: { name: "商丘", value: "27.1GB→21MB" },
      geometry: {
        type: "Point",
        coordinates: [115.78954217978878, 34.47009880009266]
      }
    },
    {
      type: "Feature",
      properties: { name: "北京", value: "27.1GB→21MB" },
      geometry: { type: "Point", coordinates: [116.407396, 39.9042] }
    },
    // LineStrings (郑州 -> others)
    {
      type: "Feature",
      properties: { from: "郑州", to: "洛阳" },
      geometry: {
        type: "LineString",
        coordinates: [
          [113.63420948334027, 34.722505012304964],
          [111.58855899044386, 33.99457933479026]
        ]
      }
    },
    {
      type: "Feature",
      properties: { from: "郑州", to: "南阳" },
      geometry: {
        type: "LineString",
        coordinates: [
          [113.63420948334027, 34.722505012304964],
          [112.853780219329, 33.38942352155681]
        ]
      }
    },
    {
      type: "Feature",
      properties: { from: "郑州", to: "周口" },
      geometry: {
        type: "LineString",
        coordinates: [
          [113.63420948334027, 34.722505012304964],
          [114.44466108211128, 33.442559768271124]
        ]
      }
    },
    {
      type: "Feature",
      properties: { from: "郑州", to: "商丘" },
      geometry: {
        type: "LineString",
        coordinates: [
          [113.63420948334027, 34.722505012304964],
          [115.78954217978878, 34.47009880009266]
        ]
      }
    },
    {
      type: "Feature",
      properties: { from: "郑州", to: "北京" },
      geometry: {
        type: "LineString",
        coordinates: [
          [113.63420948334027, 34.722505012304964],
          [116.407396, 39.9042]
        ]
      }
    }
  ]
};

export const addL7LineLayer = () => {
  const map = window.maplibre;

  const scene = new Scene({
    id: "map",
    map: new Map({
      mapInstance: map
    })
  });

  scene.on("loaded", () => {
    const data = cityGeoJSON.features
      .filter(f => f.geometry.type === "LineString")
      .map(f => {
        const [lng1, lat1] = f.geometry.coordinates[0] as number[];
        const [lng2, lat2] = f.geometry.coordinates[1] as number[];
        return { lng1, lat1, lng2, lat2 };
      });

    const lineLayer = new LineLayer({
      blend: "normal"
    })
      .source(data, {
        parser: {
          type: "json",
          x: "lng1",
          y: "lat1",
          x1: "lng2",
          y1: "lat2"
        }
      })
      .size(3)
      .shape("arc3d")
      .color("#00FFFF")
      .animate({
        interval: 0.5, // 动画帧间隔（越小越顺滑）
        trailLength: 3, // 拖尾长度（越大拖尾越明显）
        duration: 3 // 一个周期耗时（秒）
      })
      .style({
        // opacity: 1,
        // segmentNumber: 30,
        lineTexture: false,
        iconStep: 30,
        texture: "/static/images/light-beam.png",
        textureBlend: "replace"
        // sourceColor: "#80BCE1",
        // targetColor: "#00FFFF",
        // linearDir: "horizontal"
      });

    scene.addLayer(lineLayer);
  });
};

export const addSituation = () => {
  // 添加连线
  addL7LineLayer();

  const cityPointFeatures = cityGeoJSON.features.filter(
    f => f.geometry.type === "Point"
  );
  // 添加地市图标
  addMarkersFromGeoJSON(
    window.maplibre,
    {
      type: "FeatureCollection",
      features: cityPointFeatures as any
    },
    "YWJ"
  );

  // 添加卫星图标
  addMarkersFromGeoJSON(
    window.maplibre,
    {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            name: "郑州"
          },
          geometry: {
            coordinates: [113.63420948334027, 34.722505012304964],
            type: "Point"
          }
        }
      ]
    },
    "WX"
  );
};
