import { useCallback, useRef, useState } from "react";
import { uniqueFields, type MetadataField } from "../components/ip-type-fields.js";

/** The links and details of a new NFT, which the form asks for in two places. */
export function useMetadataFields() {
  const links = useRef<MetadataField[]>([]);
  const details = useRef<MetadataField[]>([]);
  const [resetKey, setResetKey] = useState(0);
  const setLinks = useCallback((fields: MetadataField[]) => { links.current = fields; }, []);
  const setDetails = useCallback((fields: MetadataField[]) => { details.current = fields; }, []);
  const read = useCallback(() => uniqueFields([...links.current, ...details.current]), []);
  const reset = useCallback(() => {
    links.current = [];
    details.current = [];
    setResetKey((key) => key + 1);
  }, []);
  /** `resetKey` is the key of both field groups, so that `reset` empties them. */
  return { resetKey, setLinks, setDetails, read, reset };
}
