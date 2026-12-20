import { useState } from "react";
import { Banknote, CreditCard, Smartphone, X, CheckCircle2 } from "lucide-react";

function PaymentModalContent({
  grandTotal,
  subtotal,
  discountAmount,
  gst,
  gstRate,
  orderSummaryLabel,
  initialCustomerName,
  initialCustomerPhone,
  submitting,
  onClose,
  onConfirm
}) {
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [amountReceived, setAmountReceived] = useState(
    String(Math.ceil(grandTotal))
  );
  const [customerName, setCustomerName] = useState(initialCustomerName || "");
  const [customerPhone, setCustomerPhone] = useState(initialCustomerPhone || "");

  const numericReceived = Number(amountReceived) || 0;
  const changeAmount =
    paymentMethod === "Cash" ? Math.max(0, numericReceived - grandTotal) : 0;
  const isCashShort =
    paymentMethod === "Cash" && numericReceived + 0.001 < grandTotal;

  const quickCashOptions = Array.from(
    new Set([
      Math.ceil(grandTotal),
      Math.ceil(grandTotal / 50) * 50,
      Math.ceil(grandTotal / 100) * 100,
      500,
      1000,
      2000
    ])
  )
    .filter((amt) => amt >= grandTotal)
    .slice(0, 5);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isCashShort || submitting) return;
    onConfirm({
      payment_method: paymentMethod,
      amount_received: paymentMethod === "Cash" ? numericReceived : grandTotal,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim()
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card payment-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3>Settle Payment</h3>
            <p>{orderSummaryLabel}</p>
          </div>
          <button className="icon-button" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="payment-form">
          <div className="payment-amount-banner">
            <span>Payable Amount</span>
            <strong>₹{grandTotal.toFixed(2)}</strong>
            <small>
              Subtotal ₹{subtotal.toFixed(2)}
              {discountAmount > 0 ? ` • Discount -₹${discountAmount.toFixed(2)}` : ""}
              {gstRate > 0 ? ` • GST (${gstRate}%) ₹${gst.toFixed(2)}` : ""}
            </small>
          </div>

          <div className="form-group">
            <label>Payment Method</label>
            <div className="payment-method-grid">
              {[
                { id: "Cash", icon: Banknote, label: "Cash" },
                { id: "UPI", icon: Smartphone, label: "UPI / QR" },
                { id: "Card", icon: CreditCard, label: "Card" }
              ].map((method) => {
                const Icon = method.icon;
                return (
                  <button
                    type="button"
                    key={method.id}
                    className={`payment-method-btn ${
                      paymentMethod === method.id ? "active" : ""
                    }`}
                    onClick={() => setPaymentMethod(method.id)}
                  >
                    <Icon size={20} />
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {paymentMethod === "Cash" && (
            <div className="cash-calculator">
              <div className="form-group">
                <label>Cash Received (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  required
                />
              </div>

              <div className="quick-cash-row">
                {quickCashOptions.map((amt) => (
                  <button
                    type="button"
                    key={amt}
                    className="quick-cash-chip"
                    onClick={() => setAmountReceived(String(amt))}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div className={`change-banner ${isCashShort ? "short" : ""}`}>
                <span>{isCashShort ? "Remaining Due" : "Change to Return"}</span>
                <strong>
                  ₹
                  {(isCashShort
                    ? grandTotal - numericReceived
                    : changeAmount
                  ).toFixed(2)}
                </strong>
              </div>
            </div>
          )}

          <div className="guest-fields-grid">
            <div className="form-group">
              <label>Guest Name (Optional)</label>
              <input
                type="text"
                placeholder="Walk-in / Guest name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Mobile Number (Optional)</label>
              <input
                type="tel"
                placeholder="10-digit mobile"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isCashShort || submitting}
            >
              <CheckCircle2 size={18} />
              {submitting ? "Processing..." : "Complete Payment & Print"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PaymentModal(props) {
  if (!props.isOpen) return null;
  return <PaymentModalContent {...props} />;
}
