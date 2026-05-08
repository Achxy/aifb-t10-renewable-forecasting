import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";
import { Background } from "../components/Background";
import { ForecastChart } from "../components/ForecastChart";
import { KPIRow } from "../components/KPIRow";
import { ConfidenceMeter } from "../components/ConfidenceMeter";
import { FadeIn, SlideUp } from "../components/Transitions";
import { solarForecast, windForecast, solarCluster, windCluster, formatMW } from "../data";

export const Scene3_Assets: React.FC = () => {
  const frame = useCurrentFrame();

  // Toggle between solar and wind based on frame
  const phase = Math.floor(frame / 240); // 0: solar, 1: wind, 2: solar cluster, 3: wind cluster
  const phaseT = (frame % 240) / 240;

  const currentPhase = Math.min(phase, 3);
  const isSolar = currentPhase % 2 === 0;
  const isCluster = currentPhase >= 2;

  const currentData = isCluster
    ? (isSolar ? solarCluster : windCluster)
    : (isSolar ? solarForecast : windForecast);

  const phaseLabel =
    currentPhase === 0
      ? "Pavagada Solar Park — 2,050 MW"
      : currentPhase === 1
      ? "Chitradurga Wind Cluster — 800 MW"
      : currentPhase === 2
      ? "Karnataka Solar Cluster · 3,000 MW"
      : "Karnataka Wind Cluster · 1,400 MW";

  const phaseType = isSolar ? "solar" : "wind";

  // Crossfade between phases
  const crossfade = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Background>
      <Audio src={staticFile("audio/scene3.mp3")} />
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "44px 60px 36px",
          gap: 20,
        }}
      >
        {/* Header with asset type toggle visual */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <FadeIn delay={5}>
            <strong
              style={{
                fontFamily: fontFamily.sans,
                fontWeight: 720,
                fontSize: 20,
                color: tokens.ink,
              }}
            >
              {phaseLabel}
            </strong>
          </FadeIn>

          {/* Toggle switches */}
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                padding: 4,
                border: `1px solid ${tokens.line}`,
                borderRadius: 8,
                background: "rgba(255,255,255,0.70)",
              }}
            >
              <div
                style={{
                  padding: "8px 20px",
                  borderRadius: 6,
                  background: isSolar ? tokens.accent : "transparent",
                  color: isSolar ? "#f7faf6" : tokens.muted,
                  fontFamily: fontFamily.sans,
                  fontSize: 14,
                  fontWeight: 650,
                  transition: "all 0.3s",
                }}
              >
                Solar
              </div>
              <div
                style={{
                  padding: "8px 20px",
                  borderRadius: 6,
                  background: !isSolar ? tokens.accent : "transparent",
                  color: !isSolar ? "#f7faf6" : tokens.muted,
                  fontFamily: fontFamily.sans,
                  fontSize: 14,
                  fontWeight: 650,
                  transition: "all 0.3s",
                }}
              >
                Wind
              </div>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                fontFamily: fontFamily.sans,
                color: tokens.muted,
                fontSize: 14,
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 24,
                  border: `1px solid ${isCluster ? "rgba(47,125,104,0.50)" : tokens.line}`,
                  borderRadius: 999,
                  background: isCluster ? tokens.accentSoft : "transparent",
                  position: "relative",
                  transition: "all 0.3s",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 3,
                    left: isCluster ? 21 : 3,
                    width: 16,
                    height: 16,
                    borderRadius: 999,
                    background: isCluster ? tokens.accent : tokens.muted,
                    transition: "all 0.3s",
                  }}
                />
              </div>
              Cluster aggregate
            </label>
          </div>
        </div>

        {/* Content */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.48fr 0.52fr",
            gap: 16,
            flex: 1,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              style={{
                flex: 1,
                border: `1px solid ${tokens.line}`,
                borderRadius: 8,
                background: "rgba(255,255,255,0.90)",
                padding: 24,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <p
                style={{
                  fontFamily: fontFamily.sans,
                  color: tokens.muted,
                  fontSize: 12,
                  fontWeight: 680,
                  margin: "0 0 12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Next 24 hours
              </p>
              <div style={{ flex: 1 }}>
                <ForecastChart forecast={currentData.forecast} />
              </div>
            </div>
            <KPIRow summary={currentData.summary} />
          </div>

          <SlideUp delay={20} offset={30}>
            <div
              style={{
                border: `1px solid ${tokens.line}`,
                borderRadius: 8,
                background: "rgba(255,255,255,0.90)",
                padding: 28,
                display: "flex",
                flexDirection: "column",
                gap: 22,
              }}
            >
              <p
                style={{
                  fontFamily: fontFamily.sans,
                  color: tokens.muted,
                  fontSize: 12,
                  fontWeight: 680,
                  margin: 0,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Current operating call
              </p>
              <h2
                style={{
                  fontFamily: fontFamily.sans,
                  fontSize: 32,
                  fontWeight: 735,
                  color: tokens.ink,
                  lineHeight: 1.04,
                  margin: 0,
                }}
              >
                {isSolar
                  ? "Solar schedule is usable with afternoon reserve watch."
                  : "Wind profile supports staged intra-day revision."}
              </h2>
              <ConfidenceMeter confidence="Medium" />

              {/* Feature highlight */}
              <div
                style={{
                  marginTop: "auto",
                  padding: 16,
                  border: `1px solid ${tokens.accentSoft}`,
                  borderRadius: 8,
                  background: tokens.accentSoft,
                  opacity: interpolate(frame, [0, 15], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                <p
                  style={{
                    fontFamily: fontFamily.sans,
                    color: tokens.accentInk,
                    fontSize: 15,
                    lineHeight: 1.5,
                    margin: 0,
                  }}
                >
                  Same model family handles solar, wind, plant-level, and cluster-level forecasts.
                  No separate pipelines or retraining required.
                </p>
              </div>
            </div>
          </SlideUp>
        </div>
      </AbsoluteFill>
    </Background>
  );
};
