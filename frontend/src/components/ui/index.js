    import React from 'react';
import './ui.css';
import './overlays.css';

export function Button({ children, variant = 'primary', ...props }) {
  return (
    <button className={`tx-btn tx-btn-${variant}`} {...props}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral' }) {
  return <span className={`tx-badge tx-badge-${tone}`}>{children}</span>;
}

export function Card({ title, description, action, children, className = '' }) {
  return (
    <section className={`tx-card ${className}`}>
      <header className="tx-card-head">
        <div>
          {title && <h2>{title}</h2>}
          {description && <p>{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function StatCard({ label, value = '—', change, detail }) {
  return (
    <article className="tx-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {change && <Badge tone="teal">{change}</Badge>}
      {detail && <small>{detail}</small>}
    </article>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  description = 'Records will appear here when available.',
  action
}) {
  return (
    <div className="tx-empty">
      <span>—</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function DataTable({ columns = [], rows = [], empty = 'No records available' }) {
  return (
    <div className="tx-table-wrap">
      <table className="tx-table">
        <thead>
          <tr>
            {columns.map(column => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={row.id || index}>
                {columns.map(column => (
                  <td key={column.key}>{row[column.key] ?? '—'}</td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length || 1} className="tx-table-empty">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function DisclaimerBanner({
  children = 'Tax estimates are informational only and are not official assessments or professional tax advice.'
}) {
  return (
    <aside className="tx-disclaimer-banner">
      <b>Important</b>
      <span>{children}</span>
    </aside>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="tx-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function PageHeader({
  eyebrow = 'YOUR WORKSPACE',
  title,
  description,
  action
}) {
  return (
    <div className="tx-module-heading">
      <div>
        <span>{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}