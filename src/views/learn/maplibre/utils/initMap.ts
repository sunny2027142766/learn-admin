import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export default function initMap() {
  const { center } = GLOBLALCONFIG.maplibreConfig;

  const map = new maplibregl.Map({
    container: "map",
    zoom: 14.2,
    center: [120.0867275247374, 27.793989294965243],
    pitch: 60,
    bearing: 0,
    // style: "/public/styles/map-style-bing.json"
    style: {
      version: 8,
      projection: {
        type: "globe"
      },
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
