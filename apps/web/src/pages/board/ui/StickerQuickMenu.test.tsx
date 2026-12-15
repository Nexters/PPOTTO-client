import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { boardFixture } from '@/entities/board/api/__fixtures__/board.fixture';

import type { StickerData } from './Sticker';
import { StickerQuickMenu } from './StickerQuickMenu';

vi.mock('../model/use-save-sticker-image', () => ({
  useSaveStickerImage: () => ({ saveStickerImage: vi.fn(), isSaving: false }),
}));

vi.mock('./StickerPreview', () => ({
  StickerPreview: ({ creatorName }: { creatorName?: string }) => (
    <div data-testid="sticker-preview">{creatorName && `by. ${creatorName}`}</div>
  ),
}));

function fixtureSticker(isCreator: boolean): StickerData {
  const sticker = boardFixture.stickers.find((item) => item.isCreator === isCreator);
  if (!sticker) throw new Error('스티커 fixture가 없습니다');
  return {
    ...sticker,
    posX: sticker.posX ?? 0,
    posY: sticker.posY ?? 0,
    zIndex: sticker.zIndex ?? 0,
  };
}

function renderMenu(isCreator: boolean, onClose = vi.fn()) {
  render(
    <StickerQuickMenu
      sticker={fixtureSticker(isCreator)}
      showCreator
      isOpen
      onClose={onClose}
      openedFromEdit={false}
      onRename={vi.fn()}
      onRegenerate={vi.fn()}
      isRegenerating={false}
      onDelete={vi.fn()}
      isDeleting={false}
    />,
  );
  return onClose;
}

describe('StickerQuickMenu', () => {
  it('내 스티커를 길게 누르면 미리보기와 퀵메뉴를 보여준다', () => {
    renderMenu(true);

    expect(screen.getByTestId('sticker-preview')).toHaveTextContent('by. 김용희');
    expect(screen.getByRole('button', { name: '이름 변경하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '스티커 저장' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '스티커 재생성' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '삭제하기' })).toBeInTheDocument();
  });

  it('다른 참여자의 스티커는 미리보기만 보여주고 바깥을 누르면 닫는다', () => {
    const onClose = renderMenu(false);

    expect(screen.getByTestId('sticker-preview')).toHaveTextContent('by. 이수민');
    expect(screen.queryByText('스티커 메뉴')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '스티커 저장' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '스티커 미리보기 닫기' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('미리보기 중 스티커가 보드에서 사라지면 선택을 해제한다', () => {
    const onClose = vi.fn();
    const sticker = fixtureSticker(false);
    const props = {
      showCreator: true,
      isOpen: true,
      onClose,
      openedFromEdit: false,
      onRename: vi.fn(),
      onRegenerate: vi.fn(),
      isRegenerating: false,
      onDelete: vi.fn(),
      isDeleting: false,
    };
    const { rerender } = render(<StickerQuickMenu {...props} sticker={sticker} />);

    rerender(<StickerQuickMenu {...props} sticker={undefined} />);

    expect(onClose).toHaveBeenCalledOnce();
  });
});
