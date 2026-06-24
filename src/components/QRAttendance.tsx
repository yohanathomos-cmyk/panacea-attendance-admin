/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  ScanLine, 
  UserCheck, 
  HelpCircle, 
  Keyboard, 
  UserX, 
  CheckCircle2, 
  Search,
  Volume2, 
  Clock, 
  Camera,
  Play,
  RotateCcw
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { Student, Teacher, AttendanceRecord, SchoolSettings, AVAILABLE_CLASSES } from '../types';
import { playSuccessSound, playErrorSound, speakStudentCheckIn, speakTeacherCheckIn } from '../utils/audio';

interface QRAttendanceProps {
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  onAddRecord: (record: AttendanceRecord) => void;
  todayDateStr: string;
  settings: SchoolSettings;
}

export default function QRAttendance({
  students,
  teachers,
  attendanceRecords,
  onAddRecord,
  todayDateStr,
  settings,
}: QRAttendanceProps) {

  const [activeTab, setActiveTab] = useState<'scan' | 'manual'>('scan');
  const [scanType, setScanType] = useState<'student' | 'teacher'>('student');
  
  // States for manual input
  const [manualClass, setManualClass] = useState<string>('Nursery');
  const [manualRoll, setManualRoll] = useState<string>('');
  const [manualTeacherId, setManualTeacherId] = useState<string>('');
  const [feedback, setFeedback] = useState<{
    status: 'success' | 'error' | null;
    message: string;
    detail?: string;
    avatar?: string;
  }>({ status: null, message: '' });

  // Keep up-to-date references to avoid stale closure issues in the live camera scanner callbacks
  const studentsRef = useRef(students);
  const teachersRef = useRef(teachers);
  const attendanceRecordsRef = useRef(attendanceRecords);
  const settingsRef = useRef(settings);

  useEffect(() => {
    studentsRef.current = students;
  }, [students]);

  useEffect(() => {
    teachersRef.current = teachers;
  }, [teachers]);

  useEffect(() => {
    attendanceRecordsRef.current = attendanceRecords;
  }, [attendanceRecords]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Web camera scanner state
  const [camScannerActive, setCamScannerActive] = useState<boolean>(false);
  const [cameraType, setCameraType] = useState<'user' | 'environment'>('environment');
  const [detectedCameras, setDetectedCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const lastProcessedRef = useRef<{ [id: string]: number }>({});

  // Sound enable state
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);

  // Scrolling list of today's records
  const todayRecords = attendanceRecords
    .filter(r => r.date === todayDateStr)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  // Initialize camera scanner
  const startCameraScanner = (type: 'user' | 'environment' = cameraType, specificCameraId?: string) => {
    setCamScannerActive(true);
    setFeedback({ status: null, message: '' });
    
    // Quick helper to stop existing instance and run
    const startInstance = async () => {
      if (html5QrCodeRef.current) {
        try {
          await html5QrCodeRef.current.stop();
        } catch (e) {
          console.log("No active instance to stop:", e);
        }
        html5QrCodeRef.current = null;
      }

      // Small delay to allow the HTML container div to render on state change
      setTimeout(async () => {
        try {
          // Detect available cameras before starting
          let devices: Array<{ id: string; label: string }> = [];
          try {
            devices = await Html5Qrcode.getCameras();
            setDetectedCameras(devices);
          } catch (deviceErr) {
            console.warn("Failed to list cameras:", deviceErr);
          }

          const html5QrCode = new Html5Qrcode('qr-interactive-reader');
          html5QrCodeRef.current = html5QrCode;
          
          let startConfig: string | { facingMode: 'user' | 'environment' } = { facingMode: type };
          
          if (specificCameraId) {
            startConfig = specificCameraId;
          } else if (devices.length > 0) {
            // Pick appropriate camera based on type choice
            if (type === 'environment') {
              const backCam = devices.find(d => 
                d.label.toLowerCase().includes('back') || 
                d.label.toLowerCase().includes('environment') || 
                d.label.toLowerCase().includes('rear') ||
                d.label.toLowerCase().includes('secondary')
              );
              if (backCam) {
                startConfig = backCam.id;
                setSelectedCameraId(backCam.id);
              } else {
                startConfig = devices[0].id;
                setSelectedCameraId(devices[0].id);
              }
            } else {
              const frontCam = devices.find(d => 
                d.label.toLowerCase().includes('front') || 
                d.label.toLowerCase().includes('user') ||
                d.label.toLowerCase().includes('forward')
              );
              if (frontCam) {
                startConfig = frontCam.id;
                setSelectedCameraId(frontCam.id);
              } else {
                startConfig = devices[0].id;
                setSelectedCameraId(devices[0].id);
              }
            }
          }

          await html5QrCode.start(
            startConfig,
            { 
              fps: 15, // slightly more aggressive scanning
              qrbox: { width: 250, height: 250 }
            },
            (decodedText) => {
              processAttendance(decodedText, 'QR');
            },
            (errorMessage) => {
              // Non-verbose
            }
          );
        } catch (err) {
          console.error("Camera initial failure:", err);
          
          // Retry with default facingMode constraint if specific ID fails
          if (specificCameraId && html5QrCodeRef.current) {
            try {
              await html5QrCodeRef.current.start(
                { facingMode: type },
                { fps: 15, qrbox: { width: 250, height: 250 } },
                (decodedText) => {
                  processAttendance(decodedText, 'QR');
                },
                () => {}
              );
              return;
            } catch (retryErr) {
              console.error("Retry fallback failed:", retryErr);
            }
          }

          setFeedback({ 
            status: 'error', 
            message: 'ক্যামেরা চালু করতে ব্যর্থ!', 
            detail: 'ওয়েবক্যাম বা ক্যামেরা ব্যবহারের অনুমতি দিন অথবা নিচের অপশন থেকে ভিন্ন ক্যামেরা রিডার সিলেক্ট করুন।' 
          });
          setCamScannerActive(false);
        }
      }, 300);
    };

    startInstance();
  };

  const stopCameraScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (err) {
        console.error("Failed to stop scanner:", err);
      }
      html5QrCodeRef.current = null;
    }
    setCamScannerActive(false);
  };

  // Clean up camera stream on tab unmount
  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current) {
        html5QrCodeRef.current.stop().catch(err => console.log(err));
      }
    };
  }, []);

  // Handle scanned/entered ID
  const processAttendance = (scannedId: string, method: 'QR' | 'Manual' = 'QR') => {
    const cleanId = scannedId.trim().toUpperCase();

    // Prevent rapid double scan within 4 seconds window
    const nowTime = Date.now();
    if (lastProcessedRef.current[cleanId] && nowTime - lastProcessedRef.current[cleanId] < 4000) {
      console.log("Cooldown active for ID", cleanId);
      return;
    }
    lastProcessedRef.current[cleanId] = nowTime;

    // Check if it is a Student ID
    if (cleanId.startsWith('PHS-') || (method === 'Manual' && scanType === 'student')) {
      // Find Student (using case-insensitive and trimmed lookup list from up-to-date ref)
      let student = studentsRef.current.find(s => s.studentId.trim().toUpperCase() === cleanId);
      if (!student && method === 'Manual') {
        // Fallback finder helper by Class and Roll
        student = studentsRef.current.find(s => s.studentClass === manualClass && s.roll === manualRoll);
      }

      if (!student) {
        if (audioEnabled) playErrorSound();
        setFeedback({
          status: 'error',
          message: 'শিক্ষার্থী খুঁজে পাওয়া যায়নি!',
          detail: `রোল বা আইডি (${cleanId}) ভুল রয়েছে অথবা শিক্ষার্থী নিবন্ধিত নয়।`,
        });
        return;
      }

      // Check if already checked in today (using up-to-date ref list)
      const alreadyChecked = attendanceRecordsRef.current.some(
        r => r.date === todayDateStr && r.userId.trim().toUpperCase() === student.studentId.trim().toUpperCase()
      );
      if (alreadyChecked) {
        if (audioEnabled) playErrorSound();
        setFeedback({
          status: 'error',
          message: 'পূর্বে হাজিরা নেওয়া হয়েছে!',
          detail: `শিক্ষার্থী: ${student.nameBn} ইতিমধ্যে আজকের হাজিরা কার্যক্রম সম্পন্ন করেছে।`,
          avatar: student.photoUrl,
        });
        return;
      }

      // Determine Present vs Late based on arrival time compared to settings cutoff
      const now = new Date();
      const arrivalHour = now.getHours();
      const arrivalMin = now.getMinutes();
      const arrivalSec = now.getSeconds();
      
      const padZero = (n: number) => n.toString().padStart(2, '0');
      const timeStr = `${padZero(arrivalHour)}:${padZero(arrivalMin)}:${padZero(arrivalSec)}`;

      // Parse settings cutoff time from up-to-date ref
      const [cutoffHour, cutoffMin] = settingsRef.current.lateCutoffTime.split(':').map(Number);
      let status: 'Present' | 'Late' = 'Present';
      if (arrivalHour > cutoffHour || (arrivalHour === cutoffHour && arrivalMin > cutoffMin)) {
        status = 'Late';
      }

      // Create record
      const newRecord: AttendanceRecord = {
        id: `rec_live_${Date.now()}`,
        userId: student.studentId,
        userType: 'student',
        nameBn: student.nameBn,
        nameEn: student.nameEn,
        studentClass: student.studentClass,
        roll: student.roll,
        status,
        timestamp: timeStr,
        date: todayDateStr,
        method,
      };

      onAddRecord(newRecord);
      
      // Feedback signals
      if (audioEnabled) {
        playSuccessSound();
        speakStudentCheckIn(student.nameBn, status === 'Late');
      }

      setFeedback({
        status: 'success',
        message: 'হাজিরা সফলভাবে গৃহীত হয়েছে!',
        detail: `রোল: ${student.roll} • ${student.studentClass} • ${student.nameBn} (${status === 'Late' ? 'বিলম্ব' : 'নিয়মিত উপস্থিত'})`,
        avatar: student.photoUrl,
      });

      // Reset manual input
      setManualRoll('');

    } else if (cleanId.startsWith('PHT-') || (method === 'Manual' && scanType === 'teacher')) {
      // Find Teacher (using case-insensitive and trimmed lookup list from up-to-date ref)
      let teacher = teachersRef.current.find(t => t.teacherId.trim().toUpperCase() === cleanId);
      if (!teacher && method === 'Manual') {
        teacher = teachersRef.current.find(t => t.teacherId.trim().toUpperCase() === manualTeacherId.trim().toUpperCase());
      }

      if (!teacher) {
        if (audioEnabled) playErrorSound();
        setFeedback({
          status: 'error',
          message: 'শিক্ষক খুঁজে পাওয়া যায়নি!',
          detail: `শিক্ষক আইডি (${cleanId}) ভুল রয়েছে অথবা নিবন্ধিত নয়।`,
        });
        return;
      }

      // Checked in today? (using up-to-date ref list)
      const alreadyChecked = attendanceRecordsRef.current.some(
        r => r.date === todayDateStr && r.userId.trim().toUpperCase() === teacher.teacherId.trim().toUpperCase()
      );
      if (alreadyChecked) {
        if (audioEnabled) playErrorSound();
        setFeedback({
          status: 'error',
          message: 'পূর্বে হাজিরা নেওয়া হয়েছে!',
          detail: `শিক্ষক: ${teacher.nameBn} ইতিমধ্যে আজ স্কুল প্রাঙ্গণে উপস্থিত নিবন্ধিত হয়েছেন।`,
          avatar: teacher.photoUrl,
        });
        return;
      }

      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

      // Calculate Late for teacher
      const [expectedH, expectedM] = teacher.shiftInTime.split(':').map(Number);
      const isLate = now.getHours() > expectedH || (now.getHours() === expectedH && now.getMinutes() > expectedM);

      const newRecord: AttendanceRecord = {
        id: `rec_live_${Date.now()}`,
        userId: teacher.teacherId,
        userType: 'teacher',
        nameBn: teacher.nameBn,
        nameEn: teacher.nameEn,
        status: isLate ? 'Late' : 'Present',
        timestamp: timeStr,
        date: todayDateStr,
        method,
      };

      onAddRecord(newRecord);

      if (audioEnabled) {
        playSuccessSound();
        speakTeacherCheckIn(teacher.nameBn);
      }

      setFeedback({
        status: 'success',
        message: 'শিক্ষক হাজিরা গৃহীত হয়েছে!',
        detail: `${teacher.nameBn} (${teacher.designation}) - আগমন সময়: ${timeStr}`,
        avatar: teacher.photoUrl,
      });

      // Clear teacher input
      setManualTeacherId('');
    } else {
      if (audioEnabled) playErrorSound();
      setFeedback({
        status: 'error',
        message: 'অবৈধ আইডি কোড স্ক্যান করা হয়েছে!',
        detail: 'স্ক্যান করা আইডি অবশ্যই "PHS-xxxx" অথবা "PHT-xxxx" ফরম্যাটে হতে হবে।',
      });
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (scanType === 'student') {
      if (!manualRoll.trim()) {
        setFeedback({ status: 'error', message: 'অনুগ্রহ করে রোল নম্বর দিন।' });
        return;
      }
      
      const matchedStudent = studentsRef.current.find(
        s => s.studentClass === manualClass && s.roll === manualRoll.trim()
      );
      
      if (matchedStudent) {
        processAttendance(matchedStudent.studentId, 'Manual');
      } else {
        if (audioEnabled) playErrorSound();
        setFeedback({
          status: 'error',
          message: 'শিক্ষার্থী সনাক্ত করা যায়নি!',
          detail: `শ্রেণি: "${manualClass}" এবং রোল: "${manualRoll}" এর কারোর সন্ধান পাওয়া যায়নি।`,
        });
      }
    } else {
      if (!manualTeacherId) {
        setFeedback({ status: 'error', message: 'অনুগ্রহ করে শিক্ষক নির্বাচন করুন।' });
        return;
      }
      processAttendance(manualTeacherId, 'Manual');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="attendance-counter-tab">
      
      {/* 1. Left Section: Scanner & Manual Workspace (8 Columns) */}
      <div className="lg:col-span-8 space-y-6" id="left-workspace-panel">
        
        {/* Workspace Card Header */}
        <div className="card-vibrant p-6" id="interactive-card">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-100 mb-6 gap-4">
            <div>
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <ScanLine size={24} className="text-indigo-600 animate-pulse" />
                <span>হাজিরা নিয়ন্ত্রণ কেন্দ্র (Attendance Controls)</span>
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">আইডি স্ক্যান করুন অথবা রোল ডায়ারিতে ম্যানুয়ালি হাজিরা প্রদান করুন</p>
            </div>

            <div className="flex items-center gap-2" id="attendance-config-buttons">
              {/* Audio feedback checkbox */}
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                  audioEnabled 
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                    : 'bg-gray-50 text-gray-500 border-gray-200'
                }`}
              >
                <Volume2 size={14} />
                <span>{audioEnabled ? 'সাউন্ড সিস্টেম চালু' : 'শব্দ বন্ধ'}</span>
              </button>

              {/* Category selector */}
              <div className="bg-gray-100/80 p-0.5 rounded-xl flex">
                <button
                  type="button"
                  onClick={() => setScanType('student')}
                  className={`cursor-pointer px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    scanType === 'student' ? 'bg-white text-gray-800 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  শিক্ষার্থী
                </button>
                <button
                  type="button"
                  onClick={() => setScanType('teacher')}
                  className={`cursor-pointer px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    scanType === 'teacher' ? 'bg-white text-gray-800 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  শিক্ষক
                </button>
              </div>
            </div>
          </div>

          {/* Mode Switch Tab Selector */}
          <div className="flex border-b border-gray-150 mb-6" id="mode-tabs">
            <button
               type="button"
               onClick={() => { setActiveTab('scan'); stopCameraScanner(); }}
               className={`cursor-pointer pb-2.5 px-4 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
                 activeTab === 'scan' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-gray-400 hover:text-gray-650'
               }`}
            >
              <Camera size={16} />
              <span>কিউআর কোড স্ক্যানার (Live QR)</span>
            </button>
            <button
               type="button"
               onClick={() => { setActiveTab('manual'); stopCameraScanner(); }}
               className={`cursor-pointer pb-2.5 px-4 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
                 activeTab === 'manual' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-gray-400 hover:text-gray-650'
               }`}
            >
              <Keyboard size={16} />
              <span>ম্যানুয়াল এন্ট্রি (Roll Input)</span>
            </button>
          </div>

          {/* Tab 1: QR scanning workspace */}
          {activeTab === 'scan' && (
            <div className="space-y-6" id="tab-qr-view">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Visual Camera Stream Viewfinder */}
                <div className="flex flex-col items-center justify-center bg-gray-50 border border-gray-100 rounded-3xl p-6 min-h-[340px] relative overflow-hidden" id="camera-stream-box">
                  {camScannerActive ? (
                    <div className="w-full h-full flex flex-col justify-between" id="stream-activated">
                      {/* Camera Selector buttons when active */}
                      <div className="flex flex-col items-center gap-2 mb-3 bg-gray-100/70 p-2 rounded-xl" id="camera-type-selector">
                        <div className="flex justify-center gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={() => {
                              setCameraType('user');
                              startCameraScanner('user');
                            }}
                            className={`cursor-pointer px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                              cameraType === 'user'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-gray-500 hover:text-gray-700 bg-transparent'
                            }`}
                          >
                            সমুখ ক্যামেরা / ওয়েবক্যাম
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCameraType('environment');
                              startCameraScanner('environment');
                            }}
                            className={`cursor-pointer px-3 py-1 rounded-lg text-[11px] font-semibold transition ${
                              cameraType === 'environment'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-gray-500 hover:text-gray-700 bg-transparent'
                            }`}
                          >
                            ফোনের পিছনের ক্যামেরা
                          </button>
                        </div>

                        {/* List other detected cameras if there are many */}
                        {detectedCameras.length > 0 && (
                          <div className="w-full mt-1 px-1 flex flex-col gap-0.5 text-left border-t border-gray-200/55 pt-1.5">
                            <label className="text-[9px] font-bold text-gray-500">ডিভাইস পরিবর্তন করুন (Change Lens):</label>
                            <select
                              value={selectedCameraId}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSelectedCameraId(val);
                                startCameraScanner(cameraType, val);
                              }}
                              className="w-full text-[11px] font-sans bg-white border border-gray-150 rounded-lg py-1 px-1.5 text-gray-700 focus:outline-none"
                            >
                              {detectedCameras.map((cam) => (
                                <option key={cam.id} value={cam.id}>
                                  {cam.label || `Camera ${cam.id.substring(0, 6)}`}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Live reader wrapper */}
                      <div id="qr-interactive-reader" className="w-full bg-black rounded-2xl overflow-hidden shadow-inner font-sans text-xs"></div>
                      
                      <button
                        onClick={stopCameraScanner}
                        className="cursor-pointer bg-rose-50 text-rose-700 hover:bg-rose-100 py-1.5 px-4 rounded-xl text-xs font-semibold mt-3 transition flex items-center gap-1 mx-auto"
                      >
                        <RotateCcw size={12} />
                        ক্যামেরা বন্ধ করুন
                      </button>
                    </div>
                  ) : (
                    <div className="text-center max-w-[240px] space-y-4" id="stream-inactive">
                      <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto text-indigo-600">
                        <Camera size={30} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-gray-800">ওয়েবক্যাম বা ফোন ক্যামেরা চালু করুন</h4>
                        <p className="text-xs text-gray-400 mt-1">হাজিরা দেওয়ার জন্য কোন ক্যামেরাটি ব্যবহার করতে চান তা সিলেক্ট করুন:</p>
                      </div>

                      {/* Inactive camera type selection controller */}
                      <div className="flex gap-1 bg-gray-150 p-1 rounded-xl w-full" id="inactive-cam-toggle">
                        <button
                          type="button"
                          onClick={() => setCameraType('user')}
                          className={`cursor-pointer flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            cameraType === 'user' ? 'bg-white text-indigo-700 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          ওয়েবক্যাম
                        </button>
                        <button
                          type="button"
                          onClick={() => setCameraType('environment')}
                          className={`cursor-pointer flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            cameraType === 'environment' ? 'bg-white text-indigo-700 shadow-xs' : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          ফোন ক্যামেরা
                        </button>
                      </div>

                      <button
                        onClick={() => startCameraScanner(cameraType)}
                        className="cursor-pointer bg-indigo-600 text-white hover:bg-indigo-700 px-5 py-2.5 rounded-2xl font-bold text-xs tracking-wide shadow-md transition flex items-center gap-1.5 mx-auto"
                      >
                        <Play size={14} />
                        ক্যামেরা চালু করুন
                      </button>
                    </div>
                  )}
                </div>

                {/* Instant Simulator Assistance Dashboard inside QR view */}
                <div className="space-y-4 flex flex-col justify-between bg-emerald-50/40 border border-emerald-500/10 rounded-3xl p-5" id="simulator-fast-panel">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md uppercase tracking-wider">তাত্ক্ষণিক সিমুলেশন করুন</span>
                    <h4 className="text-sm font-extrabold text-gray-800 mt-1">১-ক্লিক ডেমো স্ক্যান টোল</h4>
                    <p className="text-xs text-gray-500">স্কুল প্রাঙ্গণের যেকোনো শিক্ষার্থী বা শিক্ষকের উপরে ক্লিক করার মাধ্যমে সিস্টেমের সম্পূর্ণ স্ক্যান প্রক্রিয়ার (ওয়েব অডিও এবং ভয়েসহাদিয়া) ডেমো পরীক্ষা করুন:</p>
                  </div>

                  <div className="space-y-3" id="demo-scanners-directory">
                    <h5 className="text-xs font-bold text-gray-600 border-b border-emerald-500/10 pb-1.5 pt-1 flex items-center justify-between">
                      <span>{scanType === 'student' ? 'উপস্থিতির জন্য ছাত্র-ছাত্রী' : 'উপস্থিতির জন্য শিক্ষকবৃন্দ'}</span>
                      <span className="text-[10px] text-emerald-600 font-sans">ক্লিক করুন</span>
                    </h5>

                    {scanType === 'student' ? (
                      <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1" id="student-demo-grid">
                        {students.map(s => {
                          const present = attendanceRecords.some(r => r.date === todayDateStr && r.userId === s.studentId);
                          return (
                            <button
                              key={s.id}
                              onClick={() => processAttendance(s.studentId, 'QR')}
                              disabled={present}
                              className={`cursor-pointer px-3 py-2 text-left rounded-xl transition duration-150 flex items-center gap-2 border flex-1 text-xs truncate ${
                                present 
                                  ? 'bg-gray-100/80 text-gray-400 border-gray-100 line-through' 
                                  : 'bg-white hover:bg-emerald-100 hover:border-emerald-300 text-gray-700 border-gray-100 shadow-2xs'
                              }`}
                            >
                              <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-[9px]">
                                R{s.roll}
                              </div>
                              <div className="truncate">
                                <p className="font-semibold truncate">{s.nameBn}</p>
                                <p className="text-[10px] text-gray-400">{s.studentClass}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 max-h-[160px] overflow-y-auto pr-1" id="teacher-demo-grid">
                        {teachers.map(t => {
                          const present = attendanceRecords.some(r => r.date === todayDateStr && r.userId === t.teacherId);
                          return (
                            <button
                              key={t.id}
                              onClick={() => processAttendance(t.teacherId, 'QR')}
                              disabled={present}
                              className={`cursor-pointer px-3 py-2 text-left rounded-xl transition duration-150 flex items-center justify-between border w-full text-xs ${
                                present 
                                  ? 'bg-gray-100/80 text-gray-400 border-gray-100 line-through' 
                                  : 'bg-white hover:bg-emerald-100 hover:border-emerald-300 text-gray-700 border-gray-100 shadow-2xs'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                                <span className="font-semibold">{t.nameBn}</span>
                                <span className="text-[10px] text-gray-400">({t.designation})</span>
                              </div>
                              <span className="text-[10px] font-mono text-gray-400">{t.teacherId}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* Tab 2: Manual Roll/ID Input */}
          {activeTab === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-6" id="tab-manual-form">
              <div className="bg-gray-50/50 rounded-2xl p-5 border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {scanType === 'student' ? (
                  <>
                    <div id="manual-class-select">
                      <label className="text-xs font-bold text-gray-600 block mb-1">শ্রেণি নির্বাচন করুন</label>
                      <select
                        value={manualClass}
                        onChange={(e) => setManualClass(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-2 font-sans"
                      >
                        {AVAILABLE_CLASSES.map(clsObj => (
                          <option key={clsObj.value} value={clsObj.value}>{clsObj.labelBn}</option>
                        ))}
                      </select>
                    </div>

                    <div id="manual-roll-input">
                      <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থীর রোল নম্বর দিন</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-3 text-gray-400" size={16} />
                        <input
                          type="number"
                          placeholder="রোল নম্বর (উদা: ১ বা ৫)"
                          value={manualRoll}
                          onChange={(e) => setManualRoll(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-2"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="md:col-span-2" id="manual-teacher-select">
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষক নির্বাচন করুন</label>
                    <select
                      value={manualTeacherId}
                      onChange={(e) => setManualTeacherId(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-2 font-sans"
                    >
                      <option value="">-- শিক্ষক সিলেক্ট করুন --</option>
                      {teachers.map(t => (
                        <option key={t.id} value={t.teacherId}>
                          {t.nameBn} - {t.designation} ({t.teacherId})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="cursor-pointer flex-1 bg-emerald-600 text-white hover:bg-emerald-700 py-3 rounded-2xl font-bold text-sm tracking-wide shadow-xs transition flex items-center justify-center gap-2"
                  id="mark-attendance-btn"
                >
                  <UserCheck size={18} />
                  <span>ম্যানুয়ালি হাজিরা নিশ্চিত করুন (Mark Present)</span>
                </button>
              </div>
            </form>
          )}

          {/* Dynamic Feedbacks & Live Scan Output */}
          {feedback.status && (
            <div 
              className={`mt-6 p-4 rounded-2xl border flex items-start gap-4 animate-fade-in ${
                feedback.status === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
              id="scanner-feedback-banner"
            >
              {feedback.avatar ? (
                <img 
                  src={feedback.avatar} 
                  alt="Attendee" 
                  className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white ${
                  feedback.status === 'success' ? 'bg-emerald-500' : 'bg-rose-500'
                }`}>
                  {feedback.status === 'success' ? <CheckCircle2 size={24} /> : <UserX size={24} />}
                </div>
              )}
              
              <div>
                <h4 className="font-bold text-sm flex items-center gap-2">
                  <span>{feedback.message}</span>
                  {feedback.status === 'success' && (
                    <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded font-sans">হাজিরা গৃহীত</span>
                  )}
                </h4>
                <p className="text-xs text-gray-500 mt-1 font-sans">{feedback.detail}</p>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* 2. Right Section: Rolling logs of today's attendance (4 Columns) */}
      <div className="lg:col-span-4" id="right-rolling-logs-panel">
        <div className="card-vibrant p-5 h-full flex flex-col justify-between" id="attendance-log-card">
          
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-50 mb-4">
              <div>
                <h3 className="text-base font-bold text-gray-800">আজকের লাইভ তালিকা</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">রিয়েল-টাইম স্ক্রলিং হাজিরা রেকর্ড</p>
              </div>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full font-bold font-sans">
                {todayRecords.length} জন
              </span>
            </div>

            {/* List */}
            {todayRecords.length === 0 ? (
              <div className="py-24 text-center text-gray-400 flex flex-col items-center justify-center space-y-2" id="no-attendance-today">
                <Clock size={36} className="text-gray-200 stroke-1" />
                <p className="text-xs">আজকের কোনো হাজিরা রেকর্ড পাওয়া যায়নি</p>
                <p className="text-[10px] text-gray-400">স্ক্যান শুরু করতে প্রথম আইডি কোড ইনপুট দিন</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1" id="rolling-logs-scroller">
                {todayRecords.map((r, idx) => (
                  <div 
                    key={r.id} 
                    className="p-3 bg-gray-50 hover:bg-gray-100/50 rounded-xl flex items-center justify-between border border-gray-100/50 transition duration-150 animate-slide-up"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                        r.userType === 'student' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {r.userType === 'student' ? `R${r.roll}` : 'Sh'}
                      </div>
                      <div>
                        <span className="font-bold text-gray-800 text-xs block">{r.nameBn}</span>
                        <div className="flex items-center gap-1 text-[10px] text-gray-400 font-sans mt-0.5">
                          <span>{r.userType === 'student' ? `${r.studentClass}` : 'শিক্ষক'}</span>
                          <span>•</span>
                          <span>{r.method === 'QR' ? 'কিউআর' : 'ম্যানুয়াল'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-xs text-gray-500 font-medium block">
                        {r.timestamp}
                      </span>
                      {r.status === 'Present' && (
                        <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold font-sans mt-0.5 inline-block">
                          উপস্থিত
                        </span>
                      )}
                      {r.status === 'Late' && (
                        <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold font-sans mt-0.5 inline-block">
                          বিলম্ব
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-gray-50 mt-4 text-center">
            <span className="text-[10px] text-gray-400 block font-sans">
              * সকাল ১০টার পরে অনুপস্থিত তালিকা স্বয়ংক্রিয়ভাবে লক করা হবে
            </span>
          </div>

        </div>
      </div>

    </div>
  );
}
