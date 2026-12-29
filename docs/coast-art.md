# 觀測站主視覺

以內建 ImageGen 產生 2172 × 724 的台灣海岸風場插畫，轉為 WebP 供[首頁與分享預覽](../public/coast.webp)使用。數值和燈號由網站根據資料繪製。

## ImageGen prompt

Use case: illustration-story
Asset: panoramic landscape art for the masthead of a Taiwanese electricity data website. A beautiful midcentury Taiwan travel print. Extremely wide 3:1 landscape. Full bleed, no lettering at all. A bright clear powder blue sky, thin stylised streaks of pale cloud, and a single soft tangerine sun. In the RIGHT TWO THIRDS a crisp graphite-blue steel lattice electricity pylon with accurate fine sagging cables stretching out of frame to the right, three elegant white wind turbines of different heights by a glistening teal blue strait with distant islands, tiny seaside houses with terracotta roofs tucked into the foothills, and densely forested rugged central Taiwan mountain ridges receding in overlapping lush teal, turquoise and deep ocean blue layers. Strong horizontal silhouettes, beautiful cut-paper shapes and very fine ink stipple shading, subtle grain. Detailed editorial illustration with lovely light and shadow, calm luminous morning. Main windmill and pylon are large focal points. Keep their tops and bases inside the frame. Put the sun at about 63% of width, transmission tower at 85%. LEFT THIRD must be almost completely empty airy pale BLUE SKY with only very distant mountain mist at the bottom, for later text overlay. Not a UI mockup. No typography, no symbols, no diagram, no border, no frames or margins, no vignette.

## 動態圖層

內建 ImageGen 以原圖為底，產生[不含風機的海岸](../public/coast-backdrop.webp)，轉為 WebP；風機的塔身、可旋轉的葉片與海面光影由 [Coast](../app/coast.tsx) 繪製。原插畫保留給分享預覽使用。

Use case: precise-object-edit
Asset type: 3:1 ultra wide background plate for a Taiwanese electricity dashboard with moving turbines.
Input image 1: edit target, a panoramic illustrated Taiwan coastal landscape.
Primary request: remove the THREE WHITE WIND TURBINES COMPLETELY (all rotor blades, nacelles AND white mast structures), inpainting the missing parts with natural mountain ridges, mist, coastline, shrubs and sky. We will put moving turbines back in code, so the picture itself MUST contain ZERO turbines, ZERO masts or blades.
Keep the detailed steel lattice high-voltage tower and its sagging black cables on the far right. Preserve the original wide 3:1 format, full bleed and exact composition, sun placement, sea, green slopes and houses, unoccupied sky to the left, turquoise mountain colors and the lovely subtle screenprinted stippled illustration textures. Keep every other detail unchanged. No lettering, no extra elements, no watermark, no border.
