"use client";

import { useEffect, useRef, useState } from "react";
import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import { message } from "antd";

Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJhODUwOGNkNS0zMTcxLTQ0MWItOTUwYy04NTNiZjNlNDgyMTkiLCJpZCI6MzcwMDc4LCJpYXQiOjE3NjU4NTg0MzR9.Fm4O3_VjyKQ5uPNTRt38X7NIuTn1p5gXp1XO2VQU6uI";
(window as any).CESIUM_BASE_URL = 
  "https://cdn.jsdelivr.net/npm/cesium@1.136.0/Build/Cesium/";

interface BuildingInfo {
  id: string;
  name: string;
  height: number | null;
  floors: number | null;
  area: number | null;
  type: string;
  status: string;
  longitude: number | null;
  latitude: number | null;
  address: string;
  dataSource: string;
  crs: string;
  updatedAt: string;
}

function extractBuildingInfo(feature: Cesium.Cesium3DTileFeature, position: Cesium.Cartesian3): BuildingInfo {
  const get = (key: string) => {
    try { return feature.getProperty(key); } catch { return undefined; }
  };

  const ids = feature.getPropertyIds();
  const props: Record<string, any> = {};
  ids.forEach((id) => { props[id] = get(id); });

  const name =
    get("name") ?? get("gml:name") ?? get("id") ?? get("building_id") ?? "—";
  const id =
    get("gml:id") ?? get("id") ?? get("building_id") ?? name;

  const rawHeight =
    get("bldg:measuredHeight") ?? get("height") ?? get("roofHeight") ??
    get("heightAboveGround") ?? get("z_max") ?? null;
  const height = rawHeight !== null && rawHeight !== undefined
    ? parseFloat(rawHeight) : null;

  const floors = height !== null ? Math.round(height / 3) : null;

  const rawArea = get("area") ?? get("footprintArea") ?? get("groundArea") ?? null;
  const area = rawArea !== null ? parseFloat(rawArea) : null;

  const type = get("class") ?? get("function") ?? get("usage") ?? "Building";
  const status = get("status") ?? "Đang sử dụng";

  const carto = Cesium.Cartographic.fromCartesian(position);
  const lon = Cesium.Math.toDegrees(carto.longitude);
  const lat = Cesium.Math.toDegrees(carto.latitude);

  const address =
    get("address") ?? get("addr") ?? get("streetAddress") ?? "Luxembourg";

  const dataSource = get("dataSource") ?? get("source") ?? "CityGML";
  const crs = get("crs") ?? get("srsName") ?? "EPSG:4326";
  const updatedAt =
    get("updatedAt") ?? get("lastModified") ?? get("creationDate") ??
    new Date().toLocaleDateString("vi-VN");

  return { id, name, height, floors, area, type, status,
    longitude: lon, latitude: lat, address, dataSource, crs, updatedAt };
}

const BuildingPopup = ({
  info,
  onClose,
}: {
  info: BuildingInfo;
  onClose: () => void;
}) => {
  const fmt = (v: number | null, decimals = 2) =>
    v !== null ? v.toFixed(decimals) : "—";

  return (
    <div style={{
      position: "fixed",
      top: 16,
      right: 16,
      width: 360,
      background: "#1a2332",
      borderRadius: 16,
      overflow: "hidden",
      fontFamily: "sans-serif",
      fontSize: 13,
      color: "#e0e6f0",
      border: "0.5px solid rgba(255,255,255,0.1)",
      boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
      zIndex: 1000,
    }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "14px 16px",
        background: "#1e2c40",
        borderBottom: "0.5px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 10,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <img src="https://assets.yoolife.com.vn/yootek/1779681147170-7120.png"/>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: "#fff",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {info.name}
          </p>
          <p style={{ margin: "2px 0 0", fontSize: 10, color: "#7a9ab0",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {info.id}
          </p>
        </div>
        <button
          onClick={onClose}
          style={{
            marginLeft: "auto", cursor: "pointer",
            width: 28, height: 28, borderRadius: "50%",
            background: "rgba(255,255,255,0.08)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#aaa", fontSize: 18, flexShrink: 0,
            border: "none", lineHeight: 1,
          }}
        >×</button>
      </div>

      {[
        {
          title: "✦ Thông tin chung",
          rows: [
            ["ID", info.id.length > 24 ? info.id.slice(0, 24) + "…" : info.id],
            ["Chiều cao", info.height !== null ? `${fmt(info.height)} m` : "—"],
            ["Số tầng (ước tính)", info.floors !== null ? `~ ${info.floors} tầng` : "—"],
            ["Diện tích", info.area !== null ? `~ ${info.area.toLocaleString()} m²` : "—"],
            ["Loại công trình", info.type],
            ["Trạng thái", info.status, "badge"],
          ],
        },
        {
          title: "✦ Thông tin vị trí",
          rows: [
            ["Kinh độ", info.longitude !== null ? info.longitude.toFixed(7) : "—"],
            ["Vĩ độ", info.latitude !== null ? info.latitude.toFixed(7) : "—"],
            ["Địa chỉ (ước tính)", info.address],
          ],
        },
        {
          title: "✦ Thông tin GIS",
          rows: [
            ["Tên", info.name],
            ["Nguồn dữ liệu", info.dataSource],
            ["Hệ quy chiếu", info.crs],
            ["Ngày cập nhật", info.updatedAt],
          ],
        },
      ].map((section) => (
        <div key={section.title}>
          <p style={{
            margin: 0, padding: "10px 16px 6px",
            fontSize: 11, fontWeight: 500, color: "#5bc8a8",
            letterSpacing: "0.5px", textTransform: "uppercase",
          }}>
            {section.title}
          </p>
          <div style={{
            margin: "0 12px 8px",
            background: "#14202e",
            borderRadius: 10,
            border: "0.5px solid rgba(255,255,255,0.07)",
            overflow: "hidden",
          }}>
            {section.rows.map(([label, value, type], i) => (
              <div key={label} style={{
                display: "flex", justifyContent: "space-between",
                alignItems: "center", padding: "8px 12px",
                borderBottom: i < section.rows.length - 1
                  ? "0.5px solid rgba(255,255,255,0.05)" : "none",
                gap: 12,
              }}>
                <span style={{ color: "#7a9ab0", fontSize: 12, whiteSpace: "nowrap" }}>
                  {label}
                </span>
                {type === "badge" ? (
                  <span style={{
                    background: "rgba(91,200,168,0.15)",
                    color: "#5bc8a8", borderRadius: 20,
                    padding: "2px 8px", fontSize: 11,
                    display: "flex", alignItems: "center", gap: 4,
                  }}>
                    <span style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: "#5bc8a8", flexShrink: 0,
                    }} />
                    {value}
                  </span>
                ) : (
                  <span style={{
                    color: "#d4e4f0", fontSize: 12,
                    textAlign: "right", wordBreak: "break-all",
                  }}>
                    {value}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div style={{ height: 8 }} />
    </div>
  );
};

const CesiumCityGml = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const tilesetRef = useRef<Cesium.Cesium3DTileset | null>(null);
  const lastFeatureRef = useRef<Cesium.Cesium3DTileFeature | null>(null);

  const [selectedBuilding, setSelectedBuilding] = useState<BuildingInfo | null>(null);

  useEffect(() => {
    const initTileset = async () => {
      if (!containerRef.current) return;

      let cancelled = false;

      const viewer = new Cesium.Viewer(containerRef.current, {
        baseLayerPicker: false,
        timeline: false,
        animation: false,
        geocoder: false,
        homeButton: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        requestRenderMode: false,
        maximumRenderTimeChange: Infinity,
        contextOptions: { webgl: { alpha: true } },
        infoBox: false,
        selectionIndicator: false,
        terrainProvider: await Cesium.CesiumTerrainProvider.fromUrl(
          "https://assets.yoolife.com.vn/MNT_Lidar2024"
        ),
      });
      viewerRef.current = viewer;
      viewer.scene.globe.depthTestAgainstTerrain = false;
      viewer.scene.globe.enableLighting = false;

      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

      const credit = viewer.cesiumWidget.creditContainer as HTMLElement;
      credit.style.display = "none";

      const collection = new Cesium.PrimitiveCollection();
      viewer.scene.primitives.add(collection);

      (async () => {
        try {
          const urls = [
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Luxembourg/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Winseler/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Ell/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Pétange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Mertzig/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Esch_sur_Alzette/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Beaufort/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Sanem/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bous-Waldbredimus/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Steinfort/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Leudelange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Habscht/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Vichten/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Sandweiler/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Esch-sur-Sure/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Berdorf/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Colmar-Berg/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Mondorf-les-Bains/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bourscheid/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Walferdange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Nommern/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Mersch/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Vianden/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Wiltz/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Biwer/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Echternach/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Goesdorf/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Mertert/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Junglinster/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Weiswampach/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Reisdorf/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Roeser/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Putscheid/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Remich/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Lorentzweiler/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Steinsel/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Schieren/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Betzdorf/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Schifflange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Dippach/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Schuttrange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Hesperange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Saeul/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Kiischpelt/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Lac-de-la-Haute-Sure/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Kopstal/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Feulen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bettembourg/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Fischbach/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Stadtbredimus/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Käerjeng/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bertrange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Kehlen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Weiler-la-Tour/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Dudelange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Lintgen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Grevenmacher/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Differdange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Garnich/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Contern/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bech/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Boulaide/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Wincrange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Lenningen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Strassen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Useldange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Frisange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Waldbillig/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Rumelange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Koerich/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Helperknapp/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Kayl/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Reckange-sur-Mess/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Rambrouch/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Dalheim/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Niederanven/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Mamer/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Beaufort/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Redange-Attert/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Vallee-de-lErnz/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Tandel/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Manternach/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Schengen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bissen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Clervaux/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Wormeldange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Ettelbruck/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Rosport-Mompach/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Mondercange/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Beckerich/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Heffingen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Troisvierges/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Groussbus-Wal/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Consdorf/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Larochette/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Preizerdaul/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Erpeldange-sur-Sure/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Bettendorf/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Diekirch/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Parc-Hosingen/tileset.json",
            "https://assets.yoolife.com.vn/ACT2023v2_bati3d_Flaxweiler/tileset.json",
          ];

          const results = await Promise.allSettled(
            urls.map((url) => Cesium.Cesium3DTileset.fromUrl(url)),
          );

          if (cancelled || viewer.isDestroyed()) return;

          const loadedTilesets: Cesium.Cesium3DTileset[] = [];

          results.forEach((result, i) => {
            if (result.status === "fulfilled") {
              const tileset = result.value;

              collection.add(tileset);
              loadedTilesets.push(tileset);
              viewer.scene.requestRender();
            } else {
              console.warn(`Failed to load tileset [${i}]:`, result.reason);
            }
          });

          if (loadedTilesets.length === 0) {
            console.error("Không load được tileset nào.");
            return;
          }

          tilesetRef.current = loadedTilesets[0];

          const allCenters = loadedTilesets.map((t) => t.boundingSphere.center);
          const combinedCenter = allCenters.reduce(
            (acc, c) => Cesium.Cartesian3.add(acc, c, new Cesium.Cartesian3()),
            new Cesium.Cartesian3(),
          );
          Cesium.Cartesian3.divideByScalar(
            combinedCenter,
            loadedTilesets.length,
            combinedCenter,
          );

          const maxRadius = Math.max(
            ...loadedTilesets.map((t) => t.boundingSphere.radius),
          );
          const combinedSphere = new Cesium.BoundingSphere(
            combinedCenter,
            maxRadius,
          );
          const firstTileset = loadedTilesets[0];

          viewer.camera.flyToBoundingSphere(firstTileset.boundingSphere, {
            duration: 0,
            offset: new Cesium.HeadingPitchRange(0, -0.5, firstTileset.boundingSphere.radius),
          });
        } catch (err) {
          if (!cancelled) console.error("err:", err);
        }
      })();

      let lastFeature: Cesium.Cesium3DTileFeature | null = null;
      handler.setInputAction((movement: any) => {
        const picked = viewer.scene.pick(movement.position);

        const propertyIds = picked?.getPropertyIds();

        if (propertyIds) {
          const properties: Record<string, any> = {};
          propertyIds.forEach((id: any) => {
            properties[id] = picked.getProperty(id);
          });

          console.table(properties);
        }

        if (lastFeatureRef.current) {
          lastFeatureRef.current.color = Cesium.Color.WHITE;
          lastFeatureRef.current = null;
        }

        if (!Cesium.defined(picked) || !(picked instanceof Cesium.Cesium3DTileFeature)) {
          setSelectedBuilding(null);
          return;
        }

        picked.color = Cesium.Color.fromCssColorString("#5bc8a8").withAlpha(0.9);
        lastFeatureRef.current = picked;
        viewer.scene.requestRender();

        // Lấy vị trí world của điểm click
        const worldPos = viewer.scene.pickPosition(movement.position);
        if (!Cesium.defined(worldPos)) return;

        // Trích xuất thông tin & cập nhật state
        const info = extractBuildingInfo(picked, worldPos);
        setSelectedBuilding(info);
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      return () => {
        cancelled = true;

        if (viewerRef.current && !viewerRef.current.isDestroyed()) {
          viewerRef.current.destroy();
        }

        viewerRef.current = null;
        tilesetRef.current = null;
      };
    };

    initTileset();
  }, []);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {selectedBuilding && (
        <BuildingPopup
          info={selectedBuilding}
          onClose={() => {
            setSelectedBuilding(null);
            if (lastFeatureRef.current) {
              lastFeatureRef.current.color = Cesium.Color.WHITE;
              lastFeatureRef.current = null;
              viewerRef.current?.scene.requestRender();
            }
          }}
        />
      )}
    </div>
  );
};

export default CesiumCityGml;