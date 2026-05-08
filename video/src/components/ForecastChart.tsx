import React from "react";
import { useCurrentFrame, interpolate, spring } from "remotion";
import { ResponsiveLine } from "@nivo/line";
import { tokens } from "../tokens";
import { ForecastPoint, formatHour } from "../data";
import { fontFamily } from "../fonts";

interface Props {
  forecast: ForecastPoint[];
}

const CHART_WIDTH = 900;
const CHART_HEIGHT = 360;

export const ForecastChart: React.FC<Props> = ({ forecast }) => {
  const frame = useCurrentFrame();
  const capacity = forecast[0]?.capacity_mw ?? 2050;

  // Simple fade-in — no progressive data reveal that causes jitter
  const opacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bandOpacity = spring({
    frame: Math.max(0, frame - 10),
    fps: 30,
    config: { damping: 15, stiffness: 60 },
  });

  // Always use full 24-point data — no slicing
  const medianData = forecast.map((p) => ({
    x: formatHour(p.timestamp),
    y: p.prediction_mw,
  }));

  const upperData = forecast.map((p) => ({
    x: formatHour(p.timestamp),
    y: p.upper_90,
  }));

  const lowerData = forecast.map((p) => ({
    x: formatHour(p.timestamp),
    y: p.lower_90,
  }));

  // Capacity line uses full range — first and last x-values
  const capX1 = formatHour(forecast[0].timestamp);
  const capX2 = formatHour(forecast[forecast.length - 1].timestamp);

  return (
    <div
      style={{
        width: CHART_WIDTH,
        height: CHART_HEIGHT,
        opacity,
        position: "relative",
      }}
    >
      <ResponsiveLine
        data={[
          { id: "forecast", data: medianData },
        ]}
        colors={[tokens.accent]}
        margin={{ top: 20, right: 30, bottom: 50, left: 60 }}
        xScale={{ type: "point" }}
        yScale={{
          type: "linear",
          min: 0,
          max: capacity * 1.08,
        }}
        axisBottom={{
          tickSize: 5,
          tickPadding: 5,
          tickValues: forecast
            .map((_, i) => i)
            .filter((i) => i % 3 === 0 || i === forecast.length - 1),
        }}
        axisLeft={{
          tickSize: 5,
          tickPadding: 5,
          format: (v) => `${v} MW`,
        }}
        enableGridX={false}
        gridYValues={[0, capacity * 0.25, capacity * 0.5, capacity * 0.75, capacity]}
        theme={{
          text: { fill: tokens.muted, fontFamily: fontFamily.mono, fontSize: 12 },
          axis: { domain: { line: { stroke: tokens.lineStrong, strokeWidth: 1 } } },
          grid: { line: { stroke: "rgba(105,114,102,0.18)", strokeWidth: 1 } },
        }}
        pointSize={6}
        pointColor={tokens.panel}
        pointBorderWidth={2}
        pointBorderColor={{ from: "serieColor" }}
        enableArea={false}
        lineWidth={3.2}
        animate={false}
        isInteractive={false}
        layers={[
          "grid",
          "axes",
          // Confidence band — full range, no jitter
          ({ xScale, yScale }: any) => {
            if (!xScale || !yScale || forecast.length < 2) return null;
            const areaPath = [
              ...upperData.map((d, i) => {
                const x = xScale(d.x);
                const y = yScale(d.y);
                return i === 0 ? `M${x},${y}` : `L${x},${y}`;
              }),
              ...lowerData.reverse().map((d) => {
                const x = xScale(d.x);
                const y = yScale(d.y);
                return `L${x},${y}`;
              }),
              "Z",
            ].join(" ");
            return (
              <path
                d={areaPath}
                fill={tokens.accent}
                opacity={0.14 * Math.min(1, bandOpacity)}
                stroke="none"
              />
            );
          },
          // Capacity line — fixed endpoints, no jitter
          ({ xScale, yScale }: any) => {
            if (!xScale || !yScale) return null;
            const y = yScale(capacity);
            const x1 = xScale(capX1);
            const x2 = xScale(capX2);
            return (
              <line
                x1={x1}
                x2={x2}
                y1={y}
                y2={y}
                stroke={tokens.lineStrong}
                strokeWidth={1.3}
                strokeDasharray="6 7"
              />
            );
          },
          "lines",
          "points",
          "mesh",
        ] as any}
      />
    </div>
  );
};
