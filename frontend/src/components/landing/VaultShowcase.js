
import React from 'react';

export default function VaultShowcase({
  onOpenVault,
  image = '/assets/images/vault-ledger.png',
}) {
  return (
    <section className="vault-showcase" id="vault">
      <div className="vault-visual">
        <img
          src={image}
          alt="TAXORA secure financial ledger"
          loading="lazy"
        />

        <div className="vault-image-overlay">
          <span>PRIVATE FINANCIAL ARCHIVE</span>
          <strong>YOUR DATA. YOUR CONTROL.</strong>
        </div>

        <div className="vault-orbit">
          <span>SECURE</span>
        </div>
      </div>

      <div className="vault-content">
        <span className="calculator-kicker">TAXORA / PRIVATE VAULT</span>

        <h2>
          Every Financial Record.
          <span> One Secure Space.</span>
        </h2>

        <p>
          Keep your income records, withholding certificates, expense
          documents and tax preparation files organized in one place.
        </p>

        <div className="vault-features">
          <div>
            <span>01</span>
            <strong>Income Records</strong>
          </div>
          <div>
            <span>02</span>
            <strong>Withholding Documents</strong>
          </div>
          <div>
            <span>03</span>
            <strong>Financial Reports</strong>
          </div>
        </div>

        <button
          type="button"
          className="vault-button"
          onClick={onOpenVault}
        >
          Explore Your Vault <span>↗</span>
        </button>
      </div>
    </section>
  );
}
