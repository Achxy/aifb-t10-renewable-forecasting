import React from "react";
import { Composition, Sequence } from "remotion";
import { Scene1_Problem } from "./scenes/1_Problem";
import { Scene2_Dashboard } from "./scenes/2_Dashboard";
import { Scene3_Assets } from "./scenes/3_Assets";
import { Scene4_Explain } from "./scenes/4_Explain";
import { Scene5_Architecture } from "./scenes/5_Architecture";
import { Scene6_Closing } from "./scenes/6_Closing";

// Timing: 30fps
const S1_DURATION = 540; // 18s — Problem intro
const S2_DURATION = 960; // 32s — Dashboard hero
const S3_DURATION = 900; // 30s — Asset toggle + cluster
const S4_DURATION = 900; // 30s — Explainability
const S5_DURATION = 900; // 30s — Architecture
const S6_DURATION = 750; // 25s — Closing

const S1_START = 0;
const S2_START = S1_START + S1_DURATION;
const S3_START = S2_START + S2_DURATION;
const S4_START = S3_START + S3_DURATION;
const S5_START = S4_START + S4_DURATION;
const S6_START = S5_START + S5_DURATION;

const TOTAL_DURATION = S6_START + S6_DURATION + 30; // +30 frame buffer

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GridCastDemo"
        component={GridCastDemo}
        durationInFrames={TOTAL_DURATION}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};

const GridCastDemo: React.FC = () => {
  return (
    <>
      <Sequence from={S1_START} durationInFrames={S1_DURATION} name="Problem">
        <Scene1_Problem />
      </Sequence>
      <Sequence from={S2_START} durationInFrames={S2_DURATION} name="Dashboard">
        <Scene2_Dashboard />
      </Sequence>
      <Sequence from={S3_START} durationInFrames={S3_DURATION} name="Assets">
        <Scene3_Assets />
      </Sequence>
      <Sequence from={S4_START} durationInFrames={S4_DURATION} name="Explainability">
        <Scene4_Explain />
      </Sequence>
      <Sequence from={S5_START} durationInFrames={S5_DURATION} name="Architecture">
        <Scene5_Architecture />
      </Sequence>
      <Sequence from={S6_START} durationInFrames={S6_DURATION} name="Closing">
        <Scene6_Closing />
      </Sequence>
    </>
  );
};
