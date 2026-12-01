import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import { findPublishedEpisodeBySlug, findAdjacentEpisodes } from '@/repositories/episodes.repository';
import { toPublicContentBlocks } from '@/models/content-block.model';
import { CHARACTERS } from '@/features/characters/characters.data';
import AppBreadcrumbs from '@/components/layout/AppBreadcrumbs';
import ReadingProgress from '@/components/episode/ReadingProgress';
import TableOfContents from '@/components/episode/TableOfContents';
import { buildTocEntries } from '@/components/episode/toc';
import ContentBlockRenderer from '@/components/episode/ContentBlockRenderer';
import EpisodeAudioPlayer from '@/components/episode/EpisodeAudioPlayer';
import EpisodeAdjacentNav from '@/components/episode/EpisodeAdjacentNav';
import EpisodeLanguageView from '@/components/episode/EpisodeLanguageView';
import { buildArticleSchema, buildBreadcrumbSchema } from '@/lib/seo/structured-data';

const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ episodeSlug: string }>;
}): Promise<Metadata> {
  const { episodeSlug } = await params;
  const episode = await findPublishedEpisodeBySlug(episodeSlug);
  if (!episode) return {};

  const title = episode.seo?.metaTitle || episode.title;
  const description = episode.seo?.metaDescription || episode.excerpt;
  const canonical = episode.seo?.canonicalUrl || `${APP_URL}/episodes/${episode.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    robots: episode.seo?.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: episode.seo?.ogTitle || title,
      description: episode.seo?.ogDescription || description,
      type: 'article',
      url: canonical,
      images: episode.heroImage ? [episode.heroImage] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: episode.seo?.ogTitle || title,
      description: episode.seo?.ogDescription || description,
      images: episode.heroImage ? [episode.heroImage] : undefined,
    },
  };
}

export default async function EpisodePage({
  params,
}: {
  params: Promise<{ episodeSlug: string }>;
}) {
  const { episodeSlug } = await params;
  const episode = await findPublishedEpisodeBySlug(episodeSlug);
  if (!episode) notFound();

  const { previous, next } = await findAdjacentEpisodes(episode.moduleId, episode.episodeNumber);
  const publicBlocks = toPublicContentBlocks(episode.contentBlocks);
  const tocEntries = buildTocEntries(publicBlocks);
  const publicBlocksEn = episode.contentBlocksEn?.length
    ? toPublicContentBlocks(episode.contentBlocksEn)
    : undefined;
  const tocEntriesEn = publicBlocksEn ? buildTocEntries(publicBlocksEn) : undefined;
  const teacher = CHARACTERS[episode.teacherCharacter];
  const student = CHARACTERS[episode.studentCharacter];

  const articleSchema = buildArticleSchema(episode, APP_URL);
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', url: APP_URL },
    { name: episode.seriesTitle, url: `${APP_URL}/series/${episode.seriesSlug}` },
    { name: episode.moduleTitle, url: `${APP_URL}/series/${episode.seriesSlug}/module/${episode.moduleSlug}` },
    { name: episode.title, url: `${APP_URL}/episodes/${episode.slug}` },
  ]);

  return (
    <>
      {/* Server-generated structured data, not user-authored HTML — safe
          to inline as JSON. */}
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <ReadingProgress episodeSlug={episode.slug} />

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <AppBreadcrumbs
          items={[
            { label: 'Series', href: '/series' },
            { label: episode.seriesTitle, href: `/series/${episode.seriesSlug}` },
            { label: episode.moduleTitle, href: `/series/${episode.seriesSlug}/module/${episode.moduleSlug}` },
            { label: episode.title },
          ]}
        />

        <EpisodeLanguageView
          episodeNumber={episode.episodeNumber}
          title={episode.title}
          subtitle={episode.subtitle}
          titleEn={episode.titleEn}
          subtitleEn={episode.subtitleEn}
          readingTime={episode.readingTime}
          teacher={teacher}
          student={student}
          hinglishTocMobile={<TableOfContents entries={tocEntries} />}
          englishTocMobile={tocEntriesEn ? <TableOfContents entries={tocEntriesEn} /> : undefined}
          hinglishTocDesktop={<TableOfContents entries={tocEntries} />}
          englishTocDesktop={tocEntriesEn ? <TableOfContents entries={tocEntriesEn} /> : undefined}
          audioPlayer={
            episode.audio ? (
              <Box className="reading-measure" sx={{ maxWidth: { xs: '100%', md: 'var(--measure-reading)' } }}>
                <EpisodeAudioPlayer audio={episode.audio} />
              </Box>
            ) : undefined
          }
          hinglishContent={publicBlocks.map((block) => (
            <ContentBlockRenderer
              key={block.id}
              block={block}
              episodeSlug={episode.slug}
              episodeTitle={episode.title}
            />
          ))}
          englishContent={
            publicBlocksEn
              ? publicBlocksEn.map((block) => (
                  <ContentBlockRenderer
                    key={block.id}
                    block={block}
                    episodeSlug={episode.slug}
                    episodeTitle={episode.titleEn || episode.title}
                  />
                ))
              : undefined
          }
          adjacentNav={<EpisodeAdjacentNav previous={previous} next={next} />}
        />
      </Container>
    </>
  );
}
