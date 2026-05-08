import React from "react";
import { useCurrentFrame, interpolate, spring } from "remotion";
import { tokens } from "../tokens";
import { ValidationResult, formatMW } from "../data";
import { fontFamily } from "../fonts";

interface Props {
  validation: ValidationResult;
}

export const ValidationChart: React.FC<Props> = ({ validation }) => {
  const frame = useCurrentFrame();

  const maxVal = Math.max(
    validation.mean_model_mae_mw,
    validation.mean_persistence_mae_mw
  ) * 1.3;

  const modelWidth = spring({
    frame,
    fps: 30,
    from: 0,
    to: validation.mean_model_mae_mw / maxVal,
    config: { damping: 12, stiffness: 100 },
  });

  const persistWidth = spring({
    frame: Math.max(0, frame - 15),
    fps: 30,
    from: 0,
    to: validation.mean_persistence_mae_mw / maxVal,
    config: { damping: 12, stiffness: 100 },
  });

  const improvementOpacity = interpolate(frame, [30, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Model MAE bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span
          style={{
            fontFamily: fontFamily.sans,
            color: tokens.muted,
            fontSize: 14,
            width: 130,
          }}
        >
          Model MAE
        </span>
        <div
          style={{
            flex: 1,
            height: 38,
            background: tokens.panelSoft,
            borderRadius: 8,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: `${modelWidth * 100}%`,
              background: tokens.accent,
              borderRadius: 8,
              transition: "width 0.1s linear",
            }}
          />
          <span
            style={{
              position: "absolute",
              top: "50%",
              transform: "translateY(-50%)",
              left: `${modelWidth * 100 + 2}%`,
              fontFamily: fontFamily.mono,
              fontSize: 14,
              color: tokens.ink,
              paddingLeft: 8,
            }}
          >
            {formatMW(validation.mean_model_mae_mw, 1)} MW
          </span>
        </div>
      </div>

      {/* Persistence MAE bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span
          style={{
            fontFamily: fontFamily.sans,
            color: tokens.muted,
            fontSize: 14,
            width: 130,
          }}
        >
          Persistence MAE
        </span>
        <div
          style={{
            flex: 1,
            height: 38,
            background: tokens.panelSoft,
            borderRadius: 8,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: `${persistWidth * 100}%`,
              background: tokens.lineStrong,
              borderRadius: 8,
              transition: "width 0.1s linear",
            }}
          />
          <span
            style={{
              position: "absolute",
              top: "50%",
              transform: "translateY(-50%)",
              left: `${persistWidth * 100 + 2}%`,
              fontFamily: fontFamily.mono,
              fontSize: 14,
              color: tokens.ink,
              paddingLeft: 8,
            }}
          >
            {formatMW(validation.mean_persistence_mae_mw, 1)} MW
          </span>
        </div>
      </div>

      {/* Improvement stat */}
      <div
        style={{
          marginTop: 12,
          opacity: improvementOpacity,
          display: "flex",
          gap: 24,
        }}
      >
        <div>
          <span
            style={{
              fontFamily: fontFamily.mono,
              fontSize: 32,
              fontWeight: 700,
              color: tokens.accent,
            }}
          >
            {formatMW(validation.mean_improvement_pct, 1)}%
          </span>
          <span
            style={{
              display: "block",
              fontFamily: fontFamily.sans,
              color: tokens.muted,
              fontSize: 13,
            }}
          >
            improvement over persistence
          </span>
        </div>
        <div>
          <span
            style={{
              fontFamily: fontFamily.mono,
              fontSize: 32,
              fontWeight: 700,
              color: tokens.accent,
            }}
          >
            {formatMW(validation.mean_coverage_pct, 1)}%
          </span>
          <span
            style={{
              display: "block",
              fontFamily: fontFamily.sans,
              color: tokens.muted,
              fontSize: 13,
            }}
          >
            90% interval coverage
          </span>
        </div>
      </div>
    </div>
  );
};
