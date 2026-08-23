"use client";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Shield, Clock, Globe, KeyRound } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Toggle } from "@/components/ui/toggle";
import { Skeleton } from "@/components/ui/feedback";
import { profileApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";
import type { ProfileData } from "@/types";

export default function ProfilePage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: profileApi.get,
  });
  const [form, setForm] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const save = useMutation({
    mutationFn: (body: Partial<ProfileData>) => profileApi.update(body),
    onSuccess: (next) => {
      setForm(next);
      qc.invalidateQueries({ queryKey: ["profile"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  if (isLoading || !form) {
    return (
      <>
        <TopBar title="Profile" />
        <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-4">
          <Skeleton className="h-32 w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </>
    );
  }

  function update<K extends keyof ProfileData>(key: K, value: ProfileData[K]) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  const initials =
    (form.name?.trim()?.[0] ?? form.email[0] ?? "?").toUpperCase();

  return (
    <>
      <TopBar title="Profile" subtitle="Your account information." />
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
        {/* Profile Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div className="relative">
                <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary to-indigo-500 grid place-items-center text-white text-2xl font-semibold shadow-[0_8px_24px_-6px_rgba(108,60,255,0.5)]">
                  {initials}
                </div>
                <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-success border-2 border-card grid place-items-center">
                  <span className="h-2 w-2 rounded-full bg-white" />
                </div>
              </div>
              <div className="text-center sm:text-left">
                <h2 className="text-lg font-semibold tracking-tight">
                  {form.name || form.email}
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">{form.email}</p>
                <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                  <Badge tone="primary" dot>
                    {form.plan}
                  </Badge>
                  <Badge tone="success" dot>
                    Active
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Two-column cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Account Info */}
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>Update your personal details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Name</Label>
                <Input
                  id="p-name"
                  value={form.name ?? ""}
                  onChange={(e) => update("name", e.target.value || null)}
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-email">Email</Label>
                <Input id="p-email" value={form.email} disabled />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-lang">Language</Label>
                <Select
                  id="p-lang"
                  value={form.language ?? "en"}
                  onChange={(e) => update("language", e.target.value)}
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                  <option value="hi">Hindi</option>
                  <option value="zh">Chinese</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-tz">Timezone</Label>
                <Input
                  id="p-tz"
                  value={form.timezone ?? ""}
                  onChange={(e) => update("timezone", e.target.value || null)}
                  placeholder="UTC"
                />
              </div>
            </CardContent>
          </Card>

          {/* Preferences */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Preferences</CardTitle>
                <CardDescription>Customize your experience.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <ToggleRow
                  label="Markdown rendering"
                  value={true}
                  onChange={() => {}}
                />
                <ToggleRow
                  label="Auto-save"
                  value={true}
                  onChange={() => {}}
                />
                <ToggleRow
                  label="Suggestions"
                  value={true}
                  onChange={() => {}}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-success/10 text-success grid place-items-center">
                      <Globe className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Current session</p>
                      <p className="text-xs text-muted-foreground">This browser</p>
                    </div>
                  </div>
                  <Badge tone="success" dot>
                    Active
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Save */}
        <div className="flex items-center justify-end gap-3">
          {error && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
              <p className="text-xs text-destructive">{error}</p>
            </div>
          )}
          {saved && <p className="text-xs text-success font-medium">✓ Saved</p>}
          <Button
            variant="gradient"
            onClick={() => save.mutate(form)}
            loading={save.isPending}
          >
            <Save className="h-4 w-4 mr-1.5" />
            Save changes
          </Button>
        </div>
      </div>
    </>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <p className="text-sm">{label}</p>
      <Toggle checked={value} onChange={onChange} label={label} />
    </div>
  );
}
