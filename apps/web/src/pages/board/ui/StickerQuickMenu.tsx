import { Download, Edit, Reload, Trash } from '@ppotto/assets';
import { useEffect, useRef, useState, type ComponentType } from 'react';

import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Modal } from '@/shared/ui/common/Modal';

import { useSaveStickerImage } from '../model/use-save-sticker-image';

import type { StickerData } from './Sticker';
import { StickerPreview } from './StickerPreview';

type StickerQuickMenuProps = {
  sticker: StickerData | undefined;
  showCreator: boolean;
  isOpen: boolean;
  onClose: () => void;
  openedFromEdit: boolean;
  onRename: () => void;
  onRegenerate: () => void;
  isRegenerating: boolean;
  onDelete: () => void;
  isDeleting: boolean;
};

type QuickMenuButtonProps = {
  Icon: ComponentType<{ color?: string; width?: number; height?: number }>;
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

export function QuickMenuButton({ Icon, label, onClick, disabled }: QuickMenuButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="flex w-18 flex-col items-center gap-2 disabled:opacity-50"
      onClick={onClick}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-gray-800">
        <Icon color="white" width={28} height={28} />
      </span>
      <span className="text-caption-01 w-full text-center font-medium text-white">{label}</span>
    </button>
  );
}

export function StickerQuickMenu({
  sticker,
  showCreator,
  isOpen,
  onClose,
  openedFromEdit,
  onRename,
  onRegenerate,
  isRegenerating,
  onDelete,
  isDeleting,
}: StickerQuickMenuProps) {
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const previewImageRef = useRef<HTMLDivElement>(null);
  const { saveStickerImage, isSaving } = useSaveStickerImage();
  const isPreviewOnly = isOpen && sticker?.isCreator === false;

  useEffect(() => {
    if (isOpen && !sticker) onClose();
  }, [isOpen, sticker, onClose]);

  const handleSave = () => {
    if (previewImageRef.current) void saveStickerImage(previewImageRef.current, onClose);
  };

  return (
    <>
      {isOpen && sticker && (
        <StickerPreview
          sticker={sticker}
          creatorName={showCreator ? sticker.creatorName : undefined}
          imageRef={previewImageRef}
          bottomReserveHeight={isPreviewOnly ? 0 : 198}
        />
      )}
      {isPreviewOnly && (
        <button
          type="button"
          aria-label="스티커 미리보기 닫기"
          className="fixed inset-0 z-50"
          onClick={onClose}
        />
      )}
      <BottomSheet
        isOpen={isOpen && sticker?.isCreator === true}
        onClose={onClose}
        overlayClassName="bg-transparent"
        animateOverlay={!openedFromEdit}
        animateContent={!openedFromEdit}
      >
        <span className="text-body-01 w-full text-white">스티커 메뉴</span>
        <div className="flex w-full items-start justify-between">
          <QuickMenuButton Icon={Edit} label="이름 변경하기" onClick={onRename} />
          <QuickMenuButton
            Icon={Download}
            label={isSaving ? '저장하는 중...' : '스티커 저장'}
            onClick={handleSave}
            disabled={isSaving}
          />
          <QuickMenuButton
            Icon={Reload}
            label={isRegenerating ? '재생성 중...' : '스티커 재생성'}
            onClick={onRegenerate}
            disabled={isRegenerating}
          />
          <QuickMenuButton
            Icon={Trash}
            label="삭제하기"
            onClick={() => setIsDeleteConfirmOpen(true)}
            disabled={isDeleting}
          />
        </div>
      </BottomSheet>
      <Modal
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
        title={`${sticker?.title ?? ''} 스티커를 삭제하시겠습니까?`}
        description="삭제한 스티커는 복구할 수 없습니다."
      >
        <Modal.Cancel>취소</Modal.Cancel>
        <Modal.Confirm
          onClick={() => {
            onDelete();
            setIsDeleteConfirmOpen(false);
          }}
        >
          확인
        </Modal.Confirm>
      </Modal>
    </>
  );
}
