import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Search, ChevronRight, BookOpen, Loader2 } from 'lucide-react';
import { curriculumApi } from '@/services/api';
import { cn } from '@/lib/utils';

export default function CurriculumPage() {
  const { t } = useTranslation();

  const [selectedSystem, setSelectedSystem] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch curriculum systems
  const { data: systemsData } = useQuery({
    queryKey: ['curriculumSystems'],
    queryFn: () => curriculumApi.getSystems(),
  });

  // Fetch subjects for selected system
  const { data: subjectsData } = useQuery({
    queryKey: ['subjects', selectedSystem],
    queryFn: () => curriculumApi.getSubjects(selectedSystem!),
    enabled: !!selectedSystem,
  });

  // Fetch grades for selected subject
  const { data: gradesData } = useQuery({
    queryKey: ['grades', selectedSystem, selectedSubject],
    queryFn: () => curriculumApi.getGrades(selectedSystem!, selectedSubject!),
    enabled: !!selectedSystem && !!selectedSubject,
  });

  // Fetch outcomes
  const { data: outcomesData, isLoading: loadingOutcomes } = useQuery({
    queryKey: ['outcomes', selectedSystem, selectedSubject, selectedGrade],
    queryFn: () =>
      curriculumApi.getOutcomes(selectedSystem!, selectedSubject!, selectedGrade!),
    enabled: !!selectedSystem && !!selectedSubject && !!selectedGrade,
  });

  // Search outcomes
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['outcomeSearch', searchQuery],
    queryFn: () => curriculumApi.searchOutcomes({ q: searchQuery, limit: 20 }),
    enabled: searchQuery.length >= 2,
  });

  const systems = systemsData?.data?.data || [];
  const subjects = subjectsData?.data?.data || [];
  const grades = gradesData?.data?.data || [];
  const outcomes = outcomesData?.data?.data || [];

  const systemLabels: Record<string, string> = {
    MEB: 'MEB Müfredatı (Türkiye)',
    CCSS: 'Common Core (ABD)',
    IB: 'International Baccalaureate',
    Cambridge: 'Cambridge Curriculum',
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('curriculum.title')}</h1>
        <p className="text-gray-600 mt-1">
          Müfredat kazanımlarını keşfedin ve içerik üretimi için seçin
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('curriculum.searchOutcomes')}
            className="w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        {/* Search Results */}
        {searchQuery.length >= 2 && (
          <div className="mt-4">
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : searchResults?.data?.data?.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-500 mb-3">
                  {searchResults.data.meta.total} sonuç bulundu
                </p>
                {searchResults.data.data.map((outcome: any) => (
                  <div
                    key={outcome.id}
                    className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-sm text-primary">
                          {outcome.code}
                        </span>
                        <p className="text-gray-700 mt-1">{outcome.outcomeText}</p>
                        <div className="flex items-center space-x-2 mt-2 text-xs text-gray-500">
                          <span>{outcome.curriculumSystem}</span>
                          <span>•</span>
                          <span>{outcome.subject}</span>
                          <span>•</span>
                          <span>{outcome.gradeLevel}. Sınıf</span>
                          {outcome.bloomLevel && (
                            <>
                              <span>•</span>
                              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                {outcome.bloomLevel}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">
                {t('curriculum.noOutcomes')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Curriculum Browser */}
      {!searchQuery && (
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Systems */}
          <div className="bg-white rounded-lg border p-4">
            <h3 className="font-semibold mb-3">{t('curriculum.selectSystem')}</h3>
            <div className="space-y-2">
              {systems.map((system: string) => (
                <button
                  key={system}
                  onClick={() => {
                    setSelectedSystem(system);
                    setSelectedSubject(null);
                    setSelectedGrade(null);
                  }}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                    selectedSystem === system
                      ? 'bg-primary text-white'
                      : 'hover:bg-gray-100'
                  )}
                >
                  {systemLabels[system] || system}
                </button>
              ))}
            </div>
          </div>

          {/* Subjects */}
          <div className="bg-white rounded-lg border p-4">
            <h3 className="font-semibold mb-3">{t('curriculum.selectSubject')}</h3>
            {selectedSystem ? (
              <div className="space-y-2">
                {subjects.map((subject: string) => (
                  <button
                    key={subject}
                    onClick={() => {
                      setSelectedSubject(subject);
                      setSelectedGrade(null);
                    }}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between',
                      selectedSubject === subject
                        ? 'bg-primary text-white'
                        : 'hover:bg-gray-100'
                    )}
                  >
                    <span>{subject}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Önce bir sistem seçin</p>
            )}
          </div>

          {/* Grades */}
          <div className="bg-white rounded-lg border p-4">
            <h3 className="font-semibold mb-3">{t('curriculum.selectGrade')}</h3>
            {selectedSubject ? (
              <div className="space-y-2">
                {grades.map((grade: string) => (
                  <button
                    key={grade}
                    onClick={() => setSelectedGrade(grade)}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                      selectedGrade === grade
                        ? 'bg-primary text-white'
                        : 'hover:bg-gray-100'
                    )}
                  >
                    {grade}. Sınıf
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Önce bir ders seçin</p>
            )}
          </div>

          {/* Outcomes */}
          <div className="bg-white rounded-lg border p-4 lg:col-span-1">
            <h3 className="font-semibold mb-3">{t('curriculum.outcomes')}</h3>
            {selectedGrade ? (
              loadingOutcomes ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : outcomes.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {outcomes.map((outcome: any) => (
                    <div
                      key={outcome.id}
                      className="p-3 bg-gray-50 rounded-lg text-sm"
                    >
                      <span className="font-mono text-xs text-primary block mb-1">
                        {outcome.code}
                      </span>
                      <p className="text-gray-700">{outcome.outcomeText}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm">{t('curriculum.noOutcomes')}</p>
              )
            ) : (
              <p className="text-gray-400 text-sm">Önce bir sınıf seçin</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
