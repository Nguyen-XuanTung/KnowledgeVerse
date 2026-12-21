import { memo } from 'react';
import type { AssetRecord, StoryV2, VideoRecord } from '../../../domain/schemas/index.ts';
import { FigureLightbox } from '../FigureLightbox.tsx';
import { PrivacyVideoPlayer } from '../PrivacyVideoPlayer.tsx';
import { RichTextRenderer } from '../RichTextRenderer.tsx';
import { StoryDeeperNote, StorySimulation } from '../StoryExtras.tsx';

interface StoryBodyProps {
  blocks: StoryV2['blocks'];
  assetsById: ReadonlyMap<string, AssetRecord>;
  videosById: ReadonlyMap<string, VideoRecord>;
  highlights: string[];
}

/** Memoised: saving a reading position every few hundred milliseconds must not repaint the article. */
export const StoryBody = memo(function StoryBody({ blocks, assetsById, videosById, highlights }: StoryBodyProps) {
  return blocks.map((block) => {
    switch (block.type) {
      case 'subheading':
        return <h2 key={block.id} id={block.id}>{block.text}</h2>;
      case 'paragraph':
        return <p key={block.id}><RichTextRenderer text={block.text} highlights={highlights} /></p>;
      case 'callout':
        return (
          <aside key={block.id} className="callout-editorial">
            {block.title && <strong>{block.title}</strong>}
            <RichTextRenderer text={block.text} highlights={highlights} />
          </aside>
        );
      case 'figure': {
        const asset = assetsById.get(block.assetId);
        return asset ? <FigureLightbox key={block.id} asset={asset} caption={block.captionVi} /> : null;
      }
      case 'deeper_note':
        return <StoryDeeperNote key={block.id} block={block} highlights={highlights} />;
      case 'simulation':
        return <StorySimulation key={block.id} block={block} />;
      case 'video': {
        const video = videosById.get(block.videoId);
        return video ? (
          <section key={block.id} aria-label={`Video: ${video.titleVi}`}>
            <PrivacyVideoPlayer video={video} compact editorialNote={block.captionVi} highlightMoments={block.highlightMoments} />
          </section>
        ) : null;
      }
      default:
        return null;
    }
  });
});
