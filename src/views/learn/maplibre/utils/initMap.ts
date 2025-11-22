import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export default function initMap() {
  const { center } = GLOBLALCONFIG.maplibreConfig;

  const map = new maplibregl.Map({
    container: "map",
    zoom: 7.5,
    center: [113.80779068772745, 34.08694333346739],
    pitch: 0,
    bearing: 0,
    style: {
      version: 8,
      // projection: {
      //   type: "globe"
      // },
      sources: {
        satellite: {
          url: "https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=WhCbQAvBcCVMAiyUARIu",
          type: "raster"
        }
      },
      layers: [
        {
          id: "satellite",
          type: "raster",
          source: "satellite"
        }
      ]
      // sky: {
      //   "atmosphere-blend": [
      //     "interpolate",
      //     ["linear"],
      //     ["zoom"],
      //     0,
      //     1,
      //     5,
      //     1,
      //     7,
      //     1
      //   ]
      // },
      // light: {
      //   anchor: "map",
      //   position: [1.5, 90, 80]
      // }
    }
  });
  window.maplibre = map;
  map.on("load", () => {
    console.log("map loaded");
  });

  map.on("style.load", function () {
    console.log("style.load");
  });
}
