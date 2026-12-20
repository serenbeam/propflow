import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { apiClient, errorMessage } from '../lib/apiClient';
import { PrivacyNotice } from '../components/PrivacyNotice';
import { formatPrice } from '../lib/format';
import { PHONE_PLACEHOLDER, isValidPhone } from '../lib/phone';

interface PublicCampaign {
  slug: string;
  name: string;
  property_name: string;
  property_description: string;
  price: number | string;
  currency: string;
  location: string;
  image_url: string;
}

export default function PublicCampaignPage() {
  const { slug } = useParams();
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ data: PublicCampaign }>(`/api/public/campaigns/${slug}`)
      .then((res) => setCampaign(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [slug]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!isValidPhone(form.phone)) {
      setSubmitError('Phone must be 8-15 digits starting with 62');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post(`/api/public/campaigns/${slug}/leads`, {
        name: form.name,
        phone: form.phone,
        email: form.email || undefined,
        message: form.message || undefined,
      });
      setSuccess(true);
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-gray-500">Loading…</div>;
  }
  if (!campaign) {
    return <div className="flex min-h-screen items-center justify-center text-gray-500">{error ?? 'Campaign not found'}</div>;
  }

  return (
    <div className="relative min-h-screen">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${campaign.image_url})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/70" />
      <div className="relative flex min-h-screen items-center justify-center p-6">
        <div className="grid w-full max-w-4xl gap-6 rounded-[var(--radius-panel)] bg-white/85 p-8 backdrop-blur md:grid-cols-2">
          <div>
            <h1 className="text-3xl font-semibold">{campaign.name}</h1>
            <p className="mt-2 text-gray-600">{campaign.property_name}</p>
            <p className="mt-4">{campaign.property_description}</p>
            <p className="mt-4 text-xl font-semibold">
              {formatPrice(campaign.price, campaign.currency)}
            </p>
            <p className="mt-1 text-sm text-gray-600">{campaign.location}</p>
          </div>
          <div>
            {success ? (
              <p className="text-green-600">Thank you. Your details have been submitted.</p>
            ) : (
              <form onSubmit={onSubmit} className="space-y-3">
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full Name"
                  required
                  className="w-full rounded border px-3 py-2"
                />
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={PHONE_PLACEHOLDER}
                  required
                  className="w-full rounded border px-3 py-2"
                />
                <input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email (optional)"
                  className="w-full rounded border px-3 py-2"
                />
                <textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Message (optional)"
                  className="w-full rounded border px-3 py-2"
                  rows={3}
                />
                {submitError && <p className="text-sm text-red-600">{submitError}</p>}
                <PrivacyNotice businessName={campaign.name} />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded bg-[var(--color-teal)] py-2 text-white disabled:opacity-60"
                >
                  {submitting ? 'Submitting…' : 'Submit'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
