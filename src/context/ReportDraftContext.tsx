import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { DamageType, Severity } from "../data/damageTypes";
import type { Coordinates } from "../types/location";

export type ReportDocument = {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
};

export type ReportDraft = {
  building: string;
  room: string;
  damageType: DamageType | "";
  severity: Severity | "";
  description: string;
  photoUris: string[];
  document: ReportDocument | null;
  coordinates: Coordinates | null;
};

type ReportDraftContextValue = {
  draft: ReportDraft;
  updateDraft: (values: Partial<ReportDraft>) => void;
  setRoomFromSelection: (building: string, room: string) => void;
  clearDraft: () => void;
};

const createEmptyDraft = (): ReportDraft => ({
  building: "",
  room: "",
  damageType: "",
  severity: "",
  description: "",
  photoUris: [],
  document: null,
  coordinates: null,
});

const ReportDraftContext = createContext<ReportDraftContextValue | undefined>(
  undefined
);

export function ReportDraftProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [draft, setDraft] = useState<ReportDraft>(createEmptyDraft);

  const updateDraft = useCallback((values: Partial<ReportDraft>) => {
    setDraft((current) => ({ ...current, ...values }));
  }, []);

  const setRoomFromSelection = useCallback(
    (building: string, room: string) => {
      updateDraft({ building, room });
    },
    [updateDraft]
  );

  const clearDraft = useCallback(() => {
    setDraft(createEmptyDraft());
  }, []);

  const value = useMemo(
    () => ({ draft, updateDraft, setRoomFromSelection, clearDraft }),
    [draft, updateDraft, setRoomFromSelection, clearDraft]
  );

  return (
    <ReportDraftContext.Provider value={value}>
      {children}
    </ReportDraftContext.Provider>
  );
}

export function useReportDraft() {
  const context = useContext(ReportDraftContext);
  if (!context) {
    throw new Error(
      "useReportDraft harus digunakan di dalam ReportDraftProvider."
    );
  }
  return context;
}
