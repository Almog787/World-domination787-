import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  Eye,
  Handshake,
  Layers,
  MapPin,
  Radar,
  Swords,
} from 'lucide-react';
import { ISRAEL_HOMELAND_SETTLEMENTS } from '../data/middleEastData';
import { MIDDLE_EAST_BOUNDARIES } from '../data/middleEastBoundaries';
import {
  INLAND_WATER_BODIES,
  MAJOR_RIVERS,
  SEA_LABELS,
  SURROUNDING_LANDMASSES,
} from '../data/middleEastBasemap';
import {
  CommandTab,
  DiplomaticRelation,
  MapArcFlow,
  MapChoroplethMode,
  Nation,
  TelegraphedIntent,
} from '../types/game';
import { formatIntelRange, isNationAdjacentToControlled } from '../engine/gameEngine';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getNationCapital,
  getNationName,
  localizeEngineText,
  RELATION_LABELS,
  SEA_LABEL_EN,
  SETTLEMENT_EN,
} from '../i18n/locale';

interface MiddleEastMapProps {
  nations: Nation[];
  selectedNationId: string;
  airDefenseLevel: number;
  mapArcFlows?: MapArcFlow[];
  telegraphedIntents?: TelegraphedIntent[];
  onSelectNation: (nationId: string) => void;
  onQuickTabJump?: (tab: CommandTab) => void;
}

const REGION_CENTER: [number, number] = [30.6, 42.0];
const REGION_ZOOM = 5;
const ISRAEL_CENTER: [number, number] = [31.68, 35.16];
const ISRAEL_ZOOM = 8;
const MAP_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [8, 12],
  [47, 68],
];

type MapLayerMode = 'atlas' | 'tactical' | 'osm';

const CHOROPLETH_MODES: { id: MapChoroplethMode; labelHe: string; labelEn: string }[] = [
  { id: 'DIPLOMATIC', labelHe: 'מדיני', labelEn: 'Diplomatic' },
  { id: 'INTEL_FOG', labelHe: 'ערפל מודיעין', labelEn: 'Intel Fog' },
  { id: 'THREAT_PROXY', labelHe: 'איום וציר', labelEn: 'Threat & Axis' },
  { id: 'ECONOMY_INTEGRATION', labelHe: 'כלכלה וייצוב', labelEn: 'Economy & Control' },
];

const RELATION_TEXT_COLOR: Record<DiplomaticRelation, string> = {
  SOVEREIGN: 'text-blue-700',
  CONQUERED: 'text-sky-700',
  ALLIED: 'text-emerald-700',
  PEACE: 'text-teal-700',
  NEUTRAL: 'text-slate-600',
  HOSTILE: 'text-amber-700',
  WAR: 'text-rose-700',
};

/**
 * Samples a curved quadratic Bézier polyline between two geographic points.
 * Uses a perpendicular normal offset; flips sign on dominant East-West axes
 * when perpLat < 0 so East-West corridors (e.g. Israel-Iran) arc cleanly northward.
 */
function sampleQuadraticBezierLatLngs(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  curvature = 0.22,
  segments = 24
): [number, number][] {
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const midLat = (from.lat + to.lat) * 0.5;
  const midLng = (from.lng + to.lng) * 0.5;

  let perpLat = -dLng * curvature;
  let perpLng = dLat * curvature;

  if (Math.abs(dLng) > Math.abs(dLat) && perpLat < 0) {
    perpLat = -perpLat;
    perpLng = -perpLng;
  }

  const ctrlLat = midLat + perpLat;
  const ctrlLng = midLng + perpLng;

  const pts: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const inv = 1 - t;
    const lat = inv * inv * from.lat + 2 * inv * t * ctrlLat + t * t * to.lat;
    const lng = inv * inv * from.lng + 2 * inv * t * ctrlLng + t * t * to.lng;
    pts.push([lat, lng]);
  }
  return pts;
}

function getPolygonStyle(
  nation: Nation,
  isSelected: boolean,
  isHovered: boolean,
  zoom: number,
  warPulseOn: boolean,
  layerMode: MapLayerMode,
  choroplethMode: MapChoroplethMode
): L.PathOptions {
  let fill = '#64748b';
  let stroke = '#334155';

  if (choroplethMode === 'INTEL_FOG') {
    if (nation.id === 'israel' || nation.relation === 'CONQUERED') {
      fill = '#0284c7';
      stroke = '#0369a1';
    } else {
      const clarity = nation.intelClarityPct ?? 45;
      if (clarity >= 85 || nation.spyNetworkPlanted) {
        fill = '#10b981';
        stroke = '#047857';
      } else if (clarity >= 60) {
        fill = '#0ea5e9';
        stroke = '#0369a1';
      } else if (clarity >= 40) {
        fill = '#f59e0b';
        stroke = '#b45309';
      } else {
        fill = '#475569';
        stroke = '#1e293b';
      }
    }
  } else if (choroplethMode === 'THREAT_PROXY') {
    if (nation.id === 'israel') {
      fill = '#2563eb';
      stroke = '#1d4ed8';
    } else if (nation.relation === 'CONQUERED') {
      fill = '#0284c7';
      stroke = '#0369a1';
    } else if (nation.aiPersonality === 'STRATEGIC_PATRON' || nation.relation === 'WAR') {
      fill = '#e11d48';
      stroke = warPulseOn ? '#881337' : '#be123c';
    } else if (nation.aiPersonality === 'PROXY_CELL' || nation.relation === 'HOSTILE') {
      fill = '#ea580c';
      stroke = '#c2410c';
    } else if (nation.relation === 'ALLIED' || nation.relation === 'PEACE') {
      fill = '#0d9488';
      stroke = '#0f766e';
    } else {
      fill = '#64748b';
      stroke = '#475569';
    }
  } else if (choroplethMode === 'ECONOMY_INTEGRATION') {
    if (nation.id === 'israel') {
      fill = '#1d4ed8';
      stroke = '#1e3a8a';
    } else if (nation.relation === 'CONQUERED') {
      const pac = nation.pacificationProgress ?? 0.15;
      if (pac >= 0.75) {
        fill = '#059669';
        stroke = '#047857';
      } else if (pac >= 0.45) {
        fill = '#0284c7';
        stroke = '#0369a1';
      } else {
        fill = '#d97706';
        stroke = '#b45309';
      }
    } else if (nation.tradeCorridorActive) {
      fill = '#10b981';
      stroke = '#047857';
    } else if (nation.gdpPerTurn >= 25) {
      fill = '#eab308';
      stroke = '#a16207';
    } else {
      fill = '#94a3b8';
      stroke = '#475569';
    }
  } else {
    // Classic DIPLOMATIC mode
    switch (nation.relation) {
      case 'SOVEREIGN':
        fill = '#2563eb';
        stroke = '#1d4ed8';
        break;
      case 'CONQUERED':
        fill = '#0284c7';
        stroke = '#0369a1';
        break;
      case 'ALLIED':
        fill = '#059669';
        stroke = '#047857';
        break;
      case 'PEACE':
        fill = '#0d9488';
        stroke = '#0f766e';
        break;
      case 'NEUTRAL':
        fill = '#64748b';
        stroke = '#475569';
        break;
      case 'HOSTILE':
        fill = '#d97706';
        stroke = '#b45309';
        break;
      case 'WAR':
        fill = '#e11d48';
        stroke = warPulseOn ? '#9f1239' : '#f43f5e';
        break;
    }
  }

  const baseWeight = Math.max(1.7, Math.min(3.4, zoom * 0.36));
  const warOpacityBoost = nation.relation === 'WAR' && warPulseOn ? 0.14 : 0;
  const baseFillBoost = layerMode === 'osm' ? 0 : 0.1;

  return {
    fillColor: fill,
    color: isSelected ? '#0f172a' : stroke,
    fillOpacity: Math.min(
      0.58,
      (isSelected ? 0.36 : isHovered ? 0.29 : 0.22) + baseFillBoost + warOpacityBoost
    ),
    opacity: isSelected ? 1 : nation.relation === 'WAR' ? 0.96 : 0.9,
    weight: isSelected ? baseWeight + 1.5 : isHovered ? baseWeight + 0.7 : baseWeight,
    lineJoin: 'round',
    lineCap: 'round',
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const MiddleEastMap: React.FC<MiddleEastMapProps> = ({
  nations,
  selectedNationId,
  airDefenseLevel,
  mapArcFlows = [],
  telegraphedIntents = [],
  onSelectNation,
  onQuickTabJump,
}) => {
  const { lang, tr } = useLanguage();
  const [mapMode, setMapMode] = useState<'REGION' | 'ISRAEL_ZOOM'>('REGION');
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [mapTypeId, setMapTypeId] = useState<MapLayerMode>('atlas');
  const [choroplethMode, setChoroplethMode] = useState<MapChoroplethMode>('DIPLOMATIC');
  const [showDefenseLayer, setShowDefenseLayer] = useState<boolean>(true);
  const [showSettlementLabels, setShowSettlementLabels] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(REGION_ZOOM);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [warPulseOn, setWarPulseOn] = useState<boolean>(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const arcsSvgRendererRef = useRef<L.SVG | null>(null);
  const osmTileLayerRef = useRef<L.TileLayer | null>(null);
  const basemapGroupRef = useRef<L.LayerGroup | null>(null);
  const polygonsGroupRef = useRef<L.LayerGroup | null>(null);
  const polygonByIdRef = useRef<Map<string, L.Polygon>>(new Map());
  const hydroGroupRef = useRef<L.LayerGroup | null>(null);
  const defenseGroupRef = useRef<L.LayerGroup | null>(null);
  const vectorGroupRef = useRef<L.LayerGroup | null>(null);
  const countryMarkersGroupRef = useRef<L.LayerGroup | null>(null);
  const settlementsGroupRef = useRef<L.LayerGroup | null>(null);

  const onSelectNationRef = useRef(onSelectNation);
  onSelectNationRef.current = onSelectNation;

  const selectedNation = useMemo(
    () => nations.find((n) => n.id === selectedNationId) || nations[0],
    [nations, selectedNationId]
  );

  const isSelectedAdjacent = useMemo(
    () =>
      selectedNation.id !== 'israel' &&
      selectedNation.relation !== 'CONQUERED' &&
      isNationAdjacentToControlled(selectedNation.id, nations),
    [selectedNation, nations]
  );

  const controlledCount = useMemo(
    () => nations.filter((n) => n.id === 'israel' || n.relation === 'CONQUERED').length,
    [nations]
  );

  const telegraphedByNationId = useMemo(() => {
    const map = new Map<string, TelegraphedIntent>();
    for (const item of telegraphedIntents) {
      if (!map.has(item.nationId)) {
        map.set(item.nationId, item);
      }
    }
    return map;
  }, [telegraphedIntents]);

  const hasWarNations = useMemo(() => nations.some((n) => n.relation === 'WAR'), [nations]);

  useEffect(() => {
    if (!hasWarNations) {
      setWarPulseOn(false);
      return;
    }
    const timer = window.setInterval(() => {
      setWarPulseOn((p) => !p);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasWarNations]);

  const visibleSettlements = useMemo(() => {
    if (mapMode === 'ISRAEL_ZOOM' || currentZoom >= 8) {
      return ISRAEL_HOMELAND_SETTLEMENTS;
    }
    return [];
  }, [mapMode, currentZoom]);

  // Initialize self-contained Leaflet Map once (Zero external API required)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: REGION_CENTER,
      zoom: REGION_ZOOM,
      minZoom: 4,
      maxZoom: 13,
      maxBounds: MAP_MAX_BOUNDS,
      maxBoundsViscosity: 0.85,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: false,
    });

    const basemapPane = map.createPane('basemapPane');
    basemapPane.style.zIndex = '220';
    basemapPane.style.pointerEvents = 'none';

    const hydroPane = map.createPane('hydroPane');
    hydroPane.style.zIndex = '430';
    hydroPane.style.pointerEvents = 'none';

    const radarPane = map.createPane('radarPane');
    radarPane.style.zIndex = '450';
    radarPane.style.pointerEvents = 'none';

    const arcsPane = map.createPane('arcsPane');
    arcsPane.style.zIndex = '460';
    arcsPane.style.pointerEvents = 'none';

    canvasRendererRef.current = L.canvas({ padding: 0.5 });
    arcsSvgRendererRef.current = L.svg({ pane: 'arcsPane' });

    L.control.zoom({ position: 'topleft' }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map);

    const basemapGroup = L.layerGroup().addTo(map);
    const polygonsGroup = L.layerGroup().addTo(map);
    const hydroGroup = L.layerGroup().addTo(map);
    const defenseGroup = L.layerGroup().addTo(map);
    const vectorGroup = L.layerGroup().addTo(map);
    const countryMarkersGroup = L.layerGroup().addTo(map);
    const settlementsGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    basemapGroupRef.current = basemapGroup;
    polygonsGroupRef.current = polygonsGroup;
    hydroGroupRef.current = hydroGroup;
    defenseGroupRef.current = defenseGroup;
    vectorGroupRef.current = vectorGroup;
    countryMarkersGroupRef.current = countryMarkersGroup;
    settlementsGroupRef.current = settlementsGroup;

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      canvasRendererRef.current = null;
      arcsSvgRendererRef.current = null;
      osmTileLayerRef.current = null;
      basemapGroupRef.current = null;
      polygonsGroupRef.current = null;
      polygonByIdRef.current.clear();
      hydroGroupRef.current = null;
      defenseGroupRef.current = null;
      vectorGroupRef.current = null;
      countryMarkersGroupRef.current = null;
      settlementsGroupRef.current = null;
    };
  }, []);

  // Render Zero-API Built-in Cartographic Vector Basemap + Optional OpenStreetMap Overlay
  useEffect(() => {
    const map = mapRef.current;
    const basemapGroup = basemapGroupRef.current;
    const hydroGroup = hydroGroupRef.current;
    if (!map || !basemapGroup || !hydroGroup) return;

    basemapGroup.clearLayers();
    hydroGroup.clearLayers();

    if (osmTileLayerRef.current) {
      map.removeLayer(osmTileLayerRef.current);
      osmTileLayerRef.current = null;
    }

    const isTactical = mapTypeId === 'tactical';
    const isOsm = mapTypeId === 'osm';

    const landFill = isTactical ? '#f8fafc' : '#f4efe3';
    const landStroke = isTactical ? '#94a3b8' : '#b7c2cd';
    const waterColor = isTactical ? '#bae6fd' : '#c7e2f8';
    const riverColor = isTactical ? '#7dd3fc' : '#8ecae6';
    const gridColor = isTactical ? '#cbd5e1' : '#b6d2e8';

    for (let lat = 10; lat <= 45; lat += 5) {
      L.polyline(
        [
          [lat, 10],
          [lat, 70],
        ],
        {
          pane: 'basemapPane',
          color: gridColor,
          weight: 0.7,
          opacity: isOsm ? 0 : 0.45,
          dashArray: '4 4',
          interactive: false,
        }
      ).addTo(basemapGroup);
    }
    for (let lng = 15; lng <= 65; lng += 5) {
      L.polyline(
        [
          [8, lng],
          [48, lng],
        ],
        {
          pane: 'basemapPane',
          color: gridColor,
          weight: 0.7,
          opacity: isOsm ? 0 : 0.45,
          dashArray: '4 4',
          interactive: false,
        }
      ).addTo(basemapGroup);
    }

    SURROUNDING_LANDMASSES.forEach((land) => {
      const rings: L.LatLngExpression[][] = land.rings.map((r) =>
        r.map((p) => [p.lat, p.lng] as [number, number])
      );
      L.polygon(rings, {
        pane: 'basemapPane',
        smoothFactor: 0,
        fillColor: landFill,
        fillOpacity: isOsm ? 0 : 1,
        color: landStroke,
        weight: 1.1,
        opacity: isOsm ? 0 : 0.9,
        interactive: false,
      }).addTo(basemapGroup);
    });

    if (!isOsm) {
      Object.values(MIDDLE_EAST_BOUNDARIES).forEach((territoryPolygons) => {
        const rings: L.LatLngExpression[][] = territoryPolygons.map((ring) =>
          ring.map((p) => [p.lat, p.lng] as [number, number])
        );
        L.polygon(rings, {
          pane: 'basemapPane',
          smoothFactor: 0,
          fillColor: isTactical ? '#ffffff' : '#faf6ed',
          fillOpacity: 1,
          stroke: false,
          interactive: false,
        }).addTo(basemapGroup);
      });
    }

    if (!isOsm) {
      INLAND_WATER_BODIES.forEach((water) => {
        L.polygon(
          water.ring.map((p) => [p.lat, p.lng] as [number, number]),
          {
            pane: 'hydroPane',
            smoothFactor: 0,
            fillColor: waterColor,
            fillOpacity: 0.95,
            color: '#60a5fa',
            weight: 1,
            interactive: false,
          }
        ).addTo(hydroGroup);
      });

      MAJOR_RIVERS.forEach((river) => {
        L.polyline(
          river.points.map((p) => [p.lat, p.lng] as [number, number]),
          {
            pane: 'hydroPane',
            color: riverColor,
            weight: river.weight,
            opacity: 0.88,
            interactive: false,
          }
        ).addTo(hydroGroup);
      });

      SEA_LABELS.forEach((sea) => {
        const seaName = lang === 'en' ? (SEA_LABEL_EN[sea.id] ?? sea.nameHe) : sea.nameHe;
        const icon = L.divIcon({
          className: 'custom-map-div-icon',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: `<div class="-translate-x-1/2 -translate-y-1/2 text-[11px] font-semibold tracking-wide text-sky-700/75 whitespace-nowrap pointer-events-none select-none" dir="${
            lang === 'en' ? 'ltr' : 'rtl'
          }">${escapeHtml(seaName)}</div>`,
        });
        L.marker([sea.lat, sea.lng], {
          icon,
          pane: 'hydroPane',
          interactive: false,
        }).addTo(hydroGroup);
      });
    } else {
      const osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
      });
      osmLayer.addTo(map);
      osmTileLayerRef.current = osmLayer;
    }
  }, [mapTypeId, lang]);

  // Camera sync on mode switch
  useEffect(() => {
    const map = mapRef.current;
    if (!map || cameraTrigger === 0) return;

    const targetCenter = mapMode === 'ISRAEL_ZOOM' ? ISRAEL_CENTER : REGION_CENTER;
    const targetZoom = mapMode === 'ISRAEL_ZOOM' ? ISRAEL_ZOOM : REGION_ZOOM;
    map.flyTo(targetCenter, targetZoom, { duration: 0.45 });
  }, [mapMode, cameraTrigger]);

  // Build exact country perimeter polygons on shared Canvas renderer
  useEffect(() => {
    const group = polygonsGroupRef.current;
    const canvasRenderer = canvasRendererRef.current;
    if (!group || !canvasRenderer) return;

    group.clearLayers();
    polygonByIdRef.current.clear();

    nations.forEach((nation) => {
      const rings: L.LatLngExpression[][] = nation.territoryPolygons.map((ring) =>
        ring.map((p) => [p.lat, p.lng] as [number, number])
      );

      const poly = L.polygon(rings, {
        renderer: canvasRenderer,
        smoothFactor: 0,
        ...getPolygonStyle(nation, false, false, REGION_ZOOM, false, 'atlas', 'DIPLOMATIC'),
      });

      poly.on('click', () => {
        onSelectNationRef.current(nation.id);
      });
      poly.on('mouseover', () => {
        setHoveredId(nation.id);
      });
      poly.on('mouseout', () => {
        setHoveredId((prev) => (prev === nation.id ? null : prev));
      });

      poly.addTo(group);
      polygonByIdRef.current.set(nation.id, poly);
    });
  }, [nations]);

  // Update polygon colors, Choropleth mode, border weights, and war pulse cleanly
  useEffect(() => {
    nations.forEach((nation) => {
      const poly = polygonByIdRef.current.get(nation.id);
      if (!poly) return;
      const isSelected = nation.id === selectedNationId;
      const isHovered = nation.id === hoveredId;
      poly.setStyle(
        getPolygonStyle(
          nation,
          isSelected,
          isHovered,
          currentZoom,
          warPulseOn,
          mapTypeId,
          choroplethMode
        )
      );
      if (isSelected || nation.id === 'israel' || nation.relation === 'WAR') {
        poly.bringToFront();
      }
    });
  }, [nations, selectedNationId, hoveredId, currentZoom, warPulseOn, mapTypeId, choroplethMode]);

  // Game Layer 2: Israel Air-Defense Radar Umbrella
  useEffect(() => {
    const group = defenseGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!showDefenseLayer) return;

    const defenseRadiusMeters = 28000 + airDefenseLevel * 5200;
    const nodes: { center: [number, number]; opacity: number; weight: number }[] = [
      { center: [32.95, 35.58], opacity: 0.09, weight: 1.4 },
      { center: [31.88, 35.15], opacity: 0.11, weight: 1.5 },
      { center: [31.05, 34.82], opacity: 0.09, weight: 1.4 },
    ];

    nodes.forEach((node) => {
      L.circle(node.center, {
        pane: 'radarPane',
        radius: defenseRadiusMeters,
        fillColor: '#0284c7',
        fillOpacity: node.opacity,
        color: '#0284c7',
        opacity: 0.5,
        weight: node.weight,
        interactive: false,
      }).addTo(group);
    });
  }, [showDefenseLayer, airDefenseLevel]);

  // Game Layer 3: Animated SVG Quadratic Bézier Arcs (non-interactive on arcsPane z=460)
  useEffect(() => {
    const group = vectorGroupRef.current;
    const arcsSvgRenderer = arcsSvgRendererRef.current;
    if (!group || !arcsSvgRenderer) return;
    group.clearLayers();

    const nationById = new Map(nations.map((n) => [n.id, n]));
    const israelCenter = { lat: 31.78, lng: 35.22 };

    // 3A. Turn AI / Proxy / Trade disruption animated arcs
    mapArcFlows.forEach((arc, index) => {
      const fromNation = nationById.get(arc.fromNationId);
      const toNation = nationById.get(arc.toNationId);
      if (!fromNation || !toNation) return;

      const fromPt = arc.fromNationId === 'israel' ? israelCenter : fromNation.centerLatLng;
      const toPt = arc.toNationId === 'israel' ? israelCenter : toNation.centerLatLng;
      const curvature = 0.22 + (index % 2) * 0.05;
      const arcLatLngs = sampleQuadraticBezierLatLngs(fromPt, toPt, curvature, 24);

      const strokeColor =
        arc.kind === 'ATTACK'
          ? '#e11d48'
          : arc.kind === 'PROXY_FUND'
            ? '#9333ea'
            : arc.kind === 'TRADE_DISRUPT'
              ? '#d97706'
              : '#059669';

      L.polyline(arcLatLngs, {
        renderer: arcsSvgRenderer,
        color: strokeColor,
        opacity: arc.kind === 'ALLY_TRADE' ? 0.55 : 0.85,
        weight: arc.kind === 'ALLY_TRADE' ? 2 : 2.6,
        dashArray: '8 6',
        className: `map-arc-flow map-arc-${arc.kind}`,
        interactive: false,
      }).addTo(group);
    });

    // 3B. Selected target operational vector arc
    if (selectedNation && selectedNation.id !== 'israel' && selectedNation.relation !== 'CONQUERED') {
      const isFriendly =
        selectedNation.relation === 'ALLIED' || selectedNation.relation === 'PEACE';
      const arcLatLngs = sampleQuadraticBezierLatLngs(
        israelCenter,
        selectedNation.centerLatLng,
        0.22,
        24
      );

      L.polyline(arcLatLngs, {
        renderer: arcsSvgRenderer,
        color: isFriendly ? '#059669' : '#ea580c',
        opacity: 0.92,
        weight: 2.9,
        dashArray: isFriendly ? '10 6' : '7 6',
        className: 'map-arc-flow map-arc-SELECTED',
        interactive: false,
      }).addTo(group);
    }
  }, [nations, selectedNation, mapArcFlows]);

  // Game Layer 4: Minimal Daylight Country Labels + Animated War Beacons + Telegraphing Markers
  useEffect(() => {
    const group = countryMarkersGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const filteredNations = nations.filter((n) =>
      mapMode === 'ISRAEL_ZOOM' ? n.id === 'gaza' || n.id === 'israel' : true
    );

    filteredNations.forEach((nation) => {
      const isSelected = nation.id === selectedNationId;
      const isIsrael = nation.id === 'israel';
      const isWar = nation.relation === 'WAR';
      const telegraph = telegraphedByNationId.get(nation.id);

      const pillClasses = isWar
        ? 'bg-rose-600 text-white border-rose-800 war-marker-glow'
        : isSelected
          ? 'bg-slate-900 text-white border-slate-950 scale-105 shadow-md'
          : isIsrael
            ? 'bg-blue-700 text-white border-blue-900'
            : nation.relation === 'CONQUERED'
              ? 'bg-sky-700 text-white border-sky-900'
              : nation.relation === 'ALLIED' || nation.relation === 'PEACE'
                ? 'bg-emerald-50/95 text-emerald-900 border-emerald-500'
                : nation.relation === 'HOSTILE'
                  ? 'bg-amber-50/95 text-amber-900 border-amber-500'
                  : 'bg-white/95 text-slate-800 border-slate-300';

      const warRingsHtml = isWar
        ? `<span class="pointer-events-none absolute top-1/2 left-1/2 w-12 h-12 rounded-full border-2 border-rose-600/80 war-shockwave"></span>
           <span class="pointer-events-none absolute top-1/2 left-1/2 w-12 h-12 rounded-full border border-amber-500/75 war-shockwave-delayed"></span>`
        : '';

      const warIconHtml = isWar
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="w-3 h-3 text-rose-100 shrink-0"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"></polyline><line x1="13" x2="19" y1="19" y2="13"></line><line x1="16" x2="20" y1="16" y2="20"></line><line x1="19" x2="21" y1="21" y2="19"></line><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"></polyline><line x1="5" x2="9" y1="14" y2="18"></line><line x1="7" x2="4" y1="17" y2="20"></line><line x1="3" x2="5" y1="19" y2="21"></line></svg>`
        : '';

      const nationName = getNationName(nation.id, nation.nameHe, lang);
      const telegraphSummary = telegraph ? localizeEngineText(telegraph.summaryHe, lang) : '';

      const telegraphBadgeHtml =
        telegraph && !isIsrael && nation.relation !== 'CONQUERED'
          ? `<span title="${escapeHtml(telegraphSummary)}" class="text-[9.5px] font-black px-1 rounded ${
              telegraph.severity === 'high'
                ? 'bg-amber-300 text-slate-950'
                : 'bg-slate-200 text-slate-800'
            }">!</span>`
          : '';

      const warLabel = lang === 'en' ? 'WAR' : 'מלחמה';
      const modeSubTagHtml =
        choroplethMode === 'INTEL_FOG' && !isIsrael && nation.relation !== 'CONQUERED'
          ? `<span class="text-[9.5px] opacity-90 font-mono tabular-nums">${nation.intelClarityPct ?? 45}%</span>`
          : choroplethMode === 'ECONOMY_INTEGRATION' && nation.relation === 'CONQUERED'
            ? `<span class="text-[9.5px] opacity-95 font-mono tabular-nums">${Math.round((nation.pacificationProgress ?? 0.15) * 100)}%</span>`
            : isWar
              ? `<span class="text-[9.5px] font-extrabold text-rose-100 whitespace-nowrap">· ${warLabel}</span>`
              : '';

      const icon = L.divIcon({
        className: 'custom-map-div-icon',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `
          <div class="relative -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center cursor-pointer select-none" dir="${
            lang === 'en' ? 'ltr' : 'rtl'
          }">
            ${warRingsHtml}
            <div class="relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border shadow-sm transition-transform duration-150 ${pillClasses}">
              ${warIconHtml}
              <span class="text-[11px] font-bold whitespace-nowrap">${escapeHtml(nationName)}</span>
              ${modeSubTagHtml}
              ${telegraphBadgeHtml}
            </div>
          </div>
        `,
      });

      const marker = L.marker([nation.centerLatLng.lat, nation.centerLatLng.lng], {
        icon,
        zIndexOffset: isWar ? 780 : isSelected ? 750 : isIsrael ? 600 : 500,
      });

      marker.on('click', () => {
        onSelectNationRef.current(nation.id);
      });

      marker.addTo(group);
    });
  }, [nations, selectedNationId, mapMode, choroplethMode, telegraphedByNationId, lang]);

  // Game Layer 5: Minimal Unified Homeland Settlements (Zoomed View - pure visual layer)
  useEffect(() => {
    const group = settlementsGroupRef.current;
    if (!group) return;
    group.clearLayers();

    visibleSettlements.forEach((settlement) => {
      const isJerusalem = settlement.id === 'jerusalem';
      const dotClass = isJerusalem
        ? 'w-3.5 h-3.5 bg-amber-500'
        : settlement.isMajor
          ? 'w-2.5 h-2.5 bg-blue-700'
          : 'w-2 h-2 bg-sky-600';

      const settlementName =
        lang === 'en' ? (SETTLEMENT_EN[settlement.id]?.name ?? settlement.nameHe) : settlement.nameHe;
      const settlementRegion =
        lang === 'en'
          ? (SETTLEMENT_EN[settlement.id]?.region ?? settlement.regionHe)
          : settlement.regionHe;

      const labelHtml = showSettlementLabels
        ? `<span class="text-[10px] font-bold text-slate-900 bg-white/95 border border-slate-300 px-1.5 py-0.5 rounded whitespace-nowrap shadow-sm">${escapeHtml(
            settlementName
          )}</span>`
        : '';

      const icon = L.divIcon({
        className: 'custom-map-div-icon',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `
          <div class="inline-flex items-center gap-1 -translate-x-1/2 -translate-y-1/2 cursor-pointer group" dir="${
            lang === 'en' ? 'ltr' : 'rtl'
          }">
            <span class="rounded-full border-2 border-white shadow-sm transition-transform duration-150 group-hover:scale-125 ${dotClass}"></span>
            ${labelHtml}
          </div>
        `,
      });

      const marker = L.marker([settlement.lat, settlement.lng], {
        icon,
        zIndexOffset: isJerusalem ? 800 : 650,
        title: `${settlementName} · ${settlementRegion}`,
      });

      const regionLabel = lang === 'en' ? 'Region' : 'אזור';
      const sovereignText =
        lang === 'en'
          ? 'Sovereign part of the State of Israel'
          : 'חלק ריבוני ממדינת ישראל';

      marker.bindPopup(
        `<div class="text-start text-slate-900 min-w-[165px] p-0.5" dir="${
          lang === 'en' ? 'ltr' : 'rtl'
        }">
          <div class="text-xs font-extrabold text-blue-900">${escapeHtml(settlementName)}</div>
          <div class="text-[11px] text-slate-700 mt-0.5">${regionLabel}: ${escapeHtml(settlementRegion)}</div>
          <div class="text-[10.5px] font-semibold text-blue-700 mt-1">${sovereignText}</div>
        </div>`,
        { closeButton: true }
      );

      marker.on('click', () => {
        onSelectNationRef.current('israel');
      });

      marker.addTo(group);
    });
  }, [visibleSettlements, showSettlementLabels, lang]);

  const selectedTelegraph = telegraphedByNationId.get(selectedNation.id);

  return (
    <div className="relative flex flex-col w-full h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Daylight Map & Choropleth Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 z-10">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMapMode('REGION');
              setCameraTrigger((c) => c + 1);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              mapMode === 'REGION'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {tr(
              `המזרח התיכון (${controlledCount}/${nations.length})`,
              `Middle East (${controlledCount}/${nations.length})`
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMapMode('ISRAEL_ZOOM');
              setCameraTrigger((c) => c + 1);
              onSelectNation('israel');
            }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              mapMode === 'ISRAEL_ZOOM'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {tr('גבולות ישראל', 'Israel Borders')}
          </button>

          <button
            type="button"
            onClick={() => setShowDefenseLayer((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              showDefenseLayer
                ? 'bg-sky-100 text-sky-800 border border-sky-300'
                : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            {tr('כיפת הגנה', 'Defense Shield')}
          </button>

          {(mapMode === 'ISRAEL_ZOOM' || currentZoom >= 8) && (
            <button
              type="button"
              onClick={() => setShowSettlementLabels((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                showSettlementLabels
                  ? 'bg-slate-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {tr('שמות יישובים', 'City Labels')}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* 4 Choropleth Analytical Views */}
          <div className="flex items-center gap-0.5 bg-white p-0.5 rounded-lg border border-slate-200">
            {CHOROPLETH_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChoroplethMode(m.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  choroplethMode === m.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lang === 'en' ? m.labelEn : m.labelHe}
              </button>
            ))}
          </div>

          {/* Zero-API Built-in Vector Basemap & Optional OSM Switcher */}
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
            <Layers className="w-3.5 h-3.5 text-slate-400 mx-1" />
            {[
              { id: 'atlas' as const, labelHe: 'אטלס', labelEn: 'Atlas' },
              { id: 'tactical' as const, labelHe: 'טקטי', labelEn: 'Tactical' },
              { id: 'osm' as const, labelHe: 'OSM', labelEn: 'OSM' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMapTypeId(mode.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  mapTypeId === mode.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lang === 'en' ? mode.labelEn : mode.labelHe}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Zero-API Self-Contained Map Canvas + Game Overlay Layer */}
      <div className="relative isolate flex-1 min-h-[280px] w-full">
        <div
          ref={mapContainerRef}
          className={`w-full h-full ${
            mapTypeId === 'tactical' ? 'bg-sky-100' : 'bg-[#cfe6fa]'
          }`}
        />

        {/* Selected Territory Compact Daylight Info Card */}
        <div
          key={selectedNation.id}
          className="animate-tabSwap absolute bottom-3 start-3 end-3 sm:start-auto sm:w-80 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-xl z-[900]"
        >
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                {getNationName(selectedNation.id, selectedNation.nameHe, lang)}
              </h3>
              <p className="text-xs text-slate-600">
                {tr('בירה:', 'Capital:')}{' '}
                {getNationCapital(selectedNation.id, selectedNation.capitalHe, lang)} ·{' '}
                <span className={`font-bold ${RELATION_TEXT_COLOR[selectedNation.relation]}`}>
                  {RELATION_LABELS[lang][selectedNation.relation]}
                </span>
              </p>
            </div>
            {selectedNation.id !== 'israel' && selectedNation.relation !== 'CONQUERED' && (
              <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded whitespace-nowrap">
                {isSelectedAdjacent
                  ? tr('גבול משותף', 'Shared Border')
                  : tr('טווח אווירי/ימי', 'Air/Sea Range')}
              </span>
            )}
          </div>

          {selectedTelegraph && (
            <div className="mb-2 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-900">
              {tr('מודיעין מקדים:', 'Early Intel:')}{' '}
              {localizeEngineText(selectedTelegraph.summaryHe, lang)}
            </div>
          )}

          {selectedNation.id === 'israel' ? (
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
              <span className="text-blue-700 font-semibold">
                {tr(
                  '14 ערים ויישובים מאוחדים בשליטה מלאה',
                  '14 cities & communities united under sovereignty'
                )}
              </span>
              {mapMode !== 'ISRAEL_ZOOM' && (
                <button
                  type="button"
                  onClick={() => {
                    setMapMode('ISRAEL_ZOOM');
                    setCameraTrigger((c) => c + 1);
                  }}
                  className="text-sky-700 hover:text-sky-800 font-bold underline cursor-pointer"
                >
                  {tr('התמקד בישראל', 'Focus on Israel')}
                </button>
              )}
            </div>
          ) : selectedNation.relation === 'CONQUERED' ? (
            <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs tabular-nums">
              <div className="flex items-center justify-between text-sky-700 font-semibold">
                <span>
                  {tr('הכנסה חודשית:', 'Monthly Yield:')} +
                  {Math.round(
                    selectedNation.gdpPerTurn * (selectedNation.pacificationProgress ?? 0.15)
                  )}{' '}
                  {tr('מיל׳ ₪', 'M ILS')}
                </span>
                <span>
                  {tr('ייצוב:', 'Control:')}{' '}
                  {Math.round((selectedNation.pacificationProgress ?? 0.15) * 100)}% / 85%
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600">
                <span>
                  {tr('חיל־מצב:', 'Garrison:')} {selectedNation.assignedGarrisonUnits ?? 0}/
                  {selectedNation.requiredGarrisonUnits ?? 2} {tr('חטיבות', 'brigades')}
                </span>
                {onQuickTabJump && (
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('ECONOMY')}
                    className="text-sky-700 hover:text-sky-800 font-bold underline cursor-pointer"
                  >
                    {tr('ניהול חיל־מצב', 'Manage Garrison')}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="bg-rose-50 border border-rose-200 rounded-lg py-1 px-1.5">
                  <div className="text-[10px] text-slate-600">
                    {tr('כוח צבאי', 'Military')}
                  </div>
                  <div className="text-xs font-bold text-rose-700">
                    {formatIntelRange(
                      selectedNation.militaryPower,
                      selectedNation.intelClarityPct ?? 45
                    )}
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg py-1 px-1.5">
                  <div className="text-[10px] text-slate-600">
                    {tr('סוללות והגנה', 'Defense / AA')}
                  </div>
                  <div className="text-xs font-bold text-amber-800">
                    {formatIntelRange(
                      selectedNation.defenseRating,
                      selectedNation.intelClarityPct ?? 45
                    )}{' '}
                    ({tr('נ״מ', 'AA')}{' '}
                    {formatIntelRange(
                      selectedNation.airDefense,
                      selectedNation.intelClarityPct ?? 45
                    )}
                    )
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg py-1 px-1.5">
                  <div className="text-[10px] text-slate-600">{tr('תל״ג', 'GDP')}</div>
                  <div className="text-xs font-bold text-emerald-700">
                    {selectedNation.gdpPerTurn} {tr('מיל׳', 'M')}
                  </div>
                </div>
              </div>

              {(selectedNation.spyNetworkPlanted ||
                selectedNation.electronicJammedTurnsLeft > 0 ||
                selectedNation.blockadedTurnsLeft > 0 ||
                selectedNation.cyberDisruptedTurnsLeft > 0 ||
                selectedNation.sanctionedTurnsLeft > 0) && (
                <div className="flex flex-wrap gap-2 text-[10.5px] font-semibold tabular-nums">
                  {selectedNation.spyNetworkPlanted && (
                    <span className="text-violet-700">
                      • {tr('רשת ריגול פעילה', 'Spy Network Active')}
                    </span>
                  )}
                  {selectedNation.electronicJammedTurnsLeft > 0 && (
                    <span className="text-indigo-700">
                      • {tr('שיתוק ל״א', 'EW Jammed')} ({selectedNation.electronicJammedTurnsLeft})
                    </span>
                  )}
                  {selectedNation.blockadedTurnsLeft > 0 && (
                    <span className="text-blue-700">
                      • {tr('סגר', 'Blockade')} ({selectedNation.blockadedTurnsLeft})
                    </span>
                  )}
                  {selectedNation.cyberDisruptedTurnsLeft > 0 && (
                    <span className="text-cyan-700">
                      • {tr('סייבר', 'Cyber')} ({selectedNation.cyberDisruptedTurnsLeft})
                    </span>
                  )}
                  {selectedNation.sanctionedTurnsLeft > 0 && (
                    <span className="text-amber-700">
                      • {tr('אמברגו', 'Embargo')} ({selectedNation.sanctionedTurnsLeft})
                    </span>
                  )}
                </div>
              )}

              {onQuickTabJump && (
                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('MILITARY')}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {tr('תקיפה', 'Strike')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('INTEL_CYBER')}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {tr('ריגול', 'Intel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('DIPLOMACY')}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    {tr('דיפלומטיה', 'Diplomacy')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Clean Daylight Map Legend synced to Choropleth Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-700">
        {choroplethMode === 'INTEL_FOG' ? (
          <div className="flex flex-wrap items-center gap-3.5 font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              {tr('חשיפה מלאה (85%+)', 'Full Clarity (85%+)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" />
              {tr('מודיעין חלקי (60%+)', 'Partial Intel (60%+)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
              {tr('ערפל כבד (40%+)', 'Heavy Fog (40%+)')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-600 inline-block" />
              {tr('חוסר בהירות (<40%)', 'Low Visibility (<40%)')}
            </span>
          </div>
        ) : choroplethMode === 'THREAT_PROXY' ? (
          <div className="flex flex-wrap items-center gap-3.5 font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" />
              {tr('איום מרכזי / מלחמה', 'Primary Threat / War')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-orange-600 inline-block" />
              {tr('שלוחים / עוינות', 'Proxy / Hostile')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-purple-600 inline-block" />
              {tr('קשת מימון ציר', 'Proxy Funding Arc')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 inline-block" />
              {tr('שלום / ברית', 'Peace / Alliance')}
            </span>
          </div>
        ) : choroplethMode === 'ECONOMY_INTEGRATION' ? (
          <div className="flex flex-wrap items-center gap-3.5 font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
              {tr('מסדרון סחר / ייצוב 75%+', 'Trade Corridor / 75%+ Control')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
              {tr('ייצוב 45%-74%', 'Stabilizing 45%-74%')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
              {tr('דורש חיל־מצב', 'Needs Garrison')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-yellow-500 inline-block" />
              {tr('כלכלה עתירת תל״ג', 'High-GDP Economy')}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3.5 font-medium">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
              {tr('ישראל', 'Israel')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
              {tr('נכבש', 'Controlled')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
              {tr('ברית / שלום', 'Alliance / Peace')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-500 inline-block" />
              {tr('ניטרלי', 'Neutral')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
              {tr('עוין', 'Hostile')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" />
              {tr('מלחמה', 'War')}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1.5 text-slate-600">
          <Crosshair className="w-3.5 h-3.5 text-sky-600" />
          <span>{tr('לחץ על מדינה במפה', 'Click a nation on the map')}</span>
        </div>
      </div>
    </div>
  );
};
