import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, errorMessage } from '../lib/apiClient';
import { SummaryCard } from '../components/SummaryCard';
import { StateView } from '../components/StateView';

interface RecentLead {
  id: string;
  name: string;
  campaign_name: string | null;
  follow_up_status: string;
}

interface DashboardData {
  total_leads: number;
  active_campaigns: number;
  processed_leads: number;
  pending_leads: number;
  recent_leads: RecentLead[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ data: DashboardData }>('/api/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <StateView loading={loading} error={error}>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <SummaryCard label="Total Leads" value={data?.total_leads ?? 0} to="/leads" />
          <SummaryCard label="Active Campaigns" value={data?.active_campaigns ?? 0} to="/campaigns" />
          <SummaryCard label="Processed" value={data?.processed_leads ?? 0} to="/leads?status=processed" />
          <SummaryCard label="Pending" value={data?.pending_leads ?? 0} to="/leads?status=pending" />
        </div>
        <div className="mt-8">
          <h2 className="text-lg font-medium">Recent leads</h2>
          <ul className="mt-3 divide-y rounded-[var(--radius-panel)] bg-white shadow-sm">
            {(data?.recent_leads ?? []).map((l) => (
              <li key={l.id}>
                <Link
                  to={`/leads/${l.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-gray-50"
                >
                  <span>{l.name}</span>
                  <span className="text-sm text-gray-500">
                    {l.campaign_name ?? '—'} · {l.follow_up_status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </StateView>
    </div>
  );
}
