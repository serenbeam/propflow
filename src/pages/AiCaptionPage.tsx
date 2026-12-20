import { useEffect, useState } from 'react';
import { apiClient, errorMessage } from '../lib/apiClient';
import { StateView } from '../components/StateView';

interface Campaign {
  id: string;
  name: string;
}

export default function AiCaptionPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [keyInfo, setKeyInfo] = useState('');
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ data: Campaign[] }>('/api/campaigns')
      .then((res) => setCampaigns(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  async function generate() {
    if (!selectedId) {
      return;
    }
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.post<{ data: { caption: string } }>(
        '/api/ai/generate-caption',
        { campaign_id: selectedId, key_information: keyInfo || undefined },
      );
      setCaption(res.data.caption);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!selectedId) {
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await apiClient.patch(`/api/campaigns/${selectedId}`, {
        generated_caption: caption,
      });
      setNotice('Caption saved');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">AI Caption</h1>
      <StateView loading={loading} error={error}>
        <div className="mt-6 max-w-2xl space-y-4 rounded-[var(--radius-panel)] bg-white p-6 shadow-sm">
          <label className="block">
            <span className="text-sm text-gray-600">Campaign</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2"
            >
              <option value="">Select campaign…</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-gray-600">Key information (optional)</span>
            <textarea
              value={keyInfo}
              onChange={(e) => setKeyInfo(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2"
              rows={3}
            />
          </label>
          <button
            onClick={() => void generate()}
            disabled={!selectedId || generating}
            className="rounded bg-[var(--color-teal)] px-4 py-2 text-white disabled:opacity-60"
          >
            {generating ? 'Generating…' : 'Generate'}
          </button>
          {caption && (
            <div>
              <label className="block">
                <span className="text-sm text-gray-600">Caption (editable)</span>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="mt-1 w-full rounded border px-3 py-2"
                  rows={12}
                />
              </label>
              <button
                onClick={() => void save()}
                disabled={saving}
                className="mt-3 rounded bg-gray-800 px-4 py-2 text-white disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save caption'}
              </button>
            </div>
          )}
          {notice && <p className="text-sm text-green-600">{notice}</p>}
        </div>
      </StateView>
    </div>
  );
}
