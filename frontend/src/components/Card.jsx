export default function Card({ as: Element = 'div', className = '', ...props }) {
  return <Element {...props} className={`min-w-0 rounded-panel border border-divider bg-surface p-4 sm:p-6 ${className}`} />;
}
