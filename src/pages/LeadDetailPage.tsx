import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient, errorMessage } from '../lib/apiClient';
import { StateView } from '../components/StateView';
import { formatDate } from '../lib/format';

interface LeadDetail {
  id: string;
  campaign_id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  follow_up_status: string;
  follow_up_message: string | null;
  created_at: string;
  campaign: {
    id: string;
    name: string;
    property_name: string;
    slug: string;
  } | null;
}

export default function LeadDetailPage() {
  const { id } = useParams();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ data: LeadDetail }>(`/api/leads/${id}`)
      .then((res) => setLead(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div>
      <Link to="/leads" className="text-sm text-[var(--color-teal)]">
        ← Back to leads
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{lead?.name ?? 'Lead'}</h1>
      <StateView loading={loading} error={error}>
        {lead && (
          <div className="mt-6 max-w-2xl space-y-4 rounded-[var(--radius-panel)] bg-white p-6 shadow-sm">
            <Row
              label="Campaign"
              value={
                lead.campaign
                  ? `${lead.campaign.name} (${lead.campaign.property_name})`
                  : '—'
              }
            />
            <Row label="Phone" value={lead.phone} />
            <Row label="Email" value={lead.email ?? '—'} />
            <Row label="Message" value={lead.message ?? '—'} />
            <Row label="Status" value={lead.follow_up_status} />
            <Row label="Follow-up message" value={lead.follow_up_message ?? '—'} />
            <Row label="Created" value={formatDate(lead.created_at)} />
          </div>
        )}
      </StateView>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-1">{value}</div>
    </div>
  );
}
