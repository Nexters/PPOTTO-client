import { useFlow } from '@stackflow/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { StickerCommentPosition, StickerRecap } from '@/entities/sticker/api/sticker-api';
import { useUpdateStickerCommentPositionsMutation } from '@/entities/sticker/api/sticker-mutations';
import { stickerQueryKeys } from '@/entities/sticker/api/sticker-query-keys';
import { stickerQueryOptions } from '@/entities/sticker/api/sticker-queries';
import { cn } from '@/shared/lib/cn';
import { hexToRgba } from '@/shared/lib/hex-to-rgba';
import { addNavigationBreadcrumb } from '@/shared/lib/navigation-breadcrumb';
import { useRefetchOnActive } from '@/shared/lib/use-refetch-on-active';
import { useSinglePop } from '@/shared/lib/use-single-pop';
import { useTrackActivityView } from '@/shared/lib/use-track-activity-view';
import { track } from '@/shared/lib/bridge';

import { setLastViewedRecapSticker } from '../board/model/last-viewed-recap-sticker';
import { useMarkStickerViewed } from '../board/model/use-mark-sticker-viewed';

import { RecapHeader } from './ui/RecapHeader';
import { RecapHeaderSkeleton } from './ui/RecapHeaderSkeleton';
import { RecapPhotoGrid } from './ui/RecapPhotoGrid';
import { RecapPhotoGridSkeleton } from './ui/RecapPhotoGridSkeleton';
import { RecapShareSheet } from './ui/RecapShareSheet';
import { RecapStickerVisual } from './ui/RecapStickerVisual';
import { RecapStickerVisualSkeleton } from './ui/RecapStickerVisualSkeleton';
import { RecapSummary } from './ui/RecapSummary';
import { RecapSummarySkeleton } from './ui/RecapSummarySkeleton';
import { RecapThemeTags } from './ui/RecapThemeTags';
import { RecapThemeTagsSkeleton } from './ui/RecapThemeTagsSkeleton';

type RecapPageProps = {
  stickerId: string;
  boardId: string;
};

export function RecapPage({ stickerId, boardId }: RecapPageProps) {
  const { data, refetch, isStale } = useQuery({
    ...stickerQueryOptions(stickerId),
    refetchOnMount: 'always',
  });
  const { markViewed } = useMarkStickerViewed(boardId);
  const { mutateAsync: updateCommentPositions } = useUpdateStickerCommentPositionsMutation();
  const queryClient = useQueryClient();
  const { pop } = useFlow();

  const goBack = useSinglePop(
    useCallback(() => {
      addNavigationBreadcrumb('리캡 뒤로가기 버튼');
      pop();
    }, [pop]),
  );
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const positionedStickerIdRef = useRef<string | null>(null);
  const openShare = () => {
    track('recap_share_opened');
    setIsShareOpen(true);
  };

  useRefetchOnActive(refetch, isStale);
  useTrackActivityView(Boolean(data), 'recap_viewed', { entry_point: 'board' });

  useEffect(() => {
    setLastViewedRecapSticker(stickerId);
  }, [stickerId]);

  useEffect(() => {
    const top = topRef.current;
    if (!top) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      setIsScrolled(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(top);
    return () => observer.disconnect();
  }, [data]);

  const handleInitialCommentLayout = useCallback(
    async (comments: StickerCommentPosition[]) => {
      if (positionedStickerIdRef.current === stickerId) return;
      positionedStickerIdRef.current = stickerId;

      try {
        await updateCommentPositions({ stickerId, comments });
        queryClient.setQueryData<StickerRecap>(stickerQueryKeys.detail(stickerId), (current) =>
          current
            ? {
                ...current,
                comments: current.comments.map((comment) => {
                  const position = comments.find(({ id }) => id === comment.id);
                  return position ? { ...comment, ...position } : comment;
                }),
              }
            : current,
        );
        markViewed(stickerId);
      } catch {
        positionedStickerIdRef.current = null;
      }
    },
    [markViewed, queryClient, stickerId, updateCommentPositions],
  );

  const tagContents = useMemo(
    () =>
      (data?.comments.filter((comment) => comment.posX == null) ?? []).map((tag) => tag.content),
    [data?.comments],
  );

  if (!data) {
    return (
      <div
        className="flex min-h-full w-full flex-col gap-10"
        style={{
          backgroundColor: '#000',
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          paddingBottom: 'var(--rn-safe-area-inset-bottom, env(safe-area-inset-bottom))',
        }}
      >
        <div className="flex w-full flex-col gap-10 px-5">
          <RecapHeaderSkeleton onBack={goBack} />
          <div className="flex w-full flex-col gap-6">
            <div className="flex w-full flex-col">
              <RecapStickerVisualSkeleton />
              <RecapSummarySkeleton />
            </div>
            <RecapThemeTagsSkeleton />
          </div>
        </div>
        <div className="px-5">
          <RecapPhotoGridSkeleton />
        </div>
      </div>
    );
  }

  const floatComments = data.comments.filter((comment) => comment.posX != null);

  return (
    <div
      className="flex min-h-full w-full flex-col"
      style={{
        backgroundColor: '#000',
        backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
        paddingBottom: 'var(--rn-safe-area-inset-bottom, env(safe-area-inset-bottom))',
      }}
    >
      <div
        className={cn(
          'sticky top-0 z-20 w-full px-5 transition-colors duration-200',
          isScrolled && 'bg-black/30 backdrop-blur-[10px]',
        )}
      >
        <RecapHeader title={data.sticker.title} onBack={goBack} onShare={openShare} />
      </div>
      <div
        className="relative flex w-full flex-col"
        style={{
          marginTop: 'calc(0px - var(--rn-safe-area-inset-top, env(safe-area-inset-top)) - 3rem)',
        }}
      >
        <div ref={topRef} className="absolute top-0 size-px" />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(180deg, ${hexToRgba(data.sticker.mainColor, 0.5)} 0%, rgba(102, 102, 102, 0) 63.34%)`,
          }}
        />
        <div className="relative flex w-full flex-col gap-10 px-5">
          <div
            aria-hidden
            style={{
              height: 'calc(var(--rn-safe-area-inset-top, env(safe-area-inset-top)) + 3rem)',
            }}
          />
          <div className="flex w-full flex-col gap-6">
            <div className="flex w-full flex-col">
              <RecapStickerVisual
                stickerId={stickerId}
                imageUrl={data.sticker.imageUrl ?? ''}
                floatComments={floatComments}
                isNew={data.sticker.isNew}
                onInitialLayout={handleInitialCommentLayout}
              />
              <RecapSummary content={data.summary} />
            </div>
            <RecapThemeTags tags={tagContents} />
          </div>
        </div>
      </div>
      <div className="mt-10 px-5">
        <RecapPhotoGrid stickerId={stickerId} photos={data.photos} />
      </div>
      <RecapShareSheet
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        stickerId={stickerId}
        data={data}
      />
    </div>
  );
}
