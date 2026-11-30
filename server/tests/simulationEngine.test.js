// server/tests/simulationEngine.test.js
// Unit VI: Deterministic Hydrological Physics & Policy Unit Tests
const { SimulationEngine } = require('../services/simulationEngine');
const { PREBUILT_SCENARIOS } = require('../data/scenariosCatalog');

describe('Hydrological SimulationEngine Deterministic Unit Tests', () => {
  test('All 8 campaign scenarios initialize with distinct hydrogeological baselines', () => {
    expect(PREBUILT_SCENARIOS.length).toBe(8);
    const udyog = SimulationEngine.initializeState({ mode: 'SCENARIO', scenarioId: 'udyog-nagar' });
    expect(udyog.waterQualityTds).toBe(1280);
    expect(udyog.aquiferParams.pollutionSourceActive).toBe(true);

    const coastal = SimulationEngine.initializeState({ mode: 'SCENARIO', scenarioId: 'coastal-saurashtra' });
    expect(coastal.aquiferParams.isCoastal).toBe(true);
    expect(coastal.saltwaterWedgeKm).toBeGreaterThan(2.0);
  });

  test('Enacting a policy once does not double-count or allow re-purchase on later turns', () => {
    const init = SimulationEngine.initializeState({ mode: 'SANDBOX' });
    const afterTurn1 = SimulationEngine.executeTurn(init, ['AGRI_DRIP_IRRIGATION']);
    const budgetAfterT1 = afterTurn1.budget;
    expect(afterTurn1.enactedPolicies).toEqual(['AGRI_DRIP_IRRIGATION']);

    // Attempting to re-submit the exact same policy in turn 2 must NOT charge cost again
    const afterTurn2 = SimulationEngine.executeTurn(afterTurn1, ['AGRI_DRIP_IRRIGATION']);
    expect(afterTurn2.turnLogs[afterTurn2.turnLogs.length - 1].newlyEnacted).toEqual([]);
    expect(afterTurn2.budget).toBeGreaterThan(budgetAfterT1);
  });

  test('Future Vision projects +1, +5, +10, and +20 year trajectories', () => {
    const init = SimulationEngine.initializeState({
      mode: 'SCENARIO',
      scenarioId: 'sunderpur-village'
    });
    const withPolicies = {
      ...init,
      enactedPolicies: ['AGRI_DRIP_IRRIGATION', 'AGRI_CROP_DIVERSIFICATION', 'IND_CHECK_DAMS_WATERSHED']
    };
    const projection = SimulationEngine.projectFuture(withPolicies, [1, 5, 10, 20]);
    expect(projection.horizons.length).toBe(4);
    const yr20 = projection.horizons[3];
    expect(yr20.year).toBe(20);
    // Sustainable strategy should yield strictly healthier (shallower) water table than Business As Usual
    expect(yr20.currentStrategy.waterTableMbgl).toBeLessThan(yr20.businessAsUsual.waterTableMbgl);
  });

  test('Authoritative Shared Basin multiplayer round computes collective extraction & recharge', () => {
    const basin = { communityWaterTable: 24.0, communityTds: 500, communitySoe: 95.0, currentCrisis: null };
    const outcome = SimulationEngine.executeSharedBasinRound(basin, [
      { username: 'Alice', action: 'CONSERVE_MAR' },
      { username: 'Bob', action: 'DRIP_EFFICIENT' }
    ]);
    expect(outcome.communityWaterTable).toBeLessThan(24.0);
    expect(outcome.netStorageMcm).toBeGreaterThan(0);
    expect(outcome.playerResults.length).toBe(2);
  });
});
