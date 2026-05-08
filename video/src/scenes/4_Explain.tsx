import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";
import { Background } from "../components/Background";
import { DriverBars } from "../components/DriverBars";
import { ForecastChart } from "../components/ForecastChart";
import { FadeIn, SlideUp } from "../components/Transitions";
import { solarForecast, formatMW } from "../data";

export const Scene4_Explain: React.FC = () => {
  const frame = useCurrentFrame();
  const midPoint = solarForecast.forecast[13]; // 13:00 IST
  const drivers = midPoint.drivers
    .slice()
    .sort((a, b) => Math.abs(b.impact_mw) - Math.abs(a.impact_mw));
  const maxImpact = Math.max(1, ...drivers.map((d) => Math.abs(d.impact_mw)));

  const hourLabel = new Date(midPoint.timestamp).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });

  return (
    <Background>
      <Audio src={staticFile("audio/scene4.mp3")} />
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "44px 60px 36px",
          gap: 20,
        }}
      >
        {/* Header */}
        <FadeIn delay={5}>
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
            Explainability
          </p>
        </FadeIn>

        {/* Two-col layout */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
            flex: 1,
          }}
        >
          {/* Left: Driver bars */}
          <SlideUp delay={15} offset={30}>
            <div
              style={{
                border: `1px solid ${tokens.line}`,
                borderRadius: 8,
                background: "rgba(255,255,255,0.90)",
                padding: 28,
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <h2
                  style={{
                    fontFamily: fontFamily.sans,
                    fontSize: 26,
                    fontWeight: 735,
                    color: tokens.ink,
                    margin: 0,
                  }}
                >
                  Operational drivers
                </h2>
                <span
                  style={{
                    fontFamily: fontFamily.mono,
                    fontSize: 13,
                    color: tokens.muted,
                    border: `1px solid ${tokens.line}`,
                    borderRadius: 6,
                    padding: "4px 10px",
                    background: tokens.panelSoft,
                  }}
                >
                  {hourLabel}
                </span>
              </div>
              <DriverBars drivers={drivers} maxAbsImpact={maxImpact} />
              <p
                style={{
                  fontFamily: fontFamily.sans,
                  color: "#4c5549",
                  fontSize: 14,
                  lineHeight: 1.5,
                  margin: 0,
                  opacity: interpolate(frame, [60, 70], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {drivers[0].feature} is the dominant driver at {hourLabel}. It explains
                most of the median movement and interval width at this hour.
              </p>
            </div>
          </SlideUp>

          {/* Right: Weather what-if + mini chart */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SlideUp delay={25} offset={30}>
              <div
                style={{
                  border: `1px solid ${tokens.line}`,
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.90)",
                  padding: 28,
                  display: "flex",
                  flexDirection: "column",
                  gap: 18,
                }}
              >
                <h2
                  style={{
                    fontFamily: fontFamily.sans,
                    fontSize: 26,
                    fontWeight: 735,
                    color: tokens.ink,
                    margin: 0,
                  }}
                >
                  Weather what-if
                </h2>

                {[
                  ["Cloud cover delta", "+0%"],
                  ["Wind speed delta", "+0.0 m/s"],
                  ["GHI delta", "+0 W/m²"],
                  ["Temperature delta", "+0°C"],
                ].map(([label, value], i) => {
                  const opacity = interpolate(frame, [30 + i * 8, 40 + i * 8], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  });
                  return (
                    <div key={label} style={{ opacity, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 14 }}>
                        {label}
                      </span>
                      <strong style={{ fontFamily: fontFamily.mono, color: tokens.ink, fontSize: 14 }}>
                        {value}
                      </strong>
                    </div>
                  );
                })}

                <div
                  style={{
                    marginTop: 12,
                    paddingTop: 16,
                    borderTop: `1px solid ${tokens.line}`,
                    opacity: interpolate(frame, [55, 65], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                  }}
                >
                  <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 13, display: "block" }}>
                    Adjusted median
                  </span>
                  <strong
                    style={{
                      fontFamily: fontFamily.mono,
                      fontSize: 34,
                      color: tokens.accentInk,
                      display: "block",
                      lineHeight: 1,
                    }}
                  >
                    {formatMW(midPoint.prediction_mw, 0)} MW
                  </strong>
                </div>
              </div>
            </SlideUp>

            {/* Mini forecast snippet */}
            <SlideUp delay={40} offset={20}>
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
                    margin: "0 0 8px",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Impact preview
                </p>
                <div style={{ flex: 1 }}>
                  <ForecastChart forecast={solarForecast.forecast} />
                </div>
              </div>
            </SlideUp>
          </div>
        </div>
      </AbsoluteFill>
    </Background>
  );
};
