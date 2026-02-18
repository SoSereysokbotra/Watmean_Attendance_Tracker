"use client";

import { Search } from "lucide-react";

interface DashboardHeaderProps {
  studentName: string;
  todayClasses: number;
  currentSession: string;
  className?: string;
  onSearchChange?: (query: string) => void;
  searchValue?: string;
}

export function DashboardHeader({
  studentName,
  todayClasses,
  currentSession,
  className = "",
  onSearchChange,
  searchValue = "",
}: DashboardHeaderProps) {
  return (
    <div
      className={`flex flex-col lg:flex-row lg:justify-between lg:items-center gap-6 ${className}`}
    >
      {/* Welcome Message */}
      <div className="flex-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          Welcome back, {studentName}!
        </h1>
        <p className="text-muted-foreground mt-1">
          You have{" "}
          <span className="font-semibold text-brand-primary">
            {todayClasses} classes
          </span>{" "}
          scheduled for today.
        </p>
      </div>

      {/* Controls Container */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center w-full lg:w-auto">
        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <input
            type="text"
            placeholder="Search classes..."
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="pl-10 pr-4 py-2 w-full rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-primary transition-colors"
          />
        </div>

        {/* Session Info */}
        <div className="flex flex-col sm:text-right shrink-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Current Session
          </p>
          <p className="text-lg font-bold text-foreground leading-tight">
            {currentSession}
          </p>
        </div>
      </div>
    </div>
  );
}
