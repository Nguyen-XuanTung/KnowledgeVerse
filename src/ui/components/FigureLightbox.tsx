import { Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AssetRecord } from '../../domain/schemas/index.ts';

export function FigureLightbox({ asset }: { asset: AssetRecord }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <figure style={{ margin: '1.25rem 0' }}>
      <div
        style={{
          position: 'relative',
          border: '1px solid var(--border-hairline)',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          background: 'var(--bg-elevated)',
        }}
      >
        <img
          src={asset.localPath}
          alt={asset.altVi}
          width={asset.dimensions.width}
          height={asset.dimensions.height}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', margin: '0 auto', cursor: 'zoom-in' }}
          onClick={() => {
            setZoom(1);
            setOpen(true);
          }}
        />
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setZoom(1);
            setOpen(true);
          }}
          aria-label={`Phóng to hình: ${asset.title}`}
          style={{ position: 'absolute', right: '10px', bottom: '10px' }}
        >
          <Expand size={15} aria-hidden="true" />
          <span>Phóng to</span>
        </button>
      </div>
      <figcaption style={{ marginTop: '0.5rem', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
        <div>{asset.captionVi}</div>
        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: '2px' }}>
          Nguồn: <a href={asset.sourceUrl} target="_blank" rel="noopener noreferrer">{asset.attribution}</a> ({asset.license})
          {asset.isAiIllustration ? ' | Hình minh họa tổng hợp, không phải ảnh tư liệu thực.' : ''}
        </div>
      </figcaption>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem toàn màn hình: ${asset.title}`}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(11, 15, 23, 0.92)',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            padding: '1rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>{asset.title}</div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))} aria-label="Thu nhỏ">
                <ZoomOut size={16} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))} aria-label="Phóng to thêm">
                <ZoomIn size={16} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setOpen(false)} aria-label="Đóng xem ảnh">
                <X size={16} aria-hidden="true" />
                <span>Đóng</span>
              </button>
            </div>
          </div>
          <div style={{ flex: 1, overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'pinch-zoom pan-x pan-y' }}>
            <img
              src={asset.localPath}
              alt={asset.altVi}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'center',
                transition: 'transform 150ms ease',
                maxHeight: '82vh',
                objectFit: 'contain',
              }}
            />
          </div>
          <div style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: '#CBD5E1', textAlign: 'center' }}>
            {asset.captionVi} ({asset.attribution})
          </div>
        </div>
      )}
    </figure>
  );
}
