import React from 'react';
import { Link } from 'react-router-dom';

export const NotFound: React.FC = () => (
  <div className="mx-auto max-w-md px-4 py-20 text-center">
    <h1 className="text-2xl font-bold">Tempat ni dah tiada</h1>
    <p className="mt-2 mb-5 text-muted">Mungkin ada yang sudah memadamnya.</p>
    <Link to="/" className="btn btn-primary">Lihat semua tempat</Link>
  </div>
);
