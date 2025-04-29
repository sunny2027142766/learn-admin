import maplibregl from "maplibre-gl";

const markers: maplibregl.Marker[] = [];

export function createCustomMarkerElement(label: string): HTMLElement {
  const el = document.createElement("div");
  el.className = "custom-marker";

  el.innerHTML = `
    <svg
        width="137"
        height="34"
        viewBox="0 0 137 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
    >
        <g id="&#230;&#146;&#146;&#231;&#130;&#185;">
            <path
                id="&#229;&#189;&#162;&#231;&#138;&#182; 1 &#230;&#139;&#183;&#232;&#180;&#157;"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M0.59375 2C0.59375 0.895431 1.48918 0 2.59375 0H116.546C117.651 0 118.546 0.895431 118.546 2V31.473C118.546 32.5776 117.651 33.473 116.546 33.473H9.39194C8.86151 33.473 8.3528 33.2623 7.97773 32.8872L1.17954 26.089C0.804463 25.714 0.59375 25.2053 0.59375 24.6748V2Z"
                fill="#08121A"
                fill-opacity="0.8"
            />
            <g id="Mask group">
                <mask
                    id="mask0_3084_7469"
                    style="mask-type: alpha"
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="119"
                    height="34"
                >
                    <path
                        id="&#229;&#189;&#162;&#231;&#138;&#182; 1 &#230;&#139;&#183;&#232;&#180;&#157;_2"
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M0.59375 2C0.59375 0.895431 1.48918 0 2.59375 0H116.546C117.651 0 118.546 0.895431 118.546 2V31.473C118.546 32.5776 117.651 33.473 116.546 33.473H9.39194C8.86151 33.473 8.3528 33.2623 7.97773 32.8872L1.17954 26.089C0.804463 25.714 0.59375 25.2053 0.59375 24.6748V2Z"
                        fill="#08121A"
                    />
                </mask>
                <g mask="url(#mask0_3084_7469)">
                    <path
                        id="&#229;&#189;&#162;&#231;&#138;&#182; 1 &#230;&#139;&#183;&#232;&#180;&#157;_3"
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M0.59375 2C0.59375 0.895431 1.48918 0 2.59375 0H116.546C117.651 0 118.546 0.895431 118.546 2V31.473C118.546 32.5776 117.651 33.473 116.546 33.473H9.39194C8.86151 33.473 8.3528 33.2623 7.97773 32.8872L1.17954 26.089C0.804463 25.714 0.59375 25.2053 0.59375 24.6748V2Z"
                        fill="url(#paint0_linear_3084_7469)"
                        fill-opacity="0.47"
                    />
                    <g
                        id="&#229;&#189;&#162;&#231;&#138;&#182; 1 &#230;&#139;&#183;&#232;&#180;&#157;_4"
                        filter="url(#filter0_f_3084_7469)"
                    >
                        <path
                            fill-rule="evenodd"
                            clip-rule="evenodd"
                            d="M0.59375 2C0.59375 0.895431 1.48918 0 2.59375 0H116.546C117.651 0 118.546 0.895431 118.546 2V31.473C118.546 32.5776 117.651 33.473 116.546 33.473H9.39195C8.86151 33.473 8.3528 33.2623 7.97773 32.8872L1.17954 26.089C0.804463 25.714 0.59375 25.2053 0.59375 24.6748V2Z"
                            stroke="#DA9E51"
                            stroke-opacity="0.47"
                            stroke-width="3"
                        />
                    </g>
                    <g id="Ellipse 303" filter="url(#filter1_f_3084_7469)">
                        <ellipse
                            cx="138.778"
                            cy="14.578"
                            rx="30.9502"
                            ry="11.7284"
                            fill="#FADA25"
                        />
                    </g>
                    <path
                        id="&#229;&#189;&#162;&#231;&#138;&#182; 1 &#230;&#139;&#183;&#232;&#180;&#157;_5"
                        d="M2.59375 1H116.546C117.098 1 117.546 1.44772 117.546 2V31.4727C117.546 32.0249 117.098 32.4727 116.546 32.4727H9.3916C9.15946 32.4726 8.93574 32.3921 8.75781 32.2461L8.68457 32.1797L1.88672 25.3818C1.69919 25.1943 1.59375 24.94 1.59375 24.6748V2C1.59375 1.44772 2.04147 1 2.59375 1Z"
                        stroke="url(#paint1_linear_3084_7469)"
                        stroke-opacity="0.91"
                        stroke-width="2"
                    />
                    <path
                        id="Rectangle 104"
                        opacity="0.76"
                        d="M162.132 32.6963L-32.4961 32.6963"
                        stroke="url(#paint2_linear_3084_7469)"
                        stroke-width="2"
                    />
                    <path
                        id="Rectangle 105"
                        opacity="0.76"
                        d="M141.175 0.705061L-53.4531 0.705078"
                        stroke="url(#paint3_linear_3084_7469)"
                        stroke-opacity="0.23"
                        stroke-width="2"
                    />
                </g>
            </g>
            <path
                id="&#229;&#189;&#162;&#231;&#138;&#182; 2"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M98.4648 1.47168H136.884L117.674 31.8869L98.4648 1.47168Z"
                fill="url(#paint4_linear_3084_7469)"
                fill-opacity="0.8"
            />
            <g
                id="&#229;&#189;&#162;&#231;&#138;&#182; 2 &#230;&#139;&#183;&#232;&#180;&#157; 2"
                filter="url(#filter2_f_3084_7469)"
            >
                <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M105.508 5.03711H129.845L117.676 24.3149L105.508 5.03711Z"
                    fill="#E27720"
                    fill-opacity="0.54"
                />
            </g>
            <path
                id="&#229;&#189;&#162;&#231;&#138;&#182; 2 &#230;&#139;&#183;&#232;&#180;&#157; 3"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M105.508 5.03711H129.845L117.676 24.3149L105.508 5.03711Z"
                fill="url(#paint5_linear_3084_7469)"
            />
            <foreignObject x="101.508" y="1.03711" width="32.3359" height="27.2773">
                <div
                    xmlns="http://www.w3.org/1999/xhtml"
                    style="
                        backdrop-filter: blur(0px);
                        clip-path: url(#bgblur_0_3084_7469_clip_path);
                        height: 100%;
                        width: 100%;
                    "
                ></div>
            </foreignObject>
            <path
                id="Vector"
                data-figma-bg-blur-radius="0"
                d="M0 29.6267L4.00465 33.6314H6.92666L0 26.8594V29.6267Z"
                fill="url(#paint6_linear_3084_7469)"
            />
        </g>
        <defs>
            <filter
                id="filter0_f_3084_7469"
                x="-4.90625"
                y="-5.5"
                width="128.953"
                height="44.4727"
                filterUnits="userSpaceOnUse"
                color-interpolation-filters="sRGB"
            >
                <feFlood flood-opacity="0" result="BackgroundImageFix" />
                <feBlend
                    mode="normal"
                    in="SourceGraphic"
                    in2="BackgroundImageFix"
                    result="shape"
                />
                <feGaussianBlur
                    stdDeviation="2"
                    result="effect1_foregroundBlur_3084_7469"
                />
            </filter>
            <filter
                id="filter1_f_3084_7469"
                x="79.2281"
                y="-25.7504"
                width="119.098"
                height="80.657"
                filterUnits="userSpaceOnUse"
                color-interpolation-filters="sRGB"
            >
                <feFlood flood-opacity="0" result="BackgroundImageFix" />
                <feBlend
                    mode="normal"
                    in="SourceGraphic"
                    in2="BackgroundImageFix"
                    result="shape"
                />
                <feGaussianBlur
                    stdDeviation="14.3"
                    result="effect1_foregroundBlur_3084_7469"
                />
            </filter>
            <filter
                id="filter2_f_3084_7469"
                x="101.508"
                y="1.03711"
                width="32.3359"
                height="27.2773"
                filterUnits="userSpaceOnUse"
                color-interpolation-filters="sRGB"
            >
                <feFlood flood-opacity="0" result="BackgroundImageFix" />
                <feBlend
                    mode="normal"
                    in="SourceGraphic"
                    in2="BackgroundImageFix"
                    result="shape"
                />
                <feGaussianBlur
                    stdDeviation="2"
                    result="effect1_foregroundBlur_3084_7469"
                />
            </filter>
            <clipPath
                id="bgblur_0_3084_7469_clip_path"
                transform="translate(-101.508 -1.03711)"
            >
                <path d="M0 29.6267L4.00465 33.6314H6.92666L0 26.8594V29.6267Z" />
            </clipPath>
            <linearGradient
                id="paint0_linear_3084_7469"
                x1="0.59375"
                y1="16.7365"
                x2="118.546"
                y2="16.7365"
                gradientUnits="userSpaceOnUse"
            >
                <stop stop-color="#3A5894" stop-opacity="0" />
                <stop offset="1" stop-color="#FFA835" />
            </linearGradient>
            <linearGradient
                id="paint1_linear_3084_7469"
                x1="0.501284"
                y1="36.9527"
                x2="5.00493"
                y2="9.66708"
                gradientUnits="userSpaceOnUse"
            >
                <stop offset="0.00720115" stop-color="#FFA23F" />
                <stop offset="1" stop-color="#DEA54F" stop-opacity="0" />
            </linearGradient>
            <linearGradient
                id="paint2_linear_3084_7469"
                x1="-32.4961"
                y1="33.1963"
                x2="162.132"
                y2="33.1963"
                gradientUnits="userSpaceOnUse"
            >
                <stop offset="0.268571" stop-color="#F5F351" stop-opacity="0" />
                <stop offset="0.426953" stop-color="#FBB94F" stop-opacity="0.5" />
                <stop offset="0.485" stop-color="#FFE6BF" />
                <stop offset="0.541283" stop-color="#FBB94F" stop-opacity="0.76" />
                <stop offset="0.767314" stop-color="#F5F351" stop-opacity="0" />
            </linearGradient>
            <linearGradient
                id="paint3_linear_3084_7469"
                x1="-53.4531"
                y1="1.20508"
                x2="141.175"
                y2="1.20506"
                gradientUnits="userSpaceOnUse"
            >
                <stop offset="0.268571" stop-color="#F5F051" stop-opacity="0" />
                <stop offset="0.426953" stop-color="#F59051" stop-opacity="0.5" />
                <stop offset="0.485" stop-color="#FFE8BF" />
                <stop offset="0.541283" stop-color="#FBA84F" stop-opacity="0.76" />
                <stop offset="0.767314" stop-color="#FBFB4F" stop-opacity="0" />
            </linearGradient>
            <linearGradient
                id="paint4_linear_3084_7469"
                x1="117.674"
                y1="1.47168"
                x2="117.674"
                y2="31.8869"
                gradientUnits="userSpaceOnUse"
            >
                <stop stop-color="#C55016" stop-opacity="0.57" />
                <stop offset="0.53" stop-color="#FF9932" />
                <stop offset="1" stop-color="#FFDD32" />
            </linearGradient>
            <linearGradient
                id="paint5_linear_3084_7469"
                x1="117.676"
                y1="5.03711"
                x2="117.676"
                y2="24.3149"
                gradientUnits="userSpaceOnUse"
            >
                <stop stop-color="#FFB940" />
                <stop offset="0.49" stop-color="#FBBF3F" />
                <stop offset="0.855" stop-color="white" />
            </linearGradient>
            <linearGradient
                id="paint6_linear_3084_7469"
                x1="-1.39734"
                y1="26.6422"
                x2="14.5874"
                y2="41.7389"
                gradientUnits="userSpaceOnUse"
            >
                <stop stop-color="#F3881C" />
                <stop offset="0.175991" stop-color="#FF9B36" />
                <stop offset="0.319931" stop-color="#FFE1BA" />
                <stop offset="0.50523" stop-color="#F3871C" />
            </linearGradient>
        </defs>
    </svg>
    <div class="marker-text">${label}</div>
    `;

  return el;
}

export function addMarkersFromGeoJSON(
  map: maplibregl.Map,
  geojson: GeoJSON.FeatureCollection
) {
  clearAllMarkers(); // 添加前清空已有

  geojson.features.forEach(feature => {
    // TODO: 这里暂时取properties的center 坐标
    const coords = feature.properties?.center as [number, number];
    const label = feature.properties?.name || "未命名";

    const element = createCustomMarkerElement(label);

    const marker = new maplibregl.Marker({
      element,
      subpixelPositioning: true,
      anchor: "bottom-left", // 让左下角对准坐标
      offset: [10, 0] // 微调让三角形尖端正好落在坐标上
    })
      .setLngLat(coords)
      .addTo(map);

    markers.push(marker);
  });

  // 初始判断是否显示
  updateMarkerVisibility(map.getZoom());

  // 监听 zoom 事件
  map.on("zoom", () => {
    updateMarkerVisibility(map.getZoom());
  });
}

// 控制 Marker 显隐
function updateMarkerVisibility(zoom: number) {
  console.log("zoom", zoom);
  markers.forEach(marker => {
    const el = marker.getElement();
    el.style.display = zoom >= 3 ? "block" : "none";
  });
}

// 删除所有 marker
export function clearAllMarkers() {
  markers.forEach(marker => marker.remove());
  markers.length = 0;
}
