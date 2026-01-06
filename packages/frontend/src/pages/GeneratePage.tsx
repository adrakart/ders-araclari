import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Sparkles,
  FileText,
  Link as LinkIcon,
  Mic,
  Upload,
  Loader2,
  Search,
  X,
  CheckCircle,
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { generationApi, curriculumApi, fileApi } from '@/services/api';
import { cn } from '@/lib/utils';

type InputType = 'text' | 'file' | 'url' | 'voice';
type OutputFormat =
  | 'quiz_mcq'
  | 'quiz_true_false'
  | 'lesson_plan_5e'
  | 'lesson_plan_stem'
  | 'presentation_basic'
  | 'worksheet_classic'
  | 'rubric_analytic';

const outputFormatOptions: { value: OutputFormat; label: string; icon: string }[] = [
  { value: 'quiz_mcq', label: 'Çoktan Seçmeli Quiz', icon: '❓' },
  { value: 'quiz_true_false', label: 'Doğru/Yanlış Testi', icon: '✓✗' },
  { value: 'lesson_plan_5e', label: '5E Ders Planı', icon: '📋' },
  { value: 'lesson_plan_stem', label: 'STEM Ders Planı', icon: '🔬' },
  { value: 'presentation_basic', label: 'Temel Sunum', icon: '📊' },
  { value: 'worksheet_classic', label: 'Klasik Çalışma Kağıdı', icon: '📝' },
  { value: 'rubric_analytic', label: 'Analitik Rubrik', icon: '📐' },
];

export default function GeneratePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Form state
  const [inputType, setInputType] = useState<InputType>('text');
  const [inputText, setInputText] = useState('');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('quiz_mcq');
  const [selectedOutcomes, setSelectedOutcomes] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [numQuestions, setNumQuestions] = useState(10);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [showOutcomeSearch, setShowOutcomeSearch] = useState(false);

  // Search outcomes
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['outcomeSearch', searchQuery],
    queryFn: () => curriculumApi.searchOutcomes({ q: searchQuery, limit: 10 }),
    enabled: searchQuery.length >= 2,
  });

  // File upload mutation
  const uploadMutation = useMutation({
    mutationFn: (file: File) => fileApi.upload(file),
    onSuccess: (response) => {
      // File uploaded successfully
      console.log('File uploaded:', response.data.data);
    },
  });

  // Generation mutation
  const generateMutation = useMutation({
    mutationFn: () =>
      generationApi.create({
        inputType,
        inputData: inputText,
        outputFormat,
        learningOutcomes: selectedOutcomes,
        parameters: {
          language: 'tr',
          difficulty,
          numQuestions,
          includeExplanations: true,
          includeAnswerKey: true,
        },
      }),
    onSuccess: (response) => {
      const generationId = response.data.data.generationId;
      navigate(`/result/${generationId}`);
    },
  });

  // Dropzone for file upload
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setUploadedFile(acceptedFiles[0]);
        uploadMutation.mutate(acceptedFiles[0]);
      }
    },
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
    maxSize: 25 * 1024 * 1024, // 25MB
  });

  const handleGenerate = () => {
    if (!inputText.trim() && inputType === 'text') {
      alert('Lütfen bir metin girin');
      return;
    }
    if (selectedOutcomes.length === 0) {
      alert('Lütfen en az bir kazanım seçin');
      return;
    }
    generateMutation.mutate();
  };

  const toggleOutcome = (outcomeId: string) => {
    setSelectedOutcomes((prev) =>
      prev.includes(outcomeId)
        ? prev.filter((id) => id !== outcomeId)
        : [...prev, outcomeId]
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('generate.title')}</h1>
        <p className="text-gray-600 mt-1">{t('generate.subtitle')}</p>
      </div>

      <div className="space-y-6">
        {/* Input Type Selection */}
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-lg font-semibold mb-4">{t('generate.inputType')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { type: 'text' as InputType, icon: FileText, label: t('generate.inputTypes.text') },
              { type: 'file' as InputType, icon: Upload, label: t('generate.inputTypes.file') },
              { type: 'url' as InputType, icon: LinkIcon, label: t('generate.inputTypes.url') },
              { type: 'voice' as InputType, icon: Mic, label: t('generate.inputTypes.voice') },
            ].map(({ type, icon: Icon, label }) => (
              <button
                key={type}
                onClick={() => setInputType(type)}
                className={cn(
                  'flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-colors',
                  inputType === type
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <Icon className="w-6 h-6 mb-2" />
                <span className="text-sm font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Input Area */}
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-lg font-semibold mb-4">Giriş</h2>
          {inputType === 'text' && (
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t('generate.inputPlaceholder')}
              className="w-full h-40 px-4 py-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          )}
          {inputType === 'file' && (
            <div
              {...getRootProps()}
              className={cn(
                'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
                isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'
              )}
            >
              <input {...getInputProps()} />
              {uploadedFile ? (
                <div className="flex items-center justify-center space-x-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span>{uploadedFile.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setUploadedFile(null);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="w-10 h-10 mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">
                    Dosyayı sürükleyin veya tıklayarak seçin
                  </p>
                  <p className="text-sm text-gray-400 mt-1">
                    PDF, Word, Resim (max 25MB)
                  </p>
                </>
              )}
            </div>
          )}
          {inputType === 'url' && (
            <input
              type="url"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="https://..."
              className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          )}
        </div>

        {/* Learning Outcomes Selection */}
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-lg font-semibold mb-4">{t('generate.selectOutcomes')}</h2>

          {/* Search Input */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowOutcomeSearch(true);
              }}
              onFocus={() => setShowOutcomeSearch(true)}
              placeholder="Kazanım ara (örn: kesirler, cümle türleri)"
              className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            />

            {/* Search Results Dropdown */}
            {showOutcomeSearch && searchQuery.length >= 2 && (
              <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-auto">
                {isSearching ? (
                  <div className="p-4 text-center text-gray-500">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                  </div>
                ) : searchResults?.data?.data?.length > 0 ? (
                  searchResults.data.data.map((outcome: any) => (
                    <button
                      key={outcome.id}
                      onClick={() => {
                        toggleOutcome(outcome.id);
                        setShowOutcomeSearch(false);
                      }}
                      className={cn(
                        'w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-b-0',
                        selectedOutcomes.includes(outcome.id) && 'bg-primary/5'
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="font-mono text-sm text-primary">
                            {outcome.code}
                          </span>
                          <p className="text-sm text-gray-700 mt-1">
                            {outcome.outcomeText}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {outcome.subject} - {outcome.gradeLevel}. Sınıf
                          </p>
                        </div>
                        {selectedOutcomes.includes(outcome.id) && (
                          <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-gray-500">
                    Sonuç bulunamadı
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Selected Outcomes */}
          {selectedOutcomes.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                Seçili Kazanımlar ({selectedOutcomes.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedOutcomes.map((id) => (
                  <span
                    key={id}
                    className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm"
                  >
                    {id.slice(0, 8)}...
                    <button
                      onClick={() => toggleOutcome(id)}
                      className="ml-2 hover:text-primary/70"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Output Format Selection */}
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-lg font-semibold mb-4">{t('generate.outputFormat')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {outputFormatOptions.map((format) => (
              <button
                key={format.value}
                onClick={() => setOutputFormat(format.value)}
                className={cn(
                  'flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-colors',
                  outputFormat === format.value
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <span className="text-2xl mb-2">{format.icon}</span>
                <span className="text-sm font-medium text-center">{format.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Additional Parameters */}
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-lg font-semibold mb-4">Parametreler</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Difficulty */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('generate.parameters.difficulty')}
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="easy">{t('generate.difficulty.easy')}</option>
                <option value="medium">{t('generate.difficulty.medium')}</option>
                <option value="hard">{t('generate.difficulty.hard')}</option>
              </select>
            </div>

            {/* Number of Questions (only for quiz formats) */}
            {outputFormat.startsWith('quiz_') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('generate.parameters.numQuestions')}
                </label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(parseInt(e.target.value))}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            )}
          </div>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={generateMutation.isPending || selectedOutcomes.length === 0}
          className="w-full flex items-center justify-center space-x-2 bg-primary text-white py-4 rounded-lg font-semibold text-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {generateMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t('generate.generating')}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>{t('generate.generateButton')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
