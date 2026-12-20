import { useEffect, useState } from "react";
import { Save, CheckCircle2 } from "lucide-react";

import { getSettings, updateSettings } from "../services/orderService";

export default function Settings() {
  const [form, setForm] = useState({
    hotel_name: "",
    hotel_tagline: "",
    address: "",
    phone: "",
    gstin: "",
    gst_rate: "5",
    receipt_footer: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await getSettings();
        setForm((prev) => ({ ...prev, ...data }));
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load settings");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      await updateSettings(form);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      {savedToast && (
        <div className="toast-banner success">
          <CheckCircle2 size={18} />
          <span>Hotel & billing settings saved</span>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1>Hotel & Tax Settings</h1>
          <p>Configure receipt header, GSTIN, default GST percentage, and footer</p>
        </div>
      </div>

      {error && <div className="pos-error">{error}</div>}

      {loading ? (
        <div className="pos-message">Loading settings...</div>
      ) : (
        <form className="card-panel settings-card" onSubmit={handleSubmit}>
          <div className="guest-fields-grid">
            <div className="form-group">
              <label>Hotel / Restaurant Name</label>
              <input
                type="text"
                required
                value={form.hotel_name}
                onChange={(e) =>
                  setForm({ ...form, hotel_name: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Tagline / Subtitle</label>
              <input
                type="text"
                value={form.hotel_tagline}
                onChange={(e) =>
                  setForm({ ...form, hotel_tagline: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label>Address (Printed on Bills)</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="guest-fields-grid">
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>GSTIN</label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Default GST Rate (%)</label>
              <input
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={form.gst_rate}
                onChange={(e) => setForm({ ...form, gst_rate: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Receipt Footer Message</label>
            <input
              type="text"
              value={form.receipt_footer}
              onChange={(e) =>
                setForm({ ...form, receipt_footer: e.target.value })
              }
            />
          </div>

          <div className="settings-actions">
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={17} />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
