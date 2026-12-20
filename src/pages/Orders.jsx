import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Printer,
  RefreshCw,
  XCircle,
  Receipt,
  Calendar
} from "lucide-react";

import {
  getOrders,
  getSettings,
  cancelOrder,
  payOrder
} from "../services/orderService";
import ReceiptModal from "../components/ReceiptModal";
import PaymentModal from "../components/PaymentModal";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState({});
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [receiptState, setReceiptState] = useState({ order: null, mode: "bill" });
  const [settlingOrder, setSettlingOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const [ordersData, settingsData] = await Promise.all([
        getOrders({
          status: statusFilter,
          order_type: typeFilter,
          date: dateFilter || undefined,
          search: search.trim() || undefined
        }),
        getSettings()
      ]);
      setOrders(ordersData);
      setSettings(settingsData || {});
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, dateFilter, search]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [ordersData, settingsData] = await Promise.all([
          getOrders({
            status: statusFilter,
            order_type: typeFilter,
            date: dateFilter || undefined,
            search: search.trim() || undefined
          }),
          getSettings()
        ]);
        if (!active) return;
        setOrders(ordersData);
        setSettings(settingsData || {});
        setError("");
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load orders");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [statusFilter, typeFilter, dateFilter, search]);

  const handleCancel = async (id) => {
    try {
      await cancelOrder(id);
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel order");
    }
  };

  const handlePayOrder = async (paymentDetails) => {
    if (!settlingOrder) return;
    try {
      setSubmitting(true);
      const res = await payOrder(settlingOrder.id, paymentDetails);
      setSettlingOrder(null);
      setReceiptState({ order: res.order, mode: "bill" });
      await loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || "Payment failed");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return "";
    const normalized = dateStr.includes("T") ? dateStr : `${dateStr.replace(" ", "T")}Z`;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Orders & Invoices</h1>
          <p>View billing history, reprint GST receipts, or settle open bills</p>
        </div>

        <button className="refresh-button" onClick={loadOrders} title="Refresh">
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="filters-toolbar">
        <div className="pos-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search invoice #, guest, phone, table..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Open">Open (KOT)</option>
          <option value="Cancelled">Cancelled</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="All">All Order Types</option>
          <option value="Dine-in">Dine-in</option>
          <option value="Takeaway">Takeaway</option>
          <option value="Room Service">Room Service</option>
        </select>

        <div className="date-filter-box">
          <Calendar size={16} />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          {dateFilter && (
            <button
              className="clear-date-btn"
              onClick={() => setDateFilter("")}
              title="Clear date"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {error && <div className="pos-error">{error}</div>}

      {loading ? (
        <div className="pos-message">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="pos-message">No orders match the selected filters.</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date & Time</th>
                <th>Type / Location</th>
                <th>Items</th>
                <th>Payment</th>
                <th>Total</th>
                <th>Status</th>
                <th align="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>{order.invoice_number}</strong>
                    {order.customer_name && (
                      <div className="sub-cell">{order.customer_name}</div>
                    )}
                  </td>
                  <td>{formatTime(order.created_at)}</td>
                  <td>
                    <span>{order.order_type}</span>
                    {order.table_number && (
                      <div className="sub-cell">Table {order.table_number}</div>
                    )}
                    {order.room_number && (
                      <div className="sub-cell">Room {order.room_number}</div>
                    )}
                  </td>
                  <td>
                    <span className="items-summary-cell">
                      {(order.items || [])
                        .map((i) => `${i.quantity}× ${i.product_name}`)
                        .join(", ")}
                    </span>
                  </td>
                  <td>{order.payment_method}</td>
                  <td>
                    <strong>₹{Number(order.grand_total).toFixed(2)}</strong>
                  </td>
                  <td>
                    <span className={`badge-status ${order.status.toLowerCase()}`}>
                      {order.status}
                    </span>
                  </td>
                  <td align="right">
                    <div className="row-actions">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() =>
                          setReceiptState({
                            order,
                            mode: order.status === "Open" ? "kot" : "bill"
                          })
                        }
                        title="View / Print"
                      >
                        <Printer size={14} />
                        {order.status === "Open" ? "KOT" : "Bill"}
                      </button>

                      {order.status === "Open" && (
                        <button
                          className="btn-primary btn-sm"
                          onClick={() => setSettlingOrder(order)}
                        >
                          <Receipt size={14} />
                          Pay
                        </button>
                      )}

                      {order.status === "Open" && (
                        <button
                          className="btn-danger-ghost btn-sm"
                          onClick={() => handleCancel(order.id)}
                          title="Cancel order"
                        >
                          <XCircle size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaymentModal
        isOpen={Boolean(settlingOrder)}
        grandTotal={Number(settlingOrder?.grand_total || 0)}
        subtotal={Number(settlingOrder?.subtotal || 0)}
        discountAmount={Number(settlingOrder?.discount || 0)}
        gst={Number(settlingOrder?.gst || 0)}
        gstRate={Number(settlingOrder?.gst_rate ?? settings.gst_rate ?? 5)}
        orderSummaryLabel={
          settlingOrder
            ? `${settlingOrder.order_type} • ${settlingOrder.invoice_number}`
            : ""
        }
        initialCustomerName={settlingOrder?.customer_name || ""}
        initialCustomerPhone={settlingOrder?.customer_phone || ""}
        submitting={submitting}
        onClose={() => setSettlingOrder(null)}
        onConfirm={handlePayOrder}
      />

      <ReceiptModal
        order={receiptState.order}
        settings={settings}
        mode={receiptState.mode}
        onClose={() => setReceiptState({ order: null, mode: "bill" })}
      />
    </div>
  );
}
