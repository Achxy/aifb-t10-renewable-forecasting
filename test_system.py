#!/usr/bin/env python3
"""Smoke tests for the GridCast Karnataka sandbox."""

from fastapi.testclient import TestClient

from src.api.main import app
from src.forecasting_engine import engine


def main() -> None:
    print("GridCast Karnataka smoke test")
    print(f"records={len(engine.history)} assets={len(engine.assets)}")

    client = TestClient(app)

    health = client.get("/health")
    assert health.status_code == 200, health.text
    assert health.json()["status"] == "healthy"

    assets = client.get("/assets").json()
    assert len(assets) >= 4

    plant = client.get("/forecast/plant/pavagada_solar?horizon=24")
    assert plant.status_code == 200, plant.text
    plant_payload = plant.json()
    assert len(plant_payload["forecast"]) == 24
    assert plant_payload["forecast"][13]["lower_90"] <= plant_payload["forecast"][13]["prediction_mw"]
    assert plant_payload["forecast"][13]["upper_90"] >= plant_payload["forecast"][13]["prediction_mw"]

    cluster = client.get("/forecast/cluster/state?horizon=24")
    assert cluster.status_code == 200, cluster.text
    assert cluster.json()["asset_count"] == len(assets)

    explain = client.get("/explain/chitradurga_wind?hour_index=18")
    assert explain.status_code == 200, explain.text
    assert explain.json()["drivers"]

    what_if = client.post(
        "/forecast/whatif/pavagada_solar",
        json={"cloud_cover_delta_pct": 18, "ghi_delta_wm2": -90},
    )
    assert what_if.status_code == 200, what_if.text
    assert "change_mw" in what_if.json()

    validation = client.get("/validation/walkforward")
    assert validation.status_code == 200, validation.text
    assert validation.json()["summary"]["asset_count"] >= 4

    print("All smoke tests passed")
    print(f"mean model MAE={validation.json()['summary']['mean_model_mae_mw']} MW")
    print(f"mean 90% coverage={validation.json()['summary']['mean_90_interval_coverage_pct']}%")


if __name__ == "__main__":
    main()
