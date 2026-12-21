import React from 'react';

export default function LegalPage() {
  return (
    <main className="tx-public-main">
      <section className="tx-public-hero">
        <span className="tx-kicker">TAXORA · TRANSPARENCY</span>
        <h1>Legal information</h1>
        <p>Understand the scope and limitations of the TAXORA platform.</p>
      </section>

      <section className="tx-public-grid">
        <article className="tx-public-card">
          <span>01</span>
          <h2>Informational estimates</h2>
          <p>Tax estimates are informational only and are not official assessments or professional tax advice.</p>
        </article>

        <article className="tx-public-card">
          <span>02</span>
          <h2>No return submission</h2>
          <p>TAXORA does not submit tax returns to FBR unless a separately verified filing integration is provided.</p>
        </article>

        <article className="tx-public-card">
          <span>03</span>
          <h2>Data responsibility</h2>
          <p>Users should keep source documents accurate and retain original invoices, statements and certificates.</p>
        </article>

        <article className="tx-public-card">
          <span>04</span>
          <h2>Tax-year context</h2>
          <p>Rules can change between tax years. Always review the tax year and rule-set version.</p>
        </article>
      </section>

      <p className="t-body-sm text-navy-muted" style={{ marginTop: '28px', padding: '16px 0' }}>
        Project contributor: <strong>Abdul Rafay</strong> · Student ID: <strong>23FA-015-AF</strong>
      </p>
    </main>
  );
}