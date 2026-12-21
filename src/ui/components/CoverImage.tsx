import { useEffect, useRef, useState } from 'react';
import type { LightweightAssetThumb } from '../../infrastructure/contentClient.ts';
import coverManifest from '../pages/today-covers.json';

const responsiveCovers: Record<string, string> = coverManifest;

interface CoverImageProps {
  asset: LightweightAssetThumb;
  sizes: string;
  /** The one image the first screen is built around. */
  lead?: boolean;
  /** Covers beside their own headline are decorative and take an empty alt. */
  alt?: string;
  className?: string;
}

export function CoverImage({ asset, sizes, lead = false, alt = '', className }: CoverImageProps) {
  const image = useRef<HTMLImageElement>(null);
  const [nearby, setNearby] = useState(() => lead || typeof IntersectionObserver === 'undefined');
  const [useOriginal, setUseOriginal] = useState(false);

  useEffect(() => {
    // Native lazy loading otherwise fetches the shelves during the first view.
    if (lead || !image.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setNearby(true);
      observer.disconnect();
    }, { rootMargin: '160px 0px' });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [lead]);

  const srcSet = nearby && !useOriginal ? responsiveCovers[asset.localPath] : undefined;
  return (
    <img
      ref={image}
      className={className}
      src={nearby ? asset.localPath : undefined}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      width={asset.width}
      height={asset.height}
      decoding="async"
      loading={lead ? 'eager' : 'lazy'}
      fetchPriority={lead ? 'high' : 'low'}
      onError={srcSet ? () => setUseOriginal(true) : undefined}
    />
  );
}
