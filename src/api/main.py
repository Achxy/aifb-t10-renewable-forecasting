"""FastAPI entrypoint for the GridCast Karnataka forecasting layer."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from starlette.requests import Request
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.forecasting_engine import engine  # noqa: E402


class WhatIfRequest(BaseModel):
    cloud_cover_delta_pct: float = Field(0.0, description="Cloud-cover delta in percentage points.")
    ghi_delta_wm2: float = Field(0.0, description="Global horizontal irradiance delta.")
    wind_speed_delta_ms: float = Field(0.0, description="Wind-speed delta in metres per second.")
    temperature_delta_c: float = Field(0.0, description="Ambient temperature delta in Celsius.")


app = FastAPI(
    title="GridCast Karnataka Forecasting API",
    version="3.0.0",
    description="Probabilistic solar and wind generation forecasts for plant and cluster operations.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEMO_DIR = ROOT / "mock"
if DEMO_DIR.exists():
    app.mount("/demo", StaticFiles(directory=str(DEMO_DIR), html=True), name="demo")

@app.middleware("http")
async def _disable_demo_cache(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/demo/"):
        # Avoid browser caching of demo JS/CSS/HTML so local iteration never gets stuck
        # with mismatched assets (304 Not Modified).
        response.headers["Cache-Control"] = "no-store, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response


def _not_found(name: str) -> HTTPException:
    return HTTPException(status_code=404, detail=f"{name} not found")


@app.get("/", include_in_schema=False)
async def root() -> RedirectResponse:
    return RedirectResponse(url="/demo/index.html")


@app.get("/health")
async def health() -> dict[str, Any]:
    return {
        "status": "healthy",
        "records": int(len(engine.history)),
        "asset_count": len(engine.assets),
        "mode": "offline sandbox; no hosted LLM calls",
    }


@app.get("/metadata")
async def metadata() -> dict[str, Any]:
    return engine.metadata()


@app.get("/assets")
async def assets() -> list[dict[str, Any]]:
    return engine.assets


@app.get("/forecast/plant/{asset_id}")
async def forecast_plant(
    asset_id: str,
    horizon: int = Query(24, ge=1, le=72),
    issue_type: Literal["day_ahead", "intraday"] = "day_ahead",
) -> dict[str, Any]:
    try:
        return engine.forecast_asset(asset_id, horizon, issue_type)
    except KeyError:
        raise _not_found(asset_id) from None


@app.get("/forecast/cluster/{cluster_key}")
async def forecast_cluster(
    cluster_key: str,
    horizon: int = Query(24, ge=1, le=72),
    issue_type: Literal["day_ahead", "intraday"] = "day_ahead",
) -> dict[str, Any]:
    try:
        return engine.forecast_cluster(cluster_key, horizon, issue_type)
    except KeyError:
        raise _not_found(cluster_key) from None


@app.get("/forecast/portfolio")
async def forecast_portfolio(
    horizon: int = Query(24, ge=1, le=72),
    issue_type: Literal["day_ahead", "intraday"] = "day_ahead",
) -> dict[str, Any]:
    return engine.portfolio(horizon, issue_type)


@app.post("/forecast/whatif/{asset_id}")
async def forecast_what_if(asset_id: str, request: WhatIfRequest) -> dict[str, Any]:
    try:
        return engine.what_if(asset_id, request.model_dump())
    except KeyError:
        raise _not_found(asset_id) from None


@app.get("/forecast/intraday")
async def intraday() -> dict[str, Any]:
    return engine.forecast_cluster("state", 24, "intraday")


@app.get("/explain/{asset_id}")
async def explain(
    asset_id: str,
    hour_index: int = Query(13, ge=0, le=23),
    issue_type: Literal["day_ahead", "intraday"] = "day_ahead",
) -> dict[str, Any]:
    try:
        return engine.explain(asset_id, hour_index, issue_type)
    except KeyError:
        raise _not_found(asset_id) from None


@app.get("/baselines/compare/{asset_id}")
async def compare_baselines(asset_id: str) -> dict[str, Any]:
    for row in engine.validation["assets"]:
        if row["asset_id"] == asset_id:
            return row
    raise _not_found(asset_id)


@app.get("/validation/walkforward")
async def validation() -> dict[str, Any]:
    return engine.validation


@app.get("/submission")
async def submission() -> dict[str, Any]:
    return {
        "title": "GridCast Karnataka: Probabilistic Solar and Wind Forecasting Layer",
        "theme": "Theme 10 - AI for Renewable Generation Forecasting by KREDL / KSPDCL",
        "demo_path": "/demo/index.html",
        "deck_path": "exports/gridcast-karnataka-pitch.pptx",
        "source_code_zip": "exports/gridcast-karnataka-source.zip",
        "summary": "Forecasts plant and cluster generation with uncertainty intervals, driver explanations, scenario updates, and baseline validation on masked or synthetic data.",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("src.api.main:app", host="127.0.0.1", port=8000, reload=False)
