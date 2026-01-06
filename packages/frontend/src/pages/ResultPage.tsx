import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Loader2,
  CheckCircle,
  XCircle,
  Download,
  RefreshCw,
  ArrowLeft,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import { generationApi } from '@/services/api';
import { cn } from '@/lib/utils';

export default function ResultPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);

  // Poll for status if still processing
  const { data: statusData, refetch: refetchStatus } = useQuery({
    queryKey: ['generationStatus', id],
    queryFn: () => generationApi.getStatus(id!),
    enabled: !!id,
    refetchInterval: (data) => {
      const status = data?.state?.data?.data?.status;
      return status === 'processing' || status === 'pending' ? 2000 : false;
    },
  });

  // Fetch result when completed
  const { data: resultData, isLoading: loadingResult } = useQuery({
    queryKey: ['generationResult', id],
    queryFn: () => generationApi.getResult(id!),
    enabled: statusData?.data?.data?.status === 'completed',
  });

  const status = statusData?.data?.data?.status;
  const result = resultData?.data?.data;

  const regenerateMutation = useMutation({
    mutationFn: () => generationApi.regenerate(id!),
    onSuccess: (response) => {
      const newId = response.data.data.generationId;
      window.location.href = `/result/${newId}`;
    },
  });

  const handleCopy = () => {
    if (result?.content?.content) {
      navigator.clipboard.writeText(JSON.stringify(result.content.content, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatOutputFormat = (format: string) => {
    const labels: Record<string, string> = {
      quiz_mcq: 'Çoktan Seçmeli Quiz',
      quiz_true_false: 'Doğru/Yanlış Testi',
      lesson_plan_5e: '5E Ders Planı',
      lesson_plan_stem: 'STEM Ders Planı',
      presentation_basic: 'Temel Sunum',
      worksheet_classic: 'Klasik Çalışma Kağıdı',
      rubric_analytic: 'Analitik Rubrik',
    };
    return labels[format] || format;
  };

  // Render quiz content
  const renderQuizContent = (content: any) => {
    if (!content?.questions) return null;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">{content.title || 'Quiz'}</h3>
          <span className="text-sm text-gray-500">
            {content.questions.length} soru
          </span>
        </div>

        {content.questions.map((question: any, index: number) => (
          <div key={index} className="p-4 bg-gray-50 rounded-lg">
            <p className="font-medium mb-3">
              {index + 1}. {question.questionText || question.question_text}
            </p>
            {question.options && (
              <ul className="space-y-2 mb-3">
                {question.options.map((option: string, optIndex: number) => (
                  <li
                    key={optIndex}
                    className={cn(
                      'pl-4 py-1',
                      option.startsWith(question.correctAnswer || question.correct_answer)
                        ? 'text-green-600 font-medium'
                        : ''
                    )}
                  >
                    {option}
                  </li>
                ))}
              </ul>
            )}
            {question.explanation && (
              <div className="mt-3 pt-3 border-t text-sm">
                <span className="font-medium text-gray-700">Açıklama: </span>
                <span className="text-gray-600">{question.explanation}</span>
              </div>
            )}
            <div className="mt-2 flex items-center space-x-2 text-xs text-gray-400">
              {question.bloomLevel && (
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                  {question.bloomLevel}
                </span>
              )}
              {question.difficulty && (
                <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                  {question.difficulty}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Render lesson plan content
  const renderLessonPlanContent = (content: any) => {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold text-lg">{content.title}</h3>
          <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
            {content.subject && <span>{content.subject}</span>}
            {content.gradeLevel && <span>{content.gradeLevel}. Sınıf</span>}
            {content.duration && <span>{content.duration} dakika</span>}
          </div>
        </div>

        {content.objectives && (
          <div>
            <h4 className="font-medium mb-2">Hedefler</h4>
            <ul className="list-disc list-inside space-y-1">
              {content.objectives.map((obj: string, i: number) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </div>
        )}

        {content.materials && (
          <div>
            <h4 className="font-medium mb-2">Materyaller</h4>
            <ul className="list-disc list-inside space-y-1">
              {content.materials.map((mat: string, i: number) => (
                <li key={i}>{mat}</li>
              ))}
            </ul>
          </div>
        )}

        {content.phases && (
          <div>
            <h4 className="font-medium mb-3">Ders Aşamaları</h4>
            <div className="space-y-4">
              {content.phases.map((phase: any, i: number) => (
                <div key={i} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h5 className="font-medium">{phase.name}</h5>
                    {phase.duration && (
                      <span className="text-sm text-gray-500">{phase.duration} dk</span>
                    )}
                  </div>
                  {phase.activities && (
                    <ul className="list-disc list-inside text-sm space-y-1">
                      {phase.activities.map((act: string, j: number) => (
                        <li key={j}>{act}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {content.assessment && (
          <div>
            <h4 className="font-medium mb-2">Değerlendirme</h4>
            <p>{content.assessment}</p>
          </div>
        )}
      </div>
    );
  };

  // Generic content renderer
  const renderContent = () => {
    if (!result?.content?.content) return null;

    const content = result.content.content;
    const format = result.content.outputFormat;

    if (format?.startsWith('quiz_')) {
      return renderQuizContent(content);
    }

    if (format?.startsWith('lesson_plan_')) {
      return renderLessonPlanContent(content);
    }

    // Default: show JSON
    return (
      <pre className="bg-gray-50 p-4 rounded-lg overflow-x-auto text-sm">
        {JSON.stringify(content, null, 2)}
      </pre>
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          to="/generate"
          className="inline-flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Geri
        </Link>
      </div>

      {/* Status */}
      {(status === 'pending' || status === 'processing') && (
        <div className="bg-white rounded-lg border p-12 text-center">
          <Loader2 className="w-12 h-12 mx-auto text-primary animate-spin mb-4" />
          <h2 className="text-xl font-semibold mb-2">{t('generate.generating')}</h2>
          <p className="text-gray-500">
            İçerik üretiliyor, lütfen bekleyin...
          </p>
        </div>
      )}

      {status === 'failed' && (
        <div className="bg-white rounded-lg border p-12 text-center">
          <XCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Üretim Başarısız</h2>
          <p className="text-gray-500 mb-6">
            {statusData?.data?.data?.errorMessage || 'Bir hata oluştu'}
          </p>
          <button
            onClick={() => regenerateMutation.mutate()}
            disabled={regenerateMutation.isPending}
            className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            {regenerateMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Tekrar Dene
          </button>
        </div>
      )}

      {status === 'completed' && result && (
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-white rounded-lg border p-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-green-600 font-medium">Tamamlandı</span>
                </div>
                <h1 className="text-xl font-bold">
                  {result.content?.title || formatOutputFormat(result.generation?.outputFormat)}
                </h1>
                <div className="flex items-center space-x-4 text-sm text-gray-500 mt-2">
                  <span>AI: {result.generation?.aiProvider}</span>
                  <span>{result.generation?.tokensUsed} tokens</span>
                  <span>{result.generation?.processingTimeMs}ms</span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center px-3 py-2 border rounded-lg hover:bg-gray-50"
                >
                  {copied ? (
                    <Check className="w-4 h-4 mr-2 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4 mr-2" />
                  )}
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
                <button className="flex items-center px-3 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
                  <Download className="w-4 h-4 mr-2" />
                  {t('generate.downloadPDF')}
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="bg-white rounded-lg border p-6">
            {loadingResult ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              renderContent()
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => regenerateMutation.mutate()}
              disabled={regenerateMutation.isPending}
              className="flex items-center px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              {regenerateMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              {t('generate.regenerate')}
            </button>
            <Link
              to="/generate"
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Yeni İçerik Üret
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
