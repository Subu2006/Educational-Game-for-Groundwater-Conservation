// client/src/components/CGWBStatusBadge.jsx
// Central Ground Water Board (CGWB) Official Classification Badge
import React from 'react';
import { ShieldCheck, AlertCircle, AlertTriangle, XCircle } from 'lucide-react';

export default function CGWBStatusBadge({ stageOfExtraction = 80 }) {
  let category = 'SAFE';
  let label = 'Safe (< 70%)';
  let badgeStyle = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
  let Icon = ShieldCheck;
  let description = 'Recharge capacity safely exceeds total draft. Aquifer equilibrium maintained.';

  if (stageOfExtraction > 100) {
    category = 'OVER_EXPLOITED';
    label = 'Over-Exploited (> 100%)';
    badgeStyle = 'bg-rose-500/15 text-rose-300 border-rose-500/40 animate-pulse';
    Icon = XCircle;
    description = 'Severe overdraft! Annual withdrawal exceeds replenishable recharge. Groundwater mining underway.';
  } else if (stageOfExtraction > 90) {
    category = 'CRITICAL';
    label = 'Critical (90 - 100%)';
    badgeStyle = 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    Icon = AlertTriangle;
    description = 'Withdrawal is right at the edge of annual recharge. New borewell permits should be halted.';
  } else if (stageOfExtraction >= 70) {
    category = 'SEMI_CRITICAL';
    label = 'Semi-Critical (70 - 90%)';
    badgeStyle = 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30';
    Icon = AlertCircle;
    description = 'Significant groundwater stress. Micro-irrigation and artificial recharge are urgently required.';
  }

  return (
    <div className="flex items-center gap-2">
      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeStyle}`} title={description}>
        <Icon className="w-3.5 h-3.5" />
        <span>CGWB: {label}</span>
      </div>
    </div>
  );
}

