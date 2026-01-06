import { OutputFormat, SupportedLanguage } from '@eduai/shared';

interface QuizParams {
  language: SupportedLanguage;
  subject: string;
  outcomes: string[];
  numQuestions: number;
  difficulty: 'easy' | 'medium' | 'hard';
  includeExplanations: boolean;
}

interface LessonPlanParams {
  language: SupportedLanguage;
  subject: string;
  topic: string;
  gradeLevel: string;
  durationMinutes: number;
  outcomes: string[];
  model: '5e' | 'stem' | 'differentiated' | 'flipped' | 'pbl';
}

interface PresentationParams {
  language: SupportedLanguage;
  subject: string;
  topic: string;
  numSlides: number;
  style: 'basic' | 'interactive' | 'story';
  gradeLevel: string;
}

interface WorksheetParams {
  language: SupportedLanguage;
  subject: string;
  topic: string;
  outcomes: string[];
  type: 'classic' | 'gamified' | 'collaborative' | 'lab';
  gradeLevel: string;
}

interface RubricParams {
  language: SupportedLanguage;
  subject: string;
  task: string;
  type: 'analytic' | 'holistic';
  criteria: string[];
}

export class PromptTemplates {
  // System prompts for different languages
  static getSystemPrompt(language: SupportedLanguage): string {
    const prompts: Record<SupportedLanguage, string> = {
      tr: `Sen deneyimli bir Türk eğitimcisisin. MEB müfredatına ve Türkiye eğitim sistemine hakimsin.
Yanıtlarını her zaman Türkçe ver ve Türk eğitim standartlarına uygun içerikler oluştur.
Bloom taksonomisini ve 21. yüzyıl becerilerini göz önünde bulundur.
Maarif Modeli değerlerini (Adalet, Dostluk, Dürüstlük, vb.) içeriklere entegre et.`,

      en: `You are an experienced educator familiar with international education standards.
Create content aligned with Common Core, IB, or Cambridge curricula as appropriate.
Consider Bloom's taxonomy and 21st century skills in your content.
Ensure content is culturally inclusive and accessible.`,

      de: `Sie sind ein erfahrener Pädagoge, der mit dem deutschen Bildungssystem vertraut ist.
Erstellen Sie Inhalte, die den Bildungsstandards der KMK entsprechen.
Berücksichtigen Sie die Bloom-Taxonomie und die Kompetenzen des 21. Jahrhunderts.`,

      fr: `Vous êtes un éducateur expérimenté familier avec le système éducatif français.
Créez du contenu aligné sur le socle commun de connaissances.
Tenez compte de la taxonomie de Bloom et des compétences du 21e siècle.`,

      es: `Eres un educador experimentado familiarizado con los sistemas educativos hispanohablantes.
Crea contenido alineado con los estándares educativos locales.
Considera la taxonomía de Bloom y las habilidades del siglo XXI.`,

      ar: `أنت معلم ذو خبرة ومطلع على أنظمة التعليم في العالم العربي.
قم بإنشاء محتوى متوافق مع المعايير التعليمية المحلية.
ضع في اعتبارك تصنيف بلوم ومهارات القرن الحادي والعشرين.`,
    };

    return prompts[language] || prompts.en;
  }

  // Quiz Generation Prompt
  static quizGeneration(params: QuizParams): string {
    const { language, subject, outcomes, numQuestions, difficulty, includeExplanations } = params;
    const outcomesText = outcomes.map((o) => `- ${o}`).join('\n');

    if (language === 'tr') {
      return `Aşağıdaki kazanımlar için ${numQuestions} soruluk bir quiz oluştur.

KAZANIMLAR:
${outcomesText}

DERS: ${subject}
ZORLUK SEVİYESİ: ${difficulty === 'easy' ? 'Kolay' : difficulty === 'medium' ? 'Orta' : 'Zor'}

GEREKSİNİMLER:
- Her soru çoktan seçmeli olmalı (4 şık: A, B, C, D)
- Şıklar mantıklı ve çeldirici olmalı
- Her sorunun doğru cevabını belirt
${includeExplanations ? '- Her soru için açıklamalı çözüm ekle' : ''}
- Bloom taksonomisi seviyelerini belirt (Hatırlama, Anlama, Uygulama, Analiz, Değerlendirme, Yaratma)
- Zorluk dağılımı dengeli olmalı

SADECE aşağıdaki JSON formatında yanıt ver, başka açıklama ekleme:
{
  "title": "Quiz başlığı",
  "questions": [
    {
      "questionText": "Soru metni",
      "options": ["A) Seçenek 1", "B) Seçenek 2", "C) Seçenek 3", "D) Seçenek 4"],
      "correctAnswer": "B",
      "explanation": "Çözüm açıklaması",
      "bloomLevel": "Apply",
      "difficulty": "${difficulty}",
      "learningOutcomeCode": "ilgili kazanım kodu"
    }
  ],
  "metadata": {
    "totalQuestions": ${numQuestions},
    "estimatedTimeMinutes": ${numQuestions * 2},
    "difficultyDistribution": {
      "easy": X,
      "medium": Y,
      "hard": Z
    }
  }
}`;
    }

    // English version
    return `Create a quiz with ${numQuestions} questions based on the following learning outcomes.

LEARNING OUTCOMES:
${outcomesText}

SUBJECT: ${subject}
DIFFICULTY LEVEL: ${difficulty}

REQUIREMENTS:
- Each question should be multiple choice (4 options: A, B, C, D)
- Options should be plausible and serve as good distractors
- Indicate the correct answer for each question
${includeExplanations ? '- Include detailed explanations for each answer' : ''}
- Indicate Bloom's taxonomy level (Remember, Understand, Apply, Analyze, Evaluate, Create)
- Ensure balanced difficulty distribution

Return ONLY the following JSON format, no additional text:
{
  "title": "Quiz title",
  "questions": [
    {
      "questionText": "Question text",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correctAnswer": "B",
      "explanation": "Explanation text",
      "bloomLevel": "Apply",
      "difficulty": "${difficulty}",
      "learningOutcomeCode": "related outcome code"
    }
  ],
  "metadata": {
    "totalQuestions": ${numQuestions},
    "estimatedTimeMinutes": ${numQuestions * 2},
    "difficultyDistribution": {
      "easy": X,
      "medium": Y,
      "hard": Z
    }
  }
}`;
  }

  // 5E Model Lesson Plan Prompt
  static lessonPlan5E(params: LessonPlanParams): string {
    const { language, subject, topic, gradeLevel, durationMinutes, outcomes } = params;
    const outcomesText = outcomes.map((o) => `- ${o}`).join('\n');

    if (language === 'tr') {
      return `Aşağıdaki bilgilere göre 5E Modeli ders planı oluştur.

KONU: ${topic}
DERS: ${subject}
SINIF SEVİYESİ: ${gradeLevel}
SÜRE: ${durationMinutes} dakika

KAZANIMLAR:
${outcomesText}

5E MODELİ AŞAMALARI:
1. ENGAGE (Dikkat Çekme) - ${Math.round(durationMinutes * 0.1)} dakika
2. EXPLORE (Keşfetme) - ${Math.round(durationMinutes * 0.25)} dakika
3. EXPLAIN (Açıklama) - ${Math.round(durationMinutes * 0.25)} dakika
4. ELABORATE (Derinleştirme) - ${Math.round(durationMinutes * 0.25)} dakika
5. EVALUATE (Değerlendirme) - ${Math.round(durationMinutes * 0.15)} dakika

SADECE aşağıdaki JSON formatında yanıt ver:
{
  "title": "Ders planı başlığı",
  "subject": "${subject}",
  "gradeLevel": "${gradeLevel}",
  "duration": ${durationMinutes},
  "objectives": ["Öğrenciler ... yapabilecekler"],
  "materials": ["Gerekli materyal listesi"],
  "phases": [
    {
      "name": "Engage",
      "duration": X,
      "activities": ["Aktivite açıklamaları"],
      "teacherActions": ["Öğretmen yapacakları"],
      "studentActions": ["Öğrenci yapacakları"],
      "materials": ["Bu aşama için materyaller"]
    }
  ],
  "assessment": "Değerlendirme kriterleri ve yöntemleri",
  "differentiation": {
    "struggling": ["Destek gereken öğrenciler için uyarlamalar"],
    "advanced": ["İleri düzey öğrenciler için zenginleştirme"],
    "visualLearners": ["Görsel öğrenenler için"],
    "auditoryLearners": ["İşitsel öğrenenler için"],
    "kinestheticLearners": ["Kinestetik öğrenenler için"]
  },
  "extensions": ["Ek aktiviteler ve kaynaklar"],
  "homework": "Ev ödevi açıklaması"
}`;
    }

    // English version
    return `Create a 5E Model lesson plan based on the following information.

TOPIC: ${topic}
SUBJECT: ${subject}
GRADE LEVEL: ${gradeLevel}
DURATION: ${durationMinutes} minutes

LEARNING OUTCOMES:
${outcomesText}

5E MODEL PHASES:
1. ENGAGE - ${Math.round(durationMinutes * 0.1)} minutes
2. EXPLORE - ${Math.round(durationMinutes * 0.25)} minutes
3. EXPLAIN - ${Math.round(durationMinutes * 0.25)} minutes
4. ELABORATE - ${Math.round(durationMinutes * 0.25)} minutes
5. EVALUATE - ${Math.round(durationMinutes * 0.15)} minutes

Return ONLY the following JSON format:
{
  "title": "Lesson plan title",
  "subject": "${subject}",
  "gradeLevel": "${gradeLevel}",
  "duration": ${durationMinutes},
  "objectives": ["Students will be able to..."],
  "materials": ["List of required materials"],
  "phases": [
    {
      "name": "Engage",
      "duration": X,
      "activities": ["Activity descriptions"],
      "teacherActions": ["Teacher actions"],
      "studentActions": ["Student actions"],
      "materials": ["Materials for this phase"]
    }
  ],
  "assessment": "Assessment criteria and methods",
  "differentiation": {
    "struggling": ["Adaptations for struggling students"],
    "advanced": ["Enrichment for advanced students"],
    "visualLearners": ["For visual learners"],
    "auditoryLearners": ["For auditory learners"],
    "kinestheticLearners": ["For kinesthetic learners"]
  },
  "extensions": ["Additional activities and resources"],
  "homework": "Homework assignment description"
}`;
  }

  // Presentation Generation Prompt
  static presentationGeneration(params: PresentationParams): string {
    const { language, subject, topic, numSlides, style, gradeLevel } = params;

    if (language === 'tr') {
      return `Aşağıdaki bilgilere göre bir sunum oluştur.

KONU: ${topic}
DERS: ${subject}
SINIF SEVİYESİ: ${gradeLevel}
SLAYT SAYISI: ${numSlides}
STİL: ${style === 'basic' ? 'Temel' : style === 'interactive' ? 'İnteraktif' : 'Hikaye Tabanlı'}

GEREKSİNİMLER:
- Her slayt için başlık ve içerik oluştur
- İçerikler öz ve anlaşılır olmalı
- Görsel önerileri ekle
- ${style === 'interactive' ? 'Quiz slaytları ve tartışma soruları ekle' : ''}
- ${style === 'story' ? 'Hikaye anlatımı formatında, karakterler ve diyaloglarla' : ''}
- Öğretmen notları ekle

SADECE aşağıdaki JSON formatında yanıt ver:
{
  "title": "Sunum başlığı",
  "slides": [
    {
      "title": "Slayt başlığı",
      "content": ["Madde 1", "Madde 2", "Madde 3"],
      "imagePrompt": "Bu slayt için uygun görsel açıklaması",
      "layout": "content"
    }
  ],
  "speakerNotes": ["Her slayt için öğretmen notları"]
}`;
    }

    return `Create a presentation based on the following information.

TOPIC: ${topic}
SUBJECT: ${subject}
GRADE LEVEL: ${gradeLevel}
NUMBER OF SLIDES: ${numSlides}
STYLE: ${style}

REQUIREMENTS:
- Create title and content for each slide
- Content should be concise and clear
- Include image suggestions
- ${style === 'interactive' ? 'Include quiz slides and discussion questions' : ''}
- ${style === 'story' ? 'Use storytelling format with characters and dialogue' : ''}
- Include speaker notes

Return ONLY the following JSON format:
{
  "title": "Presentation title",
  "slides": [
    {
      "title": "Slide title",
      "content": ["Point 1", "Point 2", "Point 3"],
      "imagePrompt": "Description of appropriate image for this slide",
      "layout": "content"
    }
  ],
  "speakerNotes": ["Speaker notes for each slide"]
}`;
  }

  // Worksheet Generation Prompt
  static worksheetGeneration(params: WorksheetParams): string {
    const { language, subject, topic, outcomes, type, gradeLevel } = params;
    const outcomesText = outcomes.map((o) => `- ${o}`).join('\n');

    if (language === 'tr') {
      const typeDescriptions: Record<string, string> = {
        classic: 'klasik soru-cevap formatında',
        gamified: 'oyunlaştırılmış aktivitelerle (bulmaca, eşleştirme oyunu, vb.)',
        collaborative: 'grup çalışması aktiviteleriyle',
        lab: 'deney/laboratuvar formatında',
      };

      return `Aşağıdaki bilgilere göre ${typeDescriptions[type]} bir çalışma kağıdı oluştur.

KONU: ${topic}
DERS: ${subject}
SINIF SEVİYESİ: ${gradeLevel}

KAZANIMLAR:
${outcomesText}

GEREKSİNİMLER:
- Farklı soru tiplerini kullan
- Görsel destekli olsun
- Zorluk seviyesi kademeli olsun
- Cevap anahtarı ekle

SADECE aşağıdaki JSON formatında yanıt ver:
{
  "title": "Çalışma kağıdı başlığı",
  "instructions": "Genel talimatlar",
  "sections": [
    {
      "title": "Bölüm başlığı",
      "type": "questions",
      "items": ["Soru veya aktivite maddeleri"]
    }
  ],
  "answerKey": ["Cevaplar"]
}`;
    }

    return `Create a ${type} worksheet based on the following information.

TOPIC: ${topic}
SUBJECT: ${subject}
GRADE LEVEL: ${gradeLevel}

LEARNING OUTCOMES:
${outcomesText}

REQUIREMENTS:
- Use various question types
- Include visual elements
- Progressive difficulty
- Include answer key

Return ONLY the following JSON format:
{
  "title": "Worksheet title",
  "instructions": "General instructions",
  "sections": [
    {
      "title": "Section title",
      "type": "questions",
      "items": ["Questions or activity items"]
    }
  ],
  "answerKey": ["Answers"]
}`;
  }

  // Rubric Generation Prompt
  static rubricGeneration(params: RubricParams): string {
    const { language, subject, task, type, criteria } = params;
    const criteriaText = criteria.map((c) => `- ${c}`).join('\n');

    if (language === 'tr') {
      return `Aşağıdaki görev için ${type === 'analytic' ? 'analitik' : 'holistik'} rubrik oluştur.

GÖREV: ${task}
DERS: ${subject}

DEĞERLENDİRME KRİTERLERİ:
${criteriaText}

GEREKSİNİMLER:
${type === 'analytic'
  ? '- Her kriter için 4 seviye (Geliştirilmeli: 1, Gelişmekte: 2, Yeterli: 3, Örnek: 4)'
  : '- 4 genel performans seviyesi'}
- Her seviye için detaylı açıklama
- Toplam puan hesaplama

SADECE aşağıdaki JSON formatında yanıt ver:
{
  "title": "Rubrik başlığı",
  "criteria": [
    {
      "name": "Kriter adı",
      "weight": 25,
      "levels": [
        {
          "score": 1,
          "label": "Geliştirilmeli",
          "description": "Bu seviye için açıklama"
        }
      ]
    }
  ],
  "totalPoints": 100
}`;
    }

    return `Create ${type === 'analytic' ? 'an analytic' : 'a holistic'} rubric for the following task.

TASK: ${task}
SUBJECT: ${subject}

EVALUATION CRITERIA:
${criteriaText}

REQUIREMENTS:
${type === 'analytic'
  ? '- 4 levels for each criterion (Beginning: 1, Developing: 2, Proficient: 3, Exemplary: 4)'
  : '- 4 overall performance levels'}
- Detailed description for each level
- Total point calculation

Return ONLY the following JSON format:
{
  "title": "Rubric title",
  "criteria": [
    {
      "name": "Criterion name",
      "weight": 25,
      "levels": [
        {
          "score": 1,
          "label": "Beginning",
          "description": "Description for this level"
        }
      ]
    }
  ],
  "totalPoints": 100
}`;
  }

  // Get appropriate prompt template based on output format
  static getPromptForFormat(
    format: OutputFormat,
    params: Record<string, unknown>
  ): { prompt: string; systemPrompt: string } {
    const language = (params.language as SupportedLanguage) || 'tr';
    const systemPrompt = this.getSystemPrompt(language);

    switch (format) {
      case 'quiz_mcq':
        return {
          prompt: this.quizGeneration(params as unknown as QuizParams),
          systemPrompt,
        };

      case 'lesson_plan_5e':
        return {
          prompt: this.lessonPlan5E({ ...params, model: '5e' } as unknown as LessonPlanParams),
          systemPrompt,
        };

      case 'presentation_basic':
      case 'presentation_interactive':
      case 'presentation_story':
        return {
          prompt: this.presentationGeneration({
            ...params,
            style: format.replace('presentation_', '') as 'basic' | 'interactive' | 'story',
          } as unknown as PresentationParams),
          systemPrompt,
        };

      case 'worksheet_classic':
      case 'worksheet_gamified':
      case 'worksheet_collaborative':
      case 'worksheet_lab':
        return {
          prompt: this.worksheetGeneration({
            ...params,
            type: format.replace('worksheet_', '') as 'classic' | 'gamified' | 'collaborative' | 'lab',
          } as unknown as WorksheetParams),
          systemPrompt,
        };

      case 'rubric_analytic':
      case 'rubric_holistic':
        return {
          prompt: this.rubricGeneration({
            ...params,
            type: format.replace('rubric_', '') as 'analytic' | 'holistic',
          } as unknown as RubricParams),
          systemPrompt,
        };

      default:
        throw new Error(`Unsupported output format: ${format}`);
    }
  }
}
