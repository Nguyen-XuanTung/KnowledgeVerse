import { Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './figure-lightbox.css';
import type { AssetRecord } from '../../domain/schemas/index.ts';
import coverManifest from '../pages/today-covers.json';
import { LICENSE_LABELS_VI } from '../utils/labelsVi.ts';

const coverVariants: Record<string, string> = coverManifest;

interface FigureLightboxProps {
  asset: AssetRecord;
  /** The article's own caption, when it says more than the archive's. */
  caption?: string;
  /** Opening picture: uses the small variants and loads first. */
  responsive?: boolean;
}

export function FigureLightbox({ asset, caption = asset.captionVi, responsive = false }: FigureLightboxProps) {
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
    <figure className="figure" style={{ '--ratio': asset.dimensions.width / asset.dimensions.height } as CSSProperties}>
      <div>
        <img
          src={asset.localPath}
          srcSet={srcSet}
          sizes={srcSet ? '(min-width: 1140px) 560px, (min-width: 768px) 46vw, calc(100vw - 2rem)' : undefined}
          onError={srcSet ? () => setFailedVariant(asset.localPath) : undefined}
          fetchPriority={responsive ? 'high' : undefined}
          alt={asset.altVi}
          width={asset.dimensions.width}
          height={asset.dimensions.height}
          loading={responsive ? 'eager' : 'lazy'}
          decoding="async"
          onClick={showImage}
        />
      </div>
      <figcaption>
        <p>{caption}</p>
        <div className="figure-credit">
          <p>
            <a href={asset.sourceUrl} target="_blank" rel="noopener noreferrer">{asset.attribution}</a>
            {/* Many attributions already name the licence. */}
            {!/\bCC\b|public domain/i.test(asset.attribution) && (
              <>, <a href={asset.licenseUrl} target="_blank" rel="noopener noreferrer">{LICENSE_LABELS_VI[asset.license] ?? asset.license}</a></>
            )}
            {asset.isAiIllustration ? '. Hình minh họa tổng hợp, không phải ảnh tư liệu thực.' : ''}
          </p>
          <button
            ref={trigger}
            type="button"
            aria-haspopup="dialog"
            onClick={showImage}
            aria-label={`Phóng to hình: ${asset.title}`}
          >
            <Expand size={15} aria-hidden="true" />
            <span>Phóng to</span>
          </button>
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
            {caption} ({asset.attribution})
          </div>
        </dialog>
      )}
    </figure>
  );
}
