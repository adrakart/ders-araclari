import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  FileText,
  Eye,
  Trash2,
} from 'lucide-react';
import { generationApi } from '@/services/api';
import { cn } from '@/lib/utils';

export default function HistoryPage() {
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ['generationHistory'],
    queryFn: () => generationApi.getHistory({ limit: 20 }),
  });

  const generations = data?.data?.data || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'processing':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('history.title')}</h1>
        <p className="text-gray-600 mt-1">
          Daha önce ürettiğiniz içerikleri görüntüleyin
        </p>
      </div>

      {generations.length === 0 ? (
        <div className="bg-white rounded-lg border p-12 text-center">
          <FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('history.noHistory')}
          </h3>
          <p className="text-gray-500 mb-6">
            Henüz içerik üretmediniz. İlk içeriğinizi oluşturmak için başlayın.
          </p>
          <Link
            to="/generate"
            className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            İçerik Üret
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg border overflow-hidden">
          <div className="divide-y">
            {generations.map((generation: any) => (
              <div
                key={generation.id}
                className="p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="mt-1">
                      {getStatusIcon(generation.status)}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {formatOutputFormat(generation.outputFormat)}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatDate(generation.createdAt)}
                      </p>
                      {generation.aiProviderUsed && (
                        <p className="text-xs text-gray-400 mt-1">
                          AI: {generation.aiProviderUsed} | {generation.tokensUsed} tokens |{' '}
                          {generation.processingTimeMs}ms
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {generation.status === 'completed' && (
                      <Link
                        to={`/result/${generation.id}`}
                        className="p-2 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100"
                      >
                        <Eye className="w-5 h-5" />
                      </Link>
                    )}
                    <button className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
