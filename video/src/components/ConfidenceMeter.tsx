import React from "react";
import { useCurrentFrame, interpolate, spring } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";

interface Props {
  confidence: "High" | "Medium" | "Low";
}

export const ConfidenceMeter: React.FC<Props> = ({ confidence }) => {
  const frame = useCurrentFrame();
  const fillWidth = confidence === "High" ? 82 : confidence === "Medium" ? 58 : 34;
  const fillColor = confidence === "Low" ? tokens.risk : tokens.accent;

  const width = spring({
    frame,
    fps: 30,
    from: 0,
    to: fillWidth,
    config: { damping: 14, stiffness: 60 },
    delay: 8,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: fontFamily.sans,
          color: tokens.muted,
          fontSize: 14,
        }}
      >
        <span>Confidence</span>
        <strong style={{ color: tokens.ink, fontFamily: fontFamily.sans }}>
          {confidence}
        </strong>
      </div>
      <div
        style={{
          height: 12,
          borderRadius: 999,
          background: tokens.panelSoft,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${width}%`,
            height: "100%",
            borderRadius: 999,
            background: fillColor,
            transition: "width 0.05s linear",
          }}
        />
      </div>
    </div>
  );
};
