'use client';

import { AnalyticsData } from '@models/types';
import { formatTime, formatDuration } from '@backend/services/timerService';
import { Card } from '@frontend/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface AnalyticsDashboardProps {
  data: AnalyticsData;
  sessions: any[];
}

export function AnalyticsDashboard({ data, sessions }: AnalyticsDashboardProps) {
  // Prepare data for time by day chart
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date;
  });

  const dailyData = last7Days.map(date => {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const dayTime = sessions
      .filter(s => s.date >= dayStart.getTime() && s.date <= dayEnd.getTime())
      .reduce((sum, s) => sum + s.actualTime, 0);

    return {
      name: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      minutes: Math.round(dayTime / 60),
    };
  });

  // Timer usage breakdown
  const timerData = {};
  sessions.forEach(s => {
    timerData[s.timerName] = (timerData[s.timerName] || 0) + s.actualTime;
  });

  const timerChartData = Object.entries(timerData).map(([name, time]) => ({
    name,
    time: Math.round(time as number / 60),
  }));

  const COLORS = ['#7c3aed', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#ef4444'];

  return (
    <div className="space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Sessions"
          value={data.totalSessions.toString()}
          subtext="All time"
          icon="📊"
          color="violet"
        />
        <MetricCard
          label="Total Time"
          value={formatDuration(data.totalTimeSpent * 1000)}
          subtext="Tracked"
          icon="⏱️"
          color="pink"
        />
        <MetricCard
          label="Avg Session"
          value={formatTime(Math.round(data.averageSessionTime))}
          subtext="Duration"
          icon="📈"
          color="cyan"
        />
        <MetricCard
          label="This Week"
          value={data.sessionsThisWeek.toString()}
          subtext="Sessions"
          icon="📅"
          color="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time by Day */}
        <div className="slide-up rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-6 hover:shadow-lg hover:shadow-slate-500/10 transition-shadow duration-300">
          <h3 className="font-bold text-lg mb-6 text-foreground">Time Tracked (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.05} />
              <XAxis dataKey="name" stroke="currentColor" style={{ fontSize: '0.75rem' }} />
              <YAxis stroke="currentColor" style={{ fontSize: '0.75rem' }} />
              <Tooltip
                formatter={(value) => `${value}m`}
                contentStyle={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)', borderRadius: '0.75rem' }}
                cursor={{ fill: 'rgba(124, 58, 237, 0.1)' }}
              />
              <Bar dataKey="minutes" fill="url(#colorGradient)" radius={[8, 8, 0, 0]} />
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Timer Usage */}
        {timerChartData.length > 0 ? (
          <div className="slide-up rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-6 hover:shadow-lg hover:shadow-slate-500/10 transition-shadow duration-300">
            <h3 className="font-bold text-lg mb-6 text-foreground">Time by Activity</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={timerChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, time }) => `${name}: ${time}m`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="time"
                >
                  {timerChartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value}m`} contentStyle={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)', borderRadius: '0.75rem' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="slide-up rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-6 flex items-center justify-center min-h-[300px]">
            <p className="text-muted-foreground">No data available yet</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  subtext: string;
  icon: string;
  color: 'violet' | 'pink' | 'cyan' | 'amber';
}

const colorConfig = {
  violet: { bg: 'bg-violet-100 dark:bg-violet-900/30', text: 'text-violet-700 dark:text-violet-400' },
  pink: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-700 dark:text-pink-400' },
  cyan: { bg: 'bg-cyan-100 dark:bg-cyan-900/30', text: 'text-cyan-700 dark:text-cyan-400' },
  amber: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400' },
};

function MetricCard({ label, value, subtext, icon, color }: MetricCardProps) {
  const config = colorConfig[color];
  return (
    <div className="slide-up group rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:shadow-lg hover:shadow-slate-500/10 dark:hover:shadow-slate-900/30 transition-all duration-300">
      <div className="flex items-start gap-4">
        <div className={`text-3xl p-3 rounded-lg ${config.bg}`}>
          {icon}
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
          <p className={`text-2xl sm:text-3xl font-bold mt-2 ${config.text}`}>{value}</p>
          <p className="text-xs text-muted-foreground mt-1">{subtext}</p>
        </div>
      </div>
    </div>
  );
}
