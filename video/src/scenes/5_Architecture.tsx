import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";
import { Background } from "../components/Background";
import { PipelineFlow } from "../components/PipelineFlow";
import { FadeIn, SlideUp } from "../components/Transitions";

export const Scene5_Architecture: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <Background>
      <Audio src={staticFile("audio/scene5.mp3")} />
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px 80px",
          gap: 40,
        }}
      >
        {/* Section header */}
        <div>
          <FadeIn delay={5}>
            <p
              style={{
                fontFamily: fontFamily.sans,
                color: tokens.muted,
                fontSize: 12,
                fontWeight: 680,
                margin: "0 0 8px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Architecture
            </p>
          </FadeIn>
          <SlideUp delay={12} offset={20}>
            <h2
              style={{
                fontFamily: fontFamily.sans,
                fontSize: 48,
                fontWeight: 735,
                color: tokens.ink,
                lineHeight: 1.04,
                margin: 0,
              }}
            >
              Layer beside existing systems
            </h2>
          </SlideUp>
        </div>

        {/* Pipeline */}
        <div
          style={{
            border: `1px solid ${tokens.line}`,
            borderRadius: 8,
            background: "rgba(255,255,255,0.90)",
            padding: 36,
          }}
        >
          <PipelineFlow />
        </div>

        {/* Constraint highlights */}
        <div
          style={{
            display: "flex",
            gap: 24,
            opacity: interpolate(frame, [70, 85], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {[
            {
              icon: "⊘",
              label: "No hosted LLM",
              desc: "All computation runs on masked data with no external API calls.",
            },
            {
              icon: "⬡",
              label: "Sidecar layer",
              desc: "Existing SCADA and EMS systems remain untouched.",
            },
            {
              icon: "◎",
              label: "Deterministic replay",
              desc: "Validation uses masked walk-forward with calibrated quantiles.",
            },
          ].map((item, i) => (
            <div
              key={item.label}
              style={{
                flex: 1,
                padding: 20,
                border: `1px solid ${tokens.line}`,
                borderRadius: 8,
                background: "rgba(255,255,255,0.70)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <span
                style={{
                  fontFamily: fontFamily.mono,
                  fontSize: 22,
                  color: tokens.accent,
                }}
              >
                {item.icon}
              </span>
              <strong style={{ fontFamily: fontFamily.sans, color: tokens.ink, fontSize: 16 }}>
                {item.label}
              </strong>
              <span
                style={{
                  fontFamily: fontFamily.sans,
                  color: tokens.muted,
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                {item.desc}
              </span>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </Background>
  );
};
