import React, { useState, useEffect } from 'react';
import { CERMember, CERAllocationRule } from '../types';

interface Props {
  members: Partial<CERMember>[];
  allocation?: Partial<CERAllocationRule>;
  onUpdate: (allocation: Partial<CERAllocationRule>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function CERWizardStep6({ members, allocation, onUpdate, onNext, onBack }: Props) {
  const [method, setMethod] = useState<'pro_rata_load' | 'fixed_shares' | 'priority'>(
    allocation?.method || 'pro_rata_load'
  );
  const [fixedShares, setFixedShares] = useState<Record<string, number>>(
    allocation?.payload?.fixed_shares || {}
  );
  const [priorities, setPriorities] = useState<Record<string, number>>(
    allocation?.payload?.priorities || {}
  );

  useEffect(() => {
    if (method === 'fixed_shares' && Object.keys(fixedShares).length === 0) {
      const shares: Record<string, number> = {};
      const equalShare = 100 / members.length;
      members.forEach(m => {
        if (m.id) shares[m.id] = equalShare;
      });
      setFixedShares(shares);
    }

    if (method === 'priority' && Object.keys(priorities).length === 0) {
      const prios: Record<string, number> = {};
      members.forEach((m, idx) => {
        if (m.id) prios[m.id] = idx + 1;
      });
      setPriorities(prios);
    }
  }, [method, members]);

  const handleUpdateAllocation = () => {
    const payload: Record<string, any> = {};
    if (method === 'fixed_shares') {
      payload.fixed_shares = fixedShares;
    } else if (method === 'priority') {
      payload.priorities = priorities;
    }

    const updated: Partial<CERAllocationRule> = {
      method,
      payload,
    };
    onUpdate(updated);
  };

  useEffect(() => {
    handleUpdateAllocation();
  }, [method, fixedShares, priorities]);

  const handleShareChange = (memberId: string, value: number) => {
    setFixedShares(prev => ({ ...prev, [memberId]: value }));
  };

  const handlePriorityChange = (memberId: string, value: number) => {
    setPriorities(prev => ({ ...prev, [memberId]: value }));
  };

  const getTotalShares = () => {
    return Object.values(fixedShares).reduce((sum, val) => sum + val, 0);
  };

  const getEnterpriseShare = () => {
    if (method !== 'fixed_shares') return 0;

    let enterpriseTotal = 0;
    members.forEach(member => {
      if (member.enterprise_flag && member.id) {
        enterpriseTotal += fixedShares[member.id] || 0;
      }
    });
    return enterpriseTotal;
  };

  const canProceed = () => {
    if (method === 'fixed_shares') {
      const total = getTotalShares();
      return Math.abs(total - 100) < 0.01;
    }
    return true;
  };

  return (
    <div className="cer-wizard-step">
      <h2>Regole di Riparto</h2>
      <p className="help-text">
        Definisci come distribuire i benefici economici (TIP + ARERA) tra i membri.
        L'energia condivisa viene ripartita secondo queste regole.
      </p>

      <div className="allocation-config">
        <div className="form-group">
          <label>Metodo di Riparto</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as any)}
            className="method-select"
          >
            <option value="pro_rata_load">Pro-rata sui Consumi</option>
            <option value="fixed_shares">Quote Fisse (%)</option>
            <option value="priority">Priorità a Cascata</option>
          </select>
        </div>

        <div className="method-description">
          {method === 'pro_rata_load' && (
            <div className="info-box">
              <h4>Pro-rata sui Consumi</h4>
              <p>
                I benefici vengono distribuiti proporzionalmente ai consumi orari di ciascun membro.
                Se A consuma 60% e B consuma 40%, riceveranno benefici in questa proporzione.
              </p>
              <ul>
                <li>✓ Equo in base all'utilizzo effettivo</li>
                <li>✓ Favorisce chi consuma di più nelle ore di produzione</li>
                <li>✓ Calcolo automatico ad ogni ora</li>
              </ul>
            </div>
          )}

          {method === 'fixed_shares' && (
            <div className="info-box">
              <h4>Quote Fisse (%)</h4>
              <p>
                Definisci una percentuale fissa dei benefici per ogni membro.
                La somma deve essere 100%.
              </p>
              <div className="shares-config">
                {members.map(member => (
                  <div key={member.id} className="share-item">
                    <span className="member-name">{member.name}</span>
                    <div className="share-input-group">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={fixedShares[member.id!] || 0}
                        onChange={(e) => handleShareChange(member.id!, parseFloat(e.target.value) || 0)}
                      />
                      <span>%</span>
                    </div>
                  </div>
                ))}
                <div className="total-shares">
                  <span>Totale:</span>
                  <strong className={getTotalShares() === 100 ? 'valid' : 'invalid'}>
                    {getTotalShares().toFixed(2)}%
                  </strong>
                </div>
              </div>
            </div>
          )}

          {method === 'priority' && (
            <div className="info-box">
              <h4>Priorità a Cascata</h4>
              <p>
                L'energia condivisa viene allocata secondo un ordine di priorità.
                Il membro con priorità 1 riceve per primo, poi il 2, e così via.
              </p>
              <div className="priority-config">
                {members.map(member => (
                  <div key={member.id} className="priority-item">
                    <span className="member-name">{member.name}</span>
                    <div className="priority-input-group">
                      <label>Priorità:</label>
                      <input
                        type="number"
                        min="1"
                        max={members.length}
                        value={priorities[member.id!] || 1}
                        onChange={(e) => handlePriorityChange(member.id!, parseInt(e.target.value) || 1)}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <ul>
                <li>✓ Utile per dare priorità a utenze critiche</li>
                <li>✓ L'energia residua passa al successivo</li>
                <li>✓ Ogni membro riceve secondo disponibilità</li>
              </ul>
            </div>
          )}
        </div>

        <div className="allocation-summary">
          <h4>Riepilogo Membri</h4>
          <div className="members-summary">
            {members.map(member => (
              <div key={member.id} className="member-summary-card">
                <div className="member-info">
                  <strong>{member.name}</strong>
                  <span className="member-type-badge">{member.type}</span>
                </div>
                {method === 'fixed_shares' && (
                  <div className="allocation-value">
                    <strong>{fixedShares[member.id!]?.toFixed(2) || 0}%</strong>
                  </div>
                )}
                {method === 'priority' && (
                  <div className="allocation-value">
                    <strong>Priorità {priorities[member.id!] || 1}</strong>
                  </div>
                )}
                {method === 'pro_rata_load' && (
                  <div className="allocation-value">
                    <span className="text-muted">Proporzionale ai consumi</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {method === 'fixed_shares' && getEnterpriseShare() > 55 && (
          <div style={{
            padding: '16px',
            marginTop: '20px',
            backgroundColor: '#fef3c7',
            border: '2px solid #f59e0b',
            borderRadius: '8px',
          }}>
            <h4 style={{ marginBottom: '8px', color: '#f59e0b' }}>
              ⚠️ Attenzione: Limite Imprese al {getEnterpriseShare().toFixed(1)}%
            </h4>
            <p style={{ marginBottom: '8px' }}>
              Le imprese ricevono complessivamente il <strong>{getEnterpriseShare().toFixed(1)}%</strong> dei benefici,
              ma per legge non possono superare il <strong>55%</strong> del totale.
            </p>
            <p style={{ marginBottom: '0', fontSize: '14px', color: '#92400e' }}>
              💡 <strong>Il sistema applicherà automaticamente il cap al 55%</strong> durante il calcolo,
              ridistribuendo l'eccedenza ai membri non-impresa. Considera di ridurre manualmente le quote
              delle imprese per una pianificazione più accurata.
            </p>
          </div>
        )}
      </div>

      <div className="form-actions">
        <button onClick={onBack} className="btn-secondary">
          Indietro
        </button>
        <button
          onClick={onNext}
          className="btn-primary"
          disabled={!canProceed()}
        >
          Avanti
        </button>
      </div>
    </div>
  );
}
