import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Minus,
  ShoppingCart,
  Receipt,
  Trash2,
  RefreshCw,
  Utensils,
  ShoppingBag,
  BedDouble,
  AlertCircle,
  ChefHat,
  CheckCircle2
} from "lucide-react";

import { getProducts, getCategories } from "../services/productService";
import {
  getTables,
  getSettings,
  createOrder,
  updateOrder,
  payOrder
} from "../services/orderService";
import FoodTypeBadge from "../components/FoodTypeBadge";
import PaymentModal from "../components/PaymentModal";
import ReceiptModal from "../components/ReceiptModal";

export default function POS() {
  const location = useLocation();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([{ id: 0, name: "All Items" }]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState({ gst_rate: "5" });

  const [categoryId, setCategoryId] = useState(0);
  const [foodTypeFilter, setFoodTypeFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [cart, setCart] = useState([]);
  const [discountType, setDiscountType] = useState("flat");
  const [discountValue, setDiscountValue] = useState("");
  const [orderType, setOrderType] = useState("Dine-in");
  const [tableNumber, setTableNumber] = useState("1");
  const [roomNumber, setRoomNumber] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [activeOrder, setActiveOrder] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [receiptState, setReceiptState] = useState({ order: null, mode: "bill" });

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const applyOrderToCart = useCallback((ord) => {
    setActiveOrder(ord);
    setOrderType(ord.order_type || "Dine-in");
    if (ord.table_number) setTableNumber(String(ord.table_number));
    if (ord.room_number) setRoomNumber(String(ord.room_number));
    setDiscountType(ord.discount_type || "flat");
    setDiscountValue(ord.discount ? String(ord.discount) : "");
    setOrderNotes(ord.notes || "");
    setCart(
      (ord.items || []).map((item) => ({
        id: item.product_id || `custom-${item.id}`,
        product_id: item.product_id,
        name: item.product_name,
        price: Number(item.price),
        food_type: item.food_type || "Veg",
        quantity: Number(item.quantity)
      }))
    );
  }, []);

  const loadTableOrderIntoCart = useCallback(
    (tblNum, tableList = tables) => {
      const targetTable = tableList.find(
        (t) => String(t.table_number) === String(tblNum)
      );
      if (targetTable?.active_order) {
        applyOrderToCart(targetTable.active_order);
      } else {
        setActiveOrder(null);
        setCart([]);
        setDiscountValue("");
        setOrderNotes("");
      }
    },
    [tables, applyOrderToCart]
  );

  const loadPOSData = useCallback(async () => {
    try {
      const [productData, categoryData, tableData, settingsData] =
        await Promise.all([
          getProducts(),
          getCategories(),
          getTables(),
          getSettings()
        ]);

      setProducts(productData);
      setCategories([{ id: 0, name: "All Items" }, ...categoryData]);
      setTables(tableData);
      setSettings(settingsData || { gst_rate: "5" });
      setError("");
      return tableData;
    } catch (err) {
      console.error("POS loading error:", err);
      setError(
        "Unable to load POS data. Please ensure the backend server is running on port 5000."
      );
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const navState = location.state;

    (async () => {
      const tableData = await loadPOSData();
      if (cancelled || !navState) return;

      if (navState.tableNumber) {
        setOrderType("Dine-in");
        setTableNumber(String(navState.tableNumber));
        const targetTable = tableData.find(
          (t) => String(t.table_number) === String(navState.tableNumber)
        );
        if (targetTable?.active_order) {
          applyOrderToCart(targetTable.active_order);
        }
        navigate(location.pathname, { replace: true, state: null });
      } else if (navState.openOrder) {
        applyOrderToCart(navState.openOrder);
        navigate(location.pathname, { replace: true, state: null });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadPOSData, applyOrderToCart, location.state, location.pathname, navigate]);

  const handleOrderTypeChange = (type) => {
    setOrderType(type);
    if (type !== "Dine-in" && activeOrder?.order_type === "Dine-in") {
      setActiveOrder(null);
      setCart([]);
      setDiscountValue("");
      setOrderNotes("");
    }
    if (type === "Dine-in") {
      loadTableOrderIntoCart(tableNumber);
    }
  };

  const handleTableSelect = (nextTable) => {
    setTableNumber(nextTable);
    loadTableOrderIntoCart(nextTable);
  };

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    for (const item of cart) {
      map.set(item.id, item.quantity);
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const categoryMatch =
        String(categoryId) === "0" ||
        String(product.category_id) === String(categoryId);
      const foodMatch =
        foodTypeFilter === "All" ||
        (product.food_type || "Veg") === foodTypeFilter;
      const searchMatch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        (product.category_name || "").toLowerCase().includes(query);
      return categoryMatch && foodMatch && searchMatch;
    });
  }, [products, categoryId, foodTypeFilter, search]);

  const addToCart = (product) => {
    setCart((oldCart) => {
      const existing = oldCart.find((item) => item.id === product.id);
      if (existing) {
        return oldCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...oldCart,
        {
          id: product.id,
          product_id: product.id,
          name: product.name,
          price: Number(product.price),
          image: product.image,
          food_type: product.food_type || "Veg",
          quantity: 1
        }
      ];
    });
  };

  const updateQuantity = (id, change) => {
    setCart((oldCart) =>
      oldCart
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + change } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (id) => {
    setCart((oldCart) => oldCart.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountValue("");
    setOrderNotes("");
    setActiveOrder(null);
  };

  // Calculations
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const rawDiscount = Math.max(0, Number(discountValue) || 0);
  const validDiscount =
    discountType === "percent"
      ? subtotal * (Math.min(100, rawDiscount) / 100)
      : Math.min(subtotal, rawDiscount);

  const taxableAmount = Math.max(0, subtotal - validDiscount);
  const gstRate = Number(settings.gst_rate ?? 5);
  const gst = taxableAmount * (gstRate / 100);
  const grandTotal = taxableAmount + gst;
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const selectedCategory =
    categories.find((c) => String(c.id) === String(categoryId))?.name ||
    "All Items";

  const orderSummaryLabel =
    orderType === "Dine-in"
      ? `Dine-in • Table ${tableNumber}`
      : orderType === "Room Service"
      ? `Room Service • Room ${roomNumber || "N/A"}`
      : "Takeaway Order";

  const buildOrderPayload = (extra = {}) => ({
    order_type: orderType,
    table_number: orderType === "Dine-in" ? tableNumber : null,
    room_number: orderType === "Room Service" ? roomNumber : null,
    discount_type: discountType,
    discount_value: rawDiscount,
    gst_rate: gstRate,
    notes: orderNotes,
    items: cart.map((item) => ({
      product_id: item.product_id || item.id,
      product_name: item.name,
      food_type: item.food_type || "Veg",
      price: item.price,
      quantity: item.quantity
    })),
    ...extra
  });

  const handleSaveKOT = async () => {
    if (cart.length === 0 || submitting) return;
    if (orderType === "Room Service" && !roomNumber.trim()) {
      showToast("Please enter a Room Number for Room Service", "error");
      return;
    }

    try {
      setSubmitting(true);
      let res;
      if (activeOrder) {
        res = await updateOrder(activeOrder.id, buildOrderPayload());
      } else {
        res = await createOrder(buildOrderPayload({ status: "Open" }));
      }
      setActiveOrder(res.order);
      showToast(res.message || "KOT saved");
      setReceiptState({ order: res.order, mode: "kot" });
      await loadPOSData();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to save KOT",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenPayment = () => {
    if (cart.length === 0) return;
    if (orderType === "Room Service" && !roomNumber.trim()) {
      showToast("Please enter a Room Number for Room Service", "error");
      return;
    }
    setPaymentOpen(true);
  };

  const handleConfirmPayment = async (paymentDetails) => {
    try {
      setSubmitting(true);
      let res;
      if (activeOrder) {
        res = await payOrder(
          activeOrder.id,
          buildOrderPayload(paymentDetails)
        );
      } else {
        res = await createOrder(
          buildOrderPayload({ ...paymentDetails, status: "Paid" })
        );
      }
      setPaymentOpen(false);
      clearCart();
      setRoomNumber("");
      showToast(res.message || "Bill settled & printed");
      setReceiptState({ order: res.order, mode: "bill" });
      await loadPOSData();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Payment failed",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pos-container">
      {toast && (
        <div className={`toast-banner ${toast.type}`}>
          {toast.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* LEFT SIDE - MENU */}
      <div className="pos-left">
        <header className="pos-header">
          <div>
            <h2>{settings.hotel_name || "Hotel Billing POS"}</h2>
            <p>Select dishes, assign table or room, and generate GST bills</p>
          </div>

          <div className="pos-header-actions">
            <div className="pos-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search dishes or categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button
              className="refresh-button"
              onClick={loadPOSData}
              title="Refresh menu & tables"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </header>

        {/* FILTER BAR */}
        <section className="category-section">
          <div className="filter-top-row">
            <div className="category-list">
              {categories.map((item) => (
                <button
                  key={item.id}
                  className={
                    String(categoryId) === String(item.id) ? "active" : ""
                  }
                  onClick={() => setCategoryId(item.id)}
                >
                  {item.name}
                  {item.id !== 0 && item.active_count !== undefined && (
                    <span className="pill-count">{item.active_count}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="diet-filter-group">
              {["All", "Veg", "Non-Veg", "Egg"].map((diet) => (
                <button
                  key={diet}
                  className={`diet-pill ${
                    foodTypeFilter === diet ? "active" : ""
                  }`}
                  onClick={() => setFoodTypeFilter(diet)}
                >
                  {diet}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="products-heading">
          <div>
            <h3>{selectedCategory}</h3>
            <p>{filteredProducts.length} items available</p>
          </div>
        </div>

        {loading && <div className="pos-message">Loading menu items...</div>}

        {!loading && error && (
          <div className="pos-error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && (
          <div className="product-grid">
            {filteredProducts.length === 0 ? (
              <div className="pos-message">No matching dishes found.</div>
            ) : (
              filteredProducts.map((product) => {
                const qtyInCart = cartQtyMap.get(product.id) || 0;
                return (
                  <div
                    className={`product-card ${qtyInCart > 0 ? "in-cart" : ""}`}
                    key={product.id}
                    onClick={() => addToCart(product)}
                  >
                    <div className="product-card-top">
                      <FoodTypeBadge type={product.food_type || "Veg"} />
                      <span className="product-cat-tag">
                        {product.category_name || "General"}
                      </span>
                      {qtyInCart > 0 && (
                        <span className="cart-qty-badge">{qtyInCart}</span>
                      )}
                    </div>

                    {product.image && (
                      <div className="product-image">
                        <img src={product.image} alt={product.name} />
                      </div>
                    )}

                    <div className="product-info">
                      <h4>{product.name}</h4>
                      <strong>₹{Number(product.price).toFixed(2)}</strong>
                    </div>

                    <button
                      type="button"
                      className="add-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                    >
                      <Plus size={16} />
                      {qtyInCart > 0 ? `Add More (${qtyInCart})` : "Add Item"}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* RIGHT SIDE - BILLING PANEL */}
      <aside className="cart-panel">
        <div className="cart-header">
          <div>
            <h2>
              <ShoppingCart size={20} />
              Current Bill
            </h2>
            <p>
              {totalItems} item{totalItems === 1 ? "" : "s"}
              {activeOrder ? ` • ${activeOrder.invoice_number}` : ""}
            </p>
          </div>

          <button
            className="clear-button"
            onClick={clearCart}
            disabled={cart.length === 0 && !activeOrder}
          >
            <Trash2 size={15} />
            Clear
          </button>
        </div>

        {activeOrder && (
          <div className="running-order-banner">
            <ChefHat size={16} />
            <span>
              Running KOT ({activeOrder.invoice_number})
            </span>
          </div>
        )}

        {/* ORDER TYPE */}
        <div className="order-type">
          {[
            { id: "Dine-in", icon: Utensils, label: "Dine-in" },
            { id: "Takeaway", icon: ShoppingBag, label: "Takeaway" },
            { id: "Room Service", icon: BedDouble, label: "Room" }
          ].map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.id}
                className={orderType === type.id ? "active" : ""}
                onClick={() => handleOrderTypeChange(type.id)}
              >
                <Icon size={15} />
                {type.label}
              </button>
            );
          })}
        </div>

        {/* TABLE OR ROOM SELECTION */}
        {orderType === "Dine-in" && (
          <div className="table-selection">
            <label>Table</label>
            <select
              value={tableNumber}
              onChange={(e) => handleTableSelect(e.target.value)}
            >
              {(tables.length
                ? tables
                : Array.from({ length: 12 }, (_, i) => ({
                    table_number: String(i + 1),
                    label: `Table ${i + 1}`,
                    status: "Available"
                  }))
              ).map((tbl) => (
                <option key={tbl.table_number} value={tbl.table_number}>
                  {tbl.label}{" "}
                  {tbl.status === "Occupied" ? "• Occupied (Running)" : "• Free"}
                </option>
              ))}
            </select>
          </div>
        )}

        {orderType === "Room Service" && (
          <div className="table-selection">
            <label>Room Number</label>
            <input
              type="text"
              placeholder="e.g., 101, 204"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
            />
          </div>
        )}

        {/* CART ITEMS */}
        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="empty-cart">
              <ShoppingCart size={40} />
              <h3>No items added</h3>
              <p>Tap any dish on the left to build a bill or KOT</p>
            </div>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.id}>
                <div className="cart-item-info">
                  <div className="cart-item-title">
                    <FoodTypeBadge type={item.food_type} />
                    <h4>{item.name}</h4>
                  </div>
                  <p>₹{item.price.toFixed(2)} each</p>
                  <div className="quantity-control">
                    <button onClick={() => updateQuantity(item.id, -1)}>
                      <Minus size={13} />
                    </button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)}>
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                <div className="cart-item-price">
                  <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
                  <button
                    className="remove-item"
                    onClick={() => removeItem(item.id)}
                    title="Remove item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* KITCHEN NOTE */}
        {cart.length > 0 && (
          <div className="order-notes-box">
            <input
              type="text"
              placeholder="Kitchen note (e.g. less spicy, no onion)..."
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
            />
          </div>
        )}

        {/* BILLING SUMMARY */}
        <div className="billing-summary">
          <div className="discount-row">
            <label>Discount</label>
            <div className="discount-input-group">
              <div className="discount-toggle">
                <button
                  type="button"
                  className={discountType === "flat" ? "active" : ""}
                  onClick={() => setDiscountType("flat")}
                >
                  ₹
                </button>
                <button
                  type="button"
                  className={discountType === "percent" ? "active" : ""}
                  onClick={() => setDiscountType("percent")}
                >
                  %
                </button>
              </div>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
            </div>
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>₹{subtotal.toFixed(2)}</strong>
          </div>

          {validDiscount > 0 && (
            <div className="summary-row discount-text">
              <span>Discount</span>
              <strong>-₹{validDiscount.toFixed(2)}</strong>
            </div>
          )}

          <div className="summary-row">
            <span>GST ({gstRate}%)</span>
            <strong>₹{gst.toFixed(2)}</strong>
          </div>

          <div className="grand-total">
            <span>Grand Total</span>
            <strong>₹{grandTotal.toFixed(2)}</strong>
          </div>

          <div className="checkout-actions-row">
            {orderType !== "Takeaway" && (
              <button
                type="button"
                className="kot-button"
                disabled={cart.length === 0 || submitting}
                onClick={handleSaveKOT}
                title="Save running order & print Kitchen Order Ticket"
              >
                <ChefHat size={18} />
                {activeOrder ? "Update KOT" : "Save KOT"}
              </button>
            )}

            <button
              type="button"
              className="checkout-button"
              disabled={cart.length === 0 || submitting}
              onClick={handleOpenPayment}
            >
              <Receipt size={18} />
              Settle & Pay
            </button>
          </div>
        </div>
      </aside>

      <PaymentModal
        isOpen={paymentOpen}
        grandTotal={grandTotal}
        subtotal={subtotal}
        discountAmount={validDiscount}
        gst={gst}
        gstRate={gstRate}
        orderSummaryLabel={orderSummaryLabel}
        initialCustomerName={activeOrder?.customer_name || ""}
        initialCustomerPhone={activeOrder?.customer_phone || ""}
        submitting={submitting}
        onClose={() => setPaymentOpen(false)}
        onConfirm={handleConfirmPayment}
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
