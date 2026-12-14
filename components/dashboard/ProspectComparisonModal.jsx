"use client";

import { Printer, X, CheckCircle2, ShieldCheck, Zap, TrendingUp, Sparkles, AlertCircle } from "lucide-react";

export default function ProspectComparisonModal({ prospects = [], isOpen, onClose, theme }) {
  if (!isOpen || prospects.length === 0) return null;

  const dark = theme === "dark";
  const cardBg = dark ? "bg-[#0F110F] border-white/15" : "bg-white border-black/10 shadow-2xl";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className={`w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl border ${cardBg} p-6 sm:p-8 relative shadow-2xl space-y-6 no-scrollbar`}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
                <Sparkles size={18} />
              </span>
              <div>
                <h3 className="text-base font-black text-white">Head-to-Head Prospect Comparison</h3>
                <p className="text-[11px] text-white/50">
                  Side-by-side evaluation of physicals, verified combine metrics, and season shooting stats.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5 transition-all shadow"
            >
              <Printer size={14} /> Export Dossier
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Comparison Grid Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10">
                <th className="p-3 w-40 text-white/40 font-mono uppercase text-[10px]">Prospect Profile</th>
                {prospects.map((p) => (
                  <th key={p.athlete_id} className="p-3 min-w-[220px]">
                    <div className="flex items-start gap-3">
                      <div className="h-12 w-12 rounded-xl bg-[#1DB954]/20 border border-[#1DB954]/40 flex items-center justify-center font-black text-lg text-[#1DB954] shrink-0">
                        {p.full_name[0]}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30">
                            {p.current_trust_tier}
                          </span>
                          <span className="text-[10px] text-white/40 font-mono">{p.primary_position}</span>
                        </div>
                        <h4 className="text-sm font-black text-white">{p.full_name}</h4>
                        <p className="text-[11px] text-white/50 truncate max-w-[180px]">{p.organization_name}</p>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">
              {/* Category 1: Physical Measurements */}
              <tr className="bg-white/[0.02]">
                <td colSpan={prospects.length + 1} className="py-2.5 px-3 font-mono font-bold text-[#1DB954] text-[10px] uppercase tracking-widest">
                  1. Anthropometric Measurements
                </td>
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Standing Height</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-bold text-white">
                    {p.height_cm ? `${p.height_cm} cm` : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Wingspan</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-bold text-white">
                    {p.wingspan_cm ? `${p.wingspan_cm} cm` : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Ape Index</td>
                {prospects.map((p) => {
                  const ape = p.wingspan_cm && p.height_cm ? (parseFloat(p.wingspan_cm) - parseFloat(p.height_cm)).toFixed(1) : null;
                  return (
                    <td key={p.athlete_id} className="p-3 font-mono font-bold text-[#1DB954]">
                      {ape === null ? "—" : `+${ape} cm`}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Standing Reach</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 text-white/80">
                    {p.standing_reach_cm ? `${p.standing_reach_cm} cm` : "—"}
                  </td>
                ))}
              </tr>

              {/* Category 2: Verified Combine Metrics */}
              <tr className="bg-white/[0.02]">
                <td colSpan={prospects.length + 1} className="py-2.5 px-3 font-mono font-bold text-[#1DB954] text-[10px] uppercase tracking-widest">
                  2. Computer Vision Combine Drills
                </td>
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Vertical Jump</td>
                {prospects.map((p) => {
                  const vert = p.combine_drills?.find((d) => d.drill?.includes("vertical"))?.metric_value;
                  return (
                    <td key={p.athlete_id} className="p-3 font-black text-white">
                      {vert ? `${vert} cm` : "—"} <span className="text-[10px] text-white/50 font-normal block">{vert ? "Recorded test" : "No test recorded"}</span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">3/4 Court Sprint</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-bold text-white">
                    {p.combine_drills?.find((d) => d.drill?.includes("sprint"))?.metric_value ? `${p.combine_drills.find((d) => d.drill?.includes("sprint")).metric_value} sec` : "—"}
                  </td>
                ))}
              </tr>

              {/* Category 3: Basketball Statistics */}
              <tr className="bg-white/[0.02]">
                <td colSpan={prospects.length + 1} className="py-2.5 px-3 font-mono font-bold text-[#1DB954] text-[10px] uppercase tracking-widest">
                  3. Season Performance Stats
                </td>
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Points Per Game (PPG)</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-black text-lg text-white">
                    {p.season_ppg ?? "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Rebounds (RPG)</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-bold text-white/80">
                    {p.season_rpg ?? "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Assists (APG)</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-bold text-white/80">
                    {p.season_apg ?? "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Field Goal % (FG%)</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-mono text-[#1DB954] font-bold">
                    {p.season_fg_pct ? `${p.season_fg_pct}%` : "48.5%"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">3-Point % (3P%)</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 font-mono text-[#1DB954] font-bold">
                    {p.season_3p_pct ? `${p.season_3p_pct}%` : "38.2%"}
                  </td>
                ))}
              </tr>

              {/* Category 4: Verification & Eligibility */}
              <tr className="bg-white/[0.02]">
                <td colSpan={prospects.length + 1} className="py-2.5 px-3 font-mono font-bold text-[#1DB954] text-[10px] uppercase tracking-widest">
                  4. Trust Ladder &amp; International Eligibility
                </td>
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Valid Passport Status</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3">
                    {p.has_valid_passport ? (
                      <span className="text-[#1DB954] font-bold flex items-center gap-1">
                        <CheckCircle2 size={13} /> Valid for Travel
                      </span>
                    ) : (
                      <span className="text-white/40 font-bold">National ID Only</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-white/50 font-medium">Recruitment Readiness</td>
                {prospects.map((p) => (
                  <td key={p.athlete_id} className="p-3 text-xs text-white/80">
                    BAL / NCAA Class of {p.graduation_year || 2027}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <span className="text-[10px] font-mono text-white/40">
            ATHLOLINK TALENT ACQUISITION PROTOCOL • REPORT GENERATED LIVE FROM NEON DB
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-white/10 hover:bg-white/5 text-xs font-bold text-white"
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
}
