import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { ForecastSummary, formatMW } from "../data";
import { fontFamily } from "../fonts";

interface Props {
  summary: ForecastSummary;
}

const Tile: React.FC<{
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  delay: number;
}> = ({ label, value, sub, accent, delay }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [delay, delay + 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const y = interpolate(frame, [delay, delay + 12], [10, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${y}px)`,
        padding: "16px 20px",
        border: `1px solid ${tokens.line}`,
        borderRadius: 8,
        background: "rgba(255,255,255,0.88)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: 120,
      }}
    >
      <span style={{ color: tokens.muted, fontSize: 13, fontFamily: fontFamily.sans }}>
        {label}
      </span>
      <strong
        style={{
          fontFamily: fontFamily.mono,
          fontSize: 36,
          lineHeight: 1,
          color: accent && !value.includes("MWh") ? tokens.risk : tokens.ink,
        }}
      >
        {value}
      </strong>
      <small style={{ color: tokens.muted, fontSize: 12, fontFamily: fontFamily.sans }}>
        {sub}
      </small>
    </div>
  );
};

export const KPIRow: React.FC<Props> = ({ summary }) => {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 16,
        width: "100%",
      }}
    >
      <Tile
        label="Expected energy"
        value={`${formatMW(summary.energy_mwh, 0)} MWh`}
        sub={`90% PI ${formatMW(summary.energy_90_low_mwh, 0)} to ${formatMW(summary.energy_90_high_mwh, 0)} MWh`}
        delay={0}
      />
      <Tile
        label="Peak output"
        value={`${formatMW(summary.peak_mw, 0)} MW`}
        sub={new Date(summary.peak_time).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata",
        })}
        delay={4}
      />
      <Tile
        label="Capacity factor"
        value={`${formatMW(summary.average_capacity_factor_pct, 1)}%`}
        sub="24 hour average"
        delay={8}
      />
      <Tile
        label="Interval width"
        value={`${formatMW(summary.mean_interval_width_pct_capacity, 1)}%`}
        sub="Mean 90% width"
        delay={12}
        accent
      />
    </div>
  );
};
