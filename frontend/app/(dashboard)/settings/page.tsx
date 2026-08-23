"use client";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, AlertTriangle, Download, Trash2 } from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/feedback";
import { settingsApi } from "@/lib/endpoints";
import { apiErrorMessage } from "@/lib/api";
import type { SettingsData } from "@/types";

type SettingsTab = "general" | "model" | "data" | "security" | "notifications";

const tabItems = [
  { value: "general" as SettingsTab, label: "General" },
  { value: "model" as SettingsTab, label: "Model" },
  { value: "data" as SettingsTab, label: "Data & Storage" },
  { value: "security" as SettingsTab, label: "Security" },
  { value: "notifications" as SettingsTab, label: "Notifications" },
];

export default function SettingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: settingsApi.get,
  });
  const [form, setForm] = useState<SettingsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const save = useMutation({
    mutationFn: (body: Partial<SettingsData>) => settingsApi.update(body),
    onSuccess: (next) => {
      setForm(next);
      qc.invalidateQueries({ queryKey: ["settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
    onError: (e) => setError(apiErrorMessage(e)),
  });

  if (isLoading || !form) {
    return (
      <>
        <TopBar title="Settings" />
        <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-4">
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </>
    );
  }

  function update<K extends keyof SettingsData>(key: K, value: SettingsData[K]) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  return (
    <>
      <TopBar title="Settings" subtitle="Personalize your assistant." />
      <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
        <Tabs items={tabItems} value={activeTab} onValueChange={(v) => setActiveTab(v as SettingsTab)} />

        {activeTab === "general" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Assistant</CardTitle>
                <CardDescription>{"Configure your AI assistant's basic settings."}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Row label="Assistant name">
                  <Input
                    value={form.assistant_name ?? ""}
                    onChange={(e) => update("assistant_name", e.target.value || null)}
                    placeholder="Nexus"
                  />
                </Row>
                <Row label="Language">
                  <Select
                    value={form.default_language ?? "en"}
                    onChange={(e) => update("default_language", e.target.value)}
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="hi">Hindi</option>
                    <option value="zh">Chinese</option>
                  </Select>
                </Row>
                <Row label="Timezone">
                  <Input
                    value={form.timezone ?? ""}
                    onChange={(e) => update("timezone", e.target.value || null)}
                    placeholder="UTC"
                  />
                </Row>
                <Row label="Date format">
                  <Select
                    value={form.date_format ?? "iso"}
                    onChange={(e) => update("date_format", e.target.value)}
                  >
                    <option value="iso">ISO (YYYY-MM-DD)</option>
                    <option value="us">US (MM/DD/YYYY)</option>
                    <option value="eu">EU (DD/MM/YYYY)</option>
                  </Select>
                </Row>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize the look and feel.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Row label="Theme">
                  <Select
                    value={form.theme ?? "dark"}
                    onChange={(e) => update("theme", e.target.value)}
                  >
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                    <option value="system">System</option>
                  </Select>
                </Row>
                <Row label="Primary color">
                  <Input
                    value={form.primary_color ?? ""}
                    onChange={(e) => update("primary_color", e.target.value || null)}
                    placeholder="#7C3AED"
                  />
                </Row>
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === "model" && (
          <Card>
            <CardHeader>
              <CardTitle>Behavior</CardTitle>
              <CardDescription>Control how the assistant responds.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ToggleRow
                label="Enable markdown"
                hint="Render formatted text in messages."
                value={form.enable_markdown}
                onChange={(v) => update("enable_markdown", v)}
              />
              <ToggleRow
                label="Code highlighting"
                hint="Apply syntax highlighting to code blocks."
                value={form.enable_code_highlight}
                onChange={(v) => update("enable_code_highlight", v)}
              />
              <ToggleRow
                label="Show suggestions"
                hint="Surface prompt ideas in the chat composer."
                value={form.show_suggestions}
                onChange={(v) => update("show_suggestions", v)}
              />
            </CardContent>
          </Card>
        )}

        {activeTab === "data" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Data & Storage</CardTitle>
                <CardDescription>Manage your data and export options.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ToggleRow
                  label="Auto-save messages"
                  hint="Persist every turn automatically."
                  value={form.auto_save}
                  onChange={(v) => update("auto_save", v)}
                />
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Export data</p>
                    <p className="text-xs text-muted-foreground">Download all your conversations and data.</p>
                  </div>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-1.5" />
                    Export
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>These actions are irreversible.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">Delete all data</p>
                    <p className="text-xs text-muted-foreground">
                      Permanently remove all conversations, documents, and settings.
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (confirm("Are you sure? This action cannot be undone.")) {
                        // Future: delete account API
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-1.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === "security" && (
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Manage your account security settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium">Change password</p>
                  <p className="text-xs text-muted-foreground">Update your account password.</p>
                </div>
                <Button variant="outline" size="sm">
                  Change
                </Button>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium">Active sessions</p>
                  <p className="text-xs text-muted-foreground">{"Manage where you're signed in."}</p>
                </div>
                <Button variant="outline" size="sm">
                  View
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "notifications" && (
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>{"Choose what you'd like to be notified about."}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ToggleRow
                label="Email notifications"
                hint="Receive updates about your workspace."
                value={true}
                onChange={() => {}}
              />
              <ToggleRow
                label="Usage alerts"
                hint="Get notified when approaching limits."
                value={true}
                onChange={() => {}}
              />
              <ToggleRow
                label="Document processing"
                hint="Notify when documents finish processing."
                value={false}
                onChange={() => {}}
              />
            </CardContent>
          </Card>
        )}

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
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

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:items-center">
      <Label className="text-sm">{label}</Label>
      <div className="sm:col-span-2">{children}</div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
      </div>
      <Toggle checked={value} onChange={onChange} label={label} />
    </div>
  );
}
