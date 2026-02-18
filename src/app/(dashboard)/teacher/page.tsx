"use client";

import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Users,
  TrendingUp,
  AlertCircle,
  Plus,
  MoreHorizontal,
  MapPin,
  X,
  CheckCircle2,
  Eye,
  FileEdit,
  Trash,
  Clock,
  Loader2,
  Search,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreateClassModal } from "@/components/teacher/CreateClassModal";
import { StudentsList } from "@/components/teacher/StudentsList";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

const TeacherLocationPicker = dynamic(
  () => import("@/components/teacher/TeacherLocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-muted animate-pulse rounded-2xl flex items-center justify-center">
        Loading Map...
      </div>
    ),
  },
);

interface Class {
  id: string;
  name: string;
  code: string;
  room?: string;
  lat?: string;
  lng?: string;
  radius?: number;
  schedule?: string;
}

interface Session {
  id: string;
  title: string;
  time: string;
  status: string;
  attendance: number;
  total: number;
  room: string;
  classId: string;
  startTime?: string;
  endTime?: string;
  date?: string;
  lat?: number;
  lng?: number;
  radius?: number;
}

export default function TeacherDashboardPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<
    "overview" | "students" | "analytics"
  >("overview");
  const [searchTerm, setSearchTerm] = useState("");

  const [classes, setClasses] = useState<Class[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [isCreatingClass, setIsCreatingClass] = useState(false);
  const [showConflictDialog, setShowConflictDialog] = useState(false);

  const [statsData, setStatsData] = useState({
    totalClasses: 0,
    activeStudents: 0,
    avgAttendance: 0,
    atRisk: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    setMounted(true);
    fetchClasses();
    fetchStats();
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await fetch("/api/auth/profile");
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser(data.data.user);
        }
      }
    } catch (error) {
      console.error("Failed to fetch user profile", error);
    }
  };

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const response = await fetch("/api/teacher/stats");
      if (response.ok) {
        const data = await response.json();
        if (data.stats) {
          setStatsData({
            totalClasses: data.stats.totalClasses,
            activeStudents: data.stats.activeStudents,
            avgAttendance: data.stats.averageAttendance,
            atRisk: data.stats.atRiskCount,
          });
        }
        if (data.recentActivity) {
          setRecentSessions(
            data.recentActivity.map((s: any) => ({
              id: s.id,
              title: s.title,
              time: new Date(s.time).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "numeric",
                hour12: true,
              }),
              status: s.status,
              attendance: s.attendance,
              total: s.total,
              room: s.room,
            })),
          );
        }
      }
    } catch (error) {
      console.error("Failed to fetch stats", error);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchClasses = async () => {
    try {
      setLoadingClasses(true);
      const response = await fetch("/api/teacher/classes");
      if (response.ok) {
        const data = await response.json();
        setClasses(data.classes || []);
      }
    } catch (error) {
      console.error("Failed to fetch classes", error);
    } finally {
      setLoadingClasses(false);
    }
  };

  const [newSession, setNewSession] = useState({
    classId: "",
    className: "",
    room: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "08:00",
    endTime: "10:00",
    radius: "50",
    lat: 11.5564,
    lng: 104.9282,
  });

  const [showCustomization, setShowCustomization] = useState(false);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaunching(true);

    try {
      const startDateTime = new Date(
        `${newSession.date}T${newSession.startTime}`,
      );
      const endDateTime = new Date(`${newSession.date}T${newSession.endTime}`);

      const payload = {
        classId: newSession.classId,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        lat: newSession.lat,
        lng: newSession.lng,
        radius: newSession.radius,
        room: newSession.room,
      };

      const response = await fetch("/api/teacher/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setIsModalOpen(false);
        setEditingSessionId(null);
        router.push("/teacher/active");
      } else if (response.status === 409) {
        setShowConflictDialog(true);
      } else {
        console.error("Failed to launch session");
      }
    } catch (error) {
      console.error("Error launching session:", error);
    } finally {
      setLaunching(false);
    }
  };

  const deleteSession = async (id: string) => {
    if (!confirm("Are you sure you want to delete this session?")) return;

    try {
      const response = await fetch(`/api/teacher/sessions/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setRecentSessions((prev) => prev.filter((s) => s.id !== id));
        fetchStats();
      } else {
        alert("Failed to delete session");
      }
    } catch (error) {
      console.error("Error deleting session:", error);
      alert("Error deleting session");
    }
  };

  const handleViewDetails = (id: number) => {
    router.push(`/teacher/classes/${id}`);
  };

  const stats = [
    {
      title: "Total Classes",
      value: statsData.totalClasses.toString(),
      icon: BookOpen,
      colorClass: "text-brand-primary",
      bgClass: "bg-brand-primary/10",
    },
    {
      title: "Active Students",
      value: statsData.activeStudents.toString(),
      icon: Users,
      colorClass: "text-indigo-500",
      bgClass: "bg-indigo-500/10",
    },
    {
      title: "Avg. Attendance",
      value: `${statsData.avgAttendance}%`,
      icon: TrendingUp,
      colorClass: "text-emerald-500",
      bgClass: "bg-emerald-500/10",
    },
    {
      title: "At Risk",
      value: statsData.atRisk.toString(),
      icon: AlertCircle,
      colorClass: "text-rose-500",
      bgClass: "bg-rose-500/10",
    },
  ];

  const [recentSessions, setRecentSessions] = useState<Session[]>([]);

  return (
    <div className="min-h-screen bg-background font-sans text-foreground selection:bg-brand-primary/30 pb-20 animate-in fade-in duration-700">
      <main
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-in slide-in-from-bottom-8 duration-700 fill-mode-both"
        style={{ animationDelay: "100ms" }}
      >
        {/* Welcome & Action */}
        <div
          className="flex flex-col gap-4 sm:gap-6 animate-in slide-in-from-left-8 duration-700 fill-mode-both"
          style={{ animationDelay: "200ms" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Dashboard
              </h1>
              <p className="mt-1 text-muted-foreground">
                Welcome back, {user?.fullName || "Professor"}. Manage your
                attendance securely.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingSessionId(null);
                setNewSession({
                  classId: "",
                  className: "",
                  room: "",
                  date: new Date().toISOString().split("T")[0],
                  startTime: "08:00",
                  endTime: "10:00",
                  radius: "50",
                  lat: 11.5564,
                  lng: 104.9282,
                });
                setIsCreatingClass(false);
                setShowCustomization(false);
                setIsModalOpen(true);
              }}
              className="w-full sm:w-auto group flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-primary/25 transition-all hover:bg-brand-primary/90 hover:shadow-brand-primary/40 active:scale-95 hover:scale-105 duration-300"
            >
              <Plus className="h-5 w-5" />
              Launch Session
            </button>
          </div>
          <div
            className="relative animate-in slide-in-from-right-8 duration-700 fill-mode-both"
            style={{ animationDelay: "300ms" }}
          >
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4 transition-colors duration-300" />
            <input
              type="text"
              placeholder="Search classes by name, code, or room..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-primary transition-all duration-300 hover:border-brand-primary/50 focus:-translate-y-1 focus:shadow-lg focus:shadow-brand-primary/10"
            />
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md hover:border-brand-primary/30 animate-in slide-in-from-bottom-6 duration-700 fill-mode-both"
              style={{ animationDelay: `${400 + idx * 100}ms` }}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`rounded-xl p-2.5 ${stat.bgClass} ${stat.colorClass} transition-transform duration-300 group-hover:scale-110`}
                >
                  <stat.icon className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />
                </div>
                {stat.title === "At Risk" && (
                  <span className="flex h-2 w-2">
                    <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500"></span>
                  </span>
                )}
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl font-bold text-foreground">
                    {stat.value}
                  </h3>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs - added horizontal scroll for mobile */}
        <div
          className="border-b border-border overflow-x-auto pb-2 animate-in fade-in duration-700 fill-mode-both"
          style={{ animationDelay: "700ms" }}
        >
          <nav className="-mb-px flex space-x-8" aria-label="Tabs">
            {[
              { id: "overview", label: "Overview" },
              { id: "students", label: "Students" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`
                  whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-all duration-300 hover:scale-105
                  ${
                    activeTab === tab.id
                      ? "border-brand-primary text-brand-primary animate-in slide-in-from-top-4 duration-300"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border/50"
                  }
                `}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 animate-in fade-in duration-500 fill-mode-both">
            <div className="lg:col-span-3 space-y-6">
              <div className="rounded-2xl border border-border bg-card shadow-sm hover:shadow-lg transition-all duration-300 hover:border-brand-primary/20">
                <div className="flex items-center justify-between border-b border-border p-6 bg-linear-to-r from-muted/50 to-transparent transition-all duration-300">
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-brand-primary transition-transform duration-300 group-hover:rotate-12 animate-pulse" />
                    <h3 className="font-semibold text-foreground">
                      Recent Activity
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push("/teacher/schedule")}
                    className="text-sm font-medium text-brand-primary hover:underline transition-all duration-300 hover:text-brand-primary/80 hover:translate-x-1"
                  >
                    View Calendar →
                  </button>
                </div>
                {recentSessions.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    No active sessions. Launch one to get started!
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentSessions
                      .filter(
                        (session) =>
                          session.title
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase()) ||
                          session.room
                            .toLowerCase()
                            .includes(searchTerm.toLowerCase()),
                      )
                      .map((session) => (
                        <div
                          key={session.id}
                          className="group flex flex-col gap-4 p-5 transition-all duration-300 hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between hover:pl-8 animate-in slide-in-from-left-4 duration-500 fill-mode-both"
                          style={{ animationDelay: `${100}ms` }}
                        >
                          <div className="flex items-start gap-4">
                            <div className="bg-emerald-100 text-emerald-600 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold shadow-sm transition-all duration-300 group-hover:shadow-lg group-hover:scale-110 group-hover:rotate-6">
                              {session.title.charAt(0)}
                            </div>
                            <div>
                              <h4 className="font-semibold text-foreground transition-colors duration-300 group-hover:text-brand-primary">
                                {session.title}
                              </h4>
                              <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 transition-transform duration-300 group-hover:scale-125" />
                                  {session.time}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    {recentSessions.filter(
                      (session) =>
                        session.title
                          .toLowerCase()
                          .includes(searchTerm.toLowerCase()) ||
                        session.room
                          .toLowerCase()
                          .includes(searchTerm.toLowerCase()),
                    ).length === 0 && (
                      <div className="p-8 text-center text-muted-foreground">
                        {searchTerm
                          ? "No sessions match your search."
                          : "No active sessions."}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "students" && (
          <div className="animate-in fade-in duration-500">
            <StudentsList />
          </div>
        )}
      </main>

      {/* Create Class Modal */}
      <CreateClassModal
        isOpen={
          isModalOpen && !editingSessionId && !launching && isCreatingClass
        }
        onClose={() => {
          setIsCreatingClass(false);
          setIsModalOpen(false);
        }}
        onClassCreated={() => {
          fetchClasses();
          setIsCreatingClass(false);
        }}
      />

      <AlertDialog
        open={showConflictDialog}
        onOpenChange={setShowConflictDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Active Session Exists</AlertDialogTitle>
            <AlertDialogDescription>
              An active session already exists for this class. Would you like to
              view it?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowConflictDialog(false);
                router.push("/teacher/active");
              }}
              className="bg-brand-primary hover:bg-brand-primary/90 text-white"
            >
              View Session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Launch/Edit Session Modal - made responsive */}
      {isModalOpen &&
        mounted &&
        !isCreatingClass &&
        (editingSessionId || launching || !isCreatingClass) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-background/30 animate-in fade-in duration-200">
            <div
              className="absolute inset-0 bg-foreground/20 animate-in fade-in duration-300"
              onClick={() => setIsModalOpen(false)}
            />

            <div className="relative w-full max-w-full sm:max-w-2xl mx-4 overflow-hidden rounded-3xl bg-background shadow-2xl ring-1 ring-border animate-in zoom-in-95 duration-400 slide-in-from-bottom-8">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-8 sm:py-6 bg-linear-to-r from-brand-primary/5 to-transparent animate-in slide-in-from-top-4 duration-400">
                <div className="animate-in slide-in-from-left-4 duration-400">
                  <h2 className="text-xl font-bold text-foreground">
                    {editingSessionId ? "Edit Session" : "Launch New Session"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {editingSessionId
                      ? "Update session parameters."
                      : "Confirm details to start tracking attendance."}
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-full p-2 text-muted-foreground transition-all duration-300 hover:bg-muted hover:text-foreground hover:rotate-90 hover:scale-110 animate-in fade-in duration-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div
                className="max-h-[75vh] overflow-y-auto px-4 py-4 sm:px-8 sm:py-6 animate-in fade-in slide-in-from-bottom-4 duration-400"
                style={{ animationDelay: "200ms" }}
              >
                <form
                  id="session-form"
                  onSubmit={handleCreateSession}
                  className="space-y-6"
                >
                  {/* Class Selection */}
                  <div
                    className="space-y-2 animate-in slide-in-from-left-4 duration-400 fill-mode-both"
                    style={{ animationDelay: "300ms" }}
                  >
                    <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Select Class <span className="text-red-500">*</span>
                    </label>

                    <Select
                      required
                      value={newSession.classId}
                      onValueChange={(value: string) => {
                        const selectedClass = classes.find(
                          (c) => c.id === value,
                        );

                        let parsedStart = "08:00";
                        let parsedEnd = "10:00";

                        if (selectedClass?.schedule) {
                          try {
                            const timeMatch = selectedClass.schedule.match(
                              /(\d{1,2}(?::\d{2})?)\s*(?:AM|PM|am|pm)?\s*-\s*(\d{1,2}(?::\d{2})?)\s*(?:AM|PM|am|pm)?/i,
                            );

                            if (timeMatch) {
                              const normalizeTime = (t: string) => {
                                if (!t.includes(":"))
                                  return `${t.padStart(2, "0")}:00`;
                                const [h, m] = t.split(":");
                                return `${h.padStart(2, "0")}:${m}`;
                              };

                              parsedStart = normalizeTime(timeMatch[1]);
                              parsedEnd = normalizeTime(timeMatch[2]);
                            }
                          } catch (e) {
                            console.error("Error parsing schedule:", e);
                          }
                        } else {
                          const now = new Date();
                          const remainder = 15 - (now.getMinutes() % 15);
                          now.setMinutes(now.getMinutes() + remainder);
                          parsedStart = now.toTimeString().slice(0, 5);

                          const end = new Date(now);
                          end.setHours(end.getHours() + 1);
                          parsedEnd = end.toTimeString().slice(0, 5);
                        }

                        setNewSession({
                          ...newSession,
                          classId: value,
                          className: selectedClass?.name || "",
                          room: selectedClass?.room || "",
                          startTime: parsedStart,
                          endTime: parsedEnd,
                          lat: selectedClass?.lat
                            ? Number(selectedClass.lat)
                            : 11.5564,
                          lng: selectedClass?.lng
                            ? Number(selectedClass.lng)
                            : 104.9282,
                          radius: selectedClass?.radius
                            ? String(selectedClass.radius)
                            : "50",
                        });
                      }}
                    >
                      <SelectTrigger
                        className="w-full rounded-xl border-border bg-card px-4 py-3 h-12 text-foreground shadow-sm transition-all focus:ring-2 focus:ring-brand-primary/20 outline-none hover:border-brand-primary/50 hover:shadow-md duration-300 animate-in slide-in-from-left-4 duration-400 fill-mode-both"
                        style={{ animationDelay: "400ms" }}
                      >
                        <SelectValue placeholder="Select a class..." />
                      </SelectTrigger>

                      <SelectContent className="rounded-xl border-border bg-card shadow-lg">
                        {classes.length === 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            No classes available
                          </div>
                        ) : (
                          classes.map((cls) => (
                            <SelectItem
                              key={cls.id}
                              value={cls.id}
                              className="cursor-pointer py-3 focus:bg-brand-primary/10 focus:text-brand-primary"
                            >
                              <div className="flex flex-col items-start gap-0.5">
                                <span className="font-semibold text-sm">
                                  {cls.name}
                                </span>
                                <span className="text-xs text-muted-foreground opacity-80">
                                  ID: {cls.code} • {cls.room || "No Room"}
                                </span>
                              </div>
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Summary Card */}
                  {newSession.classId && !showCustomization && (
                    <div className="rounded-2xl border border-border bg-muted/30 p-5 space-y-4 animate-in slide-in-from-top-2">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">
                            Ready to Launch
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Using default settings for{" "}
                            <span className="font-medium text-foreground">
                              {newSession.className}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span>
                            Room:{" "}
                            <span className="font-medium text-foreground">
                              {newSession.room || "Not set"}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>
                            Time:{" "}
                            <span className="font-medium text-foreground">
                              {newSession.startTime} - {newSession.endTime}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="h-4 w-4" />
                          <span>
                            Radius:{" "}
                            <span className="font-medium text-foreground">
                              {newSession.radius}m
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setShowCustomization(true)}
                          className="text-xs font-medium text-brand-primary hover:underline hover:text-brand-primary/80"
                        >
                          Need to change location or time? Customize
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Advanced Customization */}
                  {showCustomization && (
                    <div className="space-y-6 pt-4 border-t border-border animate-in slide-in-from-top-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-foreground">
                          Session Details
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowCustomization(false)}
                          className="text-xs text-muted-foreground hover:text-brand-primary"
                        >
                          Hide details
                        </button>
                      </div>

                      {/* Room */}
                      <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Room / Location
                        </label>
                        <input
                          required
                          placeholder="e.g. Room 304"
                          value={newSession.room}
                          onChange={(e) =>
                            setNewSession({
                              ...newSession,
                              room: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground shadow-sm outline-none ring-offset-2 transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
                        />
                      </div>

                      {/* Time Details */}
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <div
                          className="space-y-2 animate-in slide-in-from-left-4 duration-400 fill-mode-both"
                          style={{ animationDelay: "400ms" }}
                        >
                          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Start Time
                          </label>
                          <input
                            type="time"
                            value={newSession.startTime}
                            onChange={(e) =>
                              setNewSession({
                                ...newSession,
                                startTime: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground shadow-sm outline-none ring-offset-2 transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 hover:border-brand-primary/50 hover:shadow-md duration-300"
                          />
                        </div>
                        <div
                          className="space-y-2 animate-in slide-in-from-left-4 duration-400 fill-mode-both"
                          style={{ animationDelay: "500ms" }}
                        >
                          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            End Time
                          </label>
                          <input
                            type="time"
                            value={newSession.endTime}
                            onChange={(e) =>
                              setNewSession({
                                ...newSession,
                                endTime: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground shadow-sm outline-none ring-offset-2 transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 hover:border-brand-primary/50 hover:shadow-md duration-300"
                          />
                        </div>
                        <div
                          className="space-y-2 animate-in slide-in-from-left-4 duration-400 fill-mode-both"
                          style={{ animationDelay: "600ms" }}
                        >
                          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Date
                          </label>
                          <input
                            type="date"
                            value={newSession.date}
                            onChange={(e) =>
                              setNewSession({
                                ...newSession,
                                date: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground shadow-sm outline-none ring-offset-2 transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 hover:border-brand-primary/50 hover:shadow-md duration-300"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            RADIUS
                          </label>
                          <input
                            required
                            placeholder="e.g. 50"
                            value={newSession.radius}
                            onChange={(e) =>
                              setNewSession({
                                ...newSession,
                                radius: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground shadow-sm outline-none ring-offset-2 transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
                          />
                        </div>
                      </div>

                      {/* Geofence */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Geofence Location & Radius
                            </label>
                            <p className="text-[10px] text-muted-foreground">
                              Drag map to pinpoint class location
                            </p>
                          </div>
                        </div>

                        <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-border ring-offset-2 focus-within:ring-2 focus-within:ring-brand-primary/20">
                          <TeacherLocationPicker
                            lat={newSession.lat}
                            lng={newSession.lng}
                            onLocationSelect={(lat, lng) =>
                              setNewSession((prev) => ({ ...prev, lat, lng }))
                            }
                          />

                          <div className="pointer-events-none absolute bottom-3 left-3 z-400 rounded-lg bg-background/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur">
                            Selected: {newSession.lat.toFixed(5)},{" "}
                            {newSession.lng.toFixed(5)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </form>
              </div>

              {/* Footer */}
              <div className="flex gap-4 border-t border-border bg-muted/30 px-4 py-4 sm:px-8 sm:py-6 animate-in slide-in-from-bottom-4 duration-400">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 rounded-xl border border-border bg-background py-3.5 font-medium text-muted-foreground transition-all hover:bg-muted hover:text-foreground hover:scale-105 duration-300 active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="session-form"
                  disabled={launching}
                  className="flex-1 rounded-xl bg-brand-primary py-3.5 font-bold text-white shadow-lg shadow-brand-primary/25 transition-all hover:bg-brand-primary/90 hover:shadow-brand-primary/40 hover:scale-105 duration-300 active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
                >
                  {launching && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingSessionId ? "Update Session" : "Launch Session"}
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
