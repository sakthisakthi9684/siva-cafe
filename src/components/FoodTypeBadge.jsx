export default function FoodTypeBadge({ type = "Veg", showLabel = false }) {
  const normalized = type === "Non-Veg" ? "nonveg" : type === "Egg" ? "egg" : "veg";
  const label = type === "Non-Veg" ? "Non-Veg" : type === "Egg" ? "Egg" : "Veg";

  return (
    <span className={`food-badge ${normalized}`} title={label}>
      <span className="food-mark">
        <span className="food-dot" />
      </span>
      {showLabel && <span className="food-label">{label}</span>}
    </span>
  );
}
