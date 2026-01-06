import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { User, Globe, Palette, CreditCard, Shield, Loader2, CheckCircle } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authApi } from '@/services/api';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, updateUser } = useAuthStore();

  const [activeTab, setActiveTab] = useState('profile');
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [language, setLanguage] = useState(user?.preferredLanguage || 'tr');
  const [theme, setTheme] = useState('light');
  const [saved, setSaved] = useState(false);

  const updateProfileMutation = useMutation({
    mutationFn: () => authApi.updateMe({ fullName, preferredLanguage: language }),
    onSuccess: (response) => {
      updateUser(response.data.data);
      i18n.changeLanguage(language);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  });

  const tabs = [
    { id: 'profile', label: t('settings.profile'), icon: User },
    { id: 'preferences', label: t('settings.preferences'), icon: Palette },
    { id: 'subscription', label: t('settings.subscription'), icon: CreditCard },
    { id: 'security', label: 'Güvenlik', icon: Shield },
  ];

  const subscriptionInfo = {
    free: {
      name: 'Ücretsiz',
      features: ['Aylık 50 içerik', '5 çıktı formatı', 'Temel destek'],
      limit: 50,
    },
    premium: {
      name: 'Premium',
      features: ['Sınırsız içerik', '15+ çıktı formatı', 'Öncelikli destek', 'API erişimi'],
      limit: -1,
    },
    school: {
      name: 'Okul',
      features: ['50 öğretmen', 'Merkezi yönetim', 'Raporlama', 'Özel destek'],
      limit: -1,
    },
  };

  const currentPlan = subscriptionInfo[user?.subscriptionTier as keyof typeof subscriptionInfo] || subscriptionInfo.free;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h1>
        <p className="text-gray-600 mt-1">Hesap ayarlarınızı yönetin</p>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <div className="md:w-64 flex-shrink-0">
          <nav className="bg-white rounded-lg border p-2 space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                  activeTab === tab.id
                    ? 'bg-primary text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                )}
              >
                <tab.icon className="w-5 h-5 mr-3" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-lg border p-6">
              <h2 className="text-lg font-semibold mb-6">{t('settings.profile')}</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('auth.fullName')}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('auth.email')}
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full px-4 py-2 border rounded-lg bg-gray-50 text-gray-500"
                  />
                </div>

                <button
                  onClick={() => updateProfileMutation.mutate()}
                  disabled={updateProfileMutation.isPending}
                  className="flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {updateProfileMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : saved ? (
                    <CheckCircle className="w-4 h-4 mr-2" />
                  ) : null}
                  {saved ? 'Kaydedildi' : t('common.save')}
                </button>
              </div>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="bg-white rounded-lg border p-6">
              <h2 className="text-lg font-semibold mb-6">{t('settings.preferences')}</h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('settings.language')}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
                      { code: 'en', label: 'English', flag: '🇬🇧' },
                    ].map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLanguage(lang.code);
                          i18n.changeLanguage(lang.code);
                        }}
                        className={cn(
                          'flex items-center justify-center px-4 py-3 rounded-lg border-2 transition-colors',
                          language === lang.code
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-200 hover:border-gray-300'
                        )}
                      >
                        <span className="text-xl mr-2">{lang.flag}</span>
                        <span>{lang.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('settings.theme')}
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'light', label: t('settings.themes.light'), icon: '☀️' },
                      { value: 'dark', label: t('settings.themes.dark'), icon: '🌙' },
                      { value: 'system', label: t('settings.themes.system'), icon: '💻' },
                    ].map((t) => (
                      <button
                        key={t.value}
                        onClick={() => setTheme(t.value)}
                        className={cn(
                          'flex flex-col items-center px-4 py-3 rounded-lg border-2 transition-colors',
                          theme === t.value
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-200 hover:border-gray-300'
                        )}
                      >
                        <span className="text-xl mb-1">{t.icon}</span>
                        <span className="text-sm">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Subscription Tab */}
          {activeTab === 'subscription' && (
            <div className="bg-white rounded-lg border p-6">
              <h2 className="text-lg font-semibold mb-6">{t('settings.subscription')}</h2>

              <div className="mb-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{t('subscription.currentPlan')}</span>
                  <span className="bg-primary text-white px-3 py-1 rounded-full text-sm">
                    {currentPlan.name}
                  </span>
                </div>
                <ul className="space-y-1 text-sm text-gray-600">
                  {currentPlan.features.map((feature, index) => (
                    <li key={index} className="flex items-center">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              {user?.subscriptionTier === 'free' && (
                <button className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-semibold hover:opacity-90">
                  Premium'a Yükselt - ₺199/ay
                </button>
              )}
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="bg-white rounded-lg border p-6">
              <h2 className="text-lg font-semibold mb-6">Güvenlik</h2>

              <div className="space-y-6">
                <div className="p-4 border rounded-lg">
                  <h3 className="font-medium mb-2">Şifre Değiştir</h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Hesabınızın güvenliği için düzenli olarak şifrenizi değiştirin.
                  </p>
                  <button className="px-4 py-2 border rounded-lg hover:bg-gray-50">
                    Şifreyi Değiştir
                  </button>
                </div>

                <div className="p-4 border rounded-lg">
                  <h3 className="font-medium mb-2">İki Faktörlü Doğrulama</h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Hesabınıza ekstra güvenlik katmanı ekleyin.
                  </p>
                  <button className="px-4 py-2 border rounded-lg hover:bg-gray-50">
                    Aktifleştir
                  </button>
                </div>

                <div className="p-4 border border-red-200 rounded-lg bg-red-50">
                  <h3 className="font-medium text-red-700 mb-2">Hesabı Sil</h3>
                  <p className="text-sm text-red-600 mb-4">
                    Bu işlem geri alınamaz. Tüm verileriniz kalıcı olarak silinecektir.
                  </p>
                  <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                    Hesabımı Sil
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
