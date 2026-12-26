import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { t } from '../utils/settings';

/** Back to wherever they came from, or to `fallback` when this page was opened directly. */
export const useGoBack = (fallback = '/') => {
  const navigate = useNavigate();
  const { key } = useLocation();
  return () => (key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1));
};

export const BackButton: React.FC<{ fallback?: string; className?: string }> = ({ fallback, className = '' }) => (
  <button type="button" onClick={useGoBack(fallback)} aria-label={t('Kembali', 'Back')} className={`btn w-11 px-0 ${className}`}>
    <ChevronLeft className="size-5" aria-hidden="true" />
  </button>
);
