import React, { useState } from 'react';
import { CERMember, MEMBER_CATEGORIES } from '../types';

interface Props {
  projectId?: string;
  projectData?: any;
  members: Partial<CERMember>[];
  onUpdate: (members: Partial<CERMember>[]) => void;
  onNext: () => void;
  onBack: () => void;
}

export function CERWizardStep2({ projectData, members, onUpdate, onNext, onBack }: Props) {
  const projectType = projectData?.type || 'CER';
  const [newMember, setNewMember] = useState<Partial<CERMember>>({
    name: '',
    category: 'domestico',
    type: 'consumer',
    enterprise_flag: false,
    is_external_client: false,
    esco_referente: false,
    esco_uni11352: false,
  });

  const handleAddMember = () => {
    if (!newMember.name || !newMember.category) {
      alert('Inserisci nome e categoria del membro');
      return;
    }

    onUpdate([...members, { ...newMember, id: crypto.randomUUID() }]);
    setNewMember({
      name: '',
      category: 'domestico',
      type: 'consumer',
      enterprise_flag: false,
      is_external_client: false,
      esco_referente: false,
      esco_uni11352: false,
    });
  };

  const handleRemoveMember = (index: number) => {
    const updated = members.filter((_, i) => i !== index);
    onUpdate(updated);
  };

  return (
    <div className="cer-wizard-step">
      <h2>Membri del Progetto {projectType}</h2>

      {projectType === 'AID' && members.length >= 1 && (
        <div style={{
          padding: '12px 16px',
          backgroundColor: '#fef3c7',
          border: '2px solid #f59e0b',
          borderRadius: '8px',
          marginBottom: '16px',
        }}>
          <strong>⚠️ Attenzione AID:</strong> Per l'Autoconsumo Individuale a Distanza è previsto un unico soggetto titolare.
          Se hai bisogno di più membri, considera CER o GAC.
        </div>
      )}

      {projectType === 'GAC' && (
        <div style={{
          padding: '12px 16px',
          backgroundColor: '#eff6ff',
          border: '2px solid #3b82f6',
          borderRadius: '8px',
          marginBottom: '16px',
        }}>
          <strong>ℹ️ GAC - Gruppo Autoconsumatori:</strong> Tipicamente appartamenti o unità nello stesso condominio.
          L'impianto è generalmente condominiale (es. sul tetto comune).
        </div>
      )}

      <div className="member-form">
        <div className="form-group">
          <label>Nome Membro</label>
          <input
            type="text"
            value={newMember.name || ''}
            onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Categoria</label>
          <select
            value={newMember.category}
            onChange={(e) => {
              const category = MEMBER_CATEGORIES.find((c) => c.id === e.target.value);
              setNewMember({
                ...newMember,
                category: e.target.value,
                enterprise_flag: category?.defaultEnterpriseFlag || false,
              });
            }}
          >
            {MEMBER_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Tipologia</label>
          <select
            value={newMember.type}
            onChange={(e) => setNewMember({ ...newMember, type: e.target.value as any })}
          >
            <option value="consumer">Consumatore</option>
            <option value="producer">Produttore</option>
            <option value="prosumer">Prosumer</option>
          </select>
        </div>

        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={newMember.enterprise_flag || false}
              onChange={(e) => setNewMember({ ...newMember, enterprise_flag: e.target.checked })}
            />
            {' '}Impresa (soggetto cap 55% o 45% PNRR)
          </label>
        </div>

        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={newMember.esco_referente || false}
              onChange={(e) => setNewMember({ ...newMember, esco_referente: e.target.checked })}
            />
            {' '}ESCo Referente
          </label>
        </div>

        {newMember.esco_referente && (
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={newMember.esco_uni11352 || false}
                onChange={(e) => setNewMember({ ...newMember, esco_uni11352: e.target.checked })}
              />
              {' '}Certificata UNI 11352
            </label>
          </div>
        )}

        <button type="button" onClick={handleAddMember} className="btn-secondary">
          + Aggiungi Membro
        </button>
      </div>

      {members.length > 0 && (
        <div className="members-list">
          <h3>Membri Aggiunti ({members.length})</h3>
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Categoria</th>
                <th>Tipo</th>
                <th>Impresa</th>
                <th>Azioni</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member, index) => (
                <tr key={index}>
                  <td>{member.name}</td>
                  <td>{member.category}</td>
                  <td>{member.type}</td>
                  <td>{member.enterprise_flag ? 'Sì' : 'No'}</td>
                  <td>
                    <button onClick={() => handleRemoveMember(index)} className="btn-danger-small">
                      Rimuovi
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="form-actions">
        <button type="button" onClick={onBack} className="btn-secondary">
          Indietro
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-primary"
          disabled={members.length === 0}
        >
          Avanti
        </button>
      </div>
    </div>
  );
}
