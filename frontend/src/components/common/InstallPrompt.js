import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { XMarkIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';

const InstallPrompt = () => {
  const { isInstallable, installApp } = useInstallPrompt();
  const [isDismissed, setIsDismissed] = useState(false);

  const handleInstall = async () => {
    const success = await installApp();
    if (success) {
      setIsDismissed(true);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('installPromptDismissed', 'true');
  };

  // Don't show if dismissed or not installable
  if (!isInstallable || isDismissed) return null;

  // Check if user previously dismissed
  if (typeof window !== 'undefined' && localStorage.getItem('installPromptDismissed')) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50"
      >
        <div className="bg-white rounded-2xl shadow-lg border border-neutral-200 p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
                <ArrowDownTrayIcon className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h3 className="font-semibold text-neutral-900">Install AceMind AI</h3>
                <p className="text-sm text-neutral-600">Get the full app experience</p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 rounded-lg hover:bg-neutral-100 transition-colors"
            >
              <XMarkIcon className="w-5 h-5 text-neutral-500" />
            </button>
          </div>
          
          <div className="flex space-x-2">
            <button
              onClick={handleInstall}
              className="btn-primary flex-1 text-sm"
            >
              Install App
            </button>
            <button
              onClick={handleDismiss}
              className="btn-ghost text-sm px-4"
            >
              Not now
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default InstallPrompt;