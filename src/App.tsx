import { useState, useEffect } from 'react';
import { Send, Building2, Briefcase, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import './App.css';

interface Application {
  company: string;
  position: string;
  jobDescription: string;
  status: string;
  dateApplied: string;
}

function App() {
  const [formData, setFormData] = useState<Application>({
    company: '',
    position: '',
    jobDescription: '',
    status: 'Applied',
    dateApplied: new Date().toISOString().split('T')[0],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  useEffect(() => {
    // Auto-fill from current tab
    if (chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab?.id) {
          chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            func: () => {
              return {
                title: document.title,
                selection: window.getSelection()?.toString() || ''
              };
            }
          }, (results) => {
            if (results && results[0]?.result) {
              const { title, selection } = results[0].result;
              // Simple heuristic: "Position at Company" or "Company - Position"
              const parts = title.split(' | ')[0].split(' - ');

              setFormData(prev => ({
                ...prev,
                // Try to guess position/company, user can edit
                position: parts[0] || '',
                company: parts[1] || '',
                jobDescription: selection || prev.jobDescription
              }));
            }
          });
        }
      });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus('idle');

    try {
      const response = await fetch('http://localhost:3001/api/applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error('Failed to save');

      setStatus('success');
      setTimeout(() => window.close(), 1500); // Close popup on success
    } catch (error) {
      console.error(error);
      setStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-[350px] bg-gray-900 text-gray-100 p-4 font-sans border border-gray-800">
      <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-800">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Send size={18} className="text-white" />
        </div>
        <h1 className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          SmartATS Clipper
        </h1>
      </div>

      {status === 'success' ? (
        <div className="py-8 text-center animate-in fade-in zoom-in">
          <div className="w-12 h-12 bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 size={24} />
          </div>
          <h3 className="text-lg font-semibold text-green-400">Application Saved!</h3>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
              <Building2 size={12} /> Company
            </label>
            <input
              type="text"
              required
              className="w-full bg-gray-950 border border-gray-700 rounded-md px-3 py-2 text-sm focus:border-blue-500 outline-none"
              value={formData.company}
              onChange={e => setFormData({ ...formData, company: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
              <Briefcase size={12} /> Position
            </label>
            <input
              type="text"
              required
              className="w-full bg-gray-950 border border-gray-700 rounded-md px-3 py-2 text-sm focus:border-blue-500 outline-none"
              value={formData.position}
              onChange={e => setFormData({ ...formData, position: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
              <FileText size={12} /> Job Description {formData.jobDescription ? '(Clipped)' : ''}
            </label>
            <textarea
              className="w-full h-24 bg-gray-950 border border-gray-700 rounded-md px-3 py-2 text-xs focus:border-blue-500 outline-none resize-none"
              placeholder="Highlight text on page to auto-fill..."
              value={formData.jobDescription}
              onChange={e => setFormData({ ...formData, jobDescription: e.target.value })}
            />
          </div>

          {status === 'error' && (
            <div className="text-red-400 text-xs flex items-center gap-1 bg-red-900/20 p-2 rounded">
              <AlertCircle size={12} />
              Failed to save. Is backend running?
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 rounded-md transition-colors flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
            Save to SmartATS
          </button>
        </form>
      )}
    </div>
  );
}

export default App;
