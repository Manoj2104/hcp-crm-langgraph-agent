import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addInteractionToList } from '../redux/interactionSlice';
import { 
  addMessage, 
  setExtractedCard, 
  clearChat, 
  setChatLoading, 
  setChatError 
} from '../redux/chatSlice';
import api from '../services/api';
import { 
  Sparkles, 
  Send, 
  Plus, 
  Check, 
  RefreshCw, 
  FileText, 
  MessageSquare,
  ChevronDown,
  Calendar,
  AlertCircle
} from 'lucide-react';

const safeISODate = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

const LogInteraction = () => {
  const dispatch = useDispatch();
  const { messages, extractedCard, loading: chatLoading, error: chatError } = useSelector((state) => state.chat);
  
  // Local UI States
  const [activeTab, setActiveTab] = useState('structured'); // 'structured' | 'chat'
  const [chatInput, setChatInput] = useState('');
  const [doctorsList, setDoctorsList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [successMsg, setSuccessMsg] = useState('');

  // Structured Form States
  const [form, setForm] = useState({
    doctor_id: '',
    interaction_date: new Date().toISOString().split('T')[0],
    interaction_type: 'in_person',
    duration_minutes: 15,
    product_ids: [],
    objectives: '',
    notes: '',
    objections: '',
    competitor_mentioned: '',
    next_follow_up_date: '',
    next_action_notes: '',
    is_draft: false
  });

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [docsRes, prodsRes] = await Promise.all([
          api.get('/api/doctors'),
          api.get('/api/interactions/products')
        ]);
        setDoctorsList(docsRes.data);
        setProductsList(prodsRes.data);
        if (docsRes.data.length > 0) {
          setForm(prev => ({ ...prev, doctor_id: docsRes.data[0].id }));
        }
      } catch (err) {
        console.error('Failed to load form dropdown values:', err);
      }
    };
    fetchDropdowns();
  }, []);

  const handleProductToggle = (id) => {
    setForm(prev => {
      const idx = prev.product_ids.indexOf(id);
      if (idx > -1) {
        return { ...prev, product_ids: prev.product_ids.filter(p => p !== id) };
      } else {
        return { ...prev, product_ids: [...prev.product_ids, id] };
      }
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    try {
      const payload = {
        doctor_id: Number(form.doctor_id),
        interaction_date: safeISODate(form.interaction_date) || new Date().toISOString(),
        interaction_type: form.interaction_type,
        duration_minutes: Number(form.duration_minutes),
        products_discussed: form.product_ids,
        objectives: form.objectives || null,
        notes: form.notes || null,
        competitor_mentioned: form.competitor_mentioned || null,
        objections: form.objections || null,
        next_follow_up_date: safeISODate(form.next_follow_up_date),
        next_action_notes: form.next_action_notes || null
      };

      const res = await api.post('/api/interactions/structured', payload);
      dispatch(addInteractionToList(res.data));
      setSuccessMsg('Interaction logged successfully in database!');
      
      // Reset Form notes
      setForm(prev => ({
        ...prev,
        notes: '',
        objectives: '',
        objections: '',
        competitor_mentioned: '',
        next_follow_up_date: '',
        next_action_notes: '',
        product_ids: []
      }));
      
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error('Submit failed:', err);
    }
  };

  const handleChatSend = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput;
    dispatch(addMessage({ role: 'user', text: userText }));
    setChatInput('');
    dispatch(setChatLoading(true));
    dispatch(setChatError(null));

    try {
      const res = await api.post('/api/ai/chat', { message: userText });
      
      dispatch(addMessage({ role: 'assistant', text: res.data.output_response }));
      
      if (res.data.extracted_entities) {
        dispatch(setExtractedCard(res.data.extracted_entities));
      }
    } catch (err) {
      dispatch(setChatError('Failed to process. Make sure backend is active and credentials set.'));
    } finally {
      dispatch(setChatLoading(false));
    }
  };

  const handleSaveExtracted = async () => {
    if (!extractedCard) return;
    try {
      const payload = {
        doctor_id: Number(form.doctor_id),
        interaction_date: safeISODate(extractedCard.interaction_date) || new Date().toISOString(),
        interaction_type: extractedCard.interaction_type || 'in_person',
        duration_minutes: Number(extractedCard.duration_minutes || 15),
        products_discussed: form.product_ids,
        objectives: extractedCard.objectives || 'Present brand advantages',
        notes: extractedCard.notes || 'Conversational logging details',
        objections: extractedCard.objections || '',
        competitor_mentioned: extractedCard.competitor_mentioned || '',
        next_follow_up_date: safeISODate(extractedCard.next_follow_up_date),
        next_action_notes: extractedCard.next_action_notes || ''
      };
      
      const res = await api.post('/api/interactions/structured', payload);
      dispatch(addInteractionToList(res.data));
      
      dispatch(addMessage({ role: 'assistant', text: 'Success! I have saved this conversation directly into the CRM database.' }));
      dispatch(setExtractedCard(null));
    } catch (err) {
      console.error('Save extracted failed:', err);
    }
  };

  return (
    <div className="p-8 bg-[#faf9ff] dark:bg-slate-950 min-h-screen space-y-6 select-none">
      
      {/* Header Section */}
      <div>
        <h2 className="text-[22px] font-extrabold text-[#1a183d] dark:text-slate-100 tracking-tight flex items-center space-x-2">
          <Sparkles className="h-5.5 w-5.5 text-[#5e5adb]" />
          <span>Log Interaction</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Select between structured form entry or AI conversational chat
        </p>
      </div>

      {/* Tabs Selector Panel */}
      <div className="border-b border-slate-150 dark:border-slate-800 flex space-x-6">
        <button
          onClick={() => setActiveTab('structured')}
          className={`pb-3 text-xs font-bold transition ${
            activeTab === 'structured'
              ? 'text-[#5e5adb] border-b-2 border-[#5e5adb] font-extrabold'
              : 'text-slate-400 hover:text-slate-650'
          }`}
        >
          Structured Form
        </button>
        
        <button
          onClick={() => setActiveTab('chat')}
          className={`pb-3 text-xs font-bold transition flex items-center space-x-1.5 ${
            activeTab === 'chat'
              ? 'text-[#5e5adb] border-b-2 border-[#5e5adb] font-extrabold'
              : 'text-slate-400 hover:text-slate-650'
          }`}
        >
          <span>Conversational AI (Chat)</span>
        </button>
      </div>

      {/* Main Workspaces */}
      {activeTab === 'structured' ? (
        
        // Structured Form Mode
        <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-8 max-w-5xl">
          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-2xl flex items-center space-x-2 border border-emerald-100">
              <Check className="h-4.5 w-4.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-6">
            
            {/* Grid Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Doctor / HCP</label>
                <select
                  value={form.doctor_id}
                  onChange={(e) => setForm({...form, doctor_id: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                >
                  {doctorsList.map((doc) => (
                    <option key={doc.id} value={doc.id}>{doc.name} ({doc.specialty})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date</label>
                <input
                  type="date"
                  required
                  value={form.interaction_date}
                  onChange={(e) => setForm({...form, interaction_date: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Type</label>
                <select
                  value={form.interaction_type}
                  onChange={(e) => setForm({...form, interaction_type: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                >
                  <option value="in_person">In-Person Visit</option>
                  <option value="virtual">Virtual Meeting</option>
                  <option value="phone">Phone Detail</option>
                  <option value="email">Email Detailing</option>
                </select>
              </div>
            </div>

            {/* Grid Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duration (Mins)</label>
                <input
                  type="number"
                  required
                  value={form.duration_minutes}
                  onChange={(e) => setForm({...form, duration_minutes: Number(e.target.value)})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Next Follow Up Date</label>
                <input
                  type="date"
                  value={form.next_follow_up_date}
                  onChange={(e) => setForm({...form, next_follow_up_date: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Competitor Mentioned</label>
                <input
                  type="text"
                  placeholder="e.g. Pfizer, Merck"
                  value={form.competitor_mentioned}
                  onChange={(e) => setForm({...form, competitor_mentioned: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-850 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
                />
              </div>
            </div>

            {/* Products discussed tag selector */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Products Discussed</label>
              <div className="flex flex-wrap gap-2">
                {productsList.map((prod) => {
                  const isSelected = form.product_ids.includes(prod.id);
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => handleProductToggle(prod.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                        isSelected 
                          ? 'bg-[#f0effc] text-[#5e5adb] border-[#5e5adb]' 
                          : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      {prod.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid Row 3 Textareas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Objectives</label>
                <textarea
                  rows={4}
                  placeholder="e.g. Detail Product X Phase 3 trials."
                  value={form.objectives}
                  onChange={(e) => setForm({...form, objectives: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Objections Raised</label>
                <textarea
                  rows={4}
                  placeholder="e.g. Pricing, safety profile concerns."
                  value={form.objections}
                  onChange={(e) => setForm({...form, objections: e.target.value})}
                  className="w-full px-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-850 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700 resize-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Discussion Notes / Details</label>
              <textarea
                rows={5}
                required
                placeholder="Write detailed notes of the meeting interaction..."
                value={form.notes}
                onChange={(e) => setForm({...form, notes: e.target.value})}
                className="w-full px-4 py-3 text-xs bg-[#f3f2fa] dark:bg-slate-805 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100/60">
              <button
                type="button"
                className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-xs rounded-2xl border border-slate-100 transition"
              >
                Save Draft
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white font-bold text-xs rounded-2xl shadow-md shadow-[#5e5adb]/10 transition"
              >
                Submit Interaction
              </button>
            </div>

          </form>
        </div>

      ) : (
        
        // Conversational AI Mode
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Chat Workspace (Col-span-2) */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-6 h-[550px] flex flex-col justify-between">
            {/* Scrollable messages panel */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] p-4 rounded-3xl text-xs leading-normal ${
                      isUser 
                        ? 'bg-[#5e5adb] text-white rounded-tr-none' 
                        : 'bg-[#f3f2fa] text-[#1a183d] rounded-tl-none dark:bg-slate-800 dark:text-slate-100'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                );
              })}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="p-4 bg-[#f3f2fa] rounded-3xl rounded-tl-none flex items-center space-x-2 text-slate-400">
                    <RefreshCw className="h-4 w-4 animate-spin text-[#5e5adb]" />
                    <span className="text-[11px] font-medium">Extracting visit metrics...</span>
                  </div>
                </div>
              )}
              {chatError && (
                <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-2xl flex items-center space-x-2 border border-rose-100">
                  <AlertCircle className="h-4.5 w-4.5" />
                  <span>{chatError}</span>
                </div>
              )}
            </div>

            {/* Input form */}
            <form onSubmit={handleChatSend} className="mt-4 flex items-center space-x-3 border-t border-slate-50 pt-4">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Paste rough notes, transcripts, or conversational summaries..."
                className="flex-1 px-5 py-3 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-2xl outline-none focus:ring-2 focus:ring-[#5e5adb] text-slate-700"
              />
              <button 
                type="submit"
                className="p-3 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white rounded-2xl shadow-md transition"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>

          {/* Extraction Card Panel (Col-span-1) */}
          <div className="bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100/70 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.012)] p-6 min-h-[550px] flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center border-b border-slate-50 pb-4">
                <h4 className="text-[13px] font-bold text-[#1a183d] dark:text-slate-200">Extraction Preview</h4>
                <button 
                  onClick={() => dispatch(clearChat())}
                  className="text-xs text-slate-450 hover:underline font-semibold"
                >
                  Clear Chat
                </button>
              </div>

              {extractedCard ? (
                <div className="space-y-4 mt-5 animate-in fade-in slide-in-from-bottom-2 duration-200 text-xs">
                  {/* Doctor Profile */}
                  <div className="p-3 bg-[#f5f4ff] rounded-2xl border border-slate-100">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">HCP Detailing Profile</p>
                    <p className="font-extrabold text-[#1a183d] mt-1 text-sm">{extractedCard.doctor_name || 'Dr. Kumar'}</p>
                    <p className="text-[10px] text-[#5e5adb] font-semibold mt-0.5">{extractedCard.hospital_name || 'Apollo Hospital'}</p>
                  </div>

                  {/* Sentiment & Score */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Sentiment</p>
                      <span className={`inline-block px-2.5 py-0.5 text-[9px] font-bold rounded-full mt-1.5 ${
                        extractedCard.sentiment === 'positive' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : 'bg-[#f0effc] text-[#5e5adb]'
                      }`}>
                        {extractedCard.sentiment || 'positive'}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Quality Score</p>
                      <p className="font-extrabold text-[#1a183d] mt-1">{extractedCard.quality_score || '8.5'} / 10</p>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="space-y-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Visit Summary</p>
                    <p className="text-slate-500 bg-slate-50/50 p-3 rounded-2xl border border-slate-50 leading-relaxed text-[11px]">
                      {extractedCard.notes || 'Discussed therapeutic profiles.'}
                    </p>
                  </div>

                  {/* Follow up reminder */}
                  {extractedCard.next_follow_up_date && (
                    <div className="flex items-center space-x-2 text-slate-500 bg-amber-50/40 p-3 rounded-2xl border border-amber-100/50">
                      <Calendar className="h-4 w-4 text-amber-500" />
                      <span className="font-semibold text-[10px]">Follow up scheduled: {extractedCard.next_follow_up_date}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 space-y-3">
                  <FileText className="h-10 w-10 text-slate-300" />
                  <p className="text-xs font-semibold max-w-[200px] leading-normal">
                    Conversational summaries or transcripts will auto-populate cards here.
                  </p>
                </div>
              )}
            </div>

            {extractedCard && (
              <button
                onClick={handleSaveExtracted}
                className="w-full py-2.5 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white text-xs font-bold rounded-2xl shadow-md transition active:translate-y-px mt-6"
              >
                Save to Database
              </button>
            )}
          </div>

        </div>

      )}

    </div>
  );
};

export default LogInteraction;
