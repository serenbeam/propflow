import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiClient, errorMessage } from '../lib/apiClient';
import { DataTable } from '../components/DataTable';
import { StateView } from '../components/StateView';
import { formatDate } from '../lib/format';

interface Lead {
  id: string;
  campaign_id: string;
  campaign_name: string | null;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  follow_up_status: string;
  follow_up_message: string | null;
  created_at: string;
}

interface CampaignOption {
  id: string;
  name: string;
  status: string;
}

export default function LeadsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const campaignId = searchParams.get('campaign_id') ?? '';
  const status = searchParams.get('status') ?? '';

  const [leads, setLeads] = useState<Lead[]>([]);
  const [options, setOptions] = useState<CampaignOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (campaignId) q.set('campaign_id', campaignId);
    if (status) q.set('status', status);
    const suffix = q.toString() ? `?${q.toString()}` : '';

    apiClient
      .get<{ data: Lead[]; meta: { campaign_options: CampaignOption[] } }>(
        `/api/leads${suffix}`,
      )
      .then((res) => {
        setLeads(res.data);
        setOptions(res.meta.campaign_options);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, campaignId, status]);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Leads</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setParam('search', e.target.value)}
          placeholder="Search name or phone"
          className="rounded border px-3 py-2"
        />
        <select
          value={campaignId}
          onChange={(e) => setParam('campaign_id', e.target.value)}
          className="rounded border px-3 py-2"
        >
          <option value="">All campaigns</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setParam('status', e.target.value)}
          className="rounded border px-3 py-2"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="processed">Processed</option>
          <option value="failed">Failed</option>
        </select>
      </div>
      <StateView loading={loading} error={error} empty={leads.length === 0}>
        <div className="mt-6 overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-sm">
          <DataTable
            columns={[
              { key: 'name', header: 'Name' },
              { key: 'campaign_name', header: 'Campaign' },
              { key: 'phone', header: 'Phone' },
              { key: 'follow_up_status', header: 'Status' },
              {
                key: 'created_at',
                header: 'Created',
                render: (r) => formatDate(r.created_at),
              },
            ]}
            rows={leads}
            onRowClick={(r) => navigate(`/leads/${r.id}`)}
          />
        </div>
      </StateView>
    </div>
  );
}
