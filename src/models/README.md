# Model Modules

The active sandbox model lives in `src/forecasting_engine.py`.

The previous standalone LSTM, SHAP and baseline scripts were removed because they used absolute paths from another workstation and were not part of the working demo. The current engine keeps the implementation lightweight and deterministic for judges:

- physics-informed solar and wind power conversion,
- global residual-learning pattern,
- rolling residual interval calibration,
- plant and cluster aggregation,
- operational driver attribution without hosted LLM calls.
