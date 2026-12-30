import React from "react";

const ROLES = [
  {
    key: "admin",
    title: "Admin",
    subtitle: "Employees & Work Report, All Work Hours, Team & Roles, Recruitment & Billing",
    accent: "border-yellow-400/70 hover:border-yellow-300 bg-yellow-500/10",
    badge: "text-yellow-300 border-yellow-400/50 bg-yellow-400/10",
  },
  {
    key: "manager",
    title: "Manager",
    subtitle: "Team Tasks, Assignments, Session Logs & Employee Work Reports",
    accent: "border-sky-400/60 hover:border-sky-300 bg-sky-500/10",
    badge: "text-sky-300 border-sky-400/50 bg-sky-400/10",
  },
  {
    key: "employee",
    title: "Employee",
    subtitle: "Assigned Tasks, Field Work Reports & Clock In / Clock Out",
    accent: "border-emerald-400/60 hover:border-emerald-300 bg-emerald-500/10",
    badge: "text-emerald-300 border-emerald-400/50 bg-emerald-400/10",
  },
];

export default function RoleHub({ company, onBackToCompany, onSelectRole }) {
  const companyName = company?.companyName || company?.name || "Workspace";

  return (
    <div className="min-h-screen w-full bg-black text-white px-6 py-8">
      <div className="w-full max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-8 border-b border-zinc-800">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              {companyName} — Welcome to Role Hub
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Select your workspace portal to continue
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToCompany}
            className="px-4 py-2 rounded-lg border border-zinc-700 bg-zinc-950 text-yellow-300 hover:bg-zinc-900 hover:border-yellow-400 transition text-sm font-medium"
          >
            ← Back
          </button>
        </div>

        <div className="flex flex-col gap-7 mt-8 w-full">
          {ROLES.map((role) => (
            <button
              key={role.key}
              type="button"
              onClick={() => onSelectRole?.(role.key)}
              className={`w-full text-left rounded-2xl border p-7 transition flex items-center justify-between gap-6 ${role.accent}`}
            >
              <div>
                <div className="text-xl font-semibold text-white">{role.title}</div>
                <div className="text-sm text-zinc-300 mt-1.5">{role.subtitle}</div>
              </div>
              <span
                className={`shrink-0 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${role.badge}`}
              >
                Open {role.title} →
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
