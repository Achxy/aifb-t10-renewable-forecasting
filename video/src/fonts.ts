import { loadFont } from "@remotion/google-fonts/Geist";
import { loadFont as loadMono } from "@remotion/google-fonts/GeistMono";

const { fontFamily: sans } = loadFont("normal", {
  weights: ["400", "600", "700", "800"],
  ignoreTooManyRequestsWarning: true,
});
const { fontFamily: mono } = loadMono("normal", {
  weights: ["400", "700"],
  ignoreTooManyRequestsWarning: true,
});

export const fontFamily = {
  sans,
  mono,
};
