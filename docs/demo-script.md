# Demo Script

1. Open the deployed prototype at https://deploy-static-rho.vercel.app.
2. Show the first screen: median forecast, 90% band, confidence, and current operating call.
3. Switch from solar to wind and explain that the same interface covers both asset classes.
4. Toggle cluster aggregate to show flexible regional aggregation.
5. Scroll to the model section and point out driver attribution, weather what-if sliders, map aggregation, and baseline comparison.
6. Open the local API docs at http://127.0.0.1:8000/docs and show `/forecast/plant/{asset_id}`, `/forecast/cluster/{cluster_key}`, `/explain/{asset_id}`, and `/validation/walkforward`.
7. Close with the constraint story: sidecar layer, masked/synthetic data support, no hosted LLM calls, explicit uncertainty.
