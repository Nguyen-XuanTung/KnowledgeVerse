---
name: knowledgeverse-editorial
description: Editorial guidelines, Vietnamese science storytelling craft, visual and video curation, fact-checking rules, anti-slop discipline, 100-point rubric (>=85/100 publish gate), and 10-question quality gate for KnowledgeVerse 3.0.
---

# KnowledgeVerse 3.0 Editorial Skill

## 1. Core Product Philosophy
**Mỗi ngày, hiểu thêm một chút về thế giới.**

KnowledgeVerse 3.0 is an illustrated, curiosity-driven Vietnamese popular-science and culture library designed for reading before sleep, over breakfast, or during a quiet break, offering a genuine alternative to passive social scrolling. It is never a textbook, glossary dump, or AI content mill. Every piece must earn its place by making the reader think: why did I never know this, or what happens if we push this idea further.

## 2. Craft Principles Synthesized from Reference Works
Note on honesty: The principles below synthesize documented storytelling techniques from publicly accessible web essays, talks, interviews, and published critical analyses of the reference authors, magazines, and science channels (including Bill Bryson, Ed Yong, Randall Munroe, Merlin Sheldrake, Oliver Sacks, Mark Miodownik, Kassia St Clair, Carlo Rovelli, Alan Weisman, Quanta Magazine, National Geographic, Smithsonian Magazine, Scientific American, NASA, BBC Earth, Kurzgesagt, Veritasium, Vsauce, MinutePhysics, 3Blue1Brown, SmarterEveryDay, PBS Space Time, TED-Ed, Practical Engineering, Technology Connections, The Pudding, Bartosz Ciechanowski, Wait But Why, Nicky Case, and Our World in Data). We do not claim full-text access to copyrighted books where full texts could not be read.

Key storytelling lessons applied with an independent Vietnamese editorial voice:
1. **Open a curiosity loop immediately**: Start with a lived human scene, sensory disorientation, paradox, or misconception that disrupts intuition before giving any formal label.
2. **Everyday anchor before abstraction**: Ground complex physics, biology, or math in a coffee mug, manhole cover, elevator mirror, or phone screen before zooming out to universal rules.
3. **Humanize discovery**: Present science as an active detective story filled with clever measurements, accidental lab turns, and honest debate rather than dead facts.
4. **Show, never lecture**: Place verified photos, explanatory cross-sections, interactive simulations, and curated videos right next to the paragraph they clarify.
5. **Radical honesty about uncertainty**: Distinguish confirmed measurements, model estimates, open hypotheses, and scientific disagreements clearly.

## 3. Topic Selection & 16 Curiosity Categories
Keep the 16 curiosity categories (`neu-nhu`, `tai-sao-lai-the`, `the-gioi-van-hanh`, `the-gioi-da-tung`, `bo-nao-ky-la`, `nghe-vo-ly`, `hieu-sai`, `chua-co-loi-giai`, `phat-minh-tinh-co`, `nghich-ly`, `tien-bac-cuoc-song`, `tuong-lai`, `the-gioi-vo-hinh`, `sinh-vat-ky-la`, `vu-tru-ton-tai`, `binh-thuong-la-thuong`) while expanding across archaeology, anthropology, linguistics, culinary history, architecture, art, music, sociology, everyday economics, microbiology, and unsolved history.

Reject generic textbook titles ("Năng lượng là gì?", "Tổng quan về AI"). Every backlog candidate requires 7 fields: central question, surprise factor, knowledge gained, distinct narrative angle, source lead, media potential (visuals/video/simulation), and overlap status.

## 4. Three Formats & Visual/Media Targets
Depth follows the subject, never artificial padding:
- `quick_read`: 500 to 1,000 words, 3 to 6 meaningful visuals (hero + inline figures), 0 to 1 verified video, max 2 subheadings.
- `story`: 1,000 to 2,500 words, 5 to 12 meaningful visuals, 1 to 3 verified videos, max 6 subheadings.
- `deep_explore`: 2,500 to 5,000+ words, 10 to 25 meaningful visuals (or all core stages/cutaways needed), 1 to 3+ verified videos, max 10 subheadings.

## 5. Nine Storytelling Modes (Vary Across Every Batch)
1. `journey` (travel through space, ocean depth, or inside a human organ)
2. `historical_scene` (archaeologically grounded day-in-the-life or turning point, zero invented quotes)
3. `everyday_mystery` (ordinary phenomenon hiding deep physics or psychology)
4. `paradox` (intuition trap resolved step by step)
5. `scientist_detective` (following how researchers measured the seemingly unmeasurable)
6. `micro_to_macro` (from a soap molecule or raindrop to global systems)
7. `deep_time` (tracking landscapes, species, or civilizations over millennia)
8. `thought_experiment` (What If analysis with explicit changed/unchanged assumptions)
9. `system_trace` (following one packet, coin, kilowatt, or water drop through hidden infrastructure)

## 6. Visuals, Videos & Simulations Standards
- **Per-asset licensing check**: Only use `public_domain`, `cc0`, `cc_by`, or `cc_by_sa` from Wikimedia Commons, NASA, ESA, NOAA, USGS, Smithsonian, Met, Wellcome, or original bespoke SVG diagrams. Never assume an entire site is open license.
- **Placement**: Embed every `figure` directly beside the paragraph it explains, with an informative Vietnamese caption explaining what the reader is seeing.
- **Videos**: Verify every YouTube video live via oEmbed + watch-page player response (`scripts/verify-videos.ts`). Record real title, channel, durationSeconds, language, verified subtitle status (`manual_vi`, `auto_vi`, `auto_translate_only`, `none`, `unverified`), embeddability, and verified timestamps only when actually checked. Never invent IDs, durations, or captions.
- **Simulations**: Quantitative models require formulas, units, assumptions, and unit tests. Illustrative models must be labeled honestly.

## 7. Anti-Slop Mandate & 10-Question Publish Gate
Strictly forbidden across stories, anthologies, UI labels, and docs:
- Em-dash (`—`), en-dash (`–`), spaced hyphen (` - `) in prose, decorative emojis.
- AI clichés (`trong thế giới hiện đại ngày nay`, `bạn có bao giờ tự hỏi`, `hãy cùng khám phá`, `hành trình kỳ diệu`, `mở ra một thế giới mới`, `không chỉ đơn thuần là`, `đóng vai trò vô cùng quan trọng`, etc.).
- Uniform openings, bullet lists replacing storytelling, fabricated facts/quotes/DOIs/citations, or forced moralizing conclusions.

Before setting `editorialStatus: "published"`, pass `totalScore >= 85` AND verify all 10 self-evaluation questions:
1. Does the title genuinely make a curious reader tap?
2. Does it deliver at least one unforgettable insight?
3. Is the narrative arc natural and gripping?
4. Can a non-specialist understand every concept in context?
5. Do the visuals clarify spatial, physical, or historical reality?
6. Does every video add perspective text cannot convey alone?
7. Are all numbers, dates, and claims supported by real sources?
8. Is every paragraph free of padding, filler, or repetition?
9. Is this piece clearly distinct from other stories in voice and structure?
10. Would this feel worthy as a chapter in a favorite popular-science book?
