import { useState } from 'react';
import type { AnthologyV2WithCover } from '../../infrastructure/contentClient.ts';
import { LICENSE_LABELS_VI } from '../utils/labelsVi.ts';
import styles from './anthology.module.css';
import coverManifest from './today-covers.json';

const responsiveCovers: Record<string, string> = coverManifest;

interface AnthologyCoverProps {
  book: AnthologyV2WithCover;
  detail?: boolean;
  sizes?: string;
}

export function AnthologyCover({ book, detail = false, sizes = '(min-width: 48em) 220px, 80px' }: AnthologyCoverProps) {
  const image = book.heroAsset;
  const [fallback, setFallback] = useState<string>();
  const srcSet = image && image.localPath !== fallback ? responsiveCovers[image.localPath] : undefined;
  return (
    <div className={styles.cover} style={{ backgroundColor: book.accentTone }} aria-hidden={!detail}>
      {book.id === 'ant-05' ? (
        <svg viewBox="0 0 120 164" role="img" aria-label="Minh họa hai phím F và J có gờ nổi">
          <g transform="rotate(-14 60 82)">
            {[['F', 13], ['J', 65]].map(([key, x]) => (
              <g key={key} transform={`translate(${x} 60)`}>
                <rect width="44" height="49" rx="7" fill="#072f32" />
                <rect width="44" height="43" rx="7" fill="#ffebbd" />
                <text x="22" y="28" textAnchor="middle" fill="#113d3d" fontSize="23" fontWeight="600">{key}</text>
                <path d="M15 36h14" stroke="#bc5d20" strokeWidth="3" strokeLinecap="round" />
              </g>
            ))}
          </g>
        </svg>
      ) : book.id === 'ant-06' ? (
        <svg viewBox="0 0 120 164" role="img" aria-label="Minh họa ba cánh cửa trong bài toán Monty Hall">
          <path d="M0 108h120v56H0z" fill="#23224b" />
          {[13, 47, 81].map((x) => (
            <g key={x} transform={`translate(${x} 48)`}>
              <path d="M0 60V0h26v60" stroke="#f8de9c" strokeWidth="2" fill="#201c4c" />
              <circle cx="20" cy="34" r="2" fill="#f8de9c" />
            </g>
          ))}
          <path d="M47 108V48h26v60l37 56H23z" fill="#f8cf77" />
          <path d="M47 48l19-9v76l-19-7z" fill="#ef8551" />
          <circle cx="61" cy="82" r="2" fill="#23224b" />
        </svg>
      ) : image && (
        <img
          src={image.localPath}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          onError={srcSet ? () => setFallback(image.localPath) : undefined}
          alt={detail ? image.altVi : ''}
          width={image.width}
          height={image.height}
          loading={detail ? 'eager' : 'lazy'}
          decoding="async"
        />
      )}
    </div>
  );
}

export function CoverCredit({ book }: { book: AnthologyV2WithCover }) {
  const image = book.heroAsset;
  if (book.id === 'ant-05' || book.id === 'ant-06') return <small>Minh họa bìa: KnowledgeVerse.</small>;
  if (!image?.attribution || !image.sourceUrl) return null;
  return (
    <small>
      Ảnh bìa (thu nhỏ, cắt khung): <a href={image.sourceUrl} target="_blank" rel="noreferrer">{image.attribution}</a>
      {image.licenseUrl && image.license && (
        <>, <a href={image.licenseUrl} target="_blank" rel="noreferrer">{LICENSE_LABELS_VI[image.license] ?? image.license}</a></>
      )}
    </small>
  );
}
