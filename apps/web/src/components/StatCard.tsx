import React from "react";

const StatCard = ({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  accent: string;
}) => (
  <div className="relative overflow-hidden rounded-xl border border-customgreys-darkGrey bg-customgreys-secondarybg p-5">
    <div className={`absolute right-0 top-0 h-16 w-16 rounded-bl-full opacity-10 ${accent}`} />
    <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-opacity-15 ${accent}`}>
      <Icon size={16} className={accent.replace("bg-", "text-")} />
    </div>
    <p className="text-2xl font-semibold text-white-100">{value}</p>
    <p className="mt-1 text-xs uppercase tracking-wide text-customgreys-dirtyGrey">{label}</p>
  </div>
);

export default StatCard;
