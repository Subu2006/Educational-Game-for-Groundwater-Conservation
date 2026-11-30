// client/src/pages/WaterAuditPage.jsx
// Unit IV: Institutional & Community Water Auditing Tool + Public Climate Rainfall Lookup
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Calculator,
  CheckCircle2,
  Building2,
  Save,
  CloudRain,
  History
} from 'lucide-react';

export default function WaterAuditPage({ onOpenAuth }) {
  const { isAuthenticated } = useAuth();

  const [institutionName, setInstitutionName] = useState('Greenwood High School & Campus');
  const [population, setPopulation] = useState(450);
  const [roofArea, setRoofArea] = useState(650);
  const [surfaceType, setSurfaceType] = useState('0.85');
  const [annualRainfall, setAnnualRainfall] = useState(880);
  const [lpcd, setLpcd] = useState(45);
  const [leakingTaps, setLeakingTaps] = useState(4);

  const [cityLookup, setCityLookup] = useState('Pune');
  const [climateMeta, setClimateMeta] = useState(null);
  const [savedAudit, setSavedAudit] = useState(null);
  const [pastAudits, setPastAudits] = useState([]);
  const [saving, setSaving] = useState(false);

  const runoffCoeff = parseFloat(surfaceType);
  const harvestingPotentialLiters = Math.round(roofArea * (annualRainfall / 1000) * runoffCoeff * 1000);
  const annualDemandLiters = Math.round(population * lpcd * 280);
  const leakageLossLiters = Math.round(leakingTaps * 30 * 365);
  const netHarvestLiters = Math.max(0, harvestingPotentialLiters - leakageLossLiters);
  const selfSufficiencyPct = Math.min(100, Math.round((netHarvestLiters / Math.max(1, annualDemandLiters)) * 100));
  const dailyDemandLiters = Math.max(500, population * lpcd);
  const recommendedTankLiters = Math.max(2000, Math.round(Math.min(harvestingPotentialLiters * 0.2, dailyDemandLiters * 30) / 500) * 500);
  const householdDaysSupported = Number((harvestingPotentialLiters / Math.max(1, dailyDemandLiters)).toFixed(1));

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/telemetry/audits/my').then((r) => setPastAudits(r.items || [])).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleLoadCityClimate = async (city) => {
    setCityLookup(city);
    try {
      const res = await api.get(`/learning/climate-rainfall?city=${encodeURIComponent(city)}`);
      setAnnualRainfall(res.annualMm);
      setClimateMeta(res);
    } catch (e) {
      // keep manual input
    }
  };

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
      const hist = await api.get('/telemetry/audits/my');
      setPastAudits(hist.items || []);
    } catch (err) {
      alert(err.message || 'Error saving audit record');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
          AWD Unit IV & BIS 1172 Open-Access Utility
        </span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
          <Calculator className="w-8 h-8 text-blue-400" />
          Rooftop Rainwater Harvesting & Campus Audit Tool
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Open-access Bureau of Indian Standards (BIS 1172) auditor for schools, campuses, and households.
        </p>
      </div>

      {/* Regional Climate Normal + Live Open-Meteo Preset Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-cyan-300 font-semibold">
          <CloudRain className="w-4 h-4" />
          <span>Auto-fill Regional Rainfall Normals:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Pune', 'Jaipur', 'Chennai', 'Delhi', 'Bengaluru'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleLoadCityClimate(c)}
              className={`px-3 py-1 rounded-lg border font-semibold ${
                cityLookup === c ? 'bg-blue-500 text-white border-blue-400' : 'bg-slate-950 text-slate-300 border-slate-800'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        {climateMeta && (
          <span className="text-[11px] text-slate-400">
            {climateMeta.zone} • {climateMeta.annualMm} mm/yr
            {climateMeta.livePast7DaysMm !== null ? ` (Live 7d rain: ${climateMeta.livePast7DaysMm} mm)` : ''}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-400" /> Catchment & Population Parameters
          </h3>

          <form onSubmit={handleSaveAudit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Institution or Community Name</label>
              <input
                type="text"
                required
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Campus Population</label>
                <input type="number" min="1" required value={population} onChange={(e) => setPopulation(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Rooftop Catchment Area (m²)</label>
                <input type="number" min="10" required value={roofArea} onChange={(e) => setRoofArea(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Roof Surface Type</label>
                <select value={surfaceType} onChange={(e) => setSurfaceType(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white">
                  <option value="0.85">Reinforced Concrete (0.85)</option>
                  <option value="0.75">Clay / Terracotta Tiles (0.75)</option>
                  <option value="0.90">Galvanized Iron Sheet (0.90)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Annual Rainfall (mm)</label>
                <input type="number" min="100" required value={annualRainfall} onChange={(e) => setAnnualRainfall(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Daily Demand (LPCD)</label>
                <input type="number" min="15" required value={lpcd} onChange={(e) => setLpcd(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Leaking Taps / Faucets Count</label>
              <input type="number" min="0" value={leakingTaps} onChange={(e) => setLeakingTaps(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
              <span className="text-[11px] text-slate-500 mt-0.5 block">1 dripping tap wastes ~30 L/day (10,950 L/year).</span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full mt-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Water Audit Report'}</span>
            </button>
          </form>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-blue-500/30 shadow-2xl flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Audit Results</span>
              <span className="text-[10px] font-mono bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded">BIS 1172</span>
            </div>

            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <span className="text-xs text-slate-400">Annual Harvesting Potential</span>
                <div className="font-mono text-3xl font-extrabold text-teal-400 my-1">
                  {harvestingPotentialLiters.toLocaleString()}
                  <span className="text-xs font-sans text-slate-400 block font-normal">Liters / Year</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Total Annual Demand:</span>
                  <span className="font-mono font-bold text-white">{annualDemandLiters.toLocaleString()} L</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Leakage Loss:</span>
                  <span className="font-mono font-bold text-rose-400">-{leakageLossLiters.toLocaleString()} L</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Self-Sufficiency:</span>
                  <span className="font-mono font-bold text-teal-300">{selfSufficiencyPct}%</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-slate-400">Recommended Storage Tank:</span>
                  <span className="font-mono font-bold text-cyan-300">{recommendedTankLiters.toLocaleString()} L</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Campus Days Supported by Rain:</span>
                  <span className="font-mono font-bold text-indigo-300">{householdDaysSupported} days/yr</span>
                </div>
              </div>
            </div>
          </div>

          {savedAudit && (
            <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Audit saved! ID: {savedAudit._id?.slice(-8)}</span>
            </div>
          )}
        </div>
      </div>

      {pastAudits.length > 0 && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-teal-400" /> Your Saved Campus Audits ({pastAudits.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            {pastAudits.map((a) => (
              <div key={a._id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-white">{a.institutionName}</div>
                <div className="text-teal-400 font-mono">{(a.annualRwhPotentialLiters || 0).toLocaleString()} L/yr</div>
                <div className="text-slate-400">Self-sufficiency: {a.rwhSelfSufficiencyPercentage}%</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
