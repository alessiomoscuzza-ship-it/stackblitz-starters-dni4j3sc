import React from 'react';
import type { ScenarioInput } from '../../types';

interface Page1CustomerDataProps {
  inputData: ScenarioInput;
  onChange: (updates: Partial<ScenarioInput>) => void;
}

const Page1CustomerData: React.FC<Page1CustomerDataProps> = ({ inputData, onChange }) => {
  const handleCustomerChange = (field: keyof ScenarioInput['customer'], value: string) => {
    onChange({
      customer: {
        ...inputData.customer,
        [field]: value,
      },
    });
  };

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Dati Cliente</h2>
        <p className="text-gray-600">Inserisci le informazioni del cliente per il preventivo</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nome/Ragione Sociale *
          </label>
          <input
            type="text"
            value={inputData.customer.name}
            onChange={(e) => handleCustomerChange('name', e.target.value)}
            placeholder="Mario Rossi"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={inputData.customer.email}
            onChange={(e) => handleCustomerChange('email', e.target.value)}
            placeholder="mario.rossi@email.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Telefono
          </label>
          <input
            type="tel"
            value={inputData.customer.phone}
            onChange={(e) => handleCustomerChange('phone', e.target.value)}
            placeholder="+39 333 1234567"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Partita IVA / Codice Fiscale
          </label>
          <input
            type="text"
            value={inputData.customer.vatNumber}
            onChange={(e) => handleCustomerChange('vatNumber', e.target.value)}
            placeholder="IT12345678901"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Indirizzo
          </label>
          <input
            type="text"
            value={inputData.customer.address}
            onChange={(e) => handleCustomerChange('address', e.target.value)}
            placeholder="Via Roma 123"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Città
          </label>
          <input
            type="text"
            value={inputData.customer.city}
            onChange={(e) => handleCustomerChange('city', e.target.value)}
            placeholder="Roma"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            CAP
          </label>
          <input
            type="text"
            value={inputData.customer.zipCode}
            onChange={(e) => handleCustomerChange('zipCode', e.target.value)}
            placeholder="00100"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent"
          />
        </div>
      </div>

      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          <strong>Nota:</strong> I dati inseriti verranno utilizzati per generare il preventivo finale.
          Solo il nome è obbligatorio per procedere.
        </p>
      </div>
    </div>
  );
};

export default Page1CustomerData;
