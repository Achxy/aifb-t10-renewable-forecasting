import React from "react";
import { useCurrentFrame, interpolate, spring } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";

interface Step {
  number: number;
  title: string;
  subtitle: string;
}

const steps: Step[] = [
  { number: 1, title: "Weather + masked SCADA", subtitle: "NWP, satellite, plant meter history" },
  { number: 2, title: "Global learner", subtitle: "Asset, geography, season and physics features" },
  { number: 3, title: "Quantile calibration", subtitle: "50% and 90% intervals by horizon" },
  { number: 4, title: "Operator outputs", subtitle: "Forecast, drivers, reserve-aware ranges" },
];

export const PipelineFlow: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 16,
        width: "100%",
      }}
    >
      {steps.map((step, i) => {
        const delay = i * 18;
        const opacity = interpolate(frame, [delay, delay + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const y = interpolate(frame, [delay, delay + 15], [20, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const lineProgress = interpolate(frame, [delay + 10, delay + 40], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        return (
          <div
            key={step.number}
            style={{
              opacity,
              transform: `translateY(${y}px)`,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              borderTop: `2px solid ${lineProgress > 0.3 ? tokens.accent : tokens.line}`,
              paddingTop: 14,
              transition: "border-color 0.3s",
            }}
          >
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 6,
                background: tokens.accentSoft,
                color: tokens.accentInk,
                display: "grid",
                placeItems: "center",
                fontFamily: fontFamily.mono,
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              {step.number}
            </span>
            <strong
              style={{
                fontFamily: fontFamily.sans,
                fontSize: 17,
                color: tokens.ink,
                lineHeight: 1.3,
              }}
            >
              {step.title}
            </strong>
            <small
              style={{
                fontFamily: fontFamily.sans,
                color: tokens.muted,
                fontSize: 13,
                lineHeight: 1.45,
              }}
            >
              {step.subtitle}
            </small>
          </div>
        );
      })}
    </div>
  );
};
