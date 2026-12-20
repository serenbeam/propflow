import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { apiClient, errorMessage } from '../lib/apiClient';
import { DataTable } from '../components/DataTable';
import { StateView } from '../components/StateView';
import { IconButton } from '../components/IconButton';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatPrice } from '../lib/format';

interface Campaign {
  id: string;
  name: string;
  slug: string;
  property_name: string;
  property_description: string;
  price: number | string;
  currency: string;
  location: string;
  image_url: string;
  status: 'active' | 'inactive';
  created_at: string;
}

const emptyForm = {
  name: '',
  property_name: '',
  property_description: '',
  price: '',
  currency: 'IDR',
  location: '',
  image_url: '',
};

export default function CampaignsPage() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const isCreate = pathname.replace(/\/+$/, '') === '/campaigns/new';
  const showForm = isCreate || isEdit;

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Campaign | null>(null);

  function load() {
    setLoading(true);
    apiClient
      .get<{ data: Campaign[] }>('/api/campaigns')
      .then((res) => setCampaigns(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (!isCreate) load();
  }, [isCreate]);

  useEffect(() => {
    if (isEdit && id) {
      apiClient
        .get<{ data: { campaign: Campaign } }>(`/api/campaigns/${id}`)
        .then((res) => {
          const c = res.data.campaign;
          setForm({
            name: c.name,
            property_name: c.property_name,
            property_description: c.property_description,
            price: String(c.price),
            currency: c.currency,
            location: c.location,
            image_url: c.image_url,
          });
        })
        .catch((err) => setError(errorMessage(err)));
    } else {
      setForm(emptyForm);
    }
  }, [id, isEdit, isCreate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = { ...form, price: Number(form.price) };
    try {
      if (isEdit && id) {
        await apiClient.patch(`/api/campaigns/${id}`, payload);
      } else {
        await apiClient.post('/api/campaigns', payload);
      }
      navigate('/campaigns');
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(c: Campaign) {
    try {
      await apiClient.patch(`/api/campaigns/${c.id}`, { status: 'inactive' });
      setConfirmTarget(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          {isEdit ? 'Edit Campaign' : isCreate ? 'New Campaign' : 'Campaigns'}
        </h1>
        {!showForm && (
          <Link to="/campaigns/new" className="rounded bg-[var(--color-teal)] px-4 py-2 text-white">
            New Campaign
          </Link>
        )}
      </div>

      {showForm ? (
        <form onSubmit={onSubmit} className="mt-6 max-w-xl space-y-4 rounded-[var(--radius-panel)] bg-white p-6 shadow-sm">
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <Field label="Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          <Field label="Property Name" value={form.property_name} onChange={(v) => setForm({ ...form, property_name: v })} />
          <Field label="Description" value={form.property_description} onChange={(v) => setForm({ ...form, property_description: v })} textarea />
          <Field label="Price" value={form.price} onChange={(v) => setForm({ ...form, price: v })} />
          <Field label="Currency" value={form.currency} onChange={(v) => setForm({ ...form, currency: v })} />
          <Field label="Location" value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
          <Field label="Image URL (https)" value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} />
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="rounded bg-[var(--color-teal)] px-4 py-2 text-white disabled:opacity-60">
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => navigate('/campaigns')} className="rounded bg-gray-100 px-4 py-2">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <StateView loading={loading} error={error} empty={campaigns.length === 0}>
          <div className="mt-6 overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-sm">
            <DataTable
              columns={[
                { key: 'name', header: 'Name' },
                { key: 'property_name', header: 'Property Name' },
                { key: 'location', header: 'Location' },
                {
                  key: 'price',
                  header: 'Price',
                  render: (r) => formatPrice(r.price, r.currency),
                },
                { key: 'status', header: 'Status' },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (r) => (
                    <div className="flex gap-2">
                      <IconButton label="Edit" onClick={() => navigate(`/campaigns/${r.id}/edit`)} />
                      <IconButton label="Deactivate" variant="danger" onClick={() => setConfirmTarget(r)} />
                    </div>
                  ),
                },
              ]}
              rows={campaigns}
            />
          </div>
        </StateView>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Deactivate campaign?"
        message={confirmTarget ? `This will deactivate "${confirmTarget.name}".` : ''}
        confirmLabel="Deactivate"
        onConfirm={() => confirmTarget && void deactivate(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm text-gray-600">{label}</span>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 w-full rounded border px-3 py-2"
          rows={3}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1 w-full rounded border px-3 py-2"
        />
      )}
    </label>
  );
}
