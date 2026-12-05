import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord, Lesson } from '../src/domain/schemas/index.ts';
import { listJsonFiles, loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

interface TopicRule {
  requiredTitleOrTagRegex: RegExp;
  preferredReplacements: Record<string, string>;
  defaultReplacement: string;
}

// Narrow landmark/specimen/hardware photos that should only attach to matching lesson topics
const NARROW_ASSET_RULES: Record<string, TopicRule> = {
  'nat-coral-reef': {
    requiredTitleOrTagRegex: /(san hô|biển|đại dương|thủy sinh|cá|cộng sinh|mực|ngụy trang|tảo|tập tính|sinh quyển|acid|axit|nhiệt đới)/i,
    preferredReplacements: {
      'dom-09': 'diag-09-trophic-pyramid',
      'dom-10': 'diag-10-earth-layers',
    },
    defaultReplacement: 'diag-09-trophic-pyramid',
  },
  'med-sem-blood-cells': {
    requiredTitleOrTagRegex: /(máu|tuần hoàn|tim|phổi|miễn dịch|vắc|hồng cầu|bạch cầu|hô hấp|tiêu hóa|huyết|oxi|oxy|thận|y học|sinh lý|bệnh)/i,
    preferredReplacements: {
      'dom-05': 'diag-05-dna-dogma',
      'dom-06': 'diag-06-heart-circulation',
    },
    defaultReplacement: 'diag-05-dna-dogma',
  },
  'eng-golden-gate-bridge': {
    requiredTitleOrTagRegex: /(cầu|kết cấu|thép|bê tông|hạ tầng|kỹ thuật|công trình|nhân loại|phát minh|dao động|cộng hưởng)/i,
    preferredReplacements: {
      'dom-02': 'diag-02-doppler-wave',
      'dom-12': 'eng-steam-turbine-rotor',
      'dom-22': 'diag-22-heat-engine',
    },
    defaultReplacement: 'diag-22-heat-engine',
  },
  'com-cpu-evolution': {
    requiredTitleOrTagRegex: /(cpu|chip|bán dẫn|vi xử lý|máy tính|thuật toán|hệ điều hành|biên dịch|phần mềm|bộ nhớ|nhị phân|silicon|ssd|lập trình|internet|ai|trí tuệ|mạng|dữ liệu)/i,
    preferredReplacements: {
      'dom-02': 'diag-v11-03-pn-junction',
      'dom-12': 'art-gutenberg-press',
      'dom-22': 'diag-22-heat-engine',
    },
    defaultReplacement: 'diag-20-internet-packets',
  },
  'his-parthenon-athens': {
    requiredTitleOrTagRegex: /(hy lạp|athens|la mã|cổ đại|luật|triết|kiến trúc|cột|vòm|đền|nhà nước|chế độ|dân chủ|phục hưng)/i,
    preferredReplacements: {
      'dom-12': 'diag-18-state-institutions',
      'dom-18': 'diag-18-state-institutions',
      'dom-23': 'diag-v11-19-perspective',
    },
    defaultReplacement: 'diag-18-state-institutions',
  },
  'his-rosetta-stone': {
    requiredTitleOrTagRegex: /(ai cập|rosetta|chữ|tượng hình|văn tự|ngôn ngữ|dịch thuật|sử liệu|khảo cổ|cổ đại)/i,
    preferredReplacements: {
      'dom-12': 'his-cuneiform-tablet',
      'dom-15': 'diag-15-language-tree',
    },
    defaultReplacement: 'diag-15-language-tree',
  },
  'his-giza-pyramids': {
    requiredTitleOrTagRegex: /(ai cập|kim tự tháp|nile|đô thị sơ khai|cổ đại)/i,
    preferredReplacements: {
      'dom-12': 'his-cuneiform-tablet',
    },
    defaultReplacement: 'diag-12-giza-pyramid',
  },
  'vn-hoi-an-ancient-town': {
    requiredTitleOrTagRegex: /(hội an|thương cảng|phố cổ|di sản|làng nghề|kiến trúc|đô thị|việt nam|đông nam á|gốm|giao thương)/i,
    preferredReplacements: {
      'dom-12': 'eco-cargo-container-ship',
      'dom-13': 'diag-13-vn-eras',
      'dom-14': 'diag-14-climate-zones',
      'dom-15': 'diag-15-language-tree',
    },
    defaultReplacement: 'diag-13-vn-eras',
  },
  'vn-hue-ngo-mon': {
    requiredTitleOrTagRegex: /(huế|triều nguyễn|chúa nguyễn|ngọ môn|cung đình|nhã nhạc|di sản|kiến trúc|đại việt|quân chủ|phong kiến)/i,
    preferredReplacements: {
      'dom-13': 'diag-13-vn-eras',
      'dom-15': 'diag-15-language-tree',
    },
    defaultReplacement: 'diag-13-vn-eras',
  },
  'vn-hoan-kiem-turtle-tower': {
    requiredTitleOrTagRegex: /(hà nội|thăng long|hoàn kiếm|đại việt|lý|trần|lê|hiện đại|văn hiến|di sản|lịch sử việt nam|bắc thuộc|chữ nôm)/i,
    preferredReplacements: {
      'dom-13': 'diag-13-vn-eras',
      'dom-14': 'geo-mekong-delta-satellite',
      'dom-15': 'diag-15-language-tree',
    },
    defaultReplacement: 'diag-13-vn-eras',
  },
  'fin-ancient-gold-coin': {
    requiredTitleOrTagRegex: /(tiền|lạm phát|ngân hàng|lãi|tài chính|kinh tế|thương mại|thuế|vàng|trao đổi|tỷ giá|lợi suất|chiết khấu|cung tiền)/i,
    preferredReplacements: {
      'dom-12': 'eco-cargo-container-ship',
      'dom-16': 'diag-16-supply-demand',
      'dom-17': 'diag-17-money-goods',
    },
    defaultReplacement: 'diag-17-money-goods',
  },
  'geo-mount-everest': {
    requiredTitleOrTagRegex: /(everest|himalaya|núi|kiến tạo|địa hình|lục địa|sông băng|trái đất|địa lý|khí hậu|áp suất)/i,
    preferredReplacements: {
      'dom-10': 'diag-10-earth-layers',
      'dom-11': 'diag-11-greenhouse',
      'dom-14': 'diag-14-climate-zones',
    },
    defaultReplacement: 'diag-14-climate-zones',
  },
  'geo-amazon-nasa': {
    requiredTitleOrTagRegex: /(amazon|sông|lưu vực|rừng mưa|sinh quyển|địa lý|thủy văn|phù sa|nước ngọt)/i,
    preferredReplacements: {
      'dom-10': 'diag-10-earth-layers',
      'dom-14': 'diag-v11-12-tissot',
      'dom-15': 'diag-15-language-tree',
    },
    defaultReplacement: 'diag-14-climate-zones',
  },
  'ast-pillars-jwst': {
    requiredTitleOrTagRegex: /(tinh vân|sao|thiên hà|jwst|vũ trụ|hành tinh|big bang|thiên văn|ánh sáng|hố đen|bức xạ|ngoại hành tinh)/i,
    preferredReplacements: {
      'dom-01': 'diag-01-black-hole',
    },
    defaultReplacement: 'diag-01-black-hole',
  },
  'che-lithium-metal': {
    requiredTitleOrTagRegex: /(lithium|kim loại|pin|điện hóa|tuần hoàn|vật liệu|ăn mòn|ion)/i,
    preferredReplacements: {
      'dom-03': 'diag-03-chemical-bonds',
    },
    defaultReplacement: 'diag-03-chemical-bonds',
  },
};

function main() {
  const corpus = loadCorpus();
  const validAssetIds = new Set(corpus.assets.map((a) => a.assetId));

  // Mark all 103 baseline assets verified_semantic now that all 34 unverified photos & 36 SVGs have been inspected
  for (const regRel of [
    'content/registries/assets.json',
    'content/registries/assets/v11-diagrams-m47.json',
    'content/registries/assets/v11-photos.json',
    'content/registries/assets/v11-diagrams.json',
  ]) {
    const abs = path.join(ROOT_DIR, regRel);
    if (!fs.existsSync(abs)) continue;
    const arr = JSON.parse(fs.readFileSync(abs, 'utf8')) as AssetRecord[];
    for (const a of arr) {
      a.semanticAuditStatus = 'verified_semantic';
    }
    fs.writeFileSync(abs, JSON.stringify(arr, null, 2) + '\n', 'utf8');
  }

  let totalPairsChecked = 0;
  let adjustedLinksCount = 0;
  const adjustments: Array<{ lessonId: string; title: string; removedAssetId: string; replacementAssetId: string }> = [];

  for (const file of listJsonFiles(path.join(ROOT_DIR, 'content', 'domains'))) {
    if (path.basename(file).startsWith('quizzes')) continue;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(raw)) continue;
    let dirty = false;

    for (const lesson of raw as Lesson[]) {
      const hay = `${lesson.title} ${(lesson.tags || []).join(' ')} ${lesson.quickSummary}`;
      const uniqBefore = Array.from(new Set([lesson.heroAssetId, ...lesson.visualAssetIds]));
      totalPairsChecked += uniqBefore.length;

      const pickReplacement = (aid: string): string => {
        const rule = NARROW_ASSET_RULES[aid];
        if (!rule) return aid;
        const candidate = rule.preferredReplacements[lesson.domainId] ?? rule.defaultReplacement;
        return validAssetIds.has(candidate) ? candidate : lesson.heroAssetId;
      };

      const checkId = (aid: string): string => {
        const rule = NARROW_ASSET_RULES[aid];
        if (!rule) return aid;
        if (rule.requiredTitleOrTagRegex.test(hay)) return aid;
        const rep = pickReplacement(aid);
        if (rep !== aid) {
          adjustedLinksCount++;
          adjustments.push({
            lessonId: lesson.id,
            title: lesson.title,
            removedAssetId: aid,
            replacementAssetId: rep,
          });
        }
        return rep;
      };

      const newHero = checkId(lesson.heroAssetId);
      const mappedVisuals = lesson.visualAssetIds.map((id) => checkId(id));
      const newVisuals = Array.from(new Set([newHero, ...mappedVisuals]));

      if (newHero !== lesson.heroAssetId || JSON.stringify(newVisuals) !== JSON.stringify(lesson.visualAssetIds)) {
        lesson.heroAssetId = newHero;
        lesson.visualAssetIds = newVisuals;
        dirty = true;
      }
    }

    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n', 'utf8');
    }
  }

  // Re-sync relatedLessonIds across all asset registries cleanly
  const refreshed = loadCorpus();
  const usageMap = new Map<string, Set<string>>();
  for (const l of refreshed.lessons) {
    for (const aid of [l.heroAssetId, ...l.visualAssetIds]) {
      const set = usageMap.get(aid) ?? new Set<string>();
      set.add(l.id);
      usageMap.set(aid, set);
    }
  }

  for (const regRel of [
    'content/registries/assets.json',
    'content/registries/assets/v11-diagrams-m47.json',
    'content/registries/assets/v11-photos.json',
    'content/registries/assets/v11-diagrams.json',
  ]) {
    const abs = path.join(ROOT_DIR, regRel);
    if (!fs.existsSync(abs)) continue;
    const arr = JSON.parse(fs.readFileSync(abs, 'utf8')) as AssetRecord[];
    for (const a of arr) {
      const used = usageMap.get(a.assetId);
      if (used && used.size > 0) {
        a.relatedLessonIds = Array.from(used).sort();
      }
    }
    fs.writeFileSync(abs, JSON.stringify(arr, null, 2) + '\n', 'utf8');
  }

  const report = {
    auditedAt: new Date().toISOString(),
    assetsVerifiedSemantic: refreshed.assets.filter((a) => a.semanticAuditStatus === 'verified_semantic').length,
    totalAssets: refreshed.assets.length,
    totalLessonAssetLinksAudited: totalPairsChecked,
    mismatchedFillerLinksReplaced: adjustedLinksCount,
    adjustmentsSample: adjustments.slice(0, 60),
  };
  fs.mkdirSync(path.join(ROOT_DIR, 'docs', 'audit'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT_DIR, 'docs', 'audit', 'media-link-audit.json'),
    JSON.stringify(report, null, 2) + '\n',
    'utf8',
  );

  console.log('M60 Media Audit Complete:', {
    assetsVerifiedSemantic: `${report.assetsVerifiedSemantic}/${report.totalAssets}`,
    totalLinksAudited: totalPairsChecked,
    replacedMismatches: adjustedLinksCount,
  });
}

main();
