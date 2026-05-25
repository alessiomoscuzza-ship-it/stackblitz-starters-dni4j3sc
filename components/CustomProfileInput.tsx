import React, { useMemo } from 'react';

interface CustomProfileInputProps {
  percentages: number[];
  setPercentages: (percentages: number[]) => void;
}

const CustomProfileInput: React.FC<CustomProfileInputProps> = ({ percentages, setPercentages }) => {
  const handlePercentageChange = (hour: number, value: string) => {
    const newPercentages = [...percentages];
    newPercentages[hour] = parseFloat(value) || 0;
    setPercentages(newPercentages);
  };

  const total = useMemo(() => percentages.reduce((sum, p) => sum + p, 0), [percentages]);

  return (
    <div className="md:col-span-2 p-4 border rounded-md bg-gray-50">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-medium text-gray-800">Profilo Orario Personalizzato (% consumo)</h4>
        <p className={`text-sm font-bold ${Math.abs(total - 100) < 0.1 ? 'text-green-600' : 'text-red-600'}`}>
          Totale: {total.toFixed(1)}%
        </p>
      </div>
      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
        {percentages.map((p, hour) => (
          <div key={hour} className="flex flex-col items-center">
            <label className="text-xs text-gray-500">{hour}:00</label>
            <input
              type="number"
              value={p}
              onChange={(e) => handlePercentageChange(hour, e.target.value)}
              className="w-full text-center p-1 border border-gray-300 rounded-md text-sm"
              step="0.1"
            />
          </div>
        ))}
      </div>
      {Math.abs(total - 100) > 0.1 && (
        <p className="text-xs text-center text-red-600 mt-2">La somma delle percentuali deve essere 100%.</p>
      )}
    </div>
  );
};

export default CustomProfileInput;
