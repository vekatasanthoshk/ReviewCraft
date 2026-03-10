import React, { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { motion } from 'motion/react';
import { Star, Link as LinkIcon, MessageSquare, History, Sparkles, Copy, CheckCircle2, ArrowRight, ExternalLink } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [url, setUrl] = useState('');
  const [opinion, setOpinion] = useState('');
  const [previousReviews, setPreviousReviews] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [businessName, setBusinessName] = useState('');
  const [googleBusinessUrl, setGoogleBusinessUrl] = useState('');
  const [error, setError] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleGenerate = async () => {
    if (!opinion) {
      setError('Please provide your rough opinion.');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuggestions([]);
    setBusinessName('');
    setGoogleBusinessUrl('');
    
    try {
      const prompt = `
You are an expert copywriter helping a customer write a review for a business.
${url ? `Business Website: ${url}` : ''}
Customer's Rough Opinion: ${opinion}
${previousReviews ? `Previous Reviews (for tone/style reference): ${previousReviews}` : ''}

Based on the customer's rough opinion and the business context, generate 3 different well-written review suggestions.
Make sure the reviews accurately reflect the customer's sentiment.
Also, determine the 'businessName' from the URL or context.
Provide a 'googleBusinessUrl' which should be a direct link to their Google Maps/Business review page. If you cannot find the exact review page, provide a Google Maps search URL for the business name (e.g., https://www.google.com/maps/search/?api=1&query=Business+Name).

Provide the output as a JSON object with 'businessName' (string), 'googleBusinessUrl' (string), and a 'suggestions' array. Each item in 'suggestions' should have 'tone' (string), 'content' (string), and 'rating' (number 1-5).
`;

      const tools: any[] = [{ googleSearch: {} }];
      if (url) {
        tools.push({ urlContext: {} });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              businessName: { type: Type.STRING },
              googleBusinessUrl: { type: Type.STRING },
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    tone: { type: Type.STRING },
                    content: { type: Type.STRING },
                    rating: { type: Type.NUMBER }
                  },
                  required: ['tone', 'content', 'rating']
                }
              }
            },
            required: ['suggestions']
          }
        }
      });

      if (response.text) {
        const data = JSON.parse(response.text);
        setSuggestions(data.suggestions || []);
        setBusinessName(data.businessName || '');
        setGoogleBusinessUrl(data.googleBusinessUrl || '');
      } else {
        setError('Failed to generate suggestions. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while generating reviews. Please check the URL or try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getRedirectUrl = () => {
    if (googleBusinessUrl) return googleBusinessUrl;
    if (businessName) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(businessName)}`;
    if (url) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(url)}`;
    return 'https://www.google.com/maps';
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans">
      {/* Left Panel - Form */}
      <div className="w-full md:w-5/12 lg:w-1/3 bg-white border-r border-slate-200 p-6 md:p-8 lg:p-10 flex flex-col h-screen overflow-y-auto">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Sparkles size={18} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">ReviewCraft</h1>
          </div>
          <p className="text-sm text-slate-500">AI-powered review writing assistant.</p>
        </div>

        <div className="space-y-6 flex-1">
          {/* Business URL */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <LinkIcon size={16} className="text-slate-400" />
              Business Website URL
            </label>
            <input 
              type="url" 
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors text-sm"
            />
          </div>

          {/* Customer Opinion */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <MessageSquare size={16} className="text-slate-400" />
              Your Opinion <span className="text-red-500">*</span>
            </label>
            <textarea 
              value={opinion}
              onChange={e => setOpinion(e.target.value)}
              placeholder="e.g., The food was amazing but we had to wait 30 mins for a table..."
              rows={4}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors text-sm resize-none"
            />
          </div>

          {/* Previous Reviews */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <History size={16} className="text-slate-400" />
              Previous Reviews (Optional)
            </label>
            <p className="text-xs text-slate-500 mb-2">Paste your previous reviews to match your writing style.</p>
            <textarea 
              value={previousReviews}
              onChange={e => setPreviousReviews(e.target.value)}
              placeholder="Paste previous reviews here..."
              rows={3}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors text-sm resize-none"
            />
          </div>
        </div>

        <div className="pt-6 mt-6 border-t border-slate-100">
          <button 
            onClick={handleGenerate}
            disabled={loading || !opinion}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <motion.div 
                animate={{ rotate: 360 }} 
                transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              >
                <Sparkles size={18} />
              </motion.div>
            ) : (
              <>
                Generate Suggestions
                <ArrowRight size={16} />
              </>
            )}
          </button>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
      </div>

      {/* Right Panel - Results */}
      <div className="w-full md:w-7/12 lg:w-2/3 bg-slate-50 p-6 md:p-8 lg:p-12 h-screen overflow-y-auto">
        {suggestions.length === 0 && !loading ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <div className="w-16 h-16 mb-4 rounded-full bg-slate-100 flex items-center justify-center">
              <MessageSquare size={24} className="text-slate-300" />
            </div>
            <p className="text-center max-w-sm">
              Fill out the details on the left and click generate to get AI-crafted review suggestions.
            </p>
          </div>
        ) : loading ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
            <motion.div 
              animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }} 
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center"
            >
              <Sparkles size={24} className="text-indigo-600" />
            </motion.div>
            <p className="animate-pulse">Crafting perfect reviews...</p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            <h2 className="text-2xl font-serif font-semibold text-slate-900 mb-8">Review Suggestions</h2>
            
            {suggestions.map((suggestion, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 relative group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs font-medium rounded-full">
                      {suggestion.tone}
                    </span>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          size={14} 
                          className={i < Math.round(suggestion.rating) ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-200"} 
                        />
                      ))}
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => copyToClipboard(suggestion.content, idx)}
                    className="text-slate-400 hover:text-indigo-600 transition-colors p-2 rounded-lg hover:bg-slate-50"
                    title="Copy to clipboard"
                  >
                    {copiedIndex === idx ? <CheckCircle2 size={18} className="text-emerald-500" /> : <Copy size={18} />}
                  </button>
                </div>
                
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {suggestion.content}
                </p>
                
                <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                  <a 
                    href={getRedirectUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => copyToClipboard(suggestion.content, idx)}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg text-sm font-medium transition-colors"
                  >
                    <Copy size={16} />
                    Copy & Go to Google Reviews
                    <ExternalLink size={16} />
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
