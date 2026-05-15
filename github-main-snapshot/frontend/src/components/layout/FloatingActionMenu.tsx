import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Calendar, Users, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../../hooks/usePermissions';

const FloatingActionMenu: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { canCreateRdv } = usePermissions();

    if (!canCreateRdv()) return null;

    const actions = [
        {
            label: t('dashboard.new_rdv'),
            icon: Calendar,
            onClick: () => {
                navigate('/appointments/new');
                setIsOpen(false);
            },
            color: 'bg-primary-600',
        },
        {
            label: t('dashboard.new_patient'),
            icon: Users,
            onClick: () => {
                navigate('/patients/new');
                setIsOpen(false);
            },
            color: 'bg-teal-600',
        },
    ];

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
            {/* Action Buttons */}
            <div className={`flex flex-col items-end gap-3 transition-all duration-300 ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                {actions.map((action, index) => (
                    <div key={index} className="flex items-center gap-3 group">
                        <span className="bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 px-3 py-1.5 rounded-xl text-sm font-bold shadow-lg border border-gray-100 dark:border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                            {action.label}
                        </span>
                        <button
                            onClick={action.onClick}
                            className={`${action.color} text-white p-4 rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all`}
                        >
                            <action.icon className="w-6 h-6" />
                        </button>
                    </div>
                ))}
            </div>

            {/* Main Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    relative group flex items-center justify-center p-4 rounded-full transition-all duration-300 shadow-xl overflow-hidden
                    ${isOpen ? 'bg-slate-800 rotate-90 scale-95 shadow-md' : 'bg-gradient-to-br from-primary-500 to-indigo-600 hover:shadow-primary-400/50 hover:scale-110 active:scale-95'}
                `}
            >
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-full"></div>
                {isOpen ? (
                    <X className="w-7 h-7 text-white relative z-10 transition-transform duration-300" />
                ) : (
                    <Plus className="w-8 h-8 text-white relative z-10 group-hover:rotate-180 transition-transform duration-500" strokeWidth={2.5} />
                )}
            </button>
        </div>
    );
};

export default FloatingActionMenu;
