import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  Circle,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  Polygon,
  Polyline,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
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
import { CommandTab, DiplomaticRelation, HomelandSettlement, Nation } from '../types/game';
import { formatIntelRange, isNationAdjacentToControlled } from '../engine/gameEngine';

interface MiddleEastMapProps {
  apiKey: string;
  mapId: string;
  nations: Nation[];
  selectedNationId: string;
  airDefenseLevel: number;
  onSelectNation: (nationId: string) => void;
  onQuickTabJump?: (tab: CommandTab) => void;
}

const REGION_CENTER = { lat: 30.6, lng: 42.0 };
const REGION_ZOOM = 5;
const ISRAEL_CENTER = { lat: 31.68, lng: 35.16 };
const ISRAEL_ZOOM = 8;

const RELATION_LABELS_HE: Record<DiplomaticRelation, string> = {
  SOVEREIGN: 'ריבונות ישראלית מלאה',
  CONQUERED: 'שליטה ישראלית',
  ALLIED: 'ברית אסטרטגית',
  PEACE: 'הסכם שלום',
  NEUTRAL: 'ניטרלי',
  HOSTILE: 'עוינות פעילה',
  WAR: 'מצב מלחמה',
};

const RELATION_TEXT_COLOR: Record<DiplomaticRelation, string> = {
  SOVEREIGN: 'text-blue-700',
  CONQUERED: 'text-sky-700',
  ALLIED: 'text-emerald-700',
  PEACE: 'text-teal-700',
  NEUTRAL: 'text-slate-600',
  HOSTILE: 'text-amber-700',
  WAR: 'text-rose-700',
};

function getPolygonStyle(
  relation: DiplomaticRelation,
  isSelected: boolean,
  isHovered: boolean,
  zoom: number,
  warPulseOn: boolean
) {
  let fill = '#64748b';
  let stroke = '#334155';

  switch (relation) {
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

  const baseWeight = Math.max(1.7, Math.min(3.3, zoom * 0.36));
  const warOpacityBoost = relation === 'WAR' && warPulseOn ? 0.14 : 0;

  return {
    fillColor: fill,
    strokeColor: isSelected ? '#0f172a' : stroke,
    fillOpacity: Math.min(0.46, (isSelected ? 0.32 : isHovered ? 0.26 : 0.19) + warOpacityBoost),
    strokeOpacity: isSelected ? 1 : relation === 'WAR' ? 0.96 : 0.88,
    strokeWeight: isSelected ? baseWeight + 1.5 : isHovered ? baseWeight + 0.7 : baseWeight,
  };
}

interface SettlementMarkerItemProps {
  settlement: HomelandSettlement;
  isSelected: boolean;
  showLabel: boolean;
  onSelect: (settlement: HomelandSettlement, marker: google.maps.marker.AdvancedMarkerElement) => void;
}

const SettlementMarkerItem: React.FC<SettlementMarkerItemProps> = ({
  settlement,
  isSelected,
  showLabel,
  onSelect,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isJerusalem = settlement.id === 'jerusalem';

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: settlement.lat, lng: settlement.lng }}
      zIndex={isSelected ? 900 : isJerusalem ? 800 : 650}
      title={`${settlement.nameHe} · ${settlement.regionHe}`}
      onClick={() => {
        if (marker) {
          onSelect(settlement, marker);
        }
      }}
    >
      <div className="flex items-center gap-1 cursor-pointer group">
        <span
          className={`rounded-full border-2 border-white shadow-sm transition-transform duration-150 group-hover:scale-125 ${
            isJerusalem
              ? 'w-3.5 h-3.5 bg-amber-500'
              : settlement.isMajor
                ? 'w-2.5 h-2.5 bg-blue-700'
                : 'w-2 h-2 bg-sky-600'
          }`}
        />
        {showLabel && (
          <span className="text-[10px] font-bold text-slate-900 bg-white/95 border border-slate-300 px-1.5 py-0.5 rounded whitespace-nowrap shadow-sm">
            {settlement.nameHe}
          </span>
        )}
      </div>
    </AdvancedMarker>
  );
};

interface MapCameraSyncProps {
  mapMode: 'REGION' | 'ISRAEL_ZOOM';
  cameraTrigger: number;
  onZoomChange: (zoom: number) => void;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({
  mapMode,
  cameraTrigger,
  onZoomChange,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const targetCenter = mapMode === 'ISRAEL_ZOOM' ? ISRAEL_CENTER : REGION_CENTER;
    const targetZoom = mapMode === 'ISRAEL_ZOOM' ? ISRAEL_ZOOM : REGION_ZOOM;
    if (typeof map.moveCamera === 'function') {
      map.moveCamera({ center: targetCenter, zoom: targetZoom });
    } else {
      map.panTo(targetCenter);
      map.setZoom(targetZoom);
    }
  }, [map, mapMode, cameraTrigger]);

  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('zoom_changed', () => {
      const z = map.getZoom();
      if (typeof z === 'number') {
        onZoomChange(z);
      }
    });
    return () => {
      listener.remove();
    };
  }, [map, onZoomChange]);

  return null;
};

interface GoogleMapGameLayerProps {
  mapId: string;
  mapMode: 'REGION' | 'ISRAEL_ZOOM';
  cameraTrigger: number;
  mapTypeId: 'roadmap' | 'hybrid' | 'terrain';
  showDefenseLayer: boolean;
  showSettlementLabels: boolean;
  currentZoom: number;
  nations: Nation[];
  selectedNationId: string;
  selectedNation: Nation;
  airDefenseLevel: number;
  visibleSettlements: HomelandSettlement[];
  selectedSettlement: HomelandSettlement | null;
  settlementAnchor: google.maps.marker.AdvancedMarkerElement | null;
  onZoomChange: (zoom: number) => void;
  onSelectNation: (nationId: string) => void;
  onClearSettlement: () => void;
  onSelectSettlement: (
    settlement: HomelandSettlement,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}

const GoogleMapGameLayer: React.FC<GoogleMapGameLayerProps> = ({
  mapId,
  mapMode,
  cameraTrigger,
  mapTypeId,
  showDefenseLayer,
  showSettlementLabels,
  currentZoom,
  nations,
  selectedNationId,
  selectedNation,
  airDefenseLevel,
  visibleSettlements,
  selectedSettlement,
  settlementAnchor,
  onZoomChange,
  onSelectNation,
  onClearSettlement,
  onSelectSettlement,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [warPulseOn, setWarPulseOn] = useState<boolean>(false);
  const apiStatus = useApiLoadingStatus();

  const hasWarNations = useMemo(
    () => nations.some((n) => n.relation === 'WAR'),
    [nations]
  );

  useEffect(() => {
    if (!hasWarNations) return;
    const timer = window.setInterval(() => {
      setWarPulseOn((p) => !p);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasWarNations]);

  const defenseRadiusMeters = useMemo(
    () => 28000 + airDefenseLevel * 5200,
    [airDefenseLevel]
  );

  const strikePolylinePath = useMemo(() => {
    if (!selectedNation || selectedNation.id === 'israel' || selectedNation.relation === 'CONQUERED') {
      return null;
    }
    return [{ lat: 31.78, lng: 35.22 }, selectedNation.centerLatLng];
  }, [selectedNation]);

  if (apiStatus === APILoadingStatus.AUTH_FAILURE || apiStatus === APILoadingStatus.FAILED) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50 text-slate-700 gap-2">
        <div className="text-sm font-bold text-amber-700">
          לא ניתן לטעון את שכבת Google Maps כעת
        </div>
        <p className="text-xs text-slate-600 max-w-md leading-relaxed">
          אירעה שגיאת אימות או חיבור ל-Google Maps Platform. ניתן להמשיך לנהל את המדינה מהפאנל הטקטי.
        </p>
      </div>
    );
  }

  return (
    <GoogleMap
      defaultCenter={REGION_CENTER}
      defaultZoom={REGION_ZOOM}
      minZoom={4}
      maxZoom={14}
      mapId={mapId}
      mapTypeId={mapTypeId}
      colorScheme={ColorScheme.LIGHT}
      gestureHandling="greedy"
      streetViewControl={false}
      mapTypeControl={false}
      fullscreenControl={false}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      className="w-full h-full"
    >
      <MapCameraSync
        mapMode={mapMode}
        cameraTrigger={cameraTrigger}
        onZoomChange={onZoomChange}
      />

      {/* Game Layer 1: Exact High-Resolution Country Perimeter Polygons */}
      {nations.map((nation) => {
        const isSelected = nation.id === selectedNationId;
        const isHovered = nation.id === hoveredId;
        const style = getPolygonStyle(
          nation.relation,
          isSelected,
          isHovered,
          currentZoom,
          warPulseOn
        );

        return (
          <Polygon
            key={`poly-${nation.id}`}
            paths={nation.territoryPolygons}
            geodesic={false}
            fillColor={style.fillColor}
            fillOpacity={style.fillOpacity}
            strokeColor={style.strokeColor}
            strokeOpacity={style.strokeOpacity}
            strokeWeight={style.strokeWeight}
            zIndex={nation.id === 'israel' ? 22 : isSelected ? 18 : nation.relation === 'WAR' ? 14 : 6}
            onClick={() => {
              onClearSettlement();
              onSelectNation(nation.id);
            }}
            onMouseOver={() => setHoveredId(nation.id)}
            onMouseOut={() => setHoveredId((prev) => (prev === nation.id ? null : prev))}
          />
        );
      })}

      {/* Game Layer 2: Israel Air-Defense Radar Umbrella */}
      {showDefenseLayer && (
        <>
          <Circle
            center={{ lat: 32.95, lng: 35.58 }}
            radius={defenseRadiusMeters}
            fillColor="#0284c7"
            fillOpacity={0.09}
            strokeColor="#0284c7"
            strokeOpacity={0.48}
            strokeWeight={1.4}
            clickable={false}
            zIndex={12}
          />
          <Circle
            center={{ lat: 31.88, lng: 35.15 }}
            radius={defenseRadiusMeters}
            fillColor="#0284c7"
            fillOpacity={0.11}
            strokeColor="#0284c7"
            strokeOpacity={0.54}
            strokeWeight={1.5}
            clickable={false}
            zIndex={12}
          />
          <Circle
            center={{ lat: 31.05, lng: 34.82 }}
            radius={defenseRadiusMeters}
            fillColor="#0284c7"
            fillOpacity={0.09}
            strokeColor="#0284c7"
            strokeOpacity={0.48}
            strokeWeight={1.4}
            clickable={false}
            zIndex={12}
          />
        </>
      )}

      {/* Game Layer 3: Active Attack / Diplomatic Vector */}
      {strikePolylinePath && (
        <Polyline
          path={strikePolylinePath}
          geodesic
          strokeColor={
            selectedNation.relation === 'ALLIED' || selectedNation.relation === 'PEACE'
              ? '#059669'
              : '#ea580c'
          }
          strokeOpacity={0.92}
          strokeWeight={2.8}
          zIndex={30}
        />
      )}

      {/* Game Layer 4: Minimal Daylight Country Labels + Animated War Beacons */}
      {nations
        .filter((n) => (mapMode === 'ISRAEL_ZOOM' ? n.id === 'gaza' || n.id === 'israel' : true))
        .map((nation) => {
          const isSelected = nation.id === selectedNationId;
          const isIsrael = nation.id === 'israel';
          const isWar = nation.relation === 'WAR';

          return (
            <AdvancedMarker
              key={`marker-${nation.id}`}
              position={nation.centerLatLng}
              zIndex={isWar ? 780 : isSelected ? 750 : isIsrael ? 600 : 500}
              onClick={() => {
                onClearSettlement();
                onSelectNation(nation.id);
              }}
            >
              <div className="relative flex items-center justify-center cursor-pointer">
                {isWar && (
                  <>
                    <span className="pointer-events-none absolute top-1/2 left-1/2 w-12 h-12 rounded-full border-2 border-rose-600/80 war-shockwave" />
                    <span className="pointer-events-none absolute top-1/2 left-1/2 w-12 h-12 rounded-full border border-amber-500/75 war-shockwave-delayed" />
                  </>
                )}

                <div
                  className={`relative z-10 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border shadow-sm transition-transform duration-150 ${
                    isWar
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
                                : 'bg-white/95 text-slate-800 border-slate-300'
                  }`}
                >
                  {isWar && <Swords className="w-3 h-3 text-rose-100 shrink-0" />}
                  <span className="text-[11px] font-bold whitespace-nowrap">
                    {nation.nameHe}
                  </span>
                  {isWar && (
                    <span className="text-[9.5px] font-extrabold text-rose-100 whitespace-nowrap">
                      · מלחמה
                    </span>
                  )}
                </div>
              </div>
            </AdvancedMarker>
          );
        })}

      {/* Game Layer 5: Minimal Unified Homeland Settlements (Zoomed View) */}
      {visibleSettlements.map((settlement) => (
        <SettlementMarkerItem
          key={settlement.id}
          settlement={settlement}
          isSelected={selectedSettlement?.id === settlement.id}
          showLabel={showSettlementLabels}
          onSelect={onSelectSettlement}
        />
      ))}

      {/* InfoWindow when user clicks a settlement pin */}
      {selectedSettlement && settlementAnchor && (
        <InfoWindow anchor={settlementAnchor} onCloseClick={onClearSettlement}>
          <div className="text-right text-slate-900 min-w-[165px] p-0.5" dir="rtl">
            <div className="text-xs font-extrabold text-blue-900">
              {selectedSettlement.nameHe}
            </div>
            <div className="text-[11px] text-slate-700 mt-0.5">
              אזור: {selectedSettlement.regionHe}
            </div>
            <div className="text-[10.5px] font-semibold text-blue-700 mt-1">
              חלק ריבוני ממדינת ישראל
            </div>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
};

export const MiddleEastMap: React.FC<MiddleEastMapProps> = ({
  apiKey,
  mapId,
  nations,
  selectedNationId,
  airDefenseLevel,
  onSelectNation,
  onQuickTabJump,
}) => {
  const [mapMode, setMapMode] = useState<'REGION' | 'ISRAEL_ZOOM'>('REGION');
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid' | 'terrain'>('roadmap');
  const [showDefenseLayer, setShowDefenseLayer] = useState<boolean>(true);
  const [showSettlementLabels, setShowSettlementLabels] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(REGION_ZOOM);

  const [selectedSettlement, setSelectedSettlement] = useState<HomelandSettlement | null>(null);
  const [settlementAnchor, setSettlementAnchor] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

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

  const visibleSettlements = useMemo(() => {
    if (mapMode === 'ISRAEL_ZOOM' || currentZoom >= 8) {
      return ISRAEL_HOMELAND_SETTLEMENTS;
    }
    return [];
  }, [mapMode, currentZoom]);

  const handleSettlementSelect = useCallback(
    (settlement: HomelandSettlement, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedSettlement(settlement);
      setSettlementAnchor(marker);
      onSelectNation('israel');
    },
    [onSelectNation]
  );

  const handleClearSettlement = useCallback(() => {
    setSelectedSettlement(null);
  }, []);

  return (
    <div className="relative flex flex-col w-full h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Daylight Map & Game Layer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 z-10">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMapMode('REGION');
              setCameraTrigger((c) => c + 1);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mapMode === 'REGION'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            המזרח התיכון ({controlledCount}/{nations.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setMapMode('ISRAEL_ZOOM');
              setCameraTrigger((c) => c + 1);
              onSelectNation('israel');
            }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mapMode === 'ISRAEL_ZOOM'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            גבולות ישראל
          </button>

          <button
            type="button"
            onClick={() => setShowDefenseLayer((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              showDefenseLayer
                ? 'bg-sky-100 text-sky-800 border border-sky-300'
                : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            כיפת הגנה
          </button>

          {(mapMode === 'ISRAEL_ZOOM' || currentZoom >= 8) && (
            <button
              type="button"
              onClick={() => setShowSettlementLabels((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                showSettlementLabels
                  ? 'bg-slate-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              שמות יישובים
            </button>
          )}
        </div>

        {/* Google Maps Layer Type Switcher */}
        <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
          <Layers className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
          {[
            { id: 'roadmap' as const, labelHe: 'יום' },
            { id: 'hybrid' as const, labelHe: 'לוויין' },
            { id: 'terrain' as const, labelHe: 'שטח' },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setMapTypeId(mode.id)}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                mapTypeId === mode.id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {mode.labelHe}
            </button>
          ))}
        </div>
      </div>

      {/* Google Maps Canvas + Game Overlay Layer */}
      <div className="relative flex-1 min-h-[280px] w-full">
        {!apiKey ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50 text-slate-700 gap-2">
            <div className="text-sm font-bold text-amber-700">
              מפתח Google Maps API אינו מוגדר בסביבה
            </div>
            <p className="text-xs text-slate-600 max-w-md leading-relaxed">
              יש לוודא שמפתח Google Maps Platform מוגדר ב-VITE_GOOGLE_MAPS_API_KEY כדי לטעון את המפה העולמית ושכבת המשחק.
            </p>
          </div>
        ) : (
          <APIProvider
            apiKey={apiKey}
            libraries={['marker', 'geometry']}
            language="he"
            region="IL"
          >
            <GoogleMapGameLayer
              mapId={mapId}
              mapMode={mapMode}
              cameraTrigger={cameraTrigger}
              mapTypeId={mapTypeId}
              showDefenseLayer={showDefenseLayer}
              showSettlementLabels={showSettlementLabels}
              currentZoom={currentZoom}
              nations={nations}
              selectedNationId={selectedNationId}
              selectedNation={selectedNation}
              airDefenseLevel={airDefenseLevel}
              visibleSettlements={visibleSettlements}
              selectedSettlement={selectedSettlement}
              settlementAnchor={settlementAnchor}
              onZoomChange={setCurrentZoom}
              onSelectNation={onSelectNation}
              onClearSettlement={handleClearSettlement}
              onSelectSettlement={handleSettlementSelect}
            />
          </APIProvider>
        )}

        {/* Selected Territory Compact Daylight Info Card */}
        <div
          key={selectedNation.id}
          className="animate-tabSwap absolute bottom-3 right-3 left-3 sm:left-auto sm:w-80 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-xl z-10"
        >
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                {selectedNation.nameHe}
              </h3>
              <p className="text-xs text-slate-600">
                בירה: {selectedNation.capitalHe} ·{' '}
                <span className={`font-bold ${RELATION_TEXT_COLOR[selectedNation.relation]}`}>
                  {RELATION_LABELS_HE[selectedNation.relation]}
                </span>
              </p>
            </div>
            {selectedNation.id !== 'israel' && selectedNation.relation !== 'CONQUERED' && (
              <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                {isSelectedAdjacent ? 'גבול משותף' : 'טווח אווירי/ימי'}
              </span>
            )}
          </div>

          {selectedNation.id === 'israel' ? (
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
              <span className="text-blue-700 font-semibold">
                14 ערים ויישובים מאוחדים בשליטה מלאה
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
                  התמקד בישראל
                </button>
              )}
            </div>
          ) : selectedNation.relation === 'CONQUERED' ? (
            <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs tabular-nums">
              <div className="flex items-center justify-between text-sky-700 font-semibold">
                <span>
                  הכנסה חודשית: +{Math.round(selectedNation.gdpPerTurn * (selectedNation.pacificationProgress ?? 0.15))} מיל׳ ₪
                </span>
                <span>
                  ייצוב: {Math.round((selectedNation.pacificationProgress ?? 0.15) * 100)}% / 85%
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600">
                <span>
                  חיל־מצב: {selectedNation.assignedGarrisonUnits ?? 0}/{selectedNation.requiredGarrisonUnits ?? 2} חטיבות
                </span>
                {onQuickTabJump && (
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('ECONOMY')}
                    className="text-sky-700 hover:text-sky-800 font-bold underline cursor-pointer"
                  >
                    ניהול חיל־מצב
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="bg-rose-50 border border-rose-200 rounded-lg py-1 px-1.5">
                  <div className="text-[10px] text-slate-600">כוח צבאי</div>
                  <div className="text-xs font-bold text-rose-700">
                    {formatIntelRange(selectedNation.militaryPower, selectedNation.intelClarityPct ?? 45)}
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg py-1 px-1.5">
                  <div className="text-[10px] text-slate-600">סוללות והגנה</div>
                  <div className="text-xs font-bold text-amber-800">
                    {formatIntelRange(selectedNation.defenseRating, selectedNation.intelClarityPct ?? 45)} (נ״מ{' '}
                    {formatIntelRange(selectedNation.airDefense, selectedNation.intelClarityPct ?? 45)})
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg py-1 px-1.5">
                  <div className="text-[10px] text-slate-600">תל״ג</div>
                  <div className="text-xs font-bold text-emerald-700">{selectedNation.gdpPerTurn} מיל׳</div>
                </div>
              </div>

              {(selectedNation.spyNetworkPlanted ||
                selectedNation.electronicJammedTurnsLeft > 0 ||
                selectedNation.blockadedTurnsLeft > 0 ||
                selectedNation.cyberDisruptedTurnsLeft > 0 ||
                selectedNation.sanctionedTurnsLeft > 0) && (
                <div className="flex flex-wrap gap-2 text-[10.5px] font-semibold tabular-nums">
                  {selectedNation.spyNetworkPlanted && (
                    <span className="text-violet-700">• רשת ריגול פעילה</span>
                  )}
                  {selectedNation.electronicJammedTurnsLeft > 0 && (
                    <span className="text-indigo-700">
                      • שיתוק ל״א ({selectedNation.electronicJammedTurnsLeft})
                    </span>
                  )}
                  {selectedNation.blockadedTurnsLeft > 0 && (
                    <span className="text-blue-700">
                      • סגר ({selectedNation.blockadedTurnsLeft})
                    </span>
                  )}
                  {selectedNation.cyberDisruptedTurnsLeft > 0 && (
                    <span className="text-cyan-700">
                      • סייבר ({selectedNation.cyberDisruptedTurnsLeft})
                    </span>
                  )}
                  {selectedNation.sanctionedTurnsLeft > 0 && (
                    <span className="text-amber-700">
                      • אמברגו ({selectedNation.sanctionedTurnsLeft})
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
                    תקיפה
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('INTEL_CYBER')}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    ריגול
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickTabJump('DIPLOMACY')}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    דיפלומטיה
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Clean Daylight Map Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-700">
        <div className="flex flex-wrap items-center gap-3.5 font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
            ישראל
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
            נכבש
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
            ברית / שלום
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-500 inline-block" />
            ניטרלי
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
            עוין
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" />
            מלחמה (אנימציה)
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600">
          <Crosshair className="w-3.5 h-3.5 text-sky-600" />
          <span>לחץ על מדינה במפה</span>
        </div>
      </div>
    </div>
  );
};
