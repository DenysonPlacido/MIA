import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

type Language = 'Português' | 'English' | 'Español';
type Difficulty = 'Fácil' | 'Médio' | 'Difícil';
type StudyMode = 'Modo prova' | 'Modo estudo';
type MaterialType = 'Resumo' | 'Slides explicativos' | 'Simulados' | 'Caso clínico' | 'Quadro de resumo';
type Privacy = 'Público' | 'Privado';
type ScreenKey = 'dashboard' | 'settings' | 'generator' | 'search' | 'files';
type FileType = 'Simulado' | 'Resumo' | 'Slides' | 'Caso clínico';

type SettingsState = {
  questionCount: number;
  alternativesCount: 4 | 5;
  mainLanguage: Language;
  profileName: string;
  privacy: Privacy;
  difficulty: Difficulty;
  examTime: number;
  studyMode: StudyMode;
};

type GeneratedContent = {
  id: string;
  title: string;
  type: FileType;
  topic: string;
  difficulty: Difficulty;
  score: number;
  favorite: boolean;
  percentage: number;
  timeLabel: string;
  explanation: string;
  answers: string[];
  recommendation: string;
};

const STORAGE_KEY = 'mia-preferences-v1';
const HISTORY_KEY = 'mia-settings-history-v1';

const defaultSettings: SettingsState = {
  questionCount: 15,
  alternativesCount: 4,
  mainLanguage: 'Português',
  profileName: 'Dra. Amanda',
  privacy: 'Privado',
  difficulty: 'Médio',
  examTime: 30,
  studyMode: 'Modo estudo',
};

const defaultFiles: GeneratedContent[] = [
  {
    id: '1',
    title: 'Simulado de Anatomia - Neuroeixo',
    type: 'Simulado',
    topic: 'Anatomia',
    difficulty: 'Difícil',
    score: 890,
    favorite: true,
    percentage: 87,
    timeLabel: '22 min',
    explanation: 'O feedback detalha vias corticoespinais, cruzamentos e correlações clínicas.',
    answers: ['A', 'C', 'B', 'D'],
    recommendation: 'Revisar tronco encefálico com quadro comparativo.',
  },
  {
    id: '2',
    title: 'Resumo - Sepse e manejo inicial',
    type: 'Resumo',
    topic: 'Clínica Médica',
    difficulty: 'Médio',
    score: 740,
    favorite: false,
    percentage: 91,
    timeLabel: '8 min',
    explanation: 'Resumo estruturado com bundles, metas de lactato e fluxograma de antibioticoterapia.',
    answers: ['Monitorização', 'Culturas', 'Antibiótico', 'Reposição volêmica'],
    recommendation: 'Transformar em slides rápidos para revisão pré-plantão.',
  },
  {
    id: '3',
    title: 'Caso clínico - Dor torácica na emergência',
    type: 'Caso clínico',
    topic: 'Cardiologia',
    difficulty: 'Fácil',
    score: 810,
    favorite: true,
    percentage: 79,
    timeLabel: '15 min',
    explanation: 'Caso com ECG, biomarcadores e estratificação de risco em etapas.',
    answers: ['ECG imediato', 'AAS', 'Troponina seriada', 'Estratificação TIMI'],
    recommendation: 'Refazer o caso em modo prova para consolidar tomada de decisão.',
  },
];

const leaderboard = [
  { name: 'Dr. Lucas', points: 3920 },
  { name: 'Você', points: 3580 },
  { name: 'Dra. Sofia', points: 3410 },
];

const suggestionPresets = [
  '15 questões + 4 alternativas + modo estudo',
  '20 questões + 5 alternativas + modo prova',
  'Resumo bilíngue com tradução automática para português',
];

const recentSearches = ['Anatomia', 'Sepse', 'Cardiologia', 'Caso clínico'];

export default function App() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 820;
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('dashboard');
  const [settings, setSettings] = useState<SettingsState>(defaultSettings);
  const [settingsHistory, setSettingsHistory] = useState<string[]>([]);
  const [materialType, setMaterialType] = useState<MaterialType>('Simulados');
  const [prompt, setPrompt] = useState('Simulado de anatomia sobre sistema nervoso central');
  const [uploadLabel, setUploadLabel] = useState('PDF, DOCX ou imagem do professor');
  const [files, setFiles] = useState<GeneratedContent[]>(defaultFiles);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'Todos' | FileType>('Todos');
  const [searchTopic, setSearchTopic] = useState('Todos');

  useEffect(() => {
    const loadData = async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const history = await AsyncStorage.getItem(HISTORY_KEY);

      if (saved) {
        setSettings(JSON.parse(saved) as SettingsState);
      }

      if (history) {
        setSettingsHistory(JSON.parse(history) as string[]);
      }
    };

    void loadData();
  }, []);

  useEffect(() => {
    const saveData = async () => {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    };

    void saveData();
  }, [settings]);

  const translatedHelper = settings.mainLanguage === 'Português'
    ? 'Conteúdo em português nativo.'
    : `Geração em ${settings.mainLanguage} com tradução automática para português.`;

  const searchResults = useMemo(() => {
    return files.filter((file) => {
      const matchesTerm = [file.title, file.topic, 'Dr. Lucas', settings.profileName]
        .join(' ')
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const matchesType = searchType === 'Todos' || file.type === searchType;
      const matchesTopic = searchTopic === 'Todos' || file.topic === searchTopic;
      return matchesTerm && matchesType && matchesTopic;
    });
  }, [files, searchTerm, searchTopic, searchType, settings.profileName]);

  const savePresetToHistory = (label: string) => {
    const next = [label, ...settingsHistory.filter((item) => item !== label)].slice(0, 5);
    setSettingsHistory(next);
    void AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  };

  const applyPreset = (preset: typeof suggestionPresets[number]) => {
    if (preset.includes('20')) {
      setSettings((current) => ({ ...current, questionCount: 20, alternativesCount: 5, studyMode: 'Modo prova' }));
    } else if (preset.includes('bilíngue')) {
      setSettings((current) => ({ ...current, mainLanguage: 'English' }));
    } else {
      setSettings((current) => ({ ...current, questionCount: 15, alternativesCount: 4, studyMode: 'Modo estudo' }));
    }

    savePresetToHistory(preset);
  };

  const updateSetting = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const generateMaterial = () => {
    const contentMap: Record<MaterialType, FileType> = {
      Resumo: 'Resumo',
      'Slides explicativos': 'Slides',
      Simulados: 'Simulado',
      'Caso clínico': 'Caso clínico',
      'Quadro de resumo': 'Resumo',
    };

    const item: GeneratedContent = {
      id: `${Date.now()}`,
      title: `${materialType} • ${prompt}`,
      type: contentMap[materialType],
      topic: prompt.includes('anato') ? 'Anatomia' : 'Estudos médicos',
      difficulty: settings.difficulty,
      score: 780,
      favorite: false,
      percentage: 88,
      timeLabel: `${settings.examTime} min`,
      explanation: 'Conteúdo gerado por IA com estrutura clínica, flash review e justificativas detalhadas.',
      answers: ['Alternativa A', 'Alternativa C', 'Alternativa B', 'Alternativa D'],
      recommendation: 'A IA detectou lacunas e sugere revisar farmacologia relacionada ao tema.',
    };

    setFiles((current) => [item, ...current]);
    setActiveScreen('files');
  };

  const toggleFavorite = (id: string) => {
    setFiles((current) => current.map((file) => (
      file.id === id ? { ...file, favorite: !file.favorite } : file
    )));
  };

  const renderChipGroup = <T extends string>(items: readonly T[], value: T, onPress: (item: T) => void) => (
    <View style={styles.chipGroup}>
      {items.map((item) => (
        <Pressable
          key={item}
          onPress={() => onPress(item)}
          style={[styles.chip, value === item && styles.chipActive]}
        >
          <Text style={[styles.chipText, value === item && styles.chipTextActive]}>{item}</Text>
        </Pressable>
      ))}
    </View>
  );

  const screenPadding = isTablet ? styles.tabletPadding : undefined;

  return (
    <LinearGradient colors={['#050505', '#121212', '#1E1A12']} style={styles.appBackground}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={[styles.container, screenPadding]} showsVerticalScrollIndicator={false}>
          <View style={[styles.heroCard, isTablet && styles.heroCardTablet]}>
            <View style={styles.heroTextContainer}>
              <Text style={styles.eyebrow}>Medical Artificial Intelligence</Text>
              <Text style={styles.title}>MIA</Text>
              <Text style={styles.subtitle}>
                Assistente premium de estudos médicos com IA, simulados inteligentes, progresso em tempo real e experiência otimizada para iPhone, iPad e Android.
              </Text>
            </View>
            <View style={styles.heroMetrics}>
              <MetricCard label="Taxa média" value="88%" icon="pulse-outline" />
              <MetricCard label="Sequência" value="16 dias" icon="flame-outline" />
              <MetricCard label="Ranking" value="#2" icon="trophy-outline" />
            </View>
          </View>

          <View style={[styles.authCard, isTablet && styles.rowLayout]}>
            <InfoTile icon="logo-google" title="Entrar com Google" description="Sincronização rápida com nuvem e progresso unificado." />
            <InfoTile icon="logo-apple" title="Entrar com Apple" description="Experiência premium com foco em iPhone e iPad." />
            <InfoTile icon="mail-outline" title="Entrar por Email" description="Acesso institucional para estudantes e residentes." />
          </View>

          <View style={styles.tabBar}>
            {[
              ['dashboard', 'speedometer-outline', 'Dashboard'],
              ['settings', 'settings-outline', 'Configurações'],
              ['generator', 'sparkles-outline', 'Gerar'],
              ['search', 'search-outline', 'Buscar'],
              ['files', 'folder-open-outline', 'Arquivos'],
            ].map(([key, icon, label]) => {
              const selected = activeScreen === key;
              return (
                <Pressable key={key} onPress={() => setActiveScreen(key as ScreenKey)} style={[styles.tabButton, selected && styles.tabButtonActive]}>
                  <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={18} color={selected ? '#050505' : '#D7D7D7'} />
                  <Text style={[styles.tabText, selected && styles.tabTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          {activeScreen === 'dashboard' && (
            <View style={styles.sectionStack}>
              <SectionCard title="Dashboard de progresso" subtitle="A IA acompanha evolução por matéria, taxa de acertos e conteúdo recomendado.">
                <View style={[styles.rowLayout, styles.gap16]}>
                  <ProgressCard title="Anatomia" value="92%" trend="+8% esta semana" />
                  <ProgressCard title="Cardiologia" value="81%" trend="+4% esta semana" />
                  <ProgressCard title="Clínica Médica" value="88%" trend="+6% esta semana" />
                </View>
                <View style={styles.insightCard}>
                  <Text style={styles.insightTitle}>Recomendação inteligente</Text>
                  <Text style={styles.bodyText}>Com base nos erros recentes, MIA sugere refazer um caso clínico de dor torácica e revisar sepse com quadro-resumo bilíngue.</Text>
                </View>
              </SectionCard>

              <SectionCard title="Gamificação" subtitle="Pontuação, níveis e conquistas para manter constância nos estudos.">
                <View style={[styles.rowLayout, styles.gap16]}>
                  <AchievementCard icon="medal-outline" title="Nível Ouro" description="3.580 pontos acumulados" />
                  <AchievementCard icon="ribbon-outline" title="Conquista" description="7 simulados acima de 85%" />
                  <AchievementCard icon="star-outline" title="Streak" description="16 dias de revisão ativa" />
                </View>
              </SectionCard>

              <SectionCard title="Ranking de desempenho" subtitle="Compare sua evolução com colegas e metas pessoais.">
                {leaderboard.map((entry, index) => (
                  <View key={entry.name} style={styles.rankRow}>
                    <Text style={styles.rankIndex}>#{index + 1}</Text>
                    <Text style={styles.rankName}>{entry.name}</Text>
                    <Text style={styles.rankPoints}>{entry.points} pts</Text>
                  </View>
                ))}
              </SectionCard>
            </View>
          )}

          {activeScreen === 'settings' && (
            <SectionCard title="Tela de configurações" subtitle="Preferências salvas automaticamente com histórico e sugestões inteligentes.">
              <Label text="Quantidade de questões" />
              {renderChipGroup([10, 15, 20, 25].map(String) as unknown as readonly string[], String(settings.questionCount), (item) => updateSetting('questionCount', Number(item)))}

              <Label text="Alternativas por questão" />
              {renderChipGroup(['4', '5'], String(settings.alternativesCount), (item) => updateSetting('alternativesCount', Number(item) as 4 | 5))}

              <View style={styles.inlineBetween}>
                <View>
                  <Label text="Somente 1 alternativa correta" />
                  <Text style={styles.helperText}>Regra fixa para garantir padrão de prova real.</Text>
                </View>
                <Switch value disabled trackColor={{ false: '#4A4A4A', true: '#D4AF37' }} thumbColor="#050505" />
              </View>

              <Label text="Idioma principal" />
              {renderChipGroup(['Português', 'English', 'Español'], settings.mainLanguage, (item) => updateSetting('mainLanguage', item as Language))}
              <Text style={styles.helperText}>{translatedHelper}</Text>

              <Label text="Nome do perfil" />
              <TextInput value={settings.profileName} onChangeText={(value) => updateSetting('profileName', value)} style={styles.input} placeholder="Seu nome profissional" placeholderTextColor="#7D7D7D" />

              <Label text="Privacidade" />
              {renderChipGroup(['Público', 'Privado'], settings.privacy, (item) => updateSetting('privacy', item as Privacy))}

              <Label text="Sugestões padrão" />
              {suggestionPresets.map((preset) => (
                <Pressable key={preset} onPress={() => applyPreset(preset)} style={styles.presetCard}>
                  <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color="#D4AF37" />
                  <Text style={styles.presetText}>{preset}</Text>
                </Pressable>
              ))}

              <Label text="Histórico recente" />
              <View style={styles.historyWrap}>
                {(settingsHistory.length > 0 ? settingsHistory : ['Nenhuma configuração aplicada ainda.']).map((entry) => (
                  <View key={entry} style={styles.historyChip}>
                    <Text style={styles.historyText}>{entry}</Text>
                  </View>
                ))}
              </View>
            </SectionCard>
          )}

          {activeScreen === 'generator' && (
            <SectionCard title="Geração de material" subtitle="O núcleo da MIA usa IA avançada para interpretar arquivos e criar conteúdo estruturado.">
              <Label text="Tipo de conteúdo" />
              {renderChipGroup(['Resumo', 'Slides explicativos', 'Simulados', 'Caso clínico', 'Quadro de resumo'], materialType, (item) => setMaterialType(item as MaterialType))}

              <Label text="Entrada manual" />
              <TextInput value={prompt} onChangeText={setPrompt} multiline style={[styles.input, styles.textArea]} placeholder="Ex: Simulado de anatomia" placeholderTextColor="#7D7D7D" />

              <Label text="Arquivos enviados" />
              <Pressable onPress={() => setUploadLabel('Arquivo anexado: anatomia_snc.pdf + imagem de lâmina histológica')} style={styles.uploadCard}>
                <Ionicons name="cloud-upload-outline" size={22} color="#D4AF37" />
                <Text style={styles.uploadTitle}>PDF, DOCX e imagens</Text>
                <Text style={styles.helperText}>{uploadLabel}</Text>
              </Pressable>

              <View style={[styles.rowLayout, styles.gap16]}>
                <MiniSetting label="Dificuldade" value={settings.difficulty} onPress={() => updateSetting('difficulty', settings.difficulty === 'Fácil' ? 'Médio' : settings.difficulty === 'Médio' ? 'Difícil' : 'Fácil')} />
                <MiniSetting label="Tempo" value={`${settings.examTime} min`} onPress={() => updateSetting('examTime', settings.examTime === 30 ? 45 : settings.examTime === 45 ? 60 : 30)} />
                <MiniSetting label="Modo" value={settings.studyMode} onPress={() => updateSetting('studyMode', settings.studyMode === 'Modo estudo' ? 'Modo prova' : 'Modo estudo')} />
              </View>

              <View style={styles.aiChecklist}>
                <ChecklistItem text="Interpretação inteligente de arquivos" />
                <ChecklistItem text="Geração de perguntas clínicas com 1 correta" />
                <ChecklistItem text="Correção automática com porcentagem e justificativas" />
                <ChecklistItem text="Sugestão de conteúdos com base nos erros" />
              </View>

              <Pressable onPress={generateMaterial} style={styles.primaryButton}>
                <Text style={styles.primaryButtonText}>Gerar conteúdo com IA</Text>
              </Pressable>

              <Pressable onPress={() => setActiveScreen('files')} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>➡️ Ir para Simulados</Text>
              </Pressable>
            </SectionCard>
          )}

          {activeScreen === 'search' && (
            <SectionCard title="Busca inteligente" subtitle="Localize usuários, conteúdos e matérias com autocomplete e histórico contextual.">
              <TextInput value={searchTerm} onChangeText={setSearchTerm} style={styles.input} placeholder="Buscar por usuário, título ou matéria" placeholderTextColor="#7D7D7D" />

              <Label text="Sugestões do histórico" />
              <View style={styles.historyWrap}>
                {recentSearches.map((entry) => (
                  <Pressable key={entry} onPress={() => setSearchTerm(entry)} style={styles.historyChip}>
                    <Text style={styles.historyText}>{entry}</Text>
                  </Pressable>
                ))}
              </View>

              <Label text="Filtro por tipo" />
              {renderChipGroup(['Todos', 'Simulado', 'Resumo', 'Caso clínico', 'Slides'], searchType, (item) => setSearchType(item as 'Todos' | FileType))}

              <Label text="Filtro por matéria/tema" />
              {renderChipGroup(['Todos', 'Anatomia', 'Cardiologia', 'Clínica Médica', 'Estudos médicos'], searchTopic, setSearchTopic)}

              <View style={styles.resultList}>
                {searchResults.map((result) => (
                  <View key={result.id} style={styles.resultCard}>
                    <Text style={styles.resultTitle}>{result.title}</Text>
                    <Text style={styles.helperText}>{result.topic} • {result.type} • {result.percentage}% de acertos</Text>
                  </View>
                ))}
              </View>
            </SectionCard>
          )}

          {activeScreen === 'files' && (
            <SectionCard title="Arquivos e conteúdos gerados" subtitle="Acesse simulados, resumos, slides e casos clínicos com modo offline, favoritos e compartilhamento rápido.">
              {files.map((file) => (
                <View key={file.id} style={styles.fileCard}>
                  <View style={styles.inlineBetween}>
                    <View style={styles.fileTitleWrap}>
                      <Text style={styles.fileTitle}>{file.title}</Text>
                      <Text style={styles.helperText}>{file.topic} • {file.difficulty} • {file.timeLabel}</Text>
                    </View>
                    <Pressable onPress={() => toggleFavorite(file.id)}>
                      <Ionicons name={file.favorite ? 'star' : 'star-outline'} size={22} color="#D4AF37" />
                    </Pressable>
                  </View>

                  <View style={styles.fileMetaRow}>
                    <MetricPill label="Resultado" value={`${file.percentage}%`} />
                    <MetricPill label="Pontuação" value={`${file.score}`} />
                    <MetricPill label="Categoria" value={file.type} />
                  </View>

                  <Text style={styles.bodyText}>Respostas do usuário: {file.answers.join(' • ')}</Text>
                  <Text style={styles.bodyText}>Explicação detalhada: {file.explanation}</Text>
                  <Text style={styles.bodyText}>Próxima sugestão da IA: {file.recommendation}</Text>

                  <View style={[styles.rowLayout, styles.gap12]}>
                    <GhostButton label="Visualizar" icon="eye-outline" />
                    <GhostButton label="Refazer" icon="refresh-outline" />
                    <GhostButton label="Baixar" icon="download-outline" />
                    <GhostButton label="WhatsApp" icon="logo-whatsapp" />
                  </View>
                </View>
              ))}

              <View style={styles.offlineCard}>
                <Ionicons name="cloud-offline-outline" size={20} color="#C0C0C0" />
                <Text style={styles.bodyText}>Modo offline habilitado para conteúdos já gerados e sincronização em nuvem preparada para backend escalável.</Text>
              </View>
            </SectionCard>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function SectionCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

function MetricCard({ label, value, icon }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.metricCard}>
      <Ionicons name={icon} size={20} color="#D4AF37" />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function ProgressCard({ title, value, trend }: { title: string; value: string; trend: string }) {
  return (
    <View style={styles.progressCard}>
      <Text style={styles.progressTitle}>{title}</Text>
      <Text style={styles.progressValue}>{value}</Text>
      <Text style={styles.helperText}>{trend}</Text>
    </View>
  );
}

function AchievementCard({ icon, title, description }: { icon: keyof typeof Ionicons.glyphMap; title: string; description: string }) {
  return (
    <View style={styles.achievementCard}>
      <Ionicons name={icon} size={22} color="#D4AF37" />
      <Text style={styles.progressTitle}>{title}</Text>
      <Text style={styles.helperText}>{description}</Text>
    </View>
  );
}

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricPill}>
      <Text style={styles.metricPillLabel}>{label}</Text>
      <Text style={styles.metricPillValue}>{value}</Text>
    </View>
  );
}

function GhostButton({ label, icon }: { label: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable style={styles.ghostButton}>
      <Ionicons name={icon} size={16} color="#EDEDED" />
      <Text style={styles.ghostButtonText}>{label}</Text>
    </Pressable>
  );
}

function InfoTile({ icon, title, description }: { icon: keyof typeof Ionicons.glyphMap; title: string; description: string }) {
  return (
    <View style={styles.infoTile}>
      <Ionicons name={icon} size={22} color="#D4AF37" />
      <Text style={styles.infoTitle}>{title}</Text>
      <Text style={styles.helperText}>{description}</Text>
    </View>
  );
}

function MiniSetting({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.miniSetting}>
      <Text style={styles.metricPillLabel}>{label}</Text>
      <Text style={styles.miniSettingValue}>{value}</Text>
    </Pressable>
  );
}

function ChecklistItem({ text }: { text: string }) {
  return (
    <View style={styles.checkItem}>
      <Ionicons name="checkmark-circle" size={18} color="#D4AF37" />
      <Text style={styles.bodyText}>{text}</Text>
    </View>
  );
}

function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  appBackground: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  container: {
    padding: 20,
    gap: 18,
  },
  tabletPadding: {
    paddingHorizontal: 40,
  },
  heroCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    padding: 22,
    gap: 18,
    shadowColor: '#D4AF37',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  heroCardTablet: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  heroTextContainer: {
    flex: 1,
    gap: 8,
  },
  eyebrow: {
    color: '#D4AF37',
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '800',
  },
  subtitle: {
    color: '#D9D9D9',
    fontSize: 15,
    lineHeight: 23,
  },
  heroMetrics: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  metricCard: {
    minWidth: 100,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 22,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.15)',
  },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  metricLabel: {
    color: '#BBBBBB',
    fontSize: 12,
  },
  authCard: {
    gap: 12,
  },
  rowLayout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gap16: {
    gap: 16,
  },
  gap12: {
    gap: 12,
  },
  infoTile: {
    flex: 1,
    minWidth: 180,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.14)',
  },
  infoTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.15)',
  },
  tabButtonActive: {
    backgroundColor: '#D4AF37',
    borderColor: '#D4AF37',
  },
  tabText: {
    color: '#D7D7D7',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#050505',
  },
  sectionStack: {
    gap: 18,
  },
  sectionCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.14)',
    gap: 12,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#BDBDBD',
    lineHeight: 20,
  },
  sectionContent: {
    gap: 14,
  },
  progressCard: {
    flex: 1,
    minWidth: 180,
    backgroundColor: 'rgba(212,175,55,0.1)',
    borderRadius: 22,
    padding: 16,
    gap: 8,
  },
  progressTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  progressValue: {
    color: '#D4AF37',
    fontSize: 26,
    fontWeight: '800',
  },
  insightCard: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    gap: 6,
  },
  insightTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  bodyText: {
    color: '#E8E8E8',
    lineHeight: 21,
    flexShrink: 1,
  },
  achievementCard: {
    flex: 1,
    minWidth: 160,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 22,
    padding: 16,
    gap: 8,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 12,
  },
  rankIndex: {
    color: '#D4AF37',
    fontSize: 18,
    fontWeight: '800',
    width: 34,
  },
  rankName: {
    color: '#FFFFFF',
    fontSize: 16,
    flex: 1,
  },
  rankPoints: {
    color: '#C0C0C0',
    fontWeight: '700',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  chipGroup: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.14)',
  },
  chipActive: {
    backgroundColor: 'rgba(212,175,55,0.18)',
    borderColor: '#D4AF37',
  },
  chipText: {
    color: '#E5E5E5',
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFF6D1',
  },
  inlineBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  helperText: {
    color: '#AFAFAF',
    lineHeight: 19,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.14)',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  presetCard: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 18,
    padding: 14,
  },
  presetText: {
    color: '#E9E9E9',
    flex: 1,
  },
  historyWrap: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  historyChip: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  historyText: {
    color: '#E5E5E5',
  },
  uploadCard: {
    borderRadius: 22,
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(192,192,192,0.14)',
    gap: 6,
  },
  uploadTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  miniSetting: {
    flex: 1,
    minWidth: 140,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    padding: 16,
    gap: 8,
  },
  miniSettingValue: {
    color: '#D4AF37',
    fontSize: 18,
    fontWeight: '700',
  },
  aiChecklist: {
    gap: 10,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#D4AF37',
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#050505',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.3)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  resultList: {
    gap: 10,
  },
  resultCard: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  resultTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 4,
  },
  fileCard: {
    gap: 12,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: 16,
  },
  fileTitleWrap: {
    flex: 1,
    gap: 3,
  },
  fileTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  fileMetaRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  metricPill: {
    backgroundColor: 'rgba(212,175,55,0.13)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  metricPillLabel: {
    color: '#C7C7C7',
    fontSize: 12,
  },
  metricPillValue: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  ghostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  ghostButtonText: {
    color: '#ECECEC',
    fontWeight: '600',
  },
  offlineCard: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    padding: 14,
    backgroundColor: 'rgba(192,192,192,0.08)',
  },
});
