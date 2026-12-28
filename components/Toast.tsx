
import React, { useEffect, useState } from 'react';
import { XCircleIcon } from './Icons';

interface ToastProps {
    message: string;
    type: 'success' | 'error' | 'info';
    onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(true);
        const timer = setTimeout(() => {
            handleClose();
        }, 3000);
        return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [message, type]);

    const handleClose = () => {
        setVisible(false);
        setTimeout(onClose, 300); // Wait for fade-out transition
    };

    const baseClasses = 'fixed bottom-5 right-5 flex items-center p-4 rounded-lg shadow-xl text-white transition-all duration-300 transform';
    const typeClasses = {
        success: 'bg-emerald-500',
        error: 'bg-rose-500',
        info: 'bg-sky-500',
    };
    const visibilityClasses = visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5';

    return (
        <div className={`${baseClasses} ${typeClasses[type]} ${visibilityClasses}`}>
            <div className="flex-grow">{message}</div>
            <button onClick={handleClose} className="ml-4 -mr-1 p-1 rounded-full hover:bg-black/20">
                <XCircleIcon className="h-5 w-5" />
            </button>
        </div>
    );
};

export default Toast;
