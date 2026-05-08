import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";
import { Background } from "../components/Background";
import { ForecastChart } from "../components/ForecastChart";
import { KPIRow } from "../components/KPIRow";
import { ConfidenceMeter } from "../components/ConfidenceMeter";
import { FadeIn, SlideUp } from "../components/Transitions";
import { solarForecast, formatMW } from "../data";

export const Scene2_Dashboard: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <Background>
      <Audio src={staticFile("audio/scene2.mp3")} />
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "44px 60px 36px",
          gap: 20,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <FadeIn delay={5}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  border: `1px solid ${tokens.lineStrong}`,
                  borderRadius: 8,
                  background: tokens.panel,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <svg viewBox="0 0 40 40" width={28} height={28} fill="none" stroke={tokens.accent} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 27C12 16 18 11 28 8" />
                  <path d="M8 31C17 30 25 25 33 15" />
                  <circle cx="11" cy="27" r="2.8" />
                  <circle cx="22" cy="17" r="2.8" />
                  <circle cx="32" cy="12" r="2.8" />
                </svg>
              </div>
              <div>
                <strong
                  style={{
                    fontFamily: fontFamily.sans,
                    fontWeight: 720,
                    fontSize: 18,
                    color: tokens.ink,
                    display: "block",
                  }}
                >
                  GridCast Karnataka
                </strong>
                <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 13 }}>
                  Forecasting layer for KREDL / KSPDCL
                </span>
              </div>
            </div>
          </FadeIn>

          <FadeIn delay={12}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  background: tokens.accent,
                  boxShadow: `0 0 0 4px rgba(47,125,104,0.15)`,
                }}
              />
              <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 14 }}>
                API connected
              </span>
            </div>
          </FadeIn>
        </div>

        {/* Main content grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.48fr 0.52fr",
            gap: 16,
            flex: 1,
          }}
        >
          {/* Left: Chart + Controls */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Chart panel */}
            <FadeIn delay={15}>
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
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 12,
                  }}
                >
                  <div>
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
                      Next 24 hours
                    </p>
                    <h2
                      style={{
                        fontFamily: fontFamily.sans,
                        fontSize: 26,
                        fontWeight: 735,
                        color: tokens.ink,
                        margin: 0,
                      }}
                    >
                      Pavagada Solar Park forecast
                    </h2>
                  </div>
                  <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 13 }}>
                      <div style={{ width: 22, height: 2, background: tokens.accent }} />
                      Median
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 13 }}>
                      <div style={{ width: 22, height: 9, border: `1px solid rgba(47,125,104,0.20)`, background: "rgba(47,125,104,0.13)" }} />
                      90% interval
                    </span>
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <ForecastChart forecast={solarForecast.forecast} />
                </div>
              </div>
            </FadeIn>

            {/* KPI strip */}
            <SlideUp delay={35} offset={20}>
              <KPIRow summary={solarForecast.summary} />
            </SlideUp>
          </div>

          {/* Right: Decision panel */}
          <SlideUp delay={45} offset={30}>
            <div
              style={{
                border: `1px solid ${tokens.line}`,
                borderRadius: 8,
                background: "rgba(255,255,255,0.90)",
                padding: 28,
                display: "flex",
                flexDirection: "column",
                gap: 22,
              }}
            >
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
                Current operating call
              </p>
              <h2
                style={{
                  fontFamily: fontFamily.sans,
                  fontSize: 36,
                  fontWeight: 735,
                  color: tokens.ink,
                  lineHeight: 1.04,
                  margin: 0,
                }}
              >
                Solar schedule is usable with afternoon reserve watch.
              </h2>
              <p
                style={{
                  fontFamily: fontFamily.sans,
                  color: "#4c5549",
                  fontSize: 15,
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                The largest uncertainty sits after peak solar, where convective cloud
                growth widens the interval. Keep reserve assessment tied to the upper
                and lower 90% band rather than the median alone.
              </p>
              <ConfidenceMeter confidence="Medium" />

              {/* Revision log */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  marginTop: "auto",
                }}
              >
                {[
                  ["14:30", "Satellite cloud edge moved the upper band down."],
                  ["12:00", "NWP run increased pre-monsoon cloud risk."],
                  ["09:00", "Day-ahead forecast issued with calibrated quantiles."],
                ].map(([time, text], i) => {
                  const opacity = interpolate(frame, [50 + i * 10, 60 + i * 10], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  });
                  return (
                    <div
                      key={time}
                      style={{
                        opacity,
                        display: "grid",
                        gridTemplateColumns: "76px 1fr",
                        gap: 10,
                        paddingTop: 10,
                        borderTop: `1px solid ${tokens.line}`,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: fontFamily.mono,
                          fontSize: 12,
                          color: tokens.ink,
                        }}
                      >
                        {time}
                      </span>
                      <span style={{ fontFamily: fontFamily.sans, color: tokens.muted, fontSize: 14 }}>
                        {text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </SlideUp>
        </div>
      </AbsoluteFill>
    </Background>
  );
};
