/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Send, 
  Users, 
  Clock, 
  MessageSquare, 
  UserX, 
  CheckCircle, 
  Play, 
  Loader2,
  FileText,
  Sparkles,
  Copy,
  RotateCcw
} from 'lucide-react';
import { Student, AttendanceRecord, SMSLog, SchoolSettings } from '../types';

interface SMSPanelProps {
  students: Student[];
  attendanceRecords: AttendanceRecord[];
  smsLogs: SMSLog[];
  onAddSMSLog: (log: SMSLog) => void;
  todayDateStr: string;
  settings: SchoolSettings;
}

export default function SMSPanel({
  students,
  attendanceRecords,
  smsLogs,
  onAddSMSLog,
  todayDateStr,
  settings,
}: SMSPanelProps) {

  const [recipientGroup, setRecipientGroup] = useState<'parents' | 'teachers' | 'all'>('parents');
  const [generalNoticeText, setGeneralNoticeText] = useState('');
  
  // Simulated transmission states
  const [sendingProgress, setSendingProgress] = useState<{
    isRunning: boolean;
    currentName: string;
    currentIndex: number;
    total: number;
  } | null>(null);

  // --- AI Writing Assistant States & Handlers ---
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiTone, setAiTone] = useState<'professional' | 'friendly' | 'urgent'>('professional');
  const [aiFormat, setAiFormat] = useState<'notice' | 'sms'>('notice');
  const [aiDraft, setAiDraft] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleGenerateNoticeWithAI = async () => {
    if (!aiPrompt.trim()) {
      setAiError('অনুগ্রহ করে নোটিশের টপিক বা ধারণাটি লিখুন!');
      return;
    }

    setAiLoading(true);
    setAiError('');
    setAiDraft('');

    try {
      const res = await fetch('/api/gemini/generate-notice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: aiPrompt,
          tone: aiTone,
          format: aiFormat,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'AI বার্তা জেনারেট করতে ব্যর্থ হয়েছে।');
      }

      const data = await res.json();
      setAiDraft(data.text);
    } catch (err: any) {
      console.error('AI notice generation error:', err);
      setAiError(err.message || 'নেটওয়ার্ক বা API সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setAiLoading(false);
    }
  };

  // Identify today's absent students
  const absentStudents = useMemo(() => {
    // Get students list
    const studentRecordsToday = attendanceRecords.filter(r => r.date === todayDateStr && r.userType === 'student');
    const presentIds = studentRecordsToday.map(r => r.userId);
    
    // Find students whose studentId is not in presentIds
    return students.filter(s => !presentIds.includes(s.studentId));
  }, [students, attendanceRecords, todayDateStr]);

  // Handle triggered Auto-SMS to today's absent guardians
  const triggerAutoSMSBroadcast = () => {
    if (absentStudents.length === 0) {
      alert('আজ কোনো শিক্ষার্থী অনুপস্থিত নেই! অটো-এসএমএস পাঠানোর প্রয়োজন নেই।');
      return;
    }

    if (sendingProgress?.isRunning) return;

    // Start simulated broadcasting queue
    setSendingProgress({
      isRunning: true,
      currentName: absentStudents[0].nameBn,
      currentIndex: 0,
      total: absentStudents.length
    });

    let index = 0;

    const interval = setInterval(() => {
      if (index < absentStudents.length) {
        const student = absentStudents[index];
        
        // Compile template
        let compiledMsg = settings.smsTemplate
          .replace('[NAME]', student.nameBn)
          .replace('[ID]', student.studentId)
          .replace('[CLASS]', student.studentClass)
          .replace('[ROLL]', student.roll)
          .replace('[DATE]', todayDateStr);

        // Add to logs
        const newLog: SMSLog = {
          id: `sms_live_${Date.now()}_${index}`,
          recipientName: `${student.nameBn} এর অভিভাবক`,
          phone: student.guardianPhone,
          message: compiledMsg,
          type: 'Absence',
          status: 'sent',
          timestamp: new Date().toISOString()
        };

        onAddSMSLog(newLog);

        index++;
        if (index < absentStudents.length) {
          setSendingProgress({
            isRunning: true,
            currentName: absentStudents[index].nameBn,
            currentIndex: index,
            total: absentStudents.length
          });
        }
      } else {
        clearInterval(interval);
        setSendingProgress(null);
        alert('সকল অভিভাবকের মোবাইলে অনুপস্থিতি অটো-এসএমএস সফলভাবে প্রেরণ করা হয়েছে!');
      }
    }, 1500); // Send one SMS every 1.5 seconds for immersive simulation
  };

  // Broadcast manual general notices
  const handleBroadCastNoticeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!generalNoticeText.trim()) {
      alert('অনুগ্রহ করে নোটিশের সারাংশ লিখুন!');
      return;
    }

    const confirmAction = confirm('আপনি কি এই সাধারণ নোটিশটি নির্বাচিত ব্রডকাস্ট গ্রুপে প্রেরণ করতে চান?');
    if (!confirmAction) return;

    const groupLabel = recipientGroup === 'parents' ? 'সকল অভিভাবক' : recipientGroup === 'teachers' ? 'সকল শিক্ষক' : 'সকল মোবাইল নম্বর';
    
    const newLog: SMSLog = {
      id: `sms_live_notice_${Date.now()}`,
      recipientName: groupLabel,
      phone: recipientGroup === 'parents' ? 'সকল অভিভাবক মোবাইল' : recipientGroup === 'teachers' ? 'সকল শিক্ষক মোবাইল' : 'স্কুল ডাটাবেজ',
      message: generalNoticeText.trim(),
      type: 'Notice',
      status: 'sent',
      timestamp: new Date().toISOString()
    };

    onAddSMSLog(newLog);
    setGeneralNoticeText('');
    alert('সাধারণ নোটিশ ব্রডকাস্ট গ্রুপে সফলভাবে প্রেরণ করা হয়েছে!');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="sms-alert-tab">
      
      {/* Left panel: Actions (Auto SMS sending & General Broadcasters) */}
      <div className="lg:col-span-8 space-y-6" id="sms-actions-workspace">
        
        {/* Module 1: Auto Absent SMS Trigger */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between" id="auto-sms-card">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 bg-rose-50 text-rose-600 rounded-2xl">
                <UserX size={20} />
              </span>
              <h3 className="text-lg font-extrabold text-gray-800">স্বয়ংক্রিয় অনুপস্থিতি বার্তা (Auto-SMS Panel)</h3>
            </div>
            <p className="text-xs text-gray-400">
              আজ স্কুল শুরু হওয়ার পর যারা এখনো অনুপস্থিত রয়েছে, এক ক্লিকে তাদের অভিভাবকদের মোবাইলে অটো-এসএমএস প্রেরণ করুন।
            </p>
          </div>

          {/* Absent overview indicators */}
          <div className="bg-rose-50/30 border border-thin border-rose-500/10 p-4 rounded-2xl flex items-center justify-between my-5" id="auto-sms-absentee-highlights">
            <div>
              <span className="text-[10px] text-gray-400 uppercase font-black tracking-wide">আজকের মোট অনুপস্থিত শিক্ষার্থী</span>
              <span className="text-2xl font-black text-rose-600 block mt-0.5">{absentStudents.length} জন</span>
            </div>
            
            <div className="text-right text-xs text-gray-500 space-y-0.5">
              <p>আজকের তারিখ: <span className="font-mono font-bold text-gray-700">{todayDateStr}</span></p>
              <p>কাট-অফ সময়: <span className="font-mono font-bold text-gray-700">{settings.absenceCutoffTime} টা</span></p>
            </div>
          </div>

          {/* SMS preview template block */}
          <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-100 text-xs text-gray-600 mb-5" id="sms-template-preview">
            <span className="font-bold text-gray-500 flex items-center gap-1 mb-1.5 leading-none">
              <FileText size={12} />
              ট্যামপ্লেট প্রিভিউ:
            </span>
            <p className="italic font-sans leading-relaxed">
              "{settings.smsTemplate
                .replace('[NAME]', 'আরিফ রহমান')
                .replace('[ID]', 'PHS-2601')
                .replace('[CLASS]', 'Class 6')
                .replace('[ROLL]', '1')
                .replace('[DATE]', todayDateStr)
              }"
            </p>
          </div>

          {/* Simulation Queue Progress layout */}
          {sendingProgress && (
            <div className="bg-emerald-50/50 border border-emerald-500/20 p-5 rounded-2xl space-y-3 mb-5" id="broadcast-sending-loader">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-800 flex items-center gap-1.5 animate-pulse">
                  <Loader2 size={13} className="animate-spin" />
                  <span>এসএমএস সার্ভার সংযোগ সচল...</span>
                </span>
                <span className="font-mono font-semibold text-emerald-700">
                  {sendingProgress.currentIndex + 1} / {sendingProgress.total}টি প্রেরিত
                </span>
              </div>
              
              <div className="w-full bg-gray-200/50 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${((sendingProgress.currentIndex + 1) / sendingProgress.total) * 100}%` }}
                ></div>
              </div>
              
              <p className="text-[11px] text-gray-500 font-sans">
                নাম: <span className="font-bold text-gray-700">{sendingProgress.currentName}</span> এর অভিভাবকের মোবাইলে পাঠানো হচ্ছে...
              </p>
            </div>
          )}

          <button
            onClick={triggerAutoSMSBroadcast}
            disabled={sendingProgress?.isRunning || absentStudents.length === 0}
            className={`cursor-pointer w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border transition shadow-2xs ${
              sendingProgress?.isRunning 
                ? 'bg-emerald-50 text-emerald-500 border-emerald-100' 
                : absentStudents.length === 0
                ? 'bg-gray-100 text-gray-400 border-gray-100 cursor-not-allowed shadow-none'
                : 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600'
            }`}
            id="trigger-auto-sms-btn"
          >
            <Send size={16} />
            <span>
              {sendingProgress?.isRunning 
                ? 'অনুপস্থিতি অটো-এসএমএস পাঠানো হচ্ছে...' 
                : 'অনুপস্থিতদের অভিভাবককে অটো-এসএমএস পাঠান (১-ক্লিক)'}
            </span>
          </button>
        </div>

        {/* Module 2: General Notice Broadcaster form */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs" id="general-sms-notice-form">
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-2xl">
              <MessageSquare size={20} />
            </span>
            <h3 className="text-lg font-extrabold text-gray-800">সাধারণ ডায়েরি বা নোটিশ পাঠান (General Notice)</h3>
          </div>

          <form onSubmit={handleBroadCastNoticeSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans">গ্রুপ গ্রুপ নির্বাচন করুন</label>
              <div className="grid grid-cols-3 gap-2" id="broadcaster-groups">
                <button
                  type="button"
                  onClick={() => setRecipientGroup('parents')}
                  className={`cursor-pointer px-4 py-2.5 rounded-xl border text-xs font-bold font-sans transition flex items-center gap-1 justify-center ${
                    recipientGroup === 'parents'
                      ? 'bg-emerald-50/50 border-emerald-500 text-emerald-800 font-extrabold'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  <Users size={12} />
                  <span>সকল অভিভাবক</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientGroup('teachers')}
                  className={`cursor-pointer px-4 py-2.5 rounded-xl border text-xs font-bold font-sans transition flex items-center gap-1 justify-center ${
                    recipientGroup === 'teachers'
                      ? 'bg-emerald-50/50 border-emerald-500 text-emerald-800 font-extrabold'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  <Users size={12} />
                  <span>সকল শিক্ষক</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientGroup('all')}
                  className={`cursor-pointer px-4 py-2.5 rounded-xl border text-xs font-bold font-sans transition flex items-center gap-1 justify-center ${
                    recipientGroup === 'all'
                      ? 'bg-emerald-50/50 border-emerald-500 text-emerald-800 font-extrabold'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  <Users size={12} />
                  <span>সকল কন্টাক্ট</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-gray-500 block font-sans">নোটিশ বার্তা (বাংলা টাইপিং)</label>
                <button
                  type="button"
                  onClick={() => setShowAiAssistant(!showAiAssistant)}
                  className="cursor-pointer text-[10px] font-extrabold text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1 rounded-xl flex items-center gap-1 transition"
                  id="toggle-ai-writer-btn"
                >
                  <Sparkles size={11} className="text-purple-600" />
                  <span>{showAiAssistant ? 'AI অ্যাসিস্ট্যান্ট বন্ধ করুন' : '🤖 AI দিয়ে নোটিশ লিখুন'}</span>
                </button>
              </div>

              {/* Collapsible AI Notice Drafting Assistant */}
              {showAiAssistant && (
                <div className="mb-4 bg-purple-50/40 border border-purple-200/40 p-4 rounded-2xl space-y-3.5 shadow-3xs" id="ai-notice-generator-panel">
                  <div className="flex items-center gap-1.5 pb-2 border-b border-purple-100/50">
                    <span className="p-1.5 bg-purple-100 text-purple-700 rounded-lg"><Sparkles size={13} /></span>
                    <div>
                      <h4 className="text-[11px] font-black text-purple-950">প্যানাসিয়া AI নোটিশ ও বার্তা লেখক</h4>
                      <p className="text-[9px] text-purple-500 font-sans mt-0.5">গুগল জেমিনি (Gemini AI) দ্বারা চালিত স্বয়ংক্রিয় ড্রাফটার</p>
                    </div>
                  </div>

                  {/* Smart suggestion chips */}
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-purple-600 font-sans block">পছন্দের কুইক টেমপ্লেট আইডিয়া:</span>
                    <div className="flex flex-wrap gap-1.5" id="ai-quick-templates">
                      {[
                        'ঈদ উপলক্ষে ৩ দিনের স্কুল বন্ধের নোটিশ',
                        'বার্ষিক পরীক্ষার সময়সূচী প্রকাশ ও প্রস্তুতি',
                        'অভিভাবকদের নিয়মিত উপস্থিতির অনুরোধ',
                        'বৃষ্টির কারণে কালকের ক্লাস স্থগিত থাকার ঘোষণা'
                      ].map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setAiPrompt(item)}
                          className="cursor-pointer text-[9px] bg-white border border-purple-100 hover:border-purple-300 text-purple-700 font-semibold px-2 py-0.5 rounded"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* AI prompts and configs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[9px] font-extrabold text-purple-850 block mb-1 font-sans">ভাষার ধরন (Tone)</label>
                      <select
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value as any)}
                        className="w-full bg-white border border-purple-100 text-[11px] text-purple-900 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-purple-300 focus:outline-none font-sans"
                      >
                        <option value="professional">অফিসিয়াল ও মার্জিত (Official)</option>
                        <option value="friendly">উষ্ণ ও বন্ধুত্বপূর্ণ (Friendly)</option>
                        <option value="urgent">জরুরি ও অনুরোধমূলক (Urgent)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-extrabold text-purple-850 block mb-1 font-sans">বার্তার ফরম্যাট</label>
                      <select
                        value={aiFormat}
                        onChange={(e) => setAiFormat(e.target.value as any)}
                        className="w-full bg-white border border-purple-100 text-[11px] text-purple-900 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-purple-300 focus:outline-none font-sans"
                      >
                        <option value="notice">বিস্তারিত নোটিশ (Formal Notice)</option>
                        <option value="sms">সংক্ষিপ্ত SMS (Short SMS)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-extrabold text-purple-850 block mb-1 font-sans">কি ধরনের নোটিশ চান? (Prompt বা মূল ধারণা)</label>
                    <textarea
                      rows={2}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="যেমন: আগামী রবিবার স্কুল অভিভাবক সভা হবে দুপুর ২ টায়..."
                      className="w-full bg-white border border-purple-100 rounded-xl p-2.5 text-[11px] focus:ring-1 focus:ring-purple-300 focus:outline-none text-purple-900 placeholder-purple-300 font-sans"
                    />
                  </div>

                  {aiError && (
                    <p className="text-[10px] text-rose-600 bg-rose-50 border border-rose-100 p-2 rounded-lg font-sans">
                      {aiError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleGenerateNoticeWithAI}
                    disabled={aiLoading}
                    className="cursor-pointer w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white font-bold text-[11px] py-2 rounded-xl flex items-center justify-center gap-1.5 transition shadow-3xs"
                    id="ai-generate-submit-btn"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        <span>AI দিয়ে খসড়া নোটিশ তৈরি হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={12} />
                        <span>AI দিয়ে নোটিশ খসড়া করুন</span>
                      </>
                    )}
                  </button>

                  {/* Result output drafting area */}
                  {aiDraft && (
                    <div className="bg-white border border-purple-200/60 rounded-xl p-3 space-y-2" id="ai-notice-draft-preview">
                      <div className="flex items-center justify-between pb-1 border-b border-purple-50">
                        <span className="text-[9px] font-bold text-purple-700 tracking-wider">🤖 AI খসড়া প্রিভিউ:</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setGeneralNoticeText(aiDraft);
                              setShowAiAssistant(false);
                            }}
                            className="cursor-pointer text-[9px] bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70 border border-emerald-100 px-2.5 py-0.5 rounded font-bold flex items-center gap-1 transition"
                          >
                            <CheckCircle size={10} />
                            <span>নোটিশে যুক্ত করুন</span>
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] font-sans text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {aiDraft}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <textarea
                rows={3}
                required
                value={generalNoticeText}
                onChange={(e) => setGeneralNoticeText(e.target.value)}
                placeholder="স্কুল বন্ধ বা বিশেষ কোনো প্রয়োজনে সকল অভিভাবক বা শিক্ষকদের একসাথে নোটিশ লেখার জায়গা..."
                className="w-full bg-gray-50/50 border border-gray-250/50 rounded-2xl p-4 text-xs tracking-wide focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
              />
            </div>

            <button
              type="submit"
              className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-5 rounded-xl shadow-xs transition"
              id="send-notice-btn"
            >
              ব্রডকাস্ট নোটিশ প্রেরণ করুন
            </button>
          </form>
        </div>

      </div>

      {/* Right panel: History logs of SMS transmissions (4 Columns) */}
      <div className="lg:col-span-4" id="sms-transmission-history-panel">
        <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-xs h-full flex flex-col justify-between" id="sms-transmission-history-card">
          
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-50 mb-4">
              <div>
                <h3 className="text-sm font-bold text-gray-800">প্রেরণের লাইভ লগ</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">অভিভাবক ও শিক্ষকদের কাছে পাঠানো বার্তা</p>
              </div>
              <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                {smsLogs.length} টি প্রেরিত
              </span>
            </div>

            {/* List log */}
            {smsLogs.length === 0 ? (
              <div className="py-24 text-center text-gray-400 flex flex-col items-center justify-center space-y-2">
                <Clock size={32} className="text-gray-100 stroke-1" />
                <p className="text-xs">কোনো এসএমএস প্রেরণের বিবরণ পাওয়া যায়নি</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[440px] overflow-y-auto pr-1" id="sms-histories-scroller">
                {[...smsLogs].sort((a,b)=>b.timestamp.localeCompare(a.timestamp)).map((log, idx) => (
                  <div 
                    key={log.id} 
                    className="p-3 bg-gray-50 border border-gray-100 rounded-xl space-y-2 text-[11px] hover:shadow-3xs transition"
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-extrabold text-gray-700">{log.recipientName}</span>
                      <span className="text-gray-400 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>

                    <p className="text-gray-500 font-sans tracking-wide leading-relaxed">
                      {log.message}
                    </p>

                    <div className="flex justify-between items-center text-[10px] border-t border-gray-100/50 pt-1.5">
                      <span className="text-gray-400 font-mono">{log.phone}</span>
                      <span className="text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider flex items-center gap-0.5">
                        <CheckCircle size={10} />
                        <span>সফল</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-gray-50 mt-4 text-center">
            <span className="text-[10px] text-gray-400 block font-sans">
              * নোটিশগুলো টেলিকম নেটওয়ার্কে পাঠানোর জন্য গেটওয়ে যুক্ত করা আছে
            </span>
          </div>

        </div>
      </div>

    </div>
  );
}
