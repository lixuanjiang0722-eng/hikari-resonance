import { useCallback, useEffect, useRef, useState } from "react";
import { settingsGateway, type SettingsGateway } from "../data/settings";
import { defaultPreferences, type AppPreferences, type AppSettings } from "../domain/settings";

export function useAppSettings(gateway: SettingsGateway = settingsGateway) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const saveLock = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void gateway.get().then(
      (stored) => {
        if (active) {
          setSettings(stored);
          setLoadError(null);
          setLoading(false);
        }
      },
      () => {
        if (active) {
          setLoadError("暂时无法读取应用设置，使用默认偏好。你可以在设置页面重试。");
          setLoading(false);
        }
      },
    );
    return () => { active = false; };
  }, [gateway, attempt]);

  const save = useCallback(async (input: AppPreferences): Promise<AppSettings> => {
    if (saveLock.current) throw new Error("设置正在保存，请稍候。");
    saveLock.current = true;
    setSaving(true);
    try {
      const stored = await gateway.update(input);
      setSettings(stored);
      setLoadError(null);
      return stored;
    } catch {
      // Reconcile with SQLite after any uncertain/failed write, never apply the draft optimistically.
      try {
        setSettings(await gateway.get());
        setLoadError(null);
      } catch {
        setLoadError("无法确认数据库中的设置，仍使用上次确认的偏好，请重新读取后重试。");
      }
      throw new Error("设置未能确认保存，修改内容已保留，请重试。");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }, [gateway]);

  return {
    settings,
    preferences: settings ?? defaultPreferences,
    loading,
    saving,
    loadError,
    save,
    reload: () => { if (!saveLock.current) setAttempt((value) => value + 1); },
  };
}
