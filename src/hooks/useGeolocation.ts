import { useState, useCallback } from 'react';
import { LocationCoordinates } from '../types';
import { t } from '../utils/settings';

export interface GeolocationState {
  coordinates: LocationCoordinates | null;
  loading: boolean;
  error: string | null;
  errorCode: 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'NOT_SUPPORTED' | null;
}

export const useGeolocation = () => {
  const [state, setState] = useState<GeolocationState>({
    coordinates: null,
    loading: false,
    error: null,
    errorCode: null,
  });

  const getCurrentLocation = useCallback((): Promise<LocationCoordinates> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const errorMsg = t('Browser ini tak menyokong lokasi.', 'This browser doesn’t support location.');
        setState({
          coordinates: null,
          loading: false,
          error: errorMsg,
          errorCode: 'NOT_SUPPORTED',
        });
        reject(new Error(errorMsg));
        return;
      }

      setState((prev) => ({ ...prev, loading: true, error: null, errorCode: null }));

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: LocationCoordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setState({
            coordinates: coords,
            loading: false,
            error: null,
            errorCode: null,
          });
          resolve(coords);
        },
        (error) => {
          let errorMsg = t('Lokasi kau tak dapat dicari.', 'Your location couldn’t be found.');
          let code: GeolocationState['errorCode'] = 'POSITION_UNAVAILABLE';

          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMsg = t('Akses lokasi tak dibenarkan. Benarkan dalam tetapan browser untuk guna lokasi kau.', 'Location access is off. Allow it in your browser settings to use your location.');
              code = 'PERMISSION_DENIED';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMsg = t('Lokasi tak dapat dibaca sekarang. Cuba lagi sebentar lagi.', 'Your location isn’t available right now. Try again shortly.');
              code = 'POSITION_UNAVAILABLE';
              break;
            case error.TIMEOUT:
              errorMsg = t('Lokasi mengambil masa terlalu lama. Cuba lagi.', 'Finding your location took too long. Try again.');
              code = 'TIMEOUT';
              break;
          }

          setState({
            coordinates: null,
            loading: false,
            error: errorMsg,
            errorCode: code,
          });
          reject(new Error(errorMsg));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  const clearLocationError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null, errorCode: null }));
  }, []);

  return {
    ...state,
    getCurrentLocation,
    clearLocationError,
  };
};
