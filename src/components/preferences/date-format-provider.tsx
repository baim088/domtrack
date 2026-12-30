"use client";

import * as React from "react";
import type { DateFormatPreference } from "@/types/database.types";
import { formatDateID } from "@/lib/format";

interface DateFormatContextValue {
  dateFormat: DateFormatPreference;
  setDateFormat: (next: DateFormatPreference) => void;
  formatDate: (dateStr: string) => string;
}

const DEFAULT_VALUE: DateFormatContextValue = {
  dateFormat: "dd MMM yyyy",
  setDateFormat: () => {},
  formatDate: (dateStr: string) => formatDateID(dateStr, "dd MMM yyyy"),
};

const DateFormatContext = React.createContext<DateFormatContextValue>(DEFAULT_VALUE);

export function DateFormatProvider({
  initialFormat,
  children,
}: {
  initialFormat: DateFormatPreference;
  children: React.ReactNode;
}) {
  const [dateFormat, setDateFormat] = React.useState<DateFormatPreference>(initialFormat);

  React.useEffect(() => {
    setDateFormat(initialFormat);
  }, [initialFormat]);

  const formatDate = React.useCallback(
    (dateStr: string) => formatDateID(dateStr, dateFormat),
    [dateFormat]
  );

  const value = React.useMemo(
    () => ({ dateFormat, setDateFormat, formatDate }),
    [dateFormat, formatDate]
  );

  return <DateFormatContext.Provider value={value}>{children}</DateFormatContext.Provider>;
}

export function useDateFormat() {
  return React.useContext(DateFormatContext);
}
