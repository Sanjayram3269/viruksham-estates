// React hook for attribution capture (client-side)
// Initializes attribution on mount and provides attribution data

import { useEffect, useState } from "react";
import {
  initializeAttribution,
  getAttributionForServer,
  AttributionData,
  loadExistingAttribution,
} from "./capture";

export function useAttribution() {
  const [attribution, setAttribution] = useState<AttributionData | null>(null);

  useEffect(() => {
    initializeAttribution();
    const timer = setTimeout(() => {
      setAttribution(loadExistingAttribution());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  return {
    attribution,
    getAttributionForServer,
  };
}
