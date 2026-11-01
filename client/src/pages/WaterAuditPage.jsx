// client/src/pages/WaterAuditPage.jsx
// Unit IV: Institutional & Community Water Auditing Tool
import React, { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Calculator,
  Droplets,
  CloudRain,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Users,
  Save,
  ArrowRight
} from 'lucide-react';

export default function WaterAuditPage({ onOpenAuth }) {
  const { isAuthenticated } = useAuth();

  // Audit Form Inputs
  const [institutionName, setInstitutionName] = useState('Greenwood High School & Campus');
  const [population, setPopulation] = useState(450);
  const [roofArea, setRoofArea] = useState(650); // sq. meters
  const [surfaceType, setSurfaceType] = useState('0.85'); // 0.85 = concrete, 0.75 = tile, 0.90 = GI sheets
  const [annualRainfall, setAnnualRainfall] = useState(880); // mm
  const [lpcd, setLpcd] = useState(45); // LPCD for day-school (or 135 for residential)
  const [leakingTaps, setLeakingTaps] = useState(4);

  const [savedAudit, setSavedAudit] = useState(null);
  const [saving, setSaving] = useState(false);

  // Live Calculations (BIS Standard Hydrological Formulas)
  const runoffCoeff = parseFloat(surfaceType);
  const harvestingPotentialLiters = Math.round(roofArea * (annualRainfall / 1000) * runoffCoeff * 1000);
  const annualDemandLiters = Math.round(population * lpcd * 280); // 280 operational days for institutions
  const leakageLossLiters = Math.round(leakingTaps * 30 * 365); // 1 leaking tap ~ 30L/day
  const netHarvestLiters = Math.max(0, harvestingPotentialLiters - leakageLossLiters);
  const selfSufficiencyPct = Math.min(100, Math.round((netHarvestLiters / annualDemandLiters) * 100));

  const handleSaveAudit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/telemetry/audits', {
        institutionName,
        population: Number(population),
        roofCatchmentAreaSqM: Number(roofArea),
        annualRainfallMm: Number(annualRainfall),
        runoffCoefficient: runoffCoeff,
        perCapitaDailyConsumptionLiters: Number(lpcd),
        fixtures: [{ type: 'LEAKING_TAPS', count: 50, leakingCount: Number(leakingTaps) }]
      });
      setSavedAudit(res.audit);
    } catch (err) {
      alert(err.message || 'Error saving audit record');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
            AWD Unit IV: Community Water Balance Sheet
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
          <Calculator className="w-8 h-8 text-blue-400" />
          Rooftop Rainwater Harvesting Audit Tool
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Perform a standardized Bureau of Indian Standards (BIS) water audit for schools, colleges, apartment complexes, or village clusters.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column (2 cols) */}
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-400" />
            Catchment & Population Parameters
          </h3>

          <form onSubmit={handleSaveAudit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Institution or Community Name</label>
              <input
                type="text"
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Campus Population (Beneficiaries)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={population}
                  onChange={(e) => setPopulation(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Rooftop Catchment Area (m²)</label>
                <input
                  type="number"
                  min="10"
                  required
                  value={roofArea}
                  onChange={(e) => setRoofArea(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Roof Surface Type</label>
                <select
                  value={surfaceType}
                  onChange={(e) => setSurfaceType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="0.85">Reinforced Concrete (Coeff 0.85)</option>
                  <option value="0.75">Clay / Terracotta Tiles (Coeff 0.75)</option>
                  <option value="0.90">Galvanized Corrugated Iron (Coeff 0.90)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Annual Rainfall (mm)</label>
                <input
                  type="number"
                  min="100"
                  required
                  value={annualRainfall}
                  onChange={(e) => setAnnualRainfall(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Daily Consumption (LPCD)</label>
                <input
                  type="number"
                  min="15"
                  required
                  value={lpcd}
                  onChange={(e) => setLpcd(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Leaking Taps / Faucets Count</label>
              <input
                type="number"
                min="0"
                value={leakingTaps}
                onChange={(e) => setLeakingTaps(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                A single dripping faucet loses ~30 Liters/day (10,950 Liters/year!).
              </span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full mt-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/20 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Audit to Mongoose Document Store'}</span>
            </button>
          </form>
        </div>

        {/* Audit Results Column (1 col) */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-blue-500/30 shadow-2xl flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Audit Results</span>
              <span className="text-[10px] font-mono bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded">
                BIS 1172 Standard
              </span>
            </div>

            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <span className="text-xs text-slate-400 font-medium">Annual Harvesting Potential</span>
                <div className="font-mono text-3xl font-extrabold text-teal-400 my-1">
                  {harvestingPotentialLiters.toLocaleString()}
                  <span className="text-xs font-sans text-slate-400 block font-normal">Liters / Year</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">
                  ({Math.round(harvestingPotentialLiters / 1000)} cubic meters)
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Total Annual Demand:</span>
                  <span className="font-mono font-bold text-white">{annualDemandLiters.toLocaleString()} L</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Annual Plumbing Leakage Loss:</span>
                  <span className="font-mono font-bold text-rose-400">-{leakageLossLiters.toLocaleString()} L</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Self-Sufficiency Coverage:</span>
                  <span className="font-mono font-bold text-teal-300">{selfSufficiencyPct}%</span>
                </div>
              </div>

              {/* Self-Sufficiency Gauge */}
              <div className="space-y-1 pt-2">
                <div className="flex justify-between text-[11px] font-semibold text-slate-300">
                  <span>Water Independence Gauge</span>
                  <span className="text-teal-400">{selfSufficiencyPct}%</span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full"
                    style={{ width: `${selfSufficiencyPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {savedAudit && (
            <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Audit document saved with ID: {savedAudit._id?.slice(-8)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
