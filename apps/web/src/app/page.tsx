export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
          Phase 1 — Scaffold
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Lead Agent</h1>
        <p className="mt-4 text-slate-600">
          Lead management with an AI assistant. The backend scaffold and database schema are ready;
          the dashboard and agent are built in later phases.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">API</h2>
          <p className="mt-2 text-sm text-slate-600">
            Express + TypeScript on port 4000. Health check:{" "}
            <code className="rounded bg-slate-100 px-1">GET /health</code>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Database</h2>
          <p className="mt-2 text-sm text-slate-600">
            Prisma schema and seed script for Neon PostgreSQL are in{" "}
            <code className="rounded bg-slate-100 px-1">apps/api/prisma</code>.
          </p>
        </div>
      </div>

      <p className="text-sm text-slate-500">
        See PLAN.md in the repo root for the full build plan and setup steps.
      </p>
    </main>
  );
}
