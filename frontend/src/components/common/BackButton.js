import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function BackButton({ href, label = 'Back' }) {
  const router = useRouter();

  const handleBack = () => {
    if (href) {
      router.push(href);
    } else {
      router.back();
    }
  };

  return (
    <button
      onClick={handleBack}
      className="inline-flex items-center px-3 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 hover:text-neutral-900 transition-colors"
    >
      <ArrowLeftIcon className="w-4 h-4 mr-2" />
      {label}
    </button>
  );
}