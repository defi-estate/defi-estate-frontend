import { Skeleton } from '@/components/ui/Skeleton';

export default function PropertyDetailLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-4 w-32" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-9 w-3/4 max-w-md" />
        <Skeleton className="h-5 w-1/2 max-w-xs" />
      </div>
      <Skeleton className="aspect-video w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="border-border flex flex-col gap-2 rounded-card border p-5">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-6 w-3/4" />
          </div>
        ))}
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
