import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, spring } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";
import { Background } from "../components/Background";
import { FadeIn, SlideUp } from "../components/Transitions";

export const Scene1_Problem: React.FC = () => {
  const frame = useCurrentFrame();

  const mapLineOpacity = spring({ frame, fps: 30, config: { damping: 12, stiffness: 100 } });

  return (
    <Background>
      <Audio src={staticFile("audio/scene1.mp3")} />
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: 80,
        }}
      >
        {/* Eyebrow */}
        <FadeIn delay={5}>
          <p
            style={{
              fontFamily: fontFamily.sans,
              color: tokens.muted,
              fontSize: 14,
              fontWeight: 680,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              margin: 0,
            }}
          >
            Theme 10 · KREDL / KSPDCL
          </p>
        </FadeIn>

        {/* Main headline */}
        <SlideUp delay={15} offset={30}>
          <h1
            style={{
              fontFamily: fontFamily.sans,
              fontSize: 88,
              fontWeight: 780,
              color: tokens.ink,
              lineHeight: 0.98,
              textAlign: "center",
              margin: "18px 0 0",
              maxWidth: 900,
            }}
          >
            Karnataka renewable forecast console
          </h1>
        </SlideUp>

        {/* Subtitle */}
        <SlideUp delay={30} offset={20}>
          <p
            style={{
              fontFamily: fontFamily.sans,
              color: "#4c5549",
              fontSize: 22,
              lineHeight: 1.55,
              textAlign: "center",
              maxWidth: 680,
              margin: "24px 0 0",
            }}
          >
            Day-ahead and intra-day forecasts with calibrated uncertainty,
            driver attribution, and flexible aggregation.
          </p>
        </SlideUp>

        {/* Stat row */}
        <SlideUp delay={50} offset={20}>
          <div
            style={{
              display: "flex",
              gap: 64,
              marginTop: 48,
            }}
          >
            <div style={{ textAlign: "center" }}>
              <span
                style={{
                  fontFamily: fontFamily.mono,
                  fontSize: 48,
                  fontWeight: 700,
                  color: tokens.accent,
                  display: "block",
                }}
              >
                3,000+
              </span>
              <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 15 }}>
                MW solar capacity
              </span>
            </div>
            <div style={{ textAlign: "center" }}>
              <span
                style={{
                  fontFamily: fontFamily.mono,
                  fontSize: 48,
                  fontWeight: 700,
                  color: tokens.accent,
                  display: "block",
                }}
              >
                1,400+
              </span>
              <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 15 }}>
                MW wind capacity
              </span>
            </div>
            <div style={{ textAlign: "center" }}>
              <span
                style={{
                  fontFamily: fontFamily.mono,
                  fontSize: 48,
                  fontWeight: 700,
                  color: tokens.risk,
                  display: "block",
                }}
              >
                30%+
              </span>
              <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 15 }}>
                renewable penetration
              </span>
            </div>
          </div>
        </SlideUp>

        {/* Animated Karnataka outline */}
        <div style={{ marginTop: 52, opacity: mapLineOpacity }}>
          <svg viewBox="0 0 280 200" width={240} height={171}>
            <path
              d="M186 0 L270 12 L312 78 L298 136 L342 188 L290 278 L188 288 L114 230 L130 158 L86 92 Z"
              fill="none"
              stroke={tokens.accent}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="600"
              strokeDashoffset={600 * (1 - mapLineOpacity)}
              opacity={0.5}
            />
            <circle cx="262" cy="150" r={5} fill={tokens.solar} opacity={mapLineOpacity} />
            <circle cx="202" cy="110" r={4} fill={tokens.solar} opacity={mapLineOpacity} />
            <circle cx="230" cy="184" r={4} fill={tokens.wind} opacity={mapLineOpacity} />
            <circle cx="165" cy="90" r={3.5} fill={tokens.wind} opacity={mapLineOpacity} />
          </svg>
        </div>
      </AbsoluteFill>
    </Background>
  );
};
