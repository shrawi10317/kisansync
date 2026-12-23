import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { OfficerCentreContext } from './officerCentreStore';

export default function OfficerCentreProvider({ children }) {
  const [centres, setCentres] = useState([]);
  const [centreId, setCentreId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/officer/centres')
      .then((res) => {
        setCentres(res.data.centres);
        if (res.data.centres.length) setCentreId(res.data.centres[0].id);
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load your centres'))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({ centres, centreId, setCentreId, centre: centres.find((c) => c.id === centreId) || null, loading, error }),
    [centres, centreId, loading, error]
  );
  return <OfficerCentreContext.Provider value={value}>{children}</OfficerCentreContext.Provider>;
}