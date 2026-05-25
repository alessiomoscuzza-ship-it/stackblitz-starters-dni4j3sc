import React, { useEffect, useState } from 'react';
import { CERProject } from '../types';
import { getCERProjects, deleteCERProject, createCERProject } from '../services/cerService';
import '../cer.css';

interface CERHomeProps {
  onNavigateToWizard: (editProjectId?: string) => void;
  onNavigateToDashboard: (projectId: string) => void;
  onNavigateBack: () => void;
}

export function CERHome({ onNavigateToWizard, onNavigateToDashboard, onNavigateBack }: CERHomeProps) {
  const [projects, setProjects] = useState<CERProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const data = await getCERProjects();
      setProjects(data);
    } catch (error) {
      console.error('Errore nel caricamento progetti CER:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewProject = () => {
    onNavigateToWizard();
  };

  const handleOpenProject = (id: string) => {
    onNavigateToDashboard(id);
  };

  const handleDuplicateProject = async (project: CERProject) => {
    try {
      const duplicated = await createCERProject({
        name: `${project.name} (Copia)`,
        type: project.type,
        province: project.province,
        comune: project.comune,
        zona_mercato: project.zona_mercato,
        same_primary_substation: project.same_primary_substation,
        constituted: project.constituted,
        date_constitution: project.date_constitution,
        service_start_year: project.service_start_year,
      });
      onNavigateToDashboard(duplicated.id);
    } catch (error) {
      console.error('Errore nella duplicazione:', error);
      alert('Errore nella duplicazione del progetto');
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm('Sei sicuro di voler eliminare questo progetto CER?')) {
      return;
    }

    try {
      await deleteCERProject(id);
      await loadProjects();
    } catch (error) {
      console.error('Errore nell\'eliminazione:', error);
      alert('Errore nell\'eliminazione del progetto');
    }
  };

  if (loading) {
    return <div className="loading">Caricamento progetti CER...</div>;
  }

  return (
    <div className="cer-home">
      <div className="cer-home-header">
        <div className="cer-header-left">
          <button onClick={onNavigateBack} className="btn-back">
            ← Torna alla Dashboard
          </button>
          <h1>Progetti CER</h1>
        </div>
        <button onClick={handleNewProject} className="btn-primary">
          + Nuova CER
        </button>
      </div>

      <div className="cer-projects-grid">
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>Nessun progetto CER creato.</p>
            <button onClick={handleNewProject} className="btn-primary">
              Crea il tuo primo progetto CER
            </button>
          </div>
        ) : (
          projects.map((project) => (
            <div key={project.id} className="cer-project-card">
              <div className="card-header">
                <h3>{project.name}</h3>
                <span className="project-type">{project.type}</span>
              </div>
              <div className="card-body">
                <div className="project-info">
                  {project.comune && <p><strong>Comune:</strong> {project.comune}</p>}
                  {project.zona_mercato && <p><strong>Zona:</strong> {project.zona_mercato}</p>}
                  <p>
                    <strong>Stato:</strong> {project.constituted ? 'Costituita' : 'In fase di progettazione'}
                  </p>
                  <p className="project-date">
                    Creato il {new Date(project.created_at).toLocaleDateString('it-IT')}
                  </p>
                </div>
              </div>
              <div className="card-actions">
                <button
                  onClick={() => handleOpenProject(project.id)}
                  className="btn-secondary"
                >
                  Apri
                </button>
                <button
                  onClick={() => handleDuplicateProject(project)}
                  className="btn-secondary"
                >
                  Duplica
                </button>
                <button
                  onClick={() => handleDeleteProject(project.id)}
                  className="btn-danger"
                >
                  Elimina
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
