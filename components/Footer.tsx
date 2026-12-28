
import React from 'react';

const Footer: React.FC = () => {
    return (
        <footer className="bg-white shadow-inner py-4 mt-auto">
            <div className="container mx-auto text-center text-sm text-slate-500">
                <p>&copy; {new Date().getFullYear()} NIK Data Entry Assistant. Dibuat untuk efisiensi.</p>
            </div>
        </footer>
    );
};

export default Footer;
