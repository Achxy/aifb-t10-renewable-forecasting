import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate } from "remotion";
import { tokens } from "../tokens";
import { fontFamily } from "../fonts";
import { FadeIn, SlideUp } from "../components/Transitions";

export const Scene6_Closing: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, #2a2018 0%, #171a14 100%)`,
      }}
    >
      <Audio src={staticFile("audio/scene6.mp3")} />
      <AbsoluteFill
        style={{
          backgroundImage: `
            linear-gradient(90deg, rgba(196,116,43,0.07) 1px, transparent 1px),
            linear-gradient(180deg, rgba(196,116,43,0.05) 1px, transparent 1px)
          `,
          backgroundSize: "44px 44px",
        }}
      />

      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: 80,
          gap: 40,
        }}
      >
        {/* Logo */}
        <SlideUp delay={15} offset={30}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                border: "1.5px solid rgba(255,255,255,0.25)",
                borderRadius: 10,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,0.06)",
              }}
            >
              <svg
                viewBox="0 0 40 40"
                width={36}
                height={36}
                fill="none"
                stroke={tokens.accent}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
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
                  fontWeight: 780,
                  fontSize: 28,
                  color: tokens.bg,
                  display: "block",
                }}
              >
                GridCast Karnataka
              </strong>
              <span
                style={{
                  fontFamily: fontFamily.sans,
                  color: "rgba(250,249,246,0.5)",
                  fontSize: 14,
                }}
              >
                Probabilistic Solar and Wind Forecasting Layer
              </span>
            </div>
          </div>
        </SlideUp>

        {/* Key metrics */}
        <SlideUp delay={35} offset={20}>
          <div style={{ display: "flex", gap: 48, marginTop: 8 }}>
            {[
              ["76.4%", "Improvement over persistence"],
              ["93.1%", "90% interval coverage"],
              ["4 assets", "Solar + wind portfolio"],
            ].map(([value, label], i) => {
              const opacity = interpolate(frame, [35 + i * 8, 48 + i * 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              return (
                <div key={label} style={{ textAlign: "center", opacity }}>
                  <span
                    style={{
                      fontFamily: fontFamily.mono,
                      fontSize: 42,
                      fontWeight: 700,
                      color: tokens.solar,
                      display: "block",
                    }}
                  >
                    {value}
                  </span>
                  <span
                    style={{
                      fontFamily: fontFamily.sans,
                      color: "rgba(250,249,246,0.45)",
                      fontSize: 14,
                    }}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </SlideUp>

        {/* Constraint checks */}
        <SlideUp delay={55} offset={20}>
          <div
            style={{
              display: "flex",
              gap: 24,
              opacity: interpolate(frame, [55, 70], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {[
              "Works with masked or synthetic data",
              "No hosted LLM calls on sensitive data",
              "Sidecar to existing SCADA and EMS",
            ].map((text) => (
              <div
                key={text}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 18px",
                  border: "1px solid rgba(250,249,246,0.12)",
                  borderRadius: 8,
                  background: "rgba(250,249,246,0.04)",
                }}
              >
                <span style={{ color: tokens.accent, fontSize: 16 }}>✓</span>
                <span
                  style={{
                    fontFamily: fontFamily.sans,
                    color: "rgba(250,249,246,0.6)",
                    fontSize: 13,
                  }}
                >
                  {text}
                </span>
              </div>
            ))}
          </div>
        </SlideUp>

        {/* Theme tag */}
        <FadeIn delay={75}>
          <p
            style={{
              fontFamily: fontFamily.mono,
              color: "rgba(250,249,246,0.3)",
              fontSize: 13,
              margin: 0,
            }}
          >
            Theme 10 — AI for Renewable Generation Forecasting · KREDL / KSPDCL
          </p>
        </FadeIn>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
