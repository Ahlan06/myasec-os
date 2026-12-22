// One list in the sidebar, one item shown.
export default function Side({ title, items, value, choose }) {
  return (
    <nav className="list" aria-label={title}>
      {title && <h2>{title}</h2>}
      {items.map(([key, label, note]) => (
        <button key={key} aria-current={key === value ? "true" : undefined} onClick={() => choose(key)}>
          <span>{label}</span>{note && <small>{note}</small>}
        </button>
      ))}
    </nav>
  );
}
