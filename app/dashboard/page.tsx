import { and, desc, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, Clock3, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { ScanForm } from "@/components/scan-form";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { scans } from "@/lib/db/schema";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/sign-in");
  const [totals, recent] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        phishing: sql<number>`count(*) filter (where ${scans.classification} = 'phishing')::int`,
        legitimate: sql<number>`count(*) filter (where ${scans.classification} = 'legitimate')::int`,
        suspicious: sql<number>`count(*) filter (where ${scans.classification} = 'suspicious')::int`,
      })
      .from(scans)
      .where(eq(scans.userId, session.user.id)),
    db
      .select()
      .from(scans)
      .where(eq(scans.userId, session.user.id))
      .orderBy(desc(scans.createdAt))
      .limit(5),
  ]);
  const stats = totals[0] ?? {
    total: 0,
    phishing: 0,
    legitimate: 0,
    suspicious: 0,
  };
  const chartTotal = stats.legitimate + stats.phishing + stats.suspicious || 1;
  return (
    <AppShell
      userName={session.user.name}
      title="Overview"
      subtitle="Your URL security activity, at a glance."
    >
      <section className="welcome-strip">
        <div>
          <span className="welcome-kicker">YOUR SECURITY DESK</span>
          <h2>Good to see you, {session.user.name.split(" ")[0]}.</h2>
          <p>
            Start with a URL you&apos;re unsure about. We&apos;ll help you
            understand what stands out.
          </p>
        </div>
        <div className="welcome-badge">
          <ShieldAlert size={19} />
          <span>
            Analysis engine
            <br />
            <b>Ready to scan</b>
          </span>
        </div>
      </section>
      <section className="quick-scan-panel">
        <div className="panel-title-row">
          <div className="section-icon blue-icon">
            <ShieldAlert size={18} />
          </div>
          <div>
            <h2>Check a URL</h2>
            <p>Inspect a link before you open it.</p>
          </div>
          <span className="panel-meta">PRIVATE SCAN</span>
        </div>
        <ScanForm compact />
      </section>
      <div className="stats-grid">
        <StatCard
          label="URLs scanned"
          value={stats.total}
          icon={<Clock3 size={17} />}
          tone="blue"
          note="All-time checks"
        />
        <StatCard
          label="Legitimate"
          value={stats.legitimate}
          icon={<span className="legend-dot green" />}
          tone="green"
          note="Lower risk signals"
        />
        <StatCard
          label="Phishing"
          value={stats.phishing}
          icon={<span className="legend-dot red" />}
          tone="red"
          note="Higher risk signals"
        />
        <StatCard
          label="Suspicious"
          value={stats.suspicious}
          icon={<span className="legend-dot amber" />}
          tone="amber"
          note="Worth reviewing"
        />
      </div>
      <div className="dashboard-columns">
        <section className="content-card recent-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">ACTIVITY</span>
              <h2>Recent scans</h2>
            </div>
            <Link href="/history" className="text-link">
              Full history <ArrowRight size={14} />
            </Link>
          </div>
          {recent.length ? (
            <div className="scan-list">
              {recent.map((scan) => (
                <Link
                  href={`/scan/${scan.id}`}
                  key={scan.id}
                  className="scan-row"
                >
                  <span className={`result-icon ${scan.classification}`}>
                    <ShieldAlert size={16} />
                  </span>
                  <span className="scan-row-main">
                    <strong>{scan.url}</strong>
                    <span>{new Date(scan.createdAt).toLocaleString()}</span>
                  </span>
                  <span
                    className={`classification-pill ${scan.classification}`}
                  >
                    {scan.classification}
                  </span>
                  <span className="row-risk">
                    {scan.riskScore}
                    <small>/100</small>
                  </span>
                  <ArrowUpRight className="row-open" size={15} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-graphic">
                <Clock3 size={22} />
              </div>
              <h3>Your scan history starts here</h3>
              <p>
                Run your first URL check to see reports and activity build up in
                this space.
              </p>
              <Link href="/scan" className="button button-secondary">
                Scan a URL <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </section>
        <section className="content-card distribution-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">CLASSIFICATIONS</span>
              <h2>Threat distribution</h2>
            </div>
            <Link
              href="/analytics"
              className="icon-button"
              aria-label="View analytics"
            >
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="donut-wrap">
            <div
              className="donut-chart"
              style={
                {
                  "--green-share": `${(stats.legitimate / chartTotal) * 100}%`,
                  "--red-share": `${(stats.phishing / chartTotal) * 100}%`,
                } as React.CSSProperties
              }
            >
              <div className="donut-center">
                <strong>{stats.total}</strong>
                <span>SCANS</span>
              </div>
            </div>
            <div className="donut-legend">
              <Legend
                label="Legitimate"
                value={stats.legitimate}
                color="green"
              />
              <Legend label="Phishing" value={stats.phishing} color="red" />
              <Legend
                label="Suspicious"
                value={stats.suspicious}
                color="amber"
              />
            </div>
          </div>
          <div className="chart-footnote">
            Distribution from your saved scan history.
          </div>
        </section>
      </div>
      <div className="dashboard-footnote">
        <span className="status-dot" /> Predictions are simulated for research
        preview. No Transformer model is currently running.
      </div>
    </AppShell>
  );
}
function StatCard({
  label,
  value,
  icon,
  tone,
  note,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: string;
  note: string;
}) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <span className="stat-note">{note}</span>
      <strong>{value.toLocaleString()}</strong>
      <span className="stat-label">{label}</span>
    </article>
  );
}
function Legend({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="legend-row">
      <span className={`legend-dot ${color}`} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
