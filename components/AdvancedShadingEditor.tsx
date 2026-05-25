import React, { useState } from 'react';
import type { ShadingObstacle, ObstacleType, ShadingDirection } from '../services/shadingService';
import {
  createObstacle,
  getObstacleTypeLabel,
  getDirectionLabel,
  getPeriodLabel,
  calculateDetailedShading
} from '../services/shadingService';
import Shading3DViewer from './Shading3DViewer';

interface AdvancedShadingEditorProps {
  obstacles: ShadingObstacle[];
  onChange: (obstacles: ShadingObstacle[]) => void;
  latitude: number;
  panelAzimuth: number;
  hasOptimizers: boolean;
}

const AdvancedShadingEditor: React.FC<AdvancedShadingEditorProps> = ({
  obstacles,
  onChange,
  latitude,
  panelAzimuth,
  hasOptimizers
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(5);
  const [selectedHour, setSelectedHour] = useState(12);
  const [newObstacle, setNewObstacle] = useState({
    type: 'building' as ObstacleType,
    direction: 'S' as ShadingDirection,
    distance: 10,
    height: 8,
    width: 10,
    affectedPanels: 50
  });

  const handleAddObstacle = () => {
    const obstacle = createObstacle(
      newObstacle.type,
      newObstacle.direction,
      newObstacle.distance,
      newObstacle.height,
      newObstacle.width,
      newObstacle.affectedPanels
    );
    onChange([...obstacles, obstacle]);
    setShowAddForm(false);
    setNewObstacle({
      type: 'building',
      direction: 'S',
      distance: 10,
      height: 8,
      width: 10,
      affectedPanels: 50
    });
  };

  const handleRemoveObstacle = (id: string) => {
    onChange(obstacles.filter(o => o.id !== id));
  };

  const analysis = obstacles.length > 0
    ? calculateDetailedShading(obstacles, latitude, panelAzimuth, hasOptimizers)
    : null;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">Analisi Ombreggiamento Avanzata</h3>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-brand-blue text-white rounded-md hover:bg-opacity-90 transition-colors text-sm"
        >
          {showAddForm ? 'Annulla' : '+ Aggiungi Ostacolo'}
        </button>
      </div>

      <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
        <div className="flex items-start space-x-2">
          <span className="text-blue-600 text-sm font-semibold">ℹ️</span>
          <div className="text-sm text-blue-800">
            <span className="font-semibold">Nota:</span> Gli ombreggiamenti causati da montagne, colline e orizzonte naturale sono già calcolati automaticamente da PVGIS. Aggiungi qui solo ostacoli artificiali o alberi vicini all'impianto.
          </div>
        </div>
      </div>

      <div className="bg-orange-50 p-3 rounded-md border border-orange-200">
        <div className="flex items-start space-x-2">
          <span className="text-orange-600 text-sm font-semibold">⚠️</span>
          <div className="text-sm text-orange-800">
            <span className="font-semibold">IMPORTANTE:</span> Le altezze degli ostacoli devono essere inserite <span className="font-bold underline">rispetto alle falde fotovoltaiche</span>, non rispetto al suolo. Un camino alto 2m sul tetto avrà altezza positiva (+2m) se supera i pannelli, o negativa se è sotto il livello dei pannelli.
          </div>
        </div>
      </div>

      {obstacles.length > 0 && (
        <div className="bg-white border border-gray-300 rounded-lg p-4 space-y-4">
          <h4 className="text-md font-semibold text-gray-800">Visualizzazione 3D Ombreggiamento</h4>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mese Simulazione
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value={0}>Gennaio</option>
                <option value={1}>Febbraio</option>
                <option value={2}>Marzo</option>
                <option value={3}>Aprile</option>
                <option value={4}>Maggio</option>
                <option value={5}>Giugno</option>
                <option value={6}>Luglio</option>
                <option value={7}>Agosto</option>
                <option value={8}>Settembre</option>
                <option value={9}>Ottobre</option>
                <option value={10}>Novembre</option>
                <option value={11}>Dicembre</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ora del Giorno
              </label>
              <input
                type="range"
                min="6"
                max="19"
                value={selectedHour}
                onChange={(e) => setSelectedHour(parseInt(e.target.value))}
                className="w-full"
              />
              <div className="text-center text-sm text-gray-600 mt-1">
                {selectedHour}:00
              </div>
            </div>
          </div>

          <Shading3DViewer
            obstacles={obstacles}
            latitude={latitude}
            panelAzimuth={panelAzimuth}
            month={selectedMonth}
            hour={selectedHour}
          />
        </div>
      )}

      {showAddForm && (
        <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo Ostacolo
              </label>
              <select
                value={newObstacle.type}
                onChange={(e) => setNewObstacle({ ...newObstacle, type: e.target.value as ObstacleType })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="building">Edificio</option>
                <option value="tree_deciduous">Albero Caducifoglie</option>
                <option value="tree_evergreen">Albero Sempreverde</option>
                <option value="chimney">Camino/Antenna</option>
                <option value="parapet">Parapetto/Muro</option>
                <option value="other">Altro</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Direzione
              </label>
              <select
                value={newObstacle.direction}
                onChange={(e) => setNewObstacle({ ...newObstacle, direction: e.target.value as ShadingDirection })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="N">Nord</option>
                <option value="NE">Nord-Est</option>
                <option value="E">Est</option>
                <option value="SE">Sud-Est</option>
                <option value="S">Sud</option>
                <option value="SW">Sud-Ovest</option>
                <option value="W">Ovest</option>
                <option value="NW">Nord-Ovest</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                Distanza (m)
                <span
                  className="ml-1 text-gray-400 cursor-help"
                  title="Distanza dell'ostacolo dal centro dell'impianto fotovoltaico (dove sono posizionati i pannelli)"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </label>
              <input
                type="number"
                value={newObstacle.distance}
                onChange={(e) => setNewObstacle({ ...newObstacle, distance: parseFloat(e.target.value) || 0 })}
                min="0.1"
                step="0.5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
              <p className="text-xs text-gray-500 mt-1">
                Dal centro dell'impianto
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                Altezza (m)
                <span
                  className="ml-1 text-gray-400 cursor-help"
                  title="IMPORTANTE: Altezza dell'ostacolo RISPETTO alle falde FV, non rispetto al suolo. Se l'ostacolo è più alto dei pannelli, inserire un valore positivo; se è più basso o sotto i pannelli, un valore negativo."
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
              </label>
              <input
                type="number"
                value={newObstacle.height}
                onChange={(e) => setNewObstacle({ ...newObstacle, height: parseFloat(e.target.value) || 0 })}
                min="0.1"
                step="0.5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
              <p className="text-xs text-orange-600 font-medium mt-1">
                ⚠️ Altezza rispetto alle falde FV, non rispetto al suolo
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Larghezza (m)
              </label>
              <input
                type="number"
                value={newObstacle.width}
                onChange={(e) => setNewObstacle({ ...newObstacle, width: parseFloat(e.target.value) || 0 })}
                min="0.1"
                step="0.5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pannelli Interessati (%)
              </label>
              <input
                type="number"
                value={newObstacle.affectedPanels}
                onChange={(e) => setNewObstacle({ ...newObstacle, affectedPanels: parseFloat(e.target.value) || 0 })}
                min="0"
                max="100"
                step="5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
          <button
            onClick={handleAddObstacle}
            className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            Aggiungi Ostacolo
          </button>
        </div>
      )}

      {obstacles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-700">Ostacoli Definiti ({obstacles.length})</h4>
          <div className="space-y-2">
            {obstacles.map((obstacle) => (
              <div
                key={obstacle.id}
                className="flex items-center justify-between bg-white p-3 rounded-md border border-gray-200"
              >
                <div className="flex-1 grid grid-cols-4 gap-2 text-sm">
                  <div>
                    <span className="font-medium text-gray-600">Tipo:</span>{' '}
                    <span className="text-gray-800">{getObstacleTypeLabel(obstacle.type)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Direzione:</span>{' '}
                    <span className="text-gray-800">{getDirectionLabel(obstacle.direction)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Altezza:</span>{' '}
                    <span className="text-gray-800">{obstacle.height.toFixed(1)}m @ {obstacle.distance.toFixed(1)}m</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-600">Angolo:</span>{' '}
                    <span className="text-gray-800">{obstacle.elevationAngle.toFixed(1)}°</span>
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveObstacle(obstacle.id)}
                  className="ml-4 px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors text-sm"
                >
                  Rimuovi
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {analysis && (
        <div className="bg-blue-50 p-4 rounded-md border border-blue-200 space-y-3">
          <h4 className="text-sm font-semibold text-blue-900">Risultati Analisi</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-3 rounded-md">
              <div className="text-xs text-gray-600 mb-1">Perdita Totale</div>
              <div className="text-2xl font-bold text-red-600">
                {analysis.totalShadingLoss.toFixed(1)}%
              </div>
            </div>
            <div className="bg-white p-3 rounded-md">
              <div className="text-xs text-gray-600 mb-1">
                Perdita Effettiva {hasOptimizers ? '(con ottimizzatori)' : ''}
              </div>
              <div className="text-2xl font-bold text-orange-600">
                {analysis.effectiveWithOptimizers.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="bg-white p-3 rounded-md">
            <h5 className="text-xs font-semibold text-gray-700 mb-2">Perdite Mensili</h5>
            <div className="grid grid-cols-12 gap-1">
              {['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'].map((month, i) => (
                <div key={i} className="text-center">
                  <div className="text-xs text-gray-600 mb-1">{month}</div>
                  <div
                    className="h-16 bg-gradient-to-t from-red-500 to-orange-300 rounded-sm relative"
                    style={{ opacity: Math.min(1, analysis.monthlyLosses[i] / 15) }}
                    title={`${analysis.monthlyLosses[i].toFixed(1)}%`}
                  >
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                      {analysis.monthlyLosses[i].toFixed(0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedShadingEditor;
