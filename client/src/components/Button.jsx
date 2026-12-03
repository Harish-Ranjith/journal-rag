// Reusable button: variant = "primary" | "ghost" | "danger", optional icon component.
export default function Button({ variant = "primary", icon: Icon, children, ...props }) {
  return (
    <button className={`btn btn-${variant}`} {...props}>
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
}
