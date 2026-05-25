import React, { useState } from 'react';
import { Diagram, NodeType } from '../types';
import type { CEISchemaLayout } from '../engine/ceiSchemaGenerator';

interface DiagramRendererProps {
  diagram: Diagram;
  ceiSchema?: CEISchemaLayout;
}

const getNodeIcon = (type: NodeType): string => {
  const icons: Record<NodeType, string> = {
    pv_string: '☀️',
    combiner: '🔗',
    dc_disconnect: '🔌',
    inverter: '⚡',
    battery: '🔋',
    ac_breaker: '🔒',
    main_panel: '📊',
    grid: '🏭',
  };
  return icons[type] || '⚫';
};

const getNodeColor = (type: NodeType): string => {
  const colors: Record<NodeType, string> = {
    pv_string: 'bg-blue-100 border-blue-300',
    combiner: 'bg-purple-100 border-purple-300',
    dc_disconnect: 'bg-yellow-100 border-yellow-300',
    inverter: 'bg-green-100 border-green-300',
    battery: 'bg-orange-100 border-orange-300',
    ac_breaker: 'bg-red-100 border-red-300',
    main_panel: 'bg-gray-100 border-gray-300',
    grid: 'bg-gray-200 border-gray-400',
  };
  return colors[type] || 'bg-gray-100 border-gray-300';
};

export const DiagramRenderer: React.FC<DiagramRendererProps> = ({ diagram, ceiSchema }) => {
  const [viewMode, setViewMode] = useState<'logical' | 'cei'>('cei');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-gray-800">Schema Unifilare</h4>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('cei')}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
              viewMode === 'cei'
                ? 'bg-brand-blue text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Schema CEI (Vettoriale)
          </button>
          <button
            onClick={() => setViewMode('logical')}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
              viewMode === 'logical'
                ? 'bg-brand-blue text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Vista Logica
          </button>
          {viewMode === 'cei' && ceiSchema && (
            <button
              onClick={() => {
                const blob = new Blob([ceiSchema.svg], { type: 'image/svg+xml' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'schema_unifilare_cei.svg';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-4 py-2 bg-green-600 text-white rounded text-sm font-medium hover:bg-green-700 transition-colors"
            >
              Scarica SVG
            </button>
          )}
        </div>
      </div>

      {viewMode === 'cei' && ceiSchema ? (
        <div className="border border-gray-300 rounded-lg overflow-auto bg-white p-4">
          <div dangerouslySetInnerHTML={{ __html: ceiSchema.svg }} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            {diagram.nodes.map((node) => (
              <div
                key={node.id}
                className={`border-2 rounded-lg p-3 min-w-[150px] ${getNodeColor(node.type)}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl">{getNodeIcon(node.type)}</span>
                  <span className="font-medium text-sm">{node.label}</span>
                </div>
                {node.meta && Object.keys(node.meta).length > 0 && (
                  <div className="text-xs text-gray-600 mt-2 space-y-1">
                    {Object.entries(node.meta).map(([key, value]) => (
                      <div key={key}>
                        <span className="font-medium">{key}:</span> {value}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h5 className="font-semibold text-gray-800 mb-2">Connessioni</h5>
            <div className="space-y-1 text-sm text-gray-700">
              {diagram.edges.map((edge, idx) => (
                <div key={idx}>
                  {edge.from} → {edge.to}
                  {edge.meta?.dc_bus && <span className="ml-2 text-xs text-orange-600">(Bus DC)</span>}
                </div>
              ))}
            </div>
          </div>

          {diagram.legend.notes.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h5 className="font-semibold text-gray-800 mb-2">Note Progettuali</h5>
              <ul className="space-y-1 text-sm text-gray-700 list-disc list-inside">
                {diagram.legend.notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
