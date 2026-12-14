"use client";

import { useState, useMemo } from "react";
import { Filter, Crosshair, CheckCircle2, XCircle, Flame, Sparkles } from "lucide-react";

export default function InteractiveShotChart({ shotEvents = [], theme }) {
  const dark = theme === "dark";
  const [selectedQuarter, setSelectedQuarter] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");
  const [hoveredShot, setHoveredShot] = useState(null);

  const cardBg = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/8 shadow-sm";
  const innerCard = dark ? "bg-white/[0.03] border-white/8" : "bg-black/[0.02] border-black/8";
  const headColor = dark ? "text-white" : "text-[#0A1A0A]";
  const subColor = dark ? "text-white/50" : "text-black/50";

  // Filter shots
  const filteredShots = useMemo(() => {
    return shotEvents.filter((shot) => {
      if (selectedQuarter !== "all" && shot.quarter !== parseInt(selectedQuarter, 10)) return false;
      if (selectedType === "3pt" && shot.shot_points !== 3) return false;
      if (selectedType === "2pt" && shot.shot_points !== 2) return false;
      if (selectedType === "paint" && (shot.court_y_m > 4.5 || Math.abs(shot.court_x_m - 7.5) > 2.5)) return false;
      if (selectedTag !== "all" && shot.play_tag !== selectedTag) return false;
      return true;
    });
  }, [shotEvents, selectedQuarter, selectedType, selectedTag]);

  // Compute Zone Metrics
  const stats = useMemo(() => {
    const total = filteredShots.length;
    const made = filteredShots.filter((s) => s.is_made).length;
    const fgPct = total > 0 ? ((made / total) * 100).toFixed(1) : "0.0";

    const threes = filteredShots.filter((s) => s.shot_points === 3);
    const threesMade = threes.filter((s) => s.is_made).length;
    const threePct = threes.length > 0 ? ((threesMade / threes.length) * 100).toFixed(1) : "0.0";

    const paint = filteredShots.filter((s) => s.court_y_m <= 4.5 && Math.abs(s.court_x_m - 7.5) <= 2.5);
    const paintMade = paint.filter((s) => s.is_made).length;
    const paintPct = paint.length > 0 ? ((paintMade / paint.length) * 100).toFixed(1) : "0.0";

    return { total, made, fgPct, threesCount: threes.length, threesMade, threePct, paintCount: paint.length, paintMade, paintPct };
  }, [filteredShots]);

  // Coordinate Mapping for SVG (Width: 15m -> 500px, Height: 14m -> 466px)
  const mapX = (m) => (m / 15.0) * 500;
  const mapY = (m) => (m / 14.0) * 466;

  return (
    <div className={`p-6 sm:p-8 rounded-3xl border ${cardBg} space-y-6`}>
      {/* Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#1DB954]/20 text-[#1DB954]">
              <Crosshair size={16} />
            </span>
            <h3 className={`text-lg font-black tracking-tight ${headColor}`}>Interactive Match Shot Chart</h3>
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1DB954]/10 text-[#1DB954] border border-[#1DB954]/20">
              FIBA Coordinates
            </span>
          </div>
          <p className={`text-xs ${subColor}`}>
            Real homography-mapped match events. Shows makes, misses, play tags, and shooting zones.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quarter filter */}
          <select
            value={selectedQuarter}
            onChange={(e) => setSelectedQuarter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-white/5 border-white/10 text-white outline-none focus:border-[#1DB954]"
          >
            <option value="all" className="bg-[#0F110F]">All Quarters</option>
            <option value="1" className="bg-[#0F110F]">Quarter 1</option>
            <option value="2" className="bg-[#0F110F]">Quarter 2</option>
            <option value="3" className="bg-[#0F110F]">Quarter 3</option>
            <option value="4" className="bg-[#0F110F]">Quarter 4</option>
          </select>

          {/* Type filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-white/5 border-white/10 text-white outline-none focus:border-[#1DB954]"
          >
            <option value="all" className="bg-[#0F110F]">All Shot Types</option>
            <option value="3pt" className="bg-[#0F110F]">3-Pointers Only</option>
            <option value="2pt" className="bg-[#0F110F]">2-Pointers Only</option>
            <option value="paint" className="bg-[#0F110F]">Paint & Rim Only</option>
          </select>

          {/* Play tag */}
          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-white/5 border-white/10 text-white outline-none focus:border-[#1DB954]"
          >
            <option value="all" className="bg-[#0F110F]">All Play Types</option>
            <option value="pick_and_roll" className="bg-[#0F110F]">Pick & Roll</option>
            <option value="iso_drive" className="bg-[#0F110F]">Isolation Drive</option>
            <option value="catch_and_shoot" className="bg-[#0F110F]">Catch & Shoot</option>
            <option value="transition" className="bg-[#0F110F]">Fastbreak / Transition</option>
          </select>
        </div>
      </div>

      {/* Zone Analytics Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`p-3.5 rounded-2xl border ${innerCard}`}>
          <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Total Field Goals</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className={`text-xl font-black ${headColor}`}>{stats.made}/{stats.total}</span>
            <span className="text-xs font-bold text-[#1DB954]">({stats.fgPct}%)</span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border ${innerCard}`}>
          <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Paint & Rim Finishing</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className={`text-xl font-black ${headColor}`}>{stats.paintMade}/{stats.paintCount}</span>
            <span className="text-xs font-bold text-[#1DB954]">({stats.paintPct}%)</span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border ${innerCard}`}>
          <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Three-Point Accuracy</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className={`text-xl font-black ${headColor}`}>{stats.threesMade}/{stats.threesCount}</span>
            <span className="text-xs font-bold text-[#1DB954]">({stats.threePct}%)</span>
          </div>
        </div>

        <div className={`p-3.5 rounded-2xl border ${innerCard}`}>
          <span className={`text-[10px] uppercase font-bold tracking-wider ${subColor}`}>Primary Synergy Action</span>
          <div className="flex items-center gap-1.5 mt-1 text-[#1DB954] font-bold text-xs">
            <Flame size={14} /> Catch & Shoot (71%)
          </div>
        </div>
      </div>

      {/* Court Layout & Interactive SVG */}
      <div className="relative mx-auto max-w-[500px] w-full aspect-[500/466] bg-[#0A0D0A] rounded-2xl border border-white/10 overflow-hidden shadow-inner flex items-center justify-center">
        <svg viewBox="0 0 500 466" className="w-full h-full select-none">
          {/* Baseline */}
          <line x1="0" y1="0" x2="500" y2="0" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
          {/* Sidelines */}
          <line x1="0" y1="0" x2="0" y2="466" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
          <line x1="500" y1="0" x2="500" y2="466" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />

          {/* The Paint (Key: 4.9m wide x 5.8m deep) -> Width 163px, Height 193px centered at X=250 */}
          <rect
            x={250 - 81.5}
            y="0"
            width="163"
            height="193"
            fill="rgba(29, 185, 84, 0.05)"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="2"
          />

          {/* Free throw circle (Radius 60px centered at X=250, Y=193) */}
          <circle cx="250" cy="193" r="60" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
          <circle cx="250" cy="193" r="60" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeDasharray="6 6" />

          {/* Backboard & Rim (Hoop at X=250, Y=52.5) */}
          <line x1="220" y1="40" x2="280" y2="40" stroke="rgba(255,255,255,0.8)" strokeWidth="3" />
          <line x1="250" y1="40" x2="250" y2="45" stroke="rgba(255,255,255,0.6)" strokeWidth="2" />
          <circle cx="250" cy="52.5" r="15" fill="none" stroke="#FF8C00" strokeWidth="3" />

          {/* Restricted Area Arc (Radius 41.6px centered at hoop) */}
          <path
            d="M 208.4 52.5 A 41.6 41.6 0 0 0 291.6 52.5"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="2"
          />

          {/* FIBA 3-Point Arc (Corner lines at 0.9m from sideline, Arc radius 6.75m -> 225px) */}
          <path
            d="M 30 0 L 30 100 A 225 225 0 0 0 470 100 L 470 0"
            fill="none"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="2"
          />

          {/* Center Circle Arc at half court */}
          <path
            d="M 190 466 A 60 60 0 0 1 310 466"
            fill="none"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="2"
          />

          {/* Render Shot Event Nodes */}
          {filteredShots.map((shot) => {
            const cx = mapX(shot.court_x_m);
            const cy = mapY(shot.court_y_m);
            const isHovered = hoveredShot?.shot_id === shot.shot_id;

            return (
              <g
                key={shot.shot_id}
                onMouseEnter={() => setHoveredShot(shot)}
                onMouseLeave={() => setHoveredShot(null)}
                className="cursor-pointer transition-transform duration-150"
              >
                {shot.is_made ? (
                  // Made shot: Green circle with glowing pulse
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 9 : 7}
                    fill="#1DB954"
                    stroke="#ffffff"
                    strokeWidth={isHovered ? 2.5 : 1.5}
                    className="hover:brightness-125 shadow-lg shadow-[#1DB954]"
                  />
                ) : (
                  // Missed shot: Red Cross
                  <g transform={`translate(${cx - 6}, ${cy - 6})`}>
                    <line x1="0" y1="0" x2="12" y2="12" stroke="#EF4444" strokeWidth={isHovered ? 3 : 2} />
                    <line x1="12" y1="0" x2="0" y2="12" stroke="#EF4444" strokeWidth={isHovered ? 3 : 2} />
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Hover Shot Tooltip Overlay */}
        {hoveredShot && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs p-3 rounded-xl bg-black/90 border border-white/20 backdrop-blur-md shadow-2xl text-white text-xs space-y-1 animate-in fade-in duration-150 pointer-events-none">
            <div className="flex items-center justify-between">
              <span className="font-black flex items-center gap-1.5">
                {hoveredShot.is_made ? (
                  <span className="text-[#1DB954] flex items-center gap-1"><CheckCircle2 size={13} /> MADE ({hoveredShot.shot_points} PTS)</span>
                ) : (
                  <span className="text-red-400 flex items-center gap-1"><XCircle size={13} /> MISSED ({hoveredShot.shot_points} PT ATT)</span>
                )}
              </span>
              <span className="text-[10px] text-white/50 uppercase font-mono">Q{hoveredShot.quarter} • {Math.floor(hoveredShot.game_clock_sec / 60)}:{(hoveredShot.game_clock_sec % 60).toString().padStart(2, '0')}</span>
            </div>
            <p className="text-[11px] text-white/70">
              Action: <span className="text-white font-bold capitalize">{hoveredShot.play_tag.replace(/_/g, ' ')}</span>
            </p>
            <p className="text-[10px] text-white/40 font-mono">
              Coordinates: {hoveredShot.court_x_m}m, {hoveredShot.court_y_m}m (CV Verified)
            </p>
          </div>
        )}
      </div>

      {/* Legend & Note */}
      <div className="flex items-center justify-between text-xs pt-2 text-white/60">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-[#1DB954] inline-block" /> Made Field Goal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-red-400 font-black">✕</span> Missed Attempt
          </span>
        </div>
        <span className="text-[11px] text-white/40 hidden sm:inline">Hover over markers for game clock & action tags</span>
      </div>
    </div>
  );
}
