"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Input, Label } from "@/components/ui/input";

function getTimeGreeting(hour: number): string {
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function DashboardGreeting({ userName }: { userName: string }) {
  const [greeting, setGreeting] = React.useState("Halo");

  React.useEffect(() => {
    setGreeting(getTimeGreeting(new Date().getHours()));
  }, []);

  return (
    <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
      {greeting}, {userName}
    </h1>
  );
}

export function DashboardMonthPicker({ month }: { month: string }) {
  const router = useRouter();

  const handleMonthChange = (value: string) => {
    if (!value) return;
    router.push(`/?month=${value}`);
  };

  return (
    <div className="min-w-0 max-w-full">
      <Label htmlFor="dash-month" className="mb-1">
        Periode
      </Label>
      <Input
        id="dash-month"
        type="month"
        value={month}
        onChange={(e) => handleMonthChange(e.target.value)}
        className="w-44 sm:w-48"
      />
    </div>
  );
}
