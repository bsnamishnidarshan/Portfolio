import { describe, expect, it } from "vitest";
import { CITY_TOPOLOGIES } from "@/data/city_topologies";
import { optimizeFleetRebalance, runSimulation } from "@/lib/mcEngine";

describe("QuickSim In-Browser Monte Carlo Engine", () => {
  it("produces deterministic results for identical seed and parameters", () => {
    const req = {
      city: "bengaluru" as const,
      numPaths: 400,
      rainSeverity: 0.25,
      surgeMultiplier: 1.25,
      riderDropout: 0.1,
      hourOfDay: 20,
      slaThresholdMin: 15,
      seed: 42,
      shockProfile: "uniform" as const,
    };

    const runA = runSimulation(req);
    const runB = runSimulation(req);

    expect(runA.zones).toHaveLength(16);
    expect(runA.cityBreachProb).toBe(runB.cityBreachProb);
    expect(runA.cityEtaP50).toBe(runB.cityEtaP50);
    expect(runA.cityEtaP90).toBe(runB.cityEtaP90);
    expect(runA.cityVar95).toBe(runB.cityVar95);
    expect(runA.totalOrdersSimulated).toBe(runB.totalOrdersSimulated);
  });

  it("exhibits strict monotonicity with rain severity and surge multiplier", () => {
    const base = {
      city: "chennai" as const,
      numPaths: 600,
      rainSeverity: 0.0,
      surgeMultiplier: 1.0,
      riderDropout: 0.0,
      hourOfDay: 19,
      slaThresholdMin: 15,
      seed: 7,
      shockProfile: "uniform" as const,
    };

    const dry = runSimulation(base);
    const heavyRain = runSimulation({ ...base, rainSeverity: 0.85 });
    expect(heavyRain.cityBreachProb).toBeGreaterThan(dry.cityBreachProb);
    expect(heavyRain.cityEtaP50).toBeGreaterThan(dry.cityEtaP50);

    const lowSurge = runSimulation({ ...base, surgeMultiplier: 0.8 });
    const highSurge = runSimulation({ ...base, surgeMultiplier: 2.2 });
    expect(highSurge.cityBreachProb).toBeGreaterThan(lowSurge.cityBreachProb);
  });

  it("concentrates stress on CBD zones under cbd_hotspot shock profile", () => {
    const res = runSimulation({
      city: "mumbai",
      numPaths: 500,
      rainSeverity: 0.2,
      surgeMultiplier: 1.45,
      riderDropout: 0.12,
      hourOfDay: 20,
      slaThresholdMin: 15,
      seed: 11,
      shockProfile: "cbd_hotspot",
    });

    const cbdZones = res.zones.filter((z) => z.tier === "CBD / Tech Corridor");
    const outerZones = res.zones.filter((z) => z.tier === "Outer Arterial");
    const avgCbdBreach = cbdZones.reduce((s, z) => s + z.breachProb, 0) / cbdZones.length;
    const avgOuterBreach = outerZones.reduce((s, z) => s + z.breachProb, 0) / outerZones.length;

    expect(avgCbdBreach).toBeGreaterThan(avgOuterBreach);
  });

  it("conserves total fleet size and reduces SLA breaches when rebalancing", () => {
    const baseFleet = CITY_TOPOLOGIES.bengaluru.zones.reduce((acc, z) => acc + z.baseRiders, 0);

    const plan = optimizeFleetRebalance(
      {
        city: "bengaluru",
        numPaths: 400,
        rainSeverity: 0.25,
        surgeMultiplier: 1.4,
        riderDropout: 0.1,
        hourOfDay: 20,
        slaThresholdMin: 15,
        seed: 42,
        shockProfile: "cbd_hotspot",
      },
      24
    );

    expect(plan.totalRidersConserved).toBe(baseFleet);
    expect(plan.totalRidersMoved).toBeLessThanOrEqual(24);
    expect(plan.totalRidersMoved).toBeGreaterThan(0);
    expect(plan.afterBreachProb).toBeLessThan(plan.beforeBreachProb);
    expect(plan.slaReductionPct).toBeGreaterThan(0);
  });
});
