import React from 'react';

const KIT_TYPE_CONFIG = {
    fever_kit:      { label: 'Fever Kit',      color: 'bg-orange-100 text-orange-700 border-orange-200' },
    diabetes_kit:   { label: 'Diabetes Kit',   color: 'bg-blue-100 text-blue-700 border-blue-200' },
    first_aid_kit:  { label: 'First Aid Kit',  color: 'bg-red-100 text-red-700 border-red-200' },
    bp_care_kit:    { label: 'BP Care Kit',    color: 'bg-purple-100 text-purple-700 border-purple-200' },
    wound_care_kit: { label: 'Wound Care Kit', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
    general_kit:    { label: 'General Kit',    color: 'bg-teal-100 text-teal-700 border-teal-200' },
    other:          { label: 'Other',           color: 'bg-gray-100 text-gray-700 border-gray-200' },
};

const KitTypeBadge = ({ kitType }) => {
    const config = KIT_TYPE_CONFIG[kitType] || KIT_TYPE_CONFIG['other'];
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border uppercase tracking-wider ${config.color}`}>
            {config.label}
        </span>
    );
};

export { KIT_TYPE_CONFIG };
export default KitTypeBadge;
