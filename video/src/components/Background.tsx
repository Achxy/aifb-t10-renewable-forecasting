import React from "react";
import { AbsoluteFill } from "remotion";
import { tokens } from "../tokens";

// Warm earth-tone grid pattern — not generic green
export const Background: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      background: tokens.bg,
      backgroundImage: `
        linear-gradient(90deg, rgba(196,116,43,0.04) 1px, transparent 1px),
        linear-gradient(180deg, rgba(196,116,43,0.035) 1px, transparent 1px)
      `,
      backgroundSize: "44px 44px",
    }}
  >
    <AbsoluteFill
      style={{
        backgroundImage:
          "radial-gradient(rgba(23,26,20,0.20) 0.7px, transparent 0.7px)",
        backgroundSize: "5px 5px",
        opacity: 0.22,
        mixBlendMode: "multiply",
        pointerEvents: "none",
      }}
    />
    {children}
  </AbsoluteFill>
);
