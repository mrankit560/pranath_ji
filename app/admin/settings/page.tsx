"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { store } from "@/lib/data/store";
import { SiteSettings, AdminCredentials } from "@/lib/data/types";
import { useI18n } from "@/lib/i18n/context";
import {
  Settings,
  Save,
  CheckCircle,
  Sparkles,
  Shield,
  Key,
  User,
  Mail,
  Lock,
  AlertCircle,
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

export default function AdminSettingsPage() {
  const { language } = useI18n();
  const isEn = language === "en";

  const [settings, setSettings] = useState<SiteSettings>(store.getSettings());
  const [adminCreds, setAdminCreds] = useState<AdminCredentials>(store.getAdminCredentials());

  const [toast, setToast] = useState(false);
  const [authToast, setAuthToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Security Credentials form state
  const [username, setUsername] = useState(adminCreds.username || "admin");
  const [adminEmail, setAdminEmail] = useState(adminCreds.email || "admin@sadhaulidham.com");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setSettings(store.getSettings());
      const updatedCreds = store.getAdminCredentials();
      setAdminCreds(updatedCreds);
      setUsername(updatedCreds.username);
      setAdminEmail(updatedCreds.email);
    });
    return () => unsub();
  }, []);

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setIsSaving(true);
    store.updateSettings(settings);
    const ok = await store.saveToStorage("prannath_settings_v2", settings);
    setIsSaving(false);
    if (ok) {
      setToast(true);
      setTimeout(() => setToast(false), 2500);
    } else {
      setSaveError(
        isEn
          ? "Failed to save settings to server database."
          : "सेटिंग्स सर्वर डेटाबेस में सेव नहीं हो सकीं।"
      );
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const cleanUser = username.trim();
    const cleanEmail = adminEmail.trim();

    if (!cleanUser) {
      setAuthError(isEn ? "Username cannot be empty" : "यूज़रनेम खाली नहीं हो सकता");
      return;
    }

    if (newPassword) {
      if (!currentPassword) {
        setAuthError(
          isEn
            ? "Please enter your current password to set a new password"
            : "नया पासवर्ड सेट करने के लिए कृपया वर्तमान पासवर्ड दर्ज करें"
        );
        return;
      }
      const currentValid = await store.verifyAdminCredentials(
        adminCreds.username || cleanUser,
        currentPassword
      );
      if (!currentValid) {
        setAuthError(
          isEn
            ? "Current password is incorrect"
            : "वर्तमान पासवर्ड गलत है"
        );
        return;
      }
      if (newPassword.length < 5) {
        setAuthError(
          isEn
            ? "New password must be at least 5 characters long"
            : "नया पासवर्ड कम से कम 5 अक्षरों का होना चाहिए"
        );
        return;
      }
      if (newPassword !== confirmPassword) {
        setAuthError(
          isEn ? "New passwords do not match" : "नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते"
        );
        return;
      }
    }

    setIsSaving(true);
    store.updateAdminCredentials({
      username: cleanUser,
      email: cleanEmail,
      ...(newPassword ? { password: newPassword } : {}),
    });
    const ok = await store.saveToStorage(
      "prannath_admin_credentials_v2",
      store.getAdminCredentials()
    );
    setIsSaving(false);

    if (!ok) {
      setAuthError(
        isEn
          ? "Failed to save credentials to server database."
          : "क्रेडेंशियल्स सर्वर डेटाबेस में सेव नहीं हो सके।"
      );
      return;
    }

    setAuthToast(true);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setTimeout(() => setAuthToast(false), 3000);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-gold-gradient font-spiritual-heading">
            {isEn ? "Portal & Settings" : "पोर्टल एवं सेटिंग्स"}
          </h1>
          <p className="text-xs text-ink/60 mt-1">
            {isEn
              ? "Manage admin security credentials, official contact details, address, and social links"
              : "एडमिन सुरक्षा क्रेडेंशियल्स, आधिकारिक संपर्क विवरण, आश्रम पता एवं सोशल मीडिया लिंक्स प्रबंधित करें"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/contact"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-card border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isEn ? "View Contacts on Site ↗" : "संपर्क देखें ↗"}</span>
          </Link>

          {(toast || authToast) && (
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 animate-fade-in">
              <CheckCircle className="w-4 h-4" />
              {isEn ? "Saved to server!" : "सर्वर डेटाबेस में सुरक्षित!"}
            </span>
          )}
          {saveError && (
            <span className="text-xs font-bold text-red-700 flex items-center gap-1 animate-fade-in">
              <AlertCircle className="w-4 h-4" />
              {saveError}
            </span>
          )}
        </div>
      </div>

      {/* 1. Admin Login Credentials & Security Box */}
      <div className="spiritual-glass-card rounded-3xl p-6 sm:p-8 border border-line space-y-6 relative overflow-hidden">
        <div className="flex items-center gap-2 pb-3 border-b border-line">
          <Shield className="w-5 h-5 text-gold-700" />
          <h2 className="text-sm font-bold text-gold-gradient uppercase tracking-wider">
            {isEn ? "Admin Login Credentials (Username & Password)" : "एडमिन लॉगिन विवरण (यूज़रनेम एवं पासवर्ड)"}
          </h2>
        </div>

        {authError && (
          <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateCredentials} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Admin Username *" : "एडमिन यूज़रनेम (Username) *"}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gold-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Admin Login Email *" : "एडमिन लॉगिन ईमेल (Email) *"}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gold-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@sadhaulidham.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gold-500/10">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Current Password (Required to change)" : "वर्तमान पासवर्ड (बदलने हेतु आवश्यक)"}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gold-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "New Password (Leave blank to keep)" : "नया पासवर्ड (पुराना रखने हेतु खाली छोड़ें)"}
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-gold-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Confirm New Password" : "नए पासवर्ड की पुष्टि करें"}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gold-700 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <p className="text-[11px] text-ink/60">
              {isEn
                ? "Changes take effect immediately for all subsequent logins."
                : "परिवर्तन अगले सभी लॉगिन पर तुरंत प्रभावी होगा।"}
            </p>
            <button
              type="submit"
              className="px-6 py-2 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs flex items-center gap-2 shadow-gold-sm hover:scale-105 transition-transform"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isEn ? "Update Admin Credentials" : "क्रेडेंशियल्स अपडेट करें"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 2. Portal & Contact Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="spiritual-glass-card rounded-3xl p-6 sm:p-8 border border-line space-y-6"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-line">
          <Settings className="w-5 h-5 text-gold-700" />
          <h2 className="text-sm font-bold text-gold-gradient uppercase tracking-wider">
            {isEn ? "Ashram Contact & Location Details" : "आश्रम संपर्क एवं स्थान विवरण"}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {isEn ? "Official Phone Number *" : "आधिकारिक फोन नंबर (Phone) *"}
            </label>
            <input
              type="text"
              required
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {isEn ? "Public Contact Email *" : "सार्वजनिक संपर्क ईमेल (Email) *"}
            </label>
            <input
              type="email"
              required
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {isEn ? "Ashram Address (Hindi) *" : "आश्रम का पता (हिन्दी) *"}
            </label>
            <textarea
              rows={2}
              required
              value={settings.addressHi}
              onChange={(e) => setSettings({ ...settings, addressHi: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {isEn ? "Ashram Address (English) *" : "Ashram Address (English) *"}
            </label>
            <textarea
              rows={2}
              required
              value={settings.addressEn}
              onChange={(e) => setSettings({ ...settings, addressEn: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-line">
          <h3 className="text-xs font-bold text-gold-700 uppercase tracking-wider">
            {isEn ? "Social Media & Google Maps Links" : "सोशल मीडिया एवं गूगल मैप्स लिंक"}
          </h3>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              Google Maps URL
            </label>
            <input
              type="text"
              value={settings.googleMapsUrl}
              onChange={(e) => setSettings({ ...settings, googleMapsUrl: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {isEn ? "Official YouTube Channel URL" : "आधिकारिक YouTube चैनल URL"}
            </label>
            <input
              type="text"
              value={settings.youtubeUrl}
              onChange={(e) => setSettings({ ...settings, youtubeUrl: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                Facebook URL
              </label>
              <input
                type="text"
                value={settings.facebookUrl}
                onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                Instagram URL
              </label>
              <input
                type="text"
                value={settings.instagramUrl}
                onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                WhatsApp Channel URL
              </label>
              <input
                type="text"
                value={settings.whatsappUrl}
                onChange={(e) => setSettings({ ...settings, whatsappUrl: e.target.value })}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="px-8 py-2.5 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs flex items-center gap-2 shadow-gold-sm hover:scale-105 transition-transform"
        >
          <Save className="w-4 h-4" />
          <span>{isEn ? "Save Portal Settings" : "पोर्टल सेटिंग्स सुरक्षित करें"}</span>
        </button>
      </form>
    </div>
  );
}
