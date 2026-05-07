# 2-3 Minute Demo Video Outline

## 0:00-0:20 - Problem

Karnataka has high renewable penetration, but solar and wind generation varies by weather, geography and asset behavior. Operators need forecasts that include uncertainty, not just a single number.

## 0:20-0:55 - Product

Open https://deploy-static-rho.vercel.app. Show the 24-hour forecast, 90% interval, confidence meter and current operating call.

## 0:55-1:25 - Generalisation

Switch solar to wind, then toggle cluster aggregate. Explain that the same model family handles solar, wind, plant level and cluster level.

## 1:25-1:55 - Explainability and Uncertainty

Scroll to the model section. Show operational drivers, the weather what-if sliders, and the validation panel. Explain that uncertainty is calibrated with rolling residuals.

## 1:55-2:25 - Architecture

Show the architecture slide or README: weather plus masked generation data, physics conversion, global residual learner, quantile calibration, API/dashboard output.

## 2:25-2:45 - Constraints

State that existing systems are untouched, real data can be masked or synthetic, explanations are operational and no hosted LLM is used on sensitive data.
