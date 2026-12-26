import React from 'react';
import { Link } from 'react-router-dom';
import { t } from '../utils/settings';

export const NotFound: React.FC = () => (
  <div className="mx-auto max-w-md px-4 py-20 text-center">
    <h1 className="text-2xl font-bold">{t('Tempat ni dah tiada', 'This place isn’t here any more')}</h1>
    <p className="mt-2 mb-5 text-muted">{t('Mungkin ada yang sudah memadamnya.', 'Someone may have deleted it.')}</p>
    <Link to="/" className="btn btn-primary">{t('Lihat semua tempat', 'See all places')}</Link>
  </div>
);
