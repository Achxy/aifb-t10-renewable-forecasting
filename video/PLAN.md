# GridCast — Remotion SaaS Demo Video Plan

## Approach
No screen recording. No slopy SVGs. Every visualization uses a proper charting library (@nivo).
6 cinematic scenes, ~2.5 minutes, 1080p 30fps.

## Setup
```
video/
├── package.json          # remotion, @nivo/core, @nivo/line, @nivo/bar, @nivo/geo
├── tsconfig.json
├── remotion.config.ts
├── src/
│   ├── Root.tsx
│   ├── tokens.ts
│   ├── data.ts            # Pre-computed forecast data
│   ├── background.tsx
│   ├── components/
│   │   ├── ForecastChart.tsx   # @nivo/line with animated band
│   │   ├── DriverBars.tsx      # @nivo/bar horizontal
│   │   ├── ValidationChart.tsx # @nivo/bar grouped
│   │   ├── KPIRow.tsx          # Animated metric tiles
│   │   ├── PipelineFlow.tsx    # 4-step animated pipeline
│   │   ├── ConfidenceMeter.tsx # Spring-animated fill
│   │   └── Transition.tsx      # Scene fade helper
│   └── scenes/
│       ├── 1_Problem.tsx       # 0:00-0:18
│       ├── 2_Dashboard.tsx     # 0:18-0:50
│       ├── 3_Assets.tsx        # 0:50-1:20
│       ├── 4_Explain.tsx       # 1:20-1:50
│       ├── 5_Architecture.tsx  # 1:50-2:20
│       └── 6_Closing.tsx       # 2:20-2:45
```

## Scenes
1. **Problem** (18s) — Karnataka stats, forecast gap
2. **Dashboard Hero** (32s) — @nivo/line forecast chart + KPI tiles + confidence meter
3. **Asset Flexibility** (30s) — Solar→Wind data morph, cluster toggle
4. **Explainability** (30s) — @nivo/bar driver impact, what-if slider animation
5. **Architecture** (30s) — 4-step pipeline flow animation
6. **Closing** (25s) — Logo, constraints, CTA

## Design Tokens
```css
bg: #f4f6f3, ink: #20251f, accent: #2f7d68
solar: #b88734, wind: #2f7d68, risk: #b65f52
font: Geist + tabular-nums mono
```

## Data
Pre-compute from `localForecastAsset()` → static JSON used across all scenes.

## Libraries
- @nivo/line (forecast chart)
- @nivo/bar (drivers, validation)
- framer-motion (transitions)
- @remotion/google-fonts (Geist)

## Anti-patterns avoided
- No manual SVG path strings
- No innerHTML rendering
- No screenshot images
- No hackathon metadata in video
- No fake hardcoded Karnataka polygon
