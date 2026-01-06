# EduAI Content Generator

Öğretmenler İçin AI Destekli İçerik Üretim Platformu

## Özellikler

- **AI Destekli İçerik Üretimi**: Claude, GPT-4, Gemini ve diğer AI modelleriyle otomatik failover
- **15+ Çıktı Formatı**: Quiz, ders planı, sunum, çalışma kağıdı, rubrik ve daha fazlası
- **MEB Müfredat Uyumu**: Türkiye MEB müfredatı kazanımlarıyla tam entegrasyon
- **Çoklu Giriş Türü**: Metin, dosya yükleme (PDF, Word, görsel), URL, ses kaydı
- **Uluslararası Destek**: Türkçe, İngilizce ve diğer dillerde içerik
- **KVKK Uyumlu**: Türkiye'de güvenli veri saklama

## Teknoloji Stack

### Backend
- Node.js + Express.js + TypeScript
- PostgreSQL (Prisma ORM)
- MongoDB (içerik depolama)
- Redis (önbellek ve rate limiting)
- Meilisearch (kazanım arama)

### Frontend
- React 18 + TypeScript
- Tailwind CSS
- React Query (TanStack)
- Zustand (state management)
- i18next (çoklu dil)

### AI Entegrasyonu
- Claude (Anthropic) - Primary
- GPT-4 (OpenAI) - Failover
- Gemini (Google) - Failover
- Qwen, DeepSeek, Mistral, Kimi - Ek seçenekler

## Kurulum

### Gereksinimler
- Node.js 20+
- Docker & Docker Compose
- npm veya yarn

### Hızlı Başlangıç

1. **Repoyu klonlayın:**
```bash
git clone https://github.com/your-org/eduai-content-generator.git
cd eduai-content-generator
```

2. **Ortam değişkenlerini ayarlayın:**
```bash
cp packages/backend/.env.example packages/backend/.env
# .env dosyasını düzenleyin ve API anahtarlarını ekleyin
```

3. **Docker ile başlatın:**
```bash
docker-compose up -d
```

4. **Veritabanı migrasyonunu çalıştırın:**
```bash
cd packages/backend
npx prisma migrate deploy
npx prisma db seed
```

5. **Uygulamaya erişin:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api/v1
- API Docs: http://localhost:3001/api/v1/health

### Manuel Kurulum (Development)

```bash
# Bağımlılıkları yükleyin
npm install

# Veritabanlarını başlatın (Docker)
docker-compose up -d postgres mongodb redis meilisearch

# Backend'i başlatın
npm run dev:backend

# Frontend'i başlatın (yeni terminal)
npm run dev:frontend
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Yeni kullanıcı kaydı
- `POST /api/v1/auth/login` - Giriş
- `POST /api/v1/auth/logout` - Çıkış
- `POST /api/v1/auth/refresh-token` - Token yenileme
- `GET /api/v1/auth/me` - Kullanıcı bilgileri

### Curriculum (Müfredat)
- `GET /api/v1/curriculum/systems` - Müfredat sistemleri
- `GET /api/v1/curriculum/search` - Kazanım arama
- `GET /api/v1/curriculum/:system/:subject/:grade/outcomes` - Kazanımlar

### Content Generation (İçerik Üretimi)
- `POST /api/v1/generate/content` - Yeni içerik üret
- `GET /api/v1/generate/:id/status` - Üretim durumu
- `GET /api/v1/generate/:id/result` - Üretim sonucu
- `GET /api/v1/generate/history` - Geçmiş
- `POST /api/v1/generate/:id/regenerate` - Yeniden üret

### Files (Dosyalar)
- `POST /api/v1/files/upload` - Dosya yükle
- `GET /api/v1/files` - Dosyaları listele
- `DELETE /api/v1/files/:id` - Dosya sil

## Çıktı Formatları

### Quiz ve Değerlendirme
- `quiz_mcq` - Çoktan seçmeli quiz
- `quiz_true_false` - Doğru/Yanlış testi
- `quiz_matching` - Eşleştirme soruları
- `quiz_fill_blank` - Boşluk doldurma
- `performance_task` - Performans görevi

### Ders Planları
- `lesson_plan_5e` - 5E Model ders planı
- `lesson_plan_stem` - STEM ders planı
- `lesson_plan_differentiated` - Farklılaştırılmış ders planı
- `lesson_plan_flipped` - Flipped classroom planı
- `lesson_plan_pbl` - Proje tabanlı öğrenme

### Sunum ve Görsel
- `presentation_basic` - Temel sunum
- `presentation_interactive` - İnteraktif sunum
- `infographic` - İnfografik
- `flashcards` - Flashcard seti

### Çalışma Kağıtları
- `worksheet_classic` - Klasik çalışma kağıdı
- `worksheet_gamified` - Oyunlaştırılmış aktivite
- `worksheet_collaborative` - İşbirlikli öğrenme

### Değerlendirme Araçları
- `rubric_analytic` - Analitik rubrik
- `rubric_holistic` - Holistik rubrik
- `self_assessment` - Öz değerlendirme formu

## Abonelik Planları

| Özellik | Ücretsiz | Premium (199 TL/ay) | Okul (4.999 TL/yıl) |
|---------|----------|-------------------|-------------------|
| Aylık İçerik | 50 | Sınırsız | Sınırsız |
| Çıktı Formatları | 5 | 15+ | 15+ |
| Toplu Üretim | - | + | + |
| API Erişimi | - | + | + |
| Kullanıcı Sayısı | 1 | 1 | 50 |
| Öncelikli Destek | - | + | + |

## Güvenlik

- JWT tabanlı kimlik doğrulama
- Bcrypt ile şifre hashleme
- Rate limiting (tier bazlı)
- KVKK uyumlu veri saklama
- SSL/TLS şifreleme
- AES-256 veri şifreleme

## Proje Yapısı

```
eduai-content-generator/
├── packages/
│   ├── backend/          # Node.js + Express API
│   │   ├── src/
│   │   │   ├── config/   # Yapılandırma
│   │   │   ├── controllers/
│   │   │   ├── middleware/
│   │   │   ├── models/   # MongoDB modelleri
│   │   │   ├── routes/
│   │   │   ├── services/ # AI, dosya işleme, output
│   │   │   └── types/
│   │   └── prisma/       # PostgreSQL şeması
│   ├── frontend/         # React uygulaması
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── store/
│   │   │   └── i18n/
│   └── shared/           # Ortak tipler ve yardımcılar
├── docker-compose.yml
└── package.json
```

## Lisans

Bu proje MIT lisansı altında lisanslanmıştır.
