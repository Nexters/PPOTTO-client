import { AnalysisPill } from '@/shared/ui/AnalysisPill';

type RecapThemeTagsProps = {
  tags: string[];
};

export function RecapThemeTags({ tags }: RecapThemeTagsProps) {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <span className="text-caption-01 text-center text-gray-400 whitespace-nowrap">테마 분석</span>
      <div className="w-full text-center text-balance">
        {tags.map((tag, index) => (
          <div key={`${tag}-${index}`} className="inline-block p-1 align-middle">
            <AnalysisPill content={tag} />
          </div>
        ))}
      </div>
    </div>
  );
}
