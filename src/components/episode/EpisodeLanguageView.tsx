'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import ScheduleIcon from '@mui/icons-material/Schedule';
import TranslateIcon from '@mui/icons-material/Translate';
import type { CharacterProfile } from '@/features/characters/characters.data';
import CharacterAvatar from '@/components/story/CharacterAvatar';

type Language = 'hinglish' | 'english';

const STORAGE_KEY = 'sunday-sessions-lang';

export interface EpisodeLanguageViewProps {
  episodeNumber: number;
  title: string;
  subtitle?: string;
  titleEn?: string;
  subtitleEn?: string;
  readingTime: number;
  teacher: CharacterProfile;
  student: CharacterProfile;
  hinglishContent: React.ReactNode;
  englishContent?: React.ReactNode;
  hinglishTocMobile: React.ReactNode;
  englishTocMobile?: React.ReactNode;
  hinglishTocDesktop: React.ReactNode;
  englishTocDesktop?: React.ReactNode;
  audioPlayer?: React.ReactNode;
  adjacentNav: React.ReactNode;
}

export default function EpisodeLanguageView({
  episodeNumber,
  title,
  subtitle,
  titleEn,
  subtitleEn,
  readingTime,
  teacher,
  student,
  hinglishContent,
  englishContent,
  hinglishTocMobile,
  englishTocMobile,
  hinglishTocDesktop,
  englishTocDesktop,
  audioPlayer,
  adjacentNav,
}: EpisodeLanguageViewProps) {
  const hasEnglish = Boolean(englishContent);
  const [lang, setLang] = React.useState<Language>('hinglish');

  React.useEffect(() => {
    if (!hasEnglish) return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'english' || saved === 'hinglish') {
        setLang(saved);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, [hasEnglish]);

  const handleLanguageChange = (
    _event: React.MouseEvent<HTMLElement>,
    nextLang: Language | null,
  ) => {
    if (!nextLang) return;
    setLang(nextLang);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access errors
    }
  };

  const isEnglish = hasEnglish && lang === 'english';
  const activeTitle = isEnglish && titleEn ? titleEn : title;
  const activeSubtitle = isEnglish && subtitleEn ? subtitleEn : subtitle;

  return (
    <>
      <Stack spacing={1.5} sx={{ mb: 4, maxWidth: 760 }}>
        <Typography variant="overline" color="secondary.main" sx={{ fontWeight: 700 }}>
          Episode {episodeNumber}
        </Typography>
        <Typography
          component="h1"
          variant="h3"
          sx={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}
        >
          {activeTitle}
        </Typography>
        {activeSubtitle && (
          <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
            {activeSubtitle}
          </Typography>
        )}

        <Stack
          direction="row"
          spacing={2}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
          sx={{ pt: 1 }}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <CharacterAvatar character={teacher} size={32} />
            <Typography variant="body2">
              <strong>{teacher.displayName}</strong> teaches
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <CharacterAvatar character={student} size={32} />
            <Typography variant="body2">
              <strong>{student.displayName}</strong> learns
            </Typography>
          </Stack>
          <Chip
            icon={<ScheduleIcon />}
            label={`${readingTime} min read`}
            size="small"
            variant="outlined"
          />

          {hasEnglish && (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: { sm: 'auto' } }}>
              <TranslateIcon fontSize="small" color="action" aria-hidden="true" />
              <ToggleButtonGroup
                value={lang}
                exclusive
                onChange={handleLanguageChange}
                size="small"
                aria-label="Episode language"
                sx={{
                  '& .MuiToggleButton-root': {
                    px: 1.5,
                    py: 0.4,
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'none',
                  },
                }}
              >
                <ToggleButton value="hinglish" aria-label="Hinglish version">
                  Hinglish
                </ToggleButton>
                <ToggleButton value="english" aria-label="English version">
                  English
                </ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          )}
        </Stack>
      </Stack>

      <Divider sx={{ mb: 4 }} />

      <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: { xs: 'block', lg: 'none' } }}>
            {isEnglish ? englishTocMobile : hinglishTocMobile}
          </Box>

          {audioPlayer}

          <Box
            className="reading-measure"
            sx={{ maxWidth: { xs: '100%', md: 'var(--measure-reading)' } }}
          >
            {isEnglish ? englishContent : hinglishContent}
          </Box>

          {adjacentNav}
        </Box>

        <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
          {isEnglish ? englishTocDesktop : hinglishTocDesktop}
        </Box>
      </Box>
    </>
  );
}
