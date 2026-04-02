import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onPageChange }: Props) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-gray-600">Page {page} of {totalPages}</p>
      <div className="flex gap-2">
        <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}
          className="btn-secondary text-sm flex items-center gap-1 disabled:opacity-40">
          <ChevronLeft size={16} /> Previous
        </button>
        <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}
          className="btn-secondary text-sm flex items-center gap-1 disabled:opacity-40">
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
