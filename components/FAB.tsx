import React from 'react';

interface FABProps {
  icon?: React.ReactNode;
  label?: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

const FAB: React.FC<FABProps> = ({
  icon,
  label,
  onClick,
  variant = 'primary',
  disabled = false,
}) => {
  const defaultIcon = (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  );

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`fab ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${
        variant === 'secondary' ? 'bg-brand-green' : ''
      }`}
      aria-label={label || 'Action button'}
      title={label}
    >
      {icon || defaultIcon}
    </button>
  );
};

export default FAB;
