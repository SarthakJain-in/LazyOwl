import React, { useState, useEffect, useRef } from "react";
import { useAppStore } from "../store/useAppStore";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Check,
  X,
  Clock,
  Award,
  Maximize2,
  Minimize2,
} from "lucide-react";

export default function TaskActivityGrid({ isExpanded, onToggleExpand }) {
  const { activity, fetchActivity } = useAppStore();

  // Date States
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth()); // 0-11
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownYear, setDropdownYear] = useState(selectedYear);

  // Modal State for viewing a day's tasks
  const [activeModalDay, setActiveModalDay] = useState(null); // { date, tasks, focusSeconds }

  const dropdownRef = useRef(null);

  // Month names
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // Fetch activity logs whenever month/year changes
  useEffect(() => {
    const monthStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;
    fetchActivity(monthStr);
  }, [selectedMonth, selectedYear, fetchActivity]);

  // Click outside listener to close the month selector dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Previous & Next Month Shifters
  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((prev) => prev - 1);
      setDropdownYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((prev) => prev + 1);
      setDropdownYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  // Generate calendar days
  const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 (Sun) to 6 (Sat)
  const totalDaysInMonth = new Date(
    selectedYear,
    selectedMonth + 1,
    0,
  ).getDate();
  const prevMonthDays = new Date(selectedYear, selectedMonth, 0).getDate();

  const calendarDays = [];

  // 1. Previous Month Padding
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    calendarDays.push({
      dayNumber: prevMonthDays - i,
      isCurrentMonth: false,
      dateStr: null,
    });
  }

  // 2. Selected Month Days
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    calendarDays.push({
      dayNumber: d,
      isCurrentMonth: true,
      dateStr,
    });
  }

  // 3. Next Month Padding
  const remainingSlots = 7 - (calendarDays.length % 7);
  if (remainingSlots < 7) {
    for (let i = 1; i <= remainingSlots; i++) {
      calendarDays.push({
        dayNumber: i,
        isCurrentMonth: false,
        dateStr: null,
      });
    }
  }

  // 4. Calculate maximum tasks completed in a day for relative scaling
  const activeCompletions = calendarDays
    .filter((d) => d.isCurrentMonth && d.dateStr)
    .map((d) => {
      const record = activity.find((a) => a.date === d.dateStr);
      return record ? record.tasks.length : 0;
    });

  const maxCount = Math.max(...activeCompletions, 0);

  // Helper to determine background level class
  const getIntensityLevel = (tasksCount) => {
    if (tasksCount === 0) return 0;
    if (maxCount === 0) return 0;
    return Math.ceil((tasksCount / maxCount) * 4); // yields 1, 2, 3, or 4
  };

  const getIntensityClass = (level, compact = false) => {
    switch (level) {
      case 1:
        return "bg-forge-success/20 hover:bg-forge-success/35 text-forge-success font-bold border-forge-success/20";
      case 2:
        return "bg-forge-success/45 hover:bg-forge-success/60 text-white font-bold border-forge-success/30";
      case 3:
        return "bg-forge-success/70 hover:bg-forge-success/85 text-white font-bold border-forge-success/40";
      case 4:
        return `bg-forge-success hover:bg-forge-successHover text-forge-bg font-extrabold border-forge-success/60 ${
          compact
            ? "shadow-[0_0_5px_rgba(5,205,153,0.3)]"
            : "shadow-[0_0_8px_rgba(5,205,153,0.4)]"
        }`;
      default:
        return "bg-forge-surface hover:bg-forge-surfaceHover text-forge-textSecondary/40 border-forge-border/40";
    }
  };

  const formatFocusTime = (seconds) => {
    if (!seconds) return "0m";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  // Render unified outer container with beautiful hardware-accelerated max-height animations
  return (
    <div
      className={`bg-forge-surface rounded-xl border border-forge-border shadow-brand flex flex-col gap-4 overflow-hidden origin-top-right transition-all duration-500 ease-in-out ${
        isExpanded ? "p-5 h-[540px] opacity-100" : "p-4 h-[260px] opacity-100"
      }`}
    >
      {!isExpanded ? (
        /* COMPACT VIEW */
        <div className="flex flex-col gap-4 animate-in fade-in duration-500">
          {/* TOP ROW: Controls & Compact Icon-Only Expand Trigger */}
          <div
            className="flex items-center justify-between w-full border-b border-forge-border/30 pb-3"
            ref={dropdownRef}
          >
            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  onClick={() => {
                    setIsDropdownOpen(!isDropdownOpen);
                    setDropdownYear(selectedYear);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-forge-bg border border-forge-border hover:border-forge-accent rounded-lg text-xs text-forge-textPrimary font-bold cursor-pointer transition-colors"
                >
                  <Calendar size={14} className="text-forge-accent" />
                  {months[selectedMonth].substring(0, 3)} {selectedYear}
                </button>

                {/* Custom Month selector dropdown */}
                {isDropdownOpen && (
                  <div className="absolute top-full left-0 z-50 mt-2 bg-forge-surface border border-forge-border rounded-xl shadow-brand p-3 w-56 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between border-b border-forge-border pb-1.5 mb-2">
                      <button
                        onClick={() => setDropdownYear((prev) => prev - 1)}
                        className="p-1 hover:bg-forge-surfaceHover rounded text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer"
                        aria-label="Previous year"
                      >
                        <ChevronLeft size={12} />
                      </button>
                      <span className="text-xs font-bold text-forge-textPrimary">
                        {dropdownYear}
                      </span>
                      <button
                        onClick={() => setDropdownYear((prev) => prev + 1)}
                        className="p-1 hover:bg-forge-surfaceHover rounded text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer"
                        aria-label="Next year"
                      >
                        <ChevronRight size={12} />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {months.map((m, idx) => {
                        const isActive =
                          selectedMonth === idx &&
                          selectedYear === dropdownYear;
                        return (
                          <button
                            key={m}
                            onClick={() => {
                              setSelectedMonth(idx);
                              setSelectedYear(dropdownYear);
                              setIsDropdownOpen(false);
                            }}
                            className={`text-[10px] font-semibold py-1 px-1 rounded-md transition-colors cursor-pointer ${
                              isActive
                                ? "bg-forge-accent text-white"
                                : "hover:bg-forge-surfaceHover text-forge-textSecondary hover:text-forge-textPrimary"
                            }`}
                          >
                            {m.substring(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Prev/Next switchers */}
              <div className="flex border border-forge-border rounded-lg bg-forge-bg overflow-hidden">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-forge-surfaceHover text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-colors"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 border-l border-forge-border hover:bg-forge-surfaceHover text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-colors"
                  aria-label="Next month"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* Expand Button - Sleek Icon-Only! */}
            <button
              onClick={() => onToggleExpand(true)}
              className="p-2 border border-forge-border hover:border-forge-textSecondary hover:bg-forge-surfaceHover rounded-lg text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-all duration-200"
              title="Expand detailed calendar"
              aria-label="Expand detailed calendar"
            >
              <Maximize2 size={14} />
            </button>
          </div>

          {/* BOTTOM ROW: Full-Width Sequential Grid */}
          <div className="grid grid-cols-7 gap-1.5 justify-items-center w-full">
            {calendarDays.map((day, idx) => {
              if (!day.isCurrentMonth) {
                return (
                  <div
                    key={`compact-empty-${idx}`}
                    className="w-5 h-5 md:w-6 md:h-6 rounded-[4px] bg-transparent border border-dashed border-forge-border/10 opacity-20"
                  ></div>
                );
              }

              const dayRecord = activity.find((a) => a.date === day.dateStr);
              const tasksCompleted = dayRecord ? dayRecord.tasks.length : 0;
              const focusSeconds = dayRecord ? dayRecord.focusSeconds : 0;

              const intensityLevel = getIntensityLevel(tasksCompleted);
              const cellColorClass = getIntensityClass(intensityLevel, true);

              const tooltipText = `${tasksCompleted} task${tasksCompleted === 1 ? "" : "s"} completed`;

              const dateObj = new Date(
                selectedYear,
                selectedMonth,
                day.dayNumber,
              );
              const formattedDate = dateObj.toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              });

              const colIndex = idx % 7;
              let tooltipAlignClass = "left-1/2 -translate-x-1/2 origin-bottom";
              let arrowAlignClass = "left-1/2 -translate-x-1/2";
              if (colIndex === 0) {
                tooltipAlignClass = "left-0 translate-x-0 origin-bottom-left";
                arrowAlignClass = "left-2.5 translate-x-0";
              } else if (colIndex === 6) {
                tooltipAlignClass = "right-0 translate-x-0 origin-bottom-right";
                arrowAlignClass = "right-2.5 translate-x-0";
              }

              return (
                <div
                  key={`compact-${day.dateStr}`}
                  className="group relative w-full flex justify-center"
                >
                  <button
                    onClick={() => {
                      if (dayRecord) {
                        setActiveModalDay({
                          date: day.dateStr,
                          formattedDate: dateObj.toLocaleDateString(undefined, {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          }),
                          tasks: dayRecord.tasks,
                          focusSeconds: dayRecord.focusSeconds,
                        });
                      }
                    }}
                    className={`w-5 h-5 md:w-6 md:h-6 rounded-[4px] border transition-all duration-200 cursor-pointer hover:scale-110 ${cellColorClass}`}
                  ></button>

                  {/* CSS Only Tooltip */}
                  <div
                    className={`pointer-events-none absolute bottom-full z-50 mb-2 scale-75 opacity-0 transition-all duration-150 group-hover:scale-100 group-hover:opacity-100 bg-slate-950/95 backdrop-blur text-white text-[10px] font-semibold py-1.5 px-2.5 rounded-lg shadow-xl whitespace-nowrap border border-slate-800 flex flex-col items-center gap-0.5 ${tooltipAlignClass}`}
                  >
                    <span className="text-slate-400 font-medium text-[8px]">
                      {formattedDate}
                    </span>
                    <span className="text-forge-success">{tooltipText}</span>
                    <div
                      className={`absolute top-full -mt-1 border-4 border-transparent border-t-slate-950 ${arrowAlignClass}`}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* EXPANDED VIEW */
        <div className="flex flex-col gap-4 animate-in fade-in duration-500">
          {/* TOP HEADER: Title, Date Selectors & Minimize Trigger */}
          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between w-full border-b border-forge-border/30 pb-3 gap-3"
            ref={dropdownRef}
          >
            <div>
              <h3 className="text-lg font-bold text-forge-textPrimary">
                Productivity Map
              </h3>
            </div>

            <div className="flex items-center gap-2">
              {/* Month/Year Dropdown Selector */}
              <div className="relative">
                <button
                  onClick={() => {
                    setIsDropdownOpen(!isDropdownOpen);
                    setDropdownYear(selectedYear);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-forge-bg border border-forge-border hover:border-forge-accent rounded-lg text-xs text-forge-textPrimary font-bold cursor-pointer transition-colors"
                >
                  <Calendar size={14} className="text-forge-accent" />
                  {months[selectedMonth]} {selectedYear}
                </button>

                {/* Custom Month Selector Dropdown */}
                {isDropdownOpen && (
                  <div className="absolute top-full right-0 z-50 mt-2 bg-forge-surface border border-forge-border rounded-xl shadow-brand p-3.5 w-60 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between border-b border-forge-border pb-1.5 mb-2.5">
                      <button
                        onClick={() => setDropdownYear((prev) => prev - 1)}
                        className="p-1 hover:bg-forge-surfaceHover rounded text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer"
                        aria-label="Previous year"
                      >
                        <ChevronLeft size={12} />
                      </button>
                      <span className="text-xs font-bold text-forge-textPrimary">
                        {dropdownYear}
                      </span>
                      <button
                        onClick={() => setDropdownYear((prev) => prev + 1)}
                        className="p-1 hover:bg-forge-surfaceHover rounded text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer"
                        aria-label="Next year"
                      >
                        <ChevronRight size={12} />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {months.map((m, idx) => {
                        const isActive =
                          selectedMonth === idx &&
                          selectedYear === dropdownYear;
                        return (
                          <button
                            key={m}
                            onClick={() => {
                              setSelectedMonth(idx);
                              setSelectedYear(dropdownYear);
                              setIsDropdownOpen(false);
                            }}
                            className={`text-[10px] font-semibold py-1 px-1.5 rounded-md transition-colors cursor-pointer ${
                              isActive
                                ? "bg-forge-accent text-white"
                                : "hover:bg-forge-surfaceHover text-forge-textSecondary hover:text-forge-textPrimary"
                            }`}
                          >
                            {m.substring(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Prev/Next Month chevrons */}
              <div className="flex border border-forge-border rounded-lg bg-forge-bg overflow-hidden">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-forge-surfaceHover text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-colors"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 border-l border-forge-border hover:bg-forge-surfaceHover text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-colors"
                  aria-label="Next month"
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              {/* Minimize Button - Sleek Icon-Only! */}
              <button
                onClick={() => onToggleExpand(false)}
                className="p-2 border border-forge-border hover:border-forge-accent hover:bg-forge-surfaceHover rounded-lg text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-all duration-200"
                title="Minimize View"
                aria-label="Minimize calendar"
              >
                <Minimize2 size={14} />
              </button>
            </div>
          </div>

          {/* MIDDLE CALENDAR GRID */}
          <div className="w-full">
            {/* Calendar Weekday Headers */}
            <div className="grid grid-cols-7 gap-2 mb-2 text-center">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <span
                  key={day}
                  className="text-xs font-bold text-forge-textSecondary uppercase tracking-widest py-1"
                >
                  {day}
                </span>
              ))}
            </div>

            {/* Calendar Day Squares */}
            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((day, idx) => {
                if (!day.isCurrentMonth) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="h-10 md:h-12 xl:h-14 w-full rounded-lg border border-dashed border-forge-border/20 bg-forge-bg/10 opacity-30 flex items-center justify-center"
                    >
                      <span className="text-xs font-semibold text-forge-textSecondary/20 select-none">
                        {day.dayNumber}
                      </span>
                    </div>
                  );
                }

                // Find activity matching date
                const dayRecord = activity.find((a) => a.date === day.dateStr);
                const tasksCompleted = dayRecord ? dayRecord.tasks.length : 0;
                const focusSeconds = dayRecord ? dayRecord.focusSeconds : 0;

                const intensityLevel = getIntensityLevel(tasksCompleted);
                const cellColorClass = getIntensityClass(intensityLevel);

                const tooltipText = `${tasksCompleted} task${tasksCompleted === 1 ? "" : "s"} completed`;

                // Formatted long date for tooltips
                const dateObj = new Date(
                  selectedYear,
                  selectedMonth,
                  day.dayNumber,
                );
                const formattedDate = dateObj.toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                });

                const colIndex = idx % 7;
                let tooltipAlignClass =
                  "left-1/2 -translate-x-1/2 origin-bottom";
                let arrowAlignClass = "left-1/2 -translate-x-1/2";
                if (colIndex === 0) {
                  tooltipAlignClass = "left-0 translate-x-0 origin-bottom-left";
                  arrowAlignClass = "left-3 translate-x-0";
                } else if (colIndex === 6) {
                  tooltipAlignClass =
                    "right-0 translate-x-0 origin-bottom-right";
                  arrowAlignClass = "right-3 translate-x-0";
                }

                return (
                  <div
                    key={day.dateStr}
                    className="group relative h-10 md:h-12 xl:h-14 w-full"
                  >
                    {/* Visual Square */}
                    <button
                      onClick={() => {
                        if (dayRecord) {
                          setActiveModalDay({
                            date: day.dateStr,
                            formattedDate: dateObj.toLocaleDateString(
                              undefined,
                              {
                                weekday: "long",
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              },
                            ),
                            tasks: dayRecord.tasks,
                            focusSeconds: dayRecord.focusSeconds,
                          });
                        }
                      }}
                      className={`w-full h-full rounded-lg border border-forge-border/40 flex flex-col items-center justify-center transition-all duration-200 select-none cursor-pointer hover:scale-105 ${cellColorClass}`}
                    >
                      <span className="text-sm font-bold">{day.dayNumber}</span>
                      {tasksCompleted > 0 && (
                        <span className="text-[8px] opacity-75 mt-0.5 leading-none shrink-0 font-black">
                          {tasksCompleted}
                        </span>
                      )}
                    </button>

                    {/* CSS Only High-Fidelity Tooltip */}
                    <div
                      className={`pointer-events-none absolute bottom-full z-50 mb-2 scale-75 opacity-0 transition-all duration-150 group-hover:scale-100 group-hover:opacity-100 bg-slate-950/95 backdrop-blur text-white text-[11px] font-semibold py-1.5 px-3 rounded-lg shadow-xl whitespace-nowrap border border-slate-800 flex flex-col items-center gap-0.5 ${tooltipAlignClass}`}
                    >
                      <span className="text-slate-400 font-medium text-[9px]">
                        {formattedDate}
                      </span>
                      <span className="text-forge-success">{tooltipText}</span>
                      {tasksCompleted > 0 && (
                        <span className="text-[9px] text-forge-accent font-medium">
                          Click to view tasks
                        </span>
                      )}
                      {/* Arrow tooltip indicator */}
                      <div
                        className={`absolute top-full -mt-1 border-4 border-transparent border-t-slate-950 ${arrowAlignClass}`}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* BOTTOM ROW: Legend Guide */}
          <div className="flex items-center justify-between border-t border-forge-border/30 pt-3 mt-1">
            <span className="text-[10px] font-medium text-forge-textSecondary uppercase tracking-wider">
              Legend
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-forge-textSecondary">
                Less
              </span>
              <div className="w-3.5 h-3.5 rounded bg-forge-surface border border-forge-border/40"></div>
              <div className="w-3.5 h-3.5 rounded bg-forge-success/25"></div>
              <div className="w-3.5 h-3.5 rounded bg-forge-success/50"></div>
              <div className="w-3.5 h-3.5 rounded bg-forge-success/75"></div>
              <div className="w-3.5 h-3.5 rounded bg-forge-success"></div>
              <span className="text-[10px] font-semibold text-forge-textSecondary">
                More
              </span>
            </div>
          </div>
        </div>
      )}

      {renderModal()}
    </div>
  );

  // Helper Modal render function
  function renderModal() {
    if (!activeModalDay) return null;
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Glass Overlay backdrop */}
        <div
          onClick={() => setActiveModalDay(null)}
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        ></div>

        {/* Modal Content Box */}
        <div className="bg-forge-surface border border-forge-border rounded-2xl shadow-brand w-full max-w-lg p-6 relative z-50 overflow-hidden animate-in zoom-in-95 duration-200">
          {/* Modal Header */}
          <div className="flex items-start justify-between mb-4 border-b border-forge-border/40 pb-3">
            <div>
              <h4 className="text-lg font-bold text-forge-textPrimary">
                Day Details
              </h4>
              <p className="text-xs text-forge-textSecondary mt-0.5">
                {activeModalDay.formattedDate}
              </p>
            </div>
            <button
              onClick={() => setActiveModalDay(null)}
              className="p-1.5 hover:bg-forge-surfaceHover rounded-lg text-forge-textSecondary hover:text-forge-textPrimary cursor-pointer transition-colors"
              aria-label="Close details"
            >
              <X size={18} />
            </button>
          </div>

          {/* Daily Stats Sub-Header */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-forge-bg border border-forge-border/60 p-3 rounded-xl flex items-center gap-3">
              <div className="p-2 bg-forge-success/15 rounded-lg text-forge-success shrink-0">
                <Award size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-forge-textSecondary tracking-wider block">
                  Tasks Completed
                </span>
                <span className="text-base font-extrabold text-forge-textPrimary">
                  {activeModalDay.tasks.length}
                </span>
              </div>
            </div>

            <div className="bg-forge-bg border border-forge-border/60 p-3 rounded-xl flex items-center gap-3">
              <div className="p-2 bg-forge-accent/15 rounded-lg text-forge-accent shrink-0">
                <Clock size={18} />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-forge-textSecondary tracking-wider block">
                  Focus Session
                </span>
                <span className="text-base font-extrabold text-forge-textPrimary">
                  {formatFocusTime(activeModalDay.focusSeconds)}
                </span>
              </div>
            </div>
          </div>

          {/* Task list details */}
          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-forge-textSecondary">
              Wins on this day
            </h5>

            <div className="max-h-[220px] overflow-y-auto pr-1 space-y-2.5">
              {activeModalDay.tasks.length > 0 ? (
                activeModalDay.tasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-start gap-3 p-3 bg-forge-bg/60 border border-forge-border/40 rounded-xl hover:border-forge-accent/30 transition-colors shrink-0"
                  >
                    <div className="bg-forge-success/10 text-forge-success p-1 rounded-full mt-0.5 shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-forge-textPrimary leading-tight break-words">
                        {task.title}
                      </p>

                      <div className="flex items-center gap-2 mt-1.5">
                        {task.durationMinutes && (
                          <span className="text-[9px] font-bold bg-forge-surface border border-forge-border px-1.5 py-0.5 rounded text-forge-textSecondary">
                            {task.durationMinutes} min
                          </span>
                        )}
                        {task.roadmapId?.title && (
                          <span className="text-[9px] font-bold text-forge-accent truncate max-w-[200px]">
                            {task.roadmapId.title}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center border border-dashed border-forge-border rounded-xl bg-forge-bg/25">
                  <p className="text-sm text-forge-textSecondary">
                    No tasks were checked off on this day.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Close Button footer */}
          <button
            onClick={() => setActiveModalDay(null)}
            className="mt-6 w-full py-2.5 bg-forge-bg border border-forge-border rounded-xl text-sm font-bold text-forge-textPrimary hover:bg-forge-surfaceHover hover:border-forge-textSecondary cursor-pointer transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    );
  }
}
