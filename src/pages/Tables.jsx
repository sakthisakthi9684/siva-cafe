import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UtensilsCrossed,
  Plus,
  Trash2,
  Receipt,
  ChefHat,
  ArrowRight,
  RefreshCw,
  Users,
  XCircle
} from "lucide-react";

import {
  getTables,
  createTable,
  deleteTable,
  getSettings,
  payOrder,
  cancelOrder
} from "../services/orderService";
import PaymentModal from "../components/PaymentModal";
import ReceiptModal from "../components/ReceiptModal";

export default function Tables() {
  const navigate = useNavigate();
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newTableNumber, setNewTableNumber] = useState("");
  const [newCapacity, setNewCapacity] = useState("4");

  const [settlingOrder, setSettlingOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [receiptState, setReceiptState] = useState({ order: null, mode: "bill" });

  const loadData = useCallback(async () => {
    try {
      const [tblData, settingsData] = await Promise.all([
        getTables(),
        getSettings()
      ]);
      setTables(tblData);
      setSettings(settingsData || {});
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tables");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [tblData, settingsData] = await Promise.all([
          getTables(),
          getSettings()
        ]);
        if (!active) return;
        setTables(tblData);
        setSettings(settingsData || {});
        setError("");
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load tables");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleAddTable = async (e) => {
    e.preventDefault();
    if (!newTableNumber.trim()) return;
    try {
      await createTable({
        table_number: newTableNumber.trim(),
        label: `Table ${newTableNumber.trim()}`,
        capacity: Number(newCapacity) || 4
      });
      setNewTableNumber("");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add table");
    }
  };

  const handleDeleteTable = async (id) => {
    try {
      await deleteTable(id);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete table");
    }
  };

  const handleSettleOrder = async (paymentDetails) => {
    if (!settlingOrder) return;
    try {
      setSubmitting(true);
      const res = await payOrder(settlingOrder.id, paymentDetails);
      setSettlingOrder(null);
      setReceiptState({ order: res.order, mode: "bill" });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to settle payment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await cancelOrder(orderId);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel order");
    }
  };

  const occupiedCount = tables.filter((t) => t.status === "Occupied").length;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Dining Tables & Running KOTs</h1>
          <p>
            {occupiedCount} of {tables.length} tables currently occupied
          </p>
        </div>

        <div className="page-header-actions">
          <form className="inline-add-form" onSubmit={handleAddTable}>
            <input
              type="text"
              placeholder="Table #"
              value={newTableNumber}
              onChange={(e) => setNewTableNumber(e.target.value)}
              style={{ width: "95px" }}
            />
            <input
              type="number"
              min="1"
              placeholder="Seats"
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              style={{ width: "80px" }}
            />
            <button type="submit" className="btn-primary">
              <Plus size={16} />
              Add Table
            </button>
          </form>

          <button className="refresh-button" onClick={loadData} title="Refresh">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {error && <div className="pos-error">{error}</div>}

      {loading ? (
        <div className="pos-message">Loading tables...</div>
      ) : (
        <div className="tables-grid">
          {tables.map((table) => {
            const ord = table.active_order;
            const isOccupied = table.status === "Occupied" && ord;
            const itemCount = (ord?.items || []).reduce(
              (sum, i) => sum + Number(i.quantity),
              0
            );

            return (
              <div
                key={table.id}
                className={`table-card ${isOccupied ? "occupied" : "available"}`}
              >
                <div className="table-card-head">
                  <div className="table-title">
                    <UtensilsCrossed size={18} />
                    <h3>{table.label}</h3>
                  </div>
                  <span className={`status-pill ${isOccupied ? "occupied" : "available"}`}>
                    {isOccupied ? "Occupied" : "Available"}
                  </span>
                </div>

                <div className="table-meta">
                  <span>
                    <Users size={14} /> {table.capacity} Seats
                  </span>
                  {isOccupied && <span>{ord.invoice_number}</span>}
                </div>

                {isOccupied ? (
                  <div className="table-order-box">
                    <div className="table-order-stats">
                      <span>{itemCount} items</span>
                      <strong>₹{Number(ord.grand_total).toFixed(2)}</strong>
                    </div>

                    <div className="table-order-items-preview">
                      {(ord.items || []).slice(0, 3).map((item) => (
                        <div key={item.id}>
                          <span>
                            {item.quantity}× {item.product_name}
                          </span>
                          <span>₹{Number(item.total).toFixed(2)}</span>
                        </div>
                      ))}
                      {(ord.items || []).length > 3 && (
                        <small>+{ord.items.length - 3} more items</small>
                      )}
                    </div>

                    <div className="table-card-actions">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() =>
                          navigate("/", {
                            state: { openOrder: ord }
                          })
                        }
                      >
                        <ArrowRight size={14} />
                        Add Items
                      </button>
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() =>
                          setReceiptState({ order: ord, mode: "kot" })
                        }
                        title="Print KOT"
                      >
                        <ChefHat size={14} />
                        KOT
                      </button>
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => setSettlingOrder(ord)}
                      >
                        <Receipt size={14} />
                        Pay
                      </button>
                      <button
                        className="btn-danger-ghost btn-sm"
                        onClick={() => handleCancelOrder(ord.id)}
                        title="Cancel running order"
                      >
                        <XCircle size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="table-empty-actions">
                    <button
                      className="btn-primary"
                      onClick={() =>
                        navigate("/", {
                          state: { tableNumber: table.table_number }
                        })
                      }
                    >
                      <Plus size={16} />
                      Start Order
                    </button>
                    <button
                      className="btn-danger-ghost"
                      onClick={() => handleDeleteTable(table.id)}
                      title="Remove table"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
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
            ? `Table ${settlingOrder.table_number} • ${settlingOrder.invoice_number}`
            : ""
        }
        initialCustomerName={settlingOrder?.customer_name || ""}
        initialCustomerPhone={settlingOrder?.customer_phone || ""}
        submitting={submitting}
        onClose={() => setSettlingOrder(null)}
        onConfirm={handleSettleOrder}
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
