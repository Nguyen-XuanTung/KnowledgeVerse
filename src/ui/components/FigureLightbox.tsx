import { Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import './figure-lightbox.css';
import type { AssetRecord } from '../../domain/schemas/index.ts';
import coverManifest from '../pages/today-covers.json';

const coverVariants: Record<string, string> = coverManifest;

export function FigureLightbox({ asset, responsive = false }: { asset: AssetRecord; responsive?: boolean }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [failedVariant, setFailedVariant] = useState<string>();
  // A downloaded pack contains the original, not every responsive variant.
  const srcSet = responsive && failedVariant !== asset.localPath ? coverVariants[asset.localPath] : undefined;

  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    closeButton.current?.focus();
  }, [open]);

  const showImage = () => {
    setZoom(1);
    setOpen(true);
  };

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
          srcSet={srcSet}
          sizes={srcSet ? '(min-width: 752px) 720px, calc(100vw - 2rem)' : undefined}
          onError={srcSet ? () => setFailedVariant(asset.localPath) : undefined}
          fetchPriority={srcSet ? 'high' : undefined}
          alt={asset.altVi}
          width={asset.dimensions.width}
          height={asset.dimensions.height}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', margin: '0 auto', cursor: 'zoom-in' }}
          onClick={showImage}
        />
        <button
          ref={trigger}
          type="button"
          className="btn btn-sm"
          aria-haspopup="dialog"
          onClick={showImage}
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
        <dialog
          ref={dialog}
          className="figure-lightbox"
          aria-label={`Xem toàn màn hình: ${asset.title}`}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return;
            // A modal makes the background inert; wrap Tab before it leaves for browser chrome.
            const stops = event.currentTarget.querySelectorAll<HTMLElement>('button, [tabindex="0"]');
            const first = stops[0];
            const last = stops[stops.length - 1];
            if (event.target === (event.shiftKey ? first : last)) {
              event.preventDefault();
              (event.shiftKey ? last : first)?.focus();
            }
          }}
        >
          <div className="figure-lightbox-controls">
            <strong>{asset.title}</strong>
            <button type="button" className="btn" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} aria-label="Thu nhỏ">
              <ZoomOut size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn" onClick={() => setZoom((z) => Math.min(3, z + 0.5))} aria-label="Phóng to thêm">
              <ZoomIn size={18} aria-hidden="true" />
            </button>
            <button type="button" className="btn" ref={closeButton} onClick={() => dialog.current?.close()} aria-label="Đóng xem ảnh">
              <X size={18} aria-hidden="true" />
              <span>Đóng</span>
            </button>
          </div>
          <div className="figure-lightbox-viewport" tabIndex={zoom > 1 ? 0 : -1}>
            <img src={asset.localPath} alt={asset.altVi} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }} />
          </div>
          <div className="figure-lightbox-caption">
            {asset.captionVi} ({asset.attribution})
          </div>
        </dialog>
      )}
    </figure>
  );
}
