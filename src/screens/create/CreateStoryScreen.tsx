import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { StoryInput } from '../../components/StoryInput';
import { GenreSelector } from '../../components/GenreSelector';
import { StyleSelector, type ArtStyle } from '../../components/StyleSelector';
import { AvatarReview } from '../../components/AvatarReview';
import { PageReview } from '../../components/PageReview';
import { StoryViewer } from '../../components/StoryViewer';
import { colors, fonts, spacing } from '../../constants/theme';
import type { Character, Story } from '../../types';

const STEPS = ['Write', 'Style', 'Avatars', 'Pages', 'Story'];
const POLL_INTERVAL = 3000;
const MIN_STORY_LENGTH = 100;

type JobStatus = {
  jobId: string;
  phase?: string;
  status?: string;
  characters?: Character[];
  storyPages?: { pages?: any[] };
  cover?: any;
  generatedStory?: Story;
  [key: string]: unknown;
};

export function CreateStoryScreen() {
  const navigation = useNavigation();
  const { userId } = useAuth();

  const [activeStep, setActiveStep] = useState(0);
  const [storyText, setStoryText] = useState('');
  const [genre, setGenre] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [storyPages, setStoryPages] = useState<any[]>([]);
  const [cover, setCover] = useState<any>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [artStyles, setArtStyles] = useState<ArtStyle[]>([]);
  const [styleRecommendation, setStyleRecommendation] = useState<string | null>(null);
  const [generatedStory, setGeneratedStory] = useState<Story | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stylesLoading, setStylesLoading] = useState(false);
  const [approvedNames, setApprovedNames] = useState<Set<string>>(new Set());
  const [regenerating, setRegenerating] = useState<Set<string>>(new Set());
  const [approvedPages, setApprovedPages] = useState<Set<number>>(new Set());
  const [coverApproved, setCoverApproved] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const canProceedStep0 =
    storyText.trim().length >= MIN_STORY_LENGTH && userId != null;

  const fetchJob = useCallback(async (id: string): Promise<JobStatus | null> => {
    try {
      const data = await api.get<JobStatus>(`/api/v1/job/${id}`);
      return data ?? null;
    } catch {
      return null;
    }
  }, []);

  const pollJob = useCallback(
    (id: string, onUpdate: (data: JobStatus) => void) => {
      const tick = async () => {
        const data = await fetchJob(id);
        if (data) onUpdate(data);
      };
      tick();
      pollRef.current = setInterval(tick, POLL_INTERVAL);
    },
    [fetchJob]
  );

  useEffect(() => {
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
      }
    };
  }, []);

  // Step 0 → 1: Create draft
  const handleNextFromWrite = async () => {
    if (!canProceedStep0 || !userId) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ jobId: string }>('/api/v1/drafts', {
        story: storyText.trim(),
        genre: genre || undefined,
        targetAudience: 'children',
        userId,
      });
      const id = (res as any)?.jobId ?? res?.jobId;
      if (!id) throw new Error('No job ID returned');
      setJobId(id);
      setActiveStep(1);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create draft');
    } finally {
      setLoading(false);
    }
  };

  // Fetch styles on step 1
  useEffect(() => {
    if (activeStep !== 1) return;
    let mounted = true;
    setStylesLoading(true);
    api
      .get<{ styles?: ArtStyle[]; recommendation?: string }>('/api/v1/styles')
      .then((data: any) => {
        if (!mounted) return;
        const list = data?.styles ?? data ?? [];
        setArtStyles(Array.isArray(list) ? list : []);
        setStyleRecommendation(data?.recommendation ?? null);
      })
      .catch(() => {
        if (mounted) setArtStyles([]);
      })
      .finally(() => {
        if (mounted) setStylesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeStep]);

  // Step 1 → 2: Update draft + extract characters
  const handleNextFromStyle = async () => {
    if (!jobId || !selectedStyle) return;
    setError(null);
    setLoading(true);
    try {
      await api.put(`/api/v1/drafts/${jobId}`, {
        artStyleKey: selectedStyle,
        phase: 'character_extraction',
      });
      await api.post('/api/v1/extract-characters', {
        jobId,
        artStyleKey: selectedStyle,
      });
      setActiveStep(2);
      setRegenerating(new Set());
      setApprovedNames(new Set());
      pollJob(jobId, (data) => {
        const chars = data?.characters ?? [];
        setCharacters(Array.isArray(chars) ? chars : []);
      });
    } catch (e: any) {
      setError(e?.message ?? 'Failed to extract characters');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Poll for characters
  useEffect(() => {
    if (activeStep === 2 && jobId) {
      pollJob(jobId, (data) => {
        const chars = data?.characters ?? [];
        setCharacters(Array.isArray(chars) ? chars : []);
      });
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [activeStep, jobId, pollJob]);

  const handleApproveAvatar = (name: string) => {
    setApprovedNames((prev) => new Set(prev).add(name));
  };

  const handleRegenerateAvatar = async (
    name: string,
    customDescription?: string
  ) => {
    if (!jobId) return;
    setRegenerating((prev) => new Set(prev).add(name));
    try {
      await api.post('/api/v1/regenerate-avatar', {
        jobId,
        characterName: name,
        customDescription: customDescription || undefined,
      });
    } catch {
      // ignore
    } finally {
      setRegenerating((prev) => {
        const next = new Set(prev);
        next.delete(name);
        return next;
      });
    }
  };

  const handleGenerateAvatar = async (name: string) => {
    if (!jobId) return;
    setRegenerating((prev) => new Set(prev).add(name));
    try {
      await api.post('/api/v1/generate-avatar', {
        jobId,
        characterName: name,
      });
    } catch {
      // ignore
    } finally {
      setRegenerating((prev) => {
        const next = new Set(prev);
        next.delete(name);
        return next;
      });
    }
  };

  const allAvatarsApproved =
    characters.length > 0 &&
    characters.every((c) => approvedNames.has(c.name));

  const handleNextFromAvatars = async () => {
    if (!jobId || !allAvatarsApproved) return;
    setError(null);
    setLoading(true);
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    try {
      await api.post('/api/v1/generate/pages', {
        jobId,
        targetAudience: 'children',
        generateCover: true,
      });
      setActiveStep(3);
      setApprovedPages(new Set());
      setCoverApproved(false);
      pollJob(jobId, (data) => {
        const pages = data?.storyPages?.pages ?? [];
        const cov = data?.cover ?? null;
        setStoryPages(Array.isArray(pages) ? pages : []);
        setCover(cov);
      });
    } catch (e: any) {
      setError(e?.message ?? 'Failed to generate pages');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Poll for pages/cover
  useEffect(() => {
    if (activeStep === 3 && jobId) {
      pollJob(jobId, (data) => {
        const pages = data?.storyPages?.pages ?? [];
        const cov = data?.cover ?? null;
        setStoryPages(Array.isArray(pages) ? pages : []);
        setCover(cov);
      });
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [activeStep, jobId, pollJob]);

  const handleApprovePage = (idx: number) => {
    setApprovedPages((prev) => new Set(prev).add(idx));
  };

  const handleApproveCover = () => setCoverApproved(true);

  const handleRegeneratePage = async (idx: number) => {
    if (!jobId) return;
    try {
      await api.post('/api/v1/regenerate-page', {
        jobId,
        pageNumber: idx + 1,
      });
    } catch {
      // ignore
    }
  };

  const handleRegenerateCover = async () => {
    if (!jobId) return;
    try {
      await api.post('/api/v1/regenerate-cover', { jobId });
    } catch {
      // ignore
    }
  };

  const allPagesApproved =
    storyPages.length > 0 &&
    storyPages.every((_, i) => approvedPages.has(i)) &&
    coverApproved;

  const handleFinalize = async () => {
    if (!jobId || !allPagesApproved) return;
    setError(null);
    setLoading(true);
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    try {
      const res = await api.post<Story | { story?: Story }>('/api/v1/finalize-story', {
        jobId,
      });
      const storyData = (res as any)?.story ?? res;
      setGeneratedStory(storyData as Story);
      setActiveStep(4);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to finalize story');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep((s) => s - 1);
      setError(null);
    } else {
      (navigation as any).navigate('HomeTab', { screen: 'Home' });
    }
  };

  const handleBackToLibrary = () => {
    (navigation as any).navigate('HomeTab', { screen: 'Home' });
  };

  const handleCloseStoryViewer = () => {
    handleBackToLibrary();
  };

  const getNextLabel = () => {
    if (activeStep === 0) return 'Next';
    if (activeStep === 1) return 'Next';
    if (activeStep === 2) return 'Generate Pages';
    if (activeStep === 3) return 'Finalize';
    return 'Next';
  };

  const canProceed = () => {
    if (activeStep === 0) return canProceedStep0;
    if (activeStep === 1) return !!selectedStyle;
    if (activeStep === 2) return allAvatarsApproved;
    if (activeStep === 3) return allPagesApproved;
    return false;
  };

  const handleNext = () => {
    if (activeStep === 0) handleNextFromWrite();
    else if (activeStep === 1) handleNextFromStyle();
    else if (activeStep === 2) handleNextFromAvatars();
    else if (activeStep === 3) handleFinalize();
  };

  // Step 4: View final story
  if (activeStep === 4 && generatedStory) {
    return (
      <View style={styles.container}>
        <StoryViewer
          story={generatedStory}
          onClose={handleCloseStoryViewer}
        />
        <TouchableOpacity
          style={styles.backToLibraryButton}
          onPress={handleBackToLibrary}
        >
          <Ionicons name="library-outline" size={20} color={colors.background} />
          <Text style={styles.backToLibraryText}>Back to Library</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
        <View style={styles.stepIndicator}>
          {STEPS.map((label, i) => (
            <View
              key={i}
              style={[
                styles.stepDot,
                i === activeStep && styles.stepDotActive,
                i < activeStep && styles.stepDotDone,
              ]}
            />
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={20} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {activeStep === 0 && (
          <>
            <Text style={styles.sectionLabel}>Your Story</Text>
            <StoryInput
              value={storyText}
              onChangeText={setStoryText}
              minLength={MIN_STORY_LENGTH}
            />
            <Text style={[styles.sectionLabel, { marginTop: spacing.lg }]}>
              Genre
            </Text>
            <GenreSelector value={genre} onChange={setGenre} />
          </>
        )}

        {activeStep === 1 && (
          <>
            <Text style={styles.sectionLabel}>Choose Art Style</Text>
            <StyleSelector
              styles={artStyles}
              selected={selectedStyle}
              onSelect={setSelectedStyle}
              recommendation={styleRecommendation}
              loading={stylesLoading}
            />
          </>
        )}

        {activeStep === 2 && (
          <>
            <Text style={styles.sectionLabel}>Review Characters</Text>
            <AvatarReview
              characters={characters}
              onApprove={handleApproveAvatar}
              onRegenerate={handleRegenerateAvatar}
              onGenerate={handleGenerateAvatar}
              approvedNames={approvedNames}
              regenerating={regenerating}
            />
          </>
        )}

        {activeStep === 3 && (
          <>
            <Text style={styles.sectionLabel}>Review Pages & Cover</Text>
            <PageReview
              pages={storyPages}
              cover={cover}
              onApprovePage={handleApprovePage}
              onApproveCover={handleApproveCover}
              onRegeneratePage={handleRegeneratePage}
              onRegenerateCover={handleRegenerateCover}
              approvedPages={approvedPages}
              coverApproved={coverApproved}
            />
          </>
        )}
      </ScrollView>

      {activeStep < 4 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.nextButton, !canProceed() && styles.nextButtonDisabled]}
            onPress={handleNext}
            disabled={!canProceed() || loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.background} />
            ) : (
              <>
                <Text style={styles.nextButtonText}>{getNextLabel()}</Text>
                <Ionicons name="arrow-forward" size={20} color={colors.background} />
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    paddingTop: spacing.lg + 40,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerButton: {
    marginRight: spacing.md,
  },
  stepIndicator: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceVariant,
  },
  stepDotActive: {
    backgroundColor: colors.primary,
    transform: [{ scale: 1.2 }],
  },
  stepDotDone: {
    backgroundColor: colors.success,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  sectionLabel: {
    ...fonts.subtitle,
    marginBottom: spacing.sm,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  errorText: {
    ...fonts.body,
    color: colors.error,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonText: {
    ...fonts.subtitle,
    color: colors.background,
  },
  backToLibraryButton: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    gap: spacing.sm,
  },
  backToLibraryText: {
    ...fonts.subtitle,
    color: colors.background,
  },
});
