import { Lock, Unlock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ThematicMap } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { PagePending } from '../components/PageState.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';

interface GeoFeature {
  type: 'Feature';
  properties?: { name?: string; nameVi?: string; kind?: string };
  geometry: {
    type: 'Polygon' | 'MultiPolygon' | 'LineString';
    coordinates: unknown;
  };
}

/** Above this many markers a map only writes the chosen marker's name. */
const CROWDED_MARKER_COUNT = 12;

function projectLonLat(lon: number, lat: number, center: [number, number], zoom: number): [number, number] {
  const scale = 2.6 * zoom;
  const x = 360 + (lon - center[0]) * scale;
  const y = 200 - (lat - center[1]) * scale * 1.15;
  return [x, y];
}

function ringToSvgPath(ring: number[][], center: [number, number], zoom: number): string {
  return ring
    .map(([lon, lat], idx) => {
      const [x, y] = projectLonLat(lon ?? 0, lat ?? 0, center, zoom);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ') + ' Z';
}

const TITLE = 'Khám phá thế giới';

export function WorldExplorerPage() {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const [maps, setMaps] = useState<ThematicMap[]>([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('id') ?? '');
  const [features, setFeatures] = useState<GeoFeature[]>([]);
  const [activeMarkerId, setActiveMarkerId] = useState<string>('');
  const [zoom, setZoom] = useState<number>(1.8);
  const [touchZoomEnabled, setTouchZoomEnabled] = useState(false);

  usePageTitle(TITLE);

  useEffect(() => {
    contentClient.getMaps().then((list) => {
      setMaps(list);
      if (!selectedId && list[0]) {
        setSelectedId(list[0].id);
        setZoom(list[0].zoomLevel);
      }
    }).catch(() => setFailed(true));
  }, [selectedId, attempt]);

  const activeMap = useMemo(() => maps.find((m) => m.id === selectedId) ?? maps[0] ?? null, [maps, selectedId]);

  useEffect(() => {
    if (!activeMap) return;
    setZoom(activeMap.zoomLevel);
    setActiveMarkerId(activeMap.markers[0]?.id ?? '');
    contentClient.getGeoJson(activeMap.geoJsonFile).then((gj) => {
      const fc = gj as { features?: GeoFeature[] };
      setFeatures(fc.features ?? []);
    });
  }, [activeMap]);

  const activeMarker = activeMap?.markers.find((m) => m.id === activeMarkerId) ?? activeMap?.markers[0];

  if (maps.length === 0) {
    return <PagePending title={TITLE} failed={failed} onRetry={() => { setFailed(false); setAttempt((n) => n + 1); }} />;
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{TITLE}</h1>
        <p className="page-subtitle">
          {maps.length} bản đồ chuyên đề từ dữ liệu GeoJSON nguồn mở Natural Earth và dữ liệu chủ quyền Việt Nam (thể hiện đầy đủ Quần đảo Hoàng Sa, Quần đảo Trường Sa và Biển Đông).
        </p>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', alignItems: 'center' }}>
          <select
            className="input"
            aria-label="Chọn bản đồ chuyên đề"
            value={activeMap?.id ?? ''}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setSearchParams({ id: e.target.value });
            }}
            style={{ flex: '1 1 14rem', width: 'auto', minWidth: 0 }}
          >
            {maps.map((m) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </select>

          <button type="button" className="btn btn-sm" onClick={() => setTouchZoomEnabled((v) => !v)}>
            {touchZoomEnabled ? <Unlock size={15} aria-hidden="true" /> : <Lock size={15} aria-hidden="true" />}
            <span>{touchZoomEnabled ? 'Khóa cuộn bản đồ' : 'Bật thu phóng bản đồ'}</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.4).toFixed(1))))} aria-label="Thu nhỏ bản đồ">−</button>
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(8, Number((z + 0.4).toFixed(1))))} aria-label="Phóng to bản đồ">+</button>
        </div>
      </header>

      {activeMap && (
        <section className="surface-panel" style={{ display: 'grid', gap: '0.9rem' }}>
          <div>
            <h2 style={{ margin: '0 0 0.25rem 0', fontSize: '1.15rem' }}>{activeMap.title}</h2>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{activeMap.description}</p>
            {activeMap.historicalDisclaimer && (
              <div className="notice-box notice-warning" style={{ marginTop: '0.6rem' }}>
                {activeMap.historicalDisclaimer}
              </div>
            )}
          </div>

          <div
            style={{
              border: '1px solid var(--border-hairline)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
              background: '#D9E3E1',
              touchAction: touchZoomEnabled ? 'pan-x pan-y pinch-zoom' : 'pan-y',
            }}
          >
            <svg viewBox="0 0 720 400" role="img" aria-label={activeMap.title} style={{ width: '100%', maxHeight: '430px', height: 'auto', display: 'block', margin: '0 auto' }}>
              {features.map((feat, fIdx) => {
                if (feat.geometry.type === 'Polygon') {
                  const rings = feat.geometry.coordinates as number[][][];
                  const d = rings.map((r) => ringToSvgPath(r, activeMap.center, zoom)).join(' ');
                  return (
                    <path
                      key={fIdx}
                      d={d}
                      fill={feat.properties?.kind === 'vietnam' ? '#F1D9A0' : '#F7F3E8'}
                      stroke="#6F7A70"
                      strokeWidth={0.8}
                    />
                  );
                }
                if (feat.geometry.type === 'MultiPolygon') {
                  const polys = feat.geometry.coordinates as number[][][][];
                  const d = polys
                    .flatMap((poly) => poly.map((r) => ringToSvgPath(r, activeMap.center, zoom)))
                    .join(' ');
                  return (
                    <path
                      key={fIdx}
                      d={d}
                      fill={feat.properties?.kind === 'vietnam' ? '#F1D9A0' : '#F7F3E8'}
                      stroke="#6F7A70"
                      strokeWidth={0.8}
                    />
                  );
                }
                const line = feat.geometry.coordinates as number[][];
                const pts = line
                  .map(([lon, lat]) => projectLonLat(lon ?? 0, lat ?? 0, activeMap.center, zoom).map((n) => n.toFixed(1)).join(','))
                  .join(' ');
                return <polyline key={fIdx} points={pts} fill="none" stroke="#93501B" strokeWidth={2} strokeDasharray="4 3" />;
              })}

              {activeMap.markers.map((marker) => {
                const [mx, my] = projectLonLat(marker.lon, marker.lat, activeMap.center, zoom);
                const selected = marker.id === activeMarker?.id;
                // On a crowded map the names would stack on top of each other; the buttons below
                // the map name every place, so only the chosen one is written on the map.
                const showLabel = selected || activeMap.markers.length <= CROWDED_MARKER_COUNT;
                let textAnchor: 'start' | 'middle' | 'end' = 'middle';
                let dx = 0;
                let dy = -9;
                if (marker.name.includes('Hoàng Sa')) {
                  textAnchor = 'start';
                  dx = 10;
                  dy = 4;
                } else if (marker.name.includes('Đà Nẵng')) {
                  textAnchor = 'end';
                  dx = -9;
                  dy = 4;
                } else if (marker.name.includes('Trường Sa')) {
                  textAnchor = 'start';
                  dx = 9;
                  dy = 4;
                } else if (marker.name.includes('Hồ Chí Minh')) {
                  textAnchor = 'start';
                  dx = 9;
                  dy = -3;
                } else if (marker.name.includes('Phú Quốc')) {
                  textAnchor = 'end';
                  dx = -9;
                  dy = 3;
                } else if (marker.name.includes('Cà Mau') || marker.name.includes('Đất Mũi')) {
                  textAnchor = 'middle';
                  dx = 0;
                  dy = 15;
                }
                return (
                  <g key={marker.id} onClick={() => setActiveMarkerId(marker.id)} style={{ cursor: 'pointer' }}>
                    <title>{marker.name}</title>
                    <circle cx={mx} cy={my} r={selected ? 7.5 : 5.5} fill={selected ? '#A63D2B' : '#1F5140'} stroke="#FFFFFF" strokeWidth={1.5} />
                    {showLabel && (
                      <text x={mx + dx} y={my + dy} textAnchor={textAnchor} fontSize="10" fill="#23261F" fontWeight="600">
                        {marker.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {activeMarker && (
            <div className="notice-box">
              <strong>{activeMarker.name}</strong> ({activeMarker.lat.toFixed(2)}°, {activeMarker.lon.toFixed(2)}°): {activeMarker.detail}
              {activeMarker.lessonId && (
                <div style={{ marginTop: '4px' }}>
                  <Link to={`/lesson/${activeMarker.lessonId}`}>Mở bài học liên quan</Link>
                </div>
              )}
              {activeMarker.storySlug && (
                <div style={{ marginTop: '4px' }}>
                  <Link to={`/story/${activeMarker.storySlug}`}>Đọc bài liên quan</Link>
                </div>
              )}
            </div>
          )}

          <div className="chip-row">
            {activeMap.markers.map((m) => (
              <button key={m.id} type="button" className="chip" aria-pressed={m.id === activeMarker?.id} onClick={() => setActiveMarkerId(m.id)}>
                {m.name}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
