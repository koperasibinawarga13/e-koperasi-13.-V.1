import React from 'react';

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  iconBgColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, iconBgColor }) => {
  const isNegative = value.includes('(') || value.includes('-');

  return (
    <div className="stat-card bg-surface">
      <div className={`stat-card-icon rounded-xl text-white ${iconBgColor}`}>
        {icon}
      </div>
      <div>
        <p className="stat-card-label">{title}</p>
        <p className={`stat-card-value ${isNegative ? 'text-red-400' : 'text-dark'}`}>{value}</p>
      </div>
    </div>
  );
};

export default StatCard;