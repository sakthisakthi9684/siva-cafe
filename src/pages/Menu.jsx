import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  X,
  FolderPlus,
  Upload
} from "lucide-react";

import {
  getProducts,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
  getCategories,
  createCategory,
  deleteCategory
} from "../services/productService";
import FoodTypeBadge from "../components/FoodTypeBadge";

const EMPTY_FORM = {
  name: "",
  category_id: "",
  price: "",
  food_type: "Veg",
  image: "",
  status: "Available"
};

export default function Menu() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [newCategoryName, setNewCategoryName] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const loadData = useCallback(async () => {
    try {
      const [prodData, catData] = await Promise.all([
        getProducts(true),
        getCategories()
      ]);
      setProducts(prodData);
      setCategories(catData);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load menu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [prodData, catData] = await Promise.all([
          getProducts(true),
          getCategories()
        ]);
        if (!active) return;
        setProducts(prodData);
        setCategories(catData);
        setError("");
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load menu");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ? String(categories[0].id) : ""
    });
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      category_id: product.category_id ? String(product.category_id) : "",
      price: String(product.price ?? ""),
      food_type: product.food_type || "Veg",
      image: product.image || "",
      status: product.status || "Available"
    });
    setModalOpen(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 400;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const scale = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        setForm((prev) => ({ ...prev, image: dataUrl }));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      setError("");
      const payload = {
        ...form,
        price: Number(form.price),
        category_id: form.category_id ? Number(form.category_id) : null
      };

      if (editingId) {
        await updateProduct(editingId, payload);
        notify("Menu item updated");
      } else {
        await createProduct(payload);
        notify("Menu item added");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save item");
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await toggleProductStatus(id);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await deleteProduct(id, true);
      notify("Menu item deleted");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete item");
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      setError("");
      await createCategory({ name: newCategoryName.trim() });
      setNewCategoryName("");
      notify("Category added");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create category");
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      setError("");
      await deleteCategory(id);
      notify("Category deleted");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Cannot delete category");
    }
  };

  const filtered = products.filter((p) => {
    const catMatch =
      catFilter === "All" || String(p.category_id) === String(catFilter);
    const searchMatch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.trim().toLowerCase());
    return catMatch && searchMatch;
  });

  return (
    <div className="page-container">
      {toast && (
        <div className="toast-banner success">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1>Menu & Categories</h1>
          <p>Manage hotel dishes, pricing, Veg/Non-Veg tags, and availability</p>
        </div>

        <button className="btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Add Menu Item
        </button>
      </div>

      {/* Category Manager Strip */}
      <div className="card-panel category-manager-card">
        <div className="category-manager-header">
          <h3>Categories</h3>
          <form className="inline-add-form" onSubmit={handleAddCategory}>
            <input
              type="text"
              placeholder="New category name..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <button type="submit" className="btn-secondary">
              <FolderPlus size={16} />
              Add Category
            </button>
          </form>
        </div>

        <div className="category-chips-wrap">
          {categories.map((cat) => (
            <div key={cat.id} className="category-chip">
              <span>
                {cat.name} ({cat.total_count ?? 0})
              </span>
              {(cat.total_count ?? 0) === 0 && (
                <button
                  onClick={() => handleDeleteCategory(cat.id)}
                  title="Delete empty category"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="filters-toolbar">
        <div className="pos-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search menu items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="pos-error">{error}</div>}

      {loading ? (
        <div className="pos-message">Loading menu...</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Dish Name</th>
                <th>Category</th>
                <th>Type</th>
                <th>Price</th>
                <th>Availability</th>
                <th align="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>{item.category_name || "Uncategorized"}</td>
                  <td>
                    <FoodTypeBadge type={item.food_type || "Veg"} showLabel />
                  </td>
                  <td>
                    <strong>₹{Number(item.price).toFixed(2)}</strong>
                  </td>
                  <td>
                    <button
                      className={`status-toggle-btn ${
                        item.status === "Available" ? "on" : "off"
                      }`}
                      onClick={() => handleToggleStatus(item.id)}
                    >
                      {item.status}
                    </button>
                  </td>
                  <td align="right">
                    <div className="row-actions">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => openEditModal(item)}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button
                        className="btn-danger-ghost btn-sm"
                        onClick={() => handleDeleteProduct(item.id)}
                        title="Delete item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? "Edit Menu Item" : "Add Menu Item"}</h3>
              <button
                className="icon-button"
                onClick={() => setModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="settings-form">
              <div className="form-group">
                <label>Dish Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Paneer Butter Masala"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="guest-fields-grid">
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="guest-fields-grid">
                <div className="form-group">
                  <label>Food Type</label>
                  <select
                    value={form.food_type}
                    onChange={(e) =>
                      setForm({ ...form, food_type: e.target.value })
                    }
                  >
                    <option value="Veg">Veg</option>
                    <option value="Non-Veg">Non-Veg</option>
                    <option value="Egg">Egg</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option value="Available">Available</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Dish Image (Upload or URL)</label>
                <div className="image-upload-group">
                  <label className="btn-secondary image-upload-btn">
                    <Upload size={15} />
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      hidden
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste image URL (https://...)"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                  />
                  {form.image && (
                    <button
                      type="button"
                      className="btn-danger-ghost btn-sm"
                      onClick={() => setForm({ ...form, image: "" })}
                      title="Remove image"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
                {form.image && (
                  <div className="image-upload-preview">
                    <img src={form.image} alt="Dish preview" />
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId ? "Update Item" : "Save Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
