import { useContext } from 'react';
import { OfficerCentreContext } from '../context/officerCentreStore';

export function useOfficerCentre() {
  const ctx = useContext(OfficerCentreContext);
  if (!ctx) throw new Error('useOfficerCentre must be used inside OfficerLayout');
  return ctx;
}