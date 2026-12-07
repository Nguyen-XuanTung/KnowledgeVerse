---
name: knowledgeverse-editorial
description: Editorial guidelines, Vietnamese science storytelling craft, fact-checking rules, anti-slop discipline, 100-point rubric (>=85/100 publish gate), and batch checkpoint workflow for KnowledgeVerse 2.0.
---

# KnowledgeVerse 2.0 Editorial Skill

## 1. Core Product Philosophy
**Mỗi ngày, hiểu thêm một chút về thế giới.**

KnowledgeVerse 2.0 is a curated popular-knowledge magazine for curious readers, never a digital textbook, formula dump, or AI content mill. Every story must feel rewarding to read over breakfast, on a commute, during a break, or before sleep. No mandatory order, no guilt, no homework feeling.

## 2. The 16 Curiosity Categories
1. `neu-nhu`: Nếu như? (Hypotheticals analyzed with real science, economics, biology, society)
2. `tai-sao-lai-the`: Tại sao lại thế? (Everyday mysteries we rarely stop to notice)
3. `the-gioi-van-hanh`: Thế giới vận hành thế nào? (Modern systems behind daily life)
4. `the-gioi-da-tung`: Thế giới đã từng (Human history, inventions, daily life, including Vietnamese history)
5. `bo-nao-ky-la`: Bộ não kỳ lạ (Psychology, perception, memory, human quirks; clearly distinguish evidence vs hypotheses)
6. `nghe-vo-ly`: Nghe vô lý nhưng có thật (Counterintuitive truths explained deeply, never bare trivia lists)
7. `hieu-sai`: Những điều chúng ta hiểu sai (Calm, evidence-based myth busting without clickbait)
8. `chua-co-loi-giai`: Những câu hỏi chưa có lời giải (Scientific frontiers; explicit about uncertainty)
9. `phat-minh-tinh-co`: Những phát minh tình cờ (Verified historical accidents behind real discoveries)
10. `nghich-ly`: Những nghịch lý kỳ lạ (Paradoxes taught through concrete stories before formulas)
11. `tien-bac-cuoc-song`: Tiền bạc và cuộc sống (Economics, markets, consumer behavior without investment advice)
12. `tuong-lai`: Tương lai của chúng ta (AI, robotics, energy, medicine, space; distinguish existing vs experimental vs speculative)
13. `the-gioi-vo-hinh`: Thế giới vô hình (Microbes, atoms, electromagnetic waves, data networks)
14. `sinh-vat-ky-la`: Những sinh vật kỳ lạ (Evolution, adaptation, animal behavior)
15. `vu-tru-ton-tai`: Vũ trụ và sự tồn tại (Astronomy, cosmology, space, time)
16. `binh-thuong-la-thuong`: Những thứ bình thường không hề bình thường (Everyday objects with hidden engineering or history)

## 3. Topic Selection & Title Craft
- Ask before drafting: Would I tap this title on my phone? What is surprising here? Does it connect to life or spark imagination?
- Frame titles around curiosity, contrast, or a concrete situation, keeping them crisp (under 95 characters where possible).
- Replace dry textbook titles ("Giới thiệu về lạm phát") with sharp questions ("Tại sao chính phủ không in thêm tiền để mọi người đều giàu?").

## 4. Writing Formats
- `quick_read` (Đọc nhanh): 150 to 300 words, 1 to 2 minutes. One sharp question and one illuminating explanation. Avoid unnecessary subheadings.
- `story` (Câu chuyện): 400 to 900 words, 3 to 6 minutes. The primary KnowledgeVerse format with narrative momentum, concrete analogies, and surprising turns.
- `deep_explore` (Khám phá sâu): 1,000 to 1,800 words, 6 to 12 minutes. Reserved for rich subjects that benefit from clear section breaks.

## 5. Voice & Anti-Slop Mandate (Zero Tolerance)
Write like someone who truly understands the subject explaining it over coffee to a smart friend with zero specialist background. Explain any new term immediately in context. Vary openings (mini-scene, thought experiment, historical episode, sudden twist).

Strictly forbidden across all stories, UI labels, and documentation:
- No em-dash (`—`) or en-dash (`–`).
- No spaced hyphen (` - `) in prose.
- No decorative emojis.
- No AI-slop clichés ("Trong thế giới hiện đại ngày nay", "Bạn có bao giờ tự hỏi", "Hãy cùng khám phá", "Hành trình kỳ diệu", "Không chỉ đơn thuần là", "Qua đó, chúng ta có thể thấy", "Tóm lại, đây là một minh chứng", "Đóng vai trò vô cùng quan trọng").
- No textbook openings ("Trong bài viết này chúng ta sẽ tìm hiểu..."), no forced moralizing endings, no repetitive bullet lists replacing prose, no excessive bolding/colons/parentheses, and no mass template generation.

## 6. Scientific Fact-Checking & Verification
- Every published story needs at least 1 real, verifiable non-homepage reference URL (NASA, ESA, NOAA, USGS, WHO, NIH, peer-reviewed journals, university resources, RFCs, official statistical agencies, reputable archives). Never fabricate DOIs, papers, or URLs.
- For `neu-nhu` stories: state changed and unchanged assumptions, verify units and order-of-magnitude estimates, note model limits, and keep optional math inside collapsible `deeper_note` blocks.
- For health, neuroscience, psychology, personal finance, and open questions: attach an explicit `epistemicNote` clarifying established consensus vs open hypotheses or non-clinical/non-investment boundaries.

## 7. 100-Point Publish Gate Rubric
A story can only hold `editorialStatus: "published"` if `totalScore >= 85` and zero factual/slop/copyright/duplicate defects exist:
1. Accuracy & scientific verification: 25 pts
2. Clarity & accessibility: 20 pts
3. Topic appeal & curiosity: 15 pts
4. Storytelling quality: 15 pts
5. Natural Vietnamese prose: 10 pts
6. Originality: 10 pts
7. Presentation & visual/structural craft: 5 pts

## 8. Batch & Checkpoint Protocol
- Expand library in curated batches of 25 to 50 stories, never bulk-generated in a single unsupervised script.
- Update `content/v2/topic-backlog.json`, `content/v2/checkpoint.json`, and `docs/CONTENT_TASK_BOARD.md` after every batch.
- Run `npm run content:validate:v2` and an independent editorial audit before marking any story `published`.
