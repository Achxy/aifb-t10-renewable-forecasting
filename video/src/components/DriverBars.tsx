import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { DriverImpact, formatMW } from "../data";
import { fontFamily } from "../fonts";

interface Props {
  drivers: DriverImpact[];
  maxAbsImpact: number;
}

export const DriverBars: React.FC<Props> = ({ drivers, maxAbsImpact }) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {drivers.map((driver, i) => {
        const delay = i * 8;
        const barWidth = interpolate(
          frame,
          [delay, delay + 20],
          [0, Math.abs(driver.impact_mw) / maxAbsImpact],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        const opacity = interpolate(
          frame,
          [delay, delay + 10],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        const isPositive = driver.impact_mw >= 0;

        return (
          <div
            key={driver.feature}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 2fr 80px",
              gap: 12,
              alignItems: "center",
              opacity,
            }}
          >
            <span
              style={{
                fontFamily: fontFamily.sans,
                fontWeight: 650,
                color: "#3d463a",
                fontSize: 15,
              }}
            >
              {driver.feature}
            </span>
            <div
              style={{
                position: "relative",
                height: 24,
                borderRadius: 6,
                background: tokens.bg,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  width: `${barWidth * 50}%`,
                  background: isPositive ? tokens.accent : tokens.risk,
                  ...(isPositive
                    ? { left: "50%", borderRadius: "0 6px 6px 0" }
                    : { right: "50%", borderRadius: "6px 0 0 6px" }),
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: "50%",
                  width: 1,
                  background: "rgba(105,114,102,0.34)",
                }}
              />
            </div>
            <span
              style={{
                fontFamily: fontFamily.mono,
                color: tokens.muted,
                textAlign: "right",
                fontSize: 14,
              }}
            >
              {isPositive ? "+" : ""}
              {formatMW(driver.impact_mw, 1)} MW
            </span>
          </div>
        );
      })}
    </div>
  );
};
