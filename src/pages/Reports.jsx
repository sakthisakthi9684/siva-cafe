import { useCallback, useEffect, useState } from "react";
import {
  IndianRupee,
  Receipt,
  TrendingUp,
  UtensilsCrossed,
  RefreshCw
} from "lucide-react";

import { getOrderSummary } from "../services/orderService";

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    try {
      const data = await getOrderSummary();
      setSummary(data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load sales report");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getOrderSummary();
        if (!active) return;
        setSummary(data);
        setError("");
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load sales report");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const maxDailyRevenue = Math.max(
    1,
    ...((summary?.daily_sales || []).map((d) => Number(d.revenue) || 0))
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Sales & Billing Reports</h1>
          <p>Live daily revenue, GST summary, payment splits, and top dishes</p>
        </div>

        <button className="refresh-button" onClick={loadSummary} title="Refresh">
          <RefreshCw size={18} />
        </button>
      </div>

      {error && <div className="pos-error">{error}</div>}

      {loading || !summary ? (
        <div className="pos-message">Loading analytics...</div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-icon blue">
                <IndianRupee size={22} />
              </div>
              <div>
                <span>Today&apos;s Sales</span>
                <strong>₹{summary.today.revenue.toFixed(2)}</strong>
                <small>GST collected: ₹{summary.today.gst.toFixed(2)}</small>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon emerald">
                <Receipt size={22} />
              </div>
              <div>
                <span>Today&apos;s Bills</span>
                <strong>{summary.today.orders}</strong>
                <small>Avg bill: ₹{summary.today.avg_bill.toFixed(2)}</small>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon amber">
                <UtensilsCrossed size={22} />
              </div>
              <div>
                <span>Active Tables / KOTs</span>
                <strong>
                  {summary.live.occupied_tables} / {summary.live.total_tables}
                </strong>
                <small>{summary.live.open_orders} open running order(s)</small>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon violet">
                <TrendingUp size={22} />
              </div>
              <div>
                <span>All-Time Revenue</span>
                <strong>₹{summary.all_time.revenue.toFixed(2)}</strong>
                <small>{summary.all_time.orders} total settled bills</small>
              </div>
            </div>
          </div>

          <div className="reports-grid">
            {/* Payment Breakdown */}
            <div className="card-panel">
              <h3>Today&apos;s Payment Modes</h3>
              {summary.payment_breakdown.length === 0 ? (
                <p className="muted-empty">No settled bills today yet.</p>
              ) : (
                <div className="breakdown-list">
                  {summary.payment_breakdown.map((row) => (
                    <div key={row.payment_method} className="breakdown-row">
                      <div>
                        <strong>{row.payment_method}</strong>
                        <small>{row.count} bills</small>
                      </div>
                      <strong>₹{Number(row.total).toFixed(2)}</strong>
                    </div>
                  ))}
                </div>
              )}

              <h3 style={{ marginTop: "24px" }}>Today&apos;s Order Channels</h3>
              {summary.order_type_breakdown.length === 0 ? (
                <p className="muted-empty">No settled bills today yet.</p>
              ) : (
                <div className="breakdown-list">
                  {summary.order_type_breakdown.map((row) => (
                    <div key={row.order_type} className="breakdown-row">
                      <div>
                        <strong>{row.order_type}</strong>
                        <small>{row.count} orders</small>
                      </div>
                      <strong>₹{Number(row.total).toFixed(2)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Selling Dishes */}
            <div className="card-panel">
              <h3>Top Selling Dishes</h3>
              {summary.top_items.length === 0 ? (
                <p className="muted-empty">Complete orders to see top dishes.</p>
              ) : (
                <div className="breakdown-list">
                  {summary.top_items.map((item, idx) => (
                    <div key={item.product_name} className="breakdown-row">
                      <div>
                        <strong>
                          #{idx + 1} {item.product_name}
                        </strong>
                        <small>{item.total_qty} plates/units sold</small>
                      </div>
                      <strong>₹{Number(item.total_sales).toFixed(2)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 7-Day Revenue Bars */}
          <div className="card-panel" style={{ marginTop: "20px" }}>
            <h3>Last 7 Days Revenue</h3>
            {summary.daily_sales.length === 0 ? (
              <p className="muted-empty">No sales recorded in the last 7 days.</p>
            ) : (
              <div className="daily-bars-list">
                {summary.daily_sales.map((d) => {
                  const pct = Math.max(
                    4,
                    Math.round((Number(d.revenue) / maxDailyRevenue) * 100)
                  );
                  return (
                    <div key={d.day} className="daily-bar-row">
                      <span className="daily-bar-date">{d.day}</span>
                      <div className="daily-bar-track">
                        <div
                          className="daily-bar-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="daily-bar-val">
                        ₹{Number(d.revenue).toFixed(2)} ({d.orders_count})
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
