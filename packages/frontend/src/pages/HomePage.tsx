import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  FileText,
  BookOpen,
  Users,
  Globe,
  Shield,
  Zap,
  CheckCircle,
} from 'lucide-react';

export default function HomePage() {
  const { t, i18n } = useTranslation();

  const features = [
    {
      icon: Sparkles,
      title: 'AI Destekli Üretim',
      description:
        'Claude, GPT-4 ve diğer AI modelleriyle otomatik içerik üretimi',
    },
    {
      icon: FileText,
      title: '15+ Çıktı Formatı',
      description:
        'Quiz, ders planı, sunum, çalışma kağıdı ve daha fazlası',
    },
    {
      icon: BookOpen,
      title: 'MEB Müfredatı',
      description: 'Güncel MEB kazanımlarıyla tam uyumlu içerik üretimi',
    },
    {
      icon: Globe,
      title: 'Çoklu Dil Desteği',
      description: 'Türkçe, İngilizce ve daha fazla dilde içerik',
    },
    {
      icon: Shield,
      title: 'KVKK Uyumlu',
      description: 'Verileriniz Türkiye\'de güvenli sunucularda saklanır',
    },
    {
      icon: Zap,
      title: 'Hızlı ve Kolay',
      description: 'Dakikalar içinde profesyonel materyaller oluşturun',
    },
  ];

  const outputFormats = [
    'Çoktan Seçmeli Quiz',
    'Doğru/Yanlış Testi',
    '5E Model Ders Planı',
    'STEM Ders Planı',
    'PowerPoint Sunum',
    'Çalışma Kağıdı',
    'Flashcard Seti',
    'Rubrik',
    'Kavram Haritası',
    'Performans Görevi',
  ];

  const pricingPlans = [
    {
      name: 'Ücretsiz',
      price: '₺0',
      period: '/ay',
      features: [
        'Aylık 50 içerik üretimi',
        '5 temel çıktı formatı',
        'MEB kazanım veritabanı',
        'PDF/Word export',
      ],
      cta: 'Hemen Başla',
      highlighted: false,
    },
    {
      name: 'Premium',
      price: '₺199',
      period: '/ay',
      features: [
        'Sınırsız içerik üretimi',
        '15+ çıktı formatı',
        'Toplu üretim',
        'Özel kazanım kütüphanesi',
        'API erişimi',
        'Öncelikli destek',
      ],
      cta: 'Premium\'a Geç',
      highlighted: true,
    },
    {
      name: 'Okul',
      price: '₺4.999',
      period: '/yıl',
      features: [
        '50 öğretmene kadar',
        'Tüm Premium özellikler',
        'Merkezi yönetim paneli',
        'İstatistik ve raporlama',
        'Özel eğitim desteği',
      ],
      cta: 'İletişime Geç',
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="font-bold text-2xl">EduAI</span>
            </div>
            <div className="flex items-center space-x-4">
              <select
                value={i18n.language}
                onChange={(e) => i18n.changeLanguage(e.target.value)}
                className="text-sm border rounded-md px-2 py-1"
              >
                <option value="tr">Türkçe</option>
                <option value="en">English</option>
              </select>
              <Link
                to="/login"
                className="text-gray-700 hover:text-gray-900 font-medium"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium hover:bg-primary/90"
              >
                {t('nav.register')}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Öğretmenler İçin
            <br />
            <span className="text-primary">AI Destekli</span> İçerik Üretimi
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Quiz, ders planı, sunum ve daha fazlasını dakikalar içinde oluşturun.
            MEB müfredatıyla tam uyumlu, 21. yüzyıl becerilerini destekleyen
            materyaller üretin.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link
              to="/register"
              className="bg-primary text-primary-foreground px-8 py-3 rounded-lg font-semibold text-lg hover:bg-primary/90 transition-colors"
            >
              Ücretsiz Başla
            </Link>
            <Link
              to="/login"
              className="bg-white text-gray-700 px-8 py-3 rounded-lg font-semibold text-lg border hover:bg-gray-50 transition-colors"
            >
              Demo İzle
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">
            Neden EduAI?
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 bg-white rounded-xl border hover:shadow-lg transition-shadow"
              >
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Output Formats Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-4">
            15+ Çıktı Formatı
          </h2>
          <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
            Tek bir platformdan tüm eğitim materyallerinizi oluşturun
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {outputFormats.map((format, index) => (
              <span
                key={index}
                className="bg-white px-4 py-2 rounded-full border text-gray-700"
              >
                {format}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-4">
            Basit ve Şeffaf Fiyatlandırma
          </h2>
          <p className="text-gray-600 text-center mb-12">
            İhtiyacınıza uygun planı seçin
          </p>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricingPlans.map((plan, index) => (
              <div
                key={index}
                className={`p-8 rounded-2xl border-2 ${
                  plan.highlighted
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                <div className="mb-6">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="text-gray-500">{plan.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start">
                      <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`block text-center py-3 rounded-lg font-semibold transition-colors ${
                    plan.highlighted
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-gray-900" />
                </div>
                <span className="font-bold text-xl">EduAI</span>
              </div>
              <p className="text-gray-400">
                Öğretmenler için AI destekli içerik üretim platformu
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Ürün</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Özellikler</li>
                <li>Fiyatlandırma</li>
                <li>API</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Şirket</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Hakkımızda</li>
                <li>Blog</li>
                <li>İletişim</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Yasal</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Gizlilik Politikası</li>
                <li>Kullanım Koşulları</li>
                <li>KVKK</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            © 2024 EduAI. Tüm hakları saklıdır.
          </div>
        </div>
      </footer>
    </div>
  );
}
