import { Printer, X, CheckCircle2, ChefHat } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

const formatDateTime = (dateStr) => {
  if (!dateStr) return new Date().toLocaleString("en-IN");
  const normalized = dateStr.includes("T") ? dateStr : `${dateStr.replace(" ", "T")}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
};

export default function ReceiptModal({
  order,
  settings = {},
  mode = "bill",
  onClose
}) {
  if (!order) return null;

  const isKot = mode === "kot";
  const items = order.items || [];
  const totalItems = items.length;
  const totalQuantity = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );
  const gstRate = Number(order.gst_rate ?? settings.gst_rate ?? 5);
  const halfGstRate = gstRate / 2;
  const halfGst = Number(order.gst || 0) / 2;
  const feedbackUrl =
    settings.feedback_url ||
    `https://g.page/r/hotel-feedback?bill=${encodeURIComponent(
      order.invoice_number || ""
    )}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card receipt-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header no-print">
          <div className="modal-title-group">
            {isKot ? (
              <ChefHat size={20} className="text-amber" />
            ) : (
              <CheckCircle2 size={20} className="text-emerald" />
            )}
            <div>
              <h3>{isKot ? "Kitchen Order Ticket (KOT)" : "Tax Invoice / Receipt"}</h3>
              <p>{order.invoice_number}</p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        <div className="receipt-scroll-area">
          <div className="thermal-receipt printable-area">
            <div className="receipt-center">
              <h2>{settings.hotel_name || "Grand Spice Hotel & Restaurant"}</h2>
              {!isKot && settings.hotel_tagline && (
                <p className="receipt-sub">{settings.hotel_tagline}</p>
              )}
              {!isKot && settings.address && (
                <p className="receipt-sub">{settings.address}</p>
              )}
              {!isKot && settings.phone && (
                <p className="receipt-sub">Tel: {settings.phone}</p>
              )}
              {!isKot && settings.gstin && (
                <p className="receipt-sub">GSTIN: {settings.gstin}</p>
              )}
            </div>

            <div className="receipt-divider" />

            <div className="receipt-badge-row">
              <strong>{isKot ? "KITCHEN ORDER TICKET" : "TAX INVOICE"}</strong>
              <span>{order.order_type}</span>
            </div>

            <div className="receipt-meta">
              <div>
                <span>Bill No:</span>
                <strong>{order.invoice_number}</strong>
              </div>
              <div>
                <span>Date:</span>
                <span>{formatDateTime(order.created_at)}</span>
              </div>
              {order.order_type === "Dine-in" && order.table_number && (
                <div>
                  <span>Table:</span>
                  <strong>Table {order.table_number}</strong>
                </div>
              )}
              {order.order_type === "Room Service" && order.room_number && (
                <div>
                  <span>Room:</span>
                  <strong>Room {order.room_number}</strong>
                </div>
              )}
              {order.customer_name && (
                <div>
                  <span>Guest:</span>
                  <span>{order.customer_name}</span>
                </div>
              )}
              {order.customer_phone && (
                <div>
                  <span>Phone:</span>
                  <span>{order.customer_phone}</span>
                </div>
              )}
            </div>

            <div className="receipt-divider" />

            <table className="receipt-table">
              <thead>
                <tr>
                  <th align="left">Item</th>
                  <th align="center">Qty</th>
                  {!isKot && <th align="right">Rate</th>}
                  {!isKot && <th align="right">Amt</th>}
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td>{item.product_name || item.name}</td>
                    <td align="center">{item.quantity}</td>
                    {!isKot && (
                      <td align="right">{Number(item.price).toFixed(2)}</td>
                    )}
                    {!isKot && (
                      <td align="right">
                        {Number(
                          item.total ?? item.price * item.quantity
                        ).toFixed(2)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {order.notes && (
              <>
                <div className="receipt-divider" />
                <p className="receipt-notes">
                  <strong>Note:</strong> {order.notes}
                </p>
              </>
            )}

            {!isKot && (
              <>
                <div className="receipt-divider" />
                <div className="receipt-totals">
                  <div>
                    <span>Total Items / Qty</span>
                    <span>
                      {totalItems} item{totalItems === 1 ? "" : "s"} / {totalQuantity} qty
                    </span>
                  </div>
                  <div>
                    <span>Subtotal</span>
                    <span>₹{Number(order.subtotal || 0).toFixed(2)}</span>
                  </div>
                  {Number(order.discount || 0) > 0 && (
                    <div>
                      <span>Discount</span>
                      <span>-₹{Number(order.discount).toFixed(2)}</span>
                    </div>
                  )}
                  {gstRate > 0 && (
                    <>
                      <div>
                        <span>CGST ({halfGstRate}%)</span>
                        <span>₹{halfGst.toFixed(2)}</span>
                      </div>
                      <div>
                        <span>SGST ({halfGstRate}%)</span>
                        <span>₹{halfGst.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  <div className="receipt-grand">
                    <strong>GRAND TOTAL</strong>
                    <strong>₹{Number(order.grand_total || 0).toFixed(2)}</strong>
                  </div>
                </div>

                <div className="receipt-divider" />

                <div className="receipt-meta">
                  <div>
                    <span>Payment Mode:</span>
                    <strong>{order.payment_method || "Cash"}</strong>
                  </div>
                  {order.payment_method === "Cash" &&
                    Number(order.amount_received || 0) > 0 && (
                      <>
                        <div>
                          <span>Cash Tendered:</span>
                          <span>₹{Number(order.amount_received).toFixed(2)}</span>
                        </div>
                        <div>
                          <span>Change Returned:</span>
                          <span>₹{Number(order.change_amount || 0).toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  <div>
                    <span>Status:</span>
                    <strong>{order.status}</strong>
                  </div>
                </div>

                <div className="receipt-divider" />
                <div className="receipt-qr-section">
                  <p className="receipt-qr-label">Scan to Share Feedback</p>
                  <div className="receipt-qr-box">
                    <QRCodeSVG value={feedbackUrl} size={88} level="M" />
                  </div>
                </div>

                <div className="receipt-divider" />
                <p className="receipt-footer">
                  {settings.receipt_footer ||
                    "Thank you for dining with us! Visit again."}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="modal-actions no-print">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn-primary" onClick={handlePrint}>
            <Printer size={17} />
            {isKot ? "Print KOT" : "Print Bill"}
          </button>
        </div>
      </div>
    </div>
  );
}
