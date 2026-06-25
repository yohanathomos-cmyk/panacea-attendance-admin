/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  LayoutDashboard, 
  ScanLine, 
  Users2, 
  FileSpreadsheet, 
  MessageSquareCode, 
  Settings2,
  Clock,
  Menu,
  X,
  CreditCard
} from 'lucide-react';

// Subcomponents
import Dashboard from './components/Dashboard';
import QRAttendance from './components/QRAttendance';
import Directory from './components/Directory';
import Reports from './components/Reports';
import SMSPanel from './components/SMSPanel';
import Settings from './components/Settings';
import Finance from './components/Finance';

// Typed models
import { Student, Teacher, AttendanceRecord, SMSLog, SchoolSettings, StudentFeeRecord, TeacherSalaryRecord } from './types';

// Initial mocks
import { 
  INITIAL_STUDENTS, 
  INITIAL_TEACHERS, 
  INITIAL_SETTINGS, 
  INITIAL_ATTENDANCE, 
  INITIAL_SMS_LOGS,
  INITIAL_STUDENT_FEES,
  INITIAL_TEACHER_SALARIES
} from './utils/dummyData';

export default function App() {
  
  // Real-time Date & Navigation states
  const todayDateStr = '2026-06-22'; // Hardcoded current environment calendar date
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>('');

  // Helper for safe JSON parsing from localStorage to prevent startup crashes
  const safeParseLocalStorage = <T,>(key: string, fallback: T): T => {
    try {
      const local = localStorage.getItem(key);
      if (local) {
        return JSON.parse(local) as T;
      }
    } catch (e) {
      console.error(`Error parsing localStorage key "${key}":`, e);
    }
    return fallback;
  };

  // Local state instances powered with localStorage persistence trackers
  const [settings, setSettings] = useState<SchoolSettings>(() => 
    safeParseLocalStorage('panacea_settings', INITIAL_SETTINGS)
  );

  const [students, setStudents] = useState<Student[]>(() => 
    safeParseLocalStorage('panacea_students', INITIAL_STUDENTS)
  );

  const [teachers, setTeachers] = useState<Teacher[]>(() => 
    safeParseLocalStorage('panacea_teachers', INITIAL_TEACHERS)
  );

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => 
    safeParseLocalStorage('panacea_attendance', INITIAL_ATTENDANCE)
  );

  const [smsLogs, setSmsLogs] = useState<SMSLog[]>(() => 
    safeParseLocalStorage('panacea_sms', INITIAL_SMS_LOGS)
  );

  const [studentFees, setStudentFees] = useState<StudentFeeRecord[]>(() => 
    safeParseLocalStorage('panacea_student_fees', INITIAL_STUDENT_FEES)
  );

  const [teacherSalaries, setTeacherSalaries] = useState<TeacherSalaryRecord[]>(() => 
    safeParseLocalStorage('panacea_teacher_salaries', INITIAL_TEACHER_SALARIES)
  );

  // State synchronization with LocalStorage
  useEffect(() => {
    localStorage.setItem('panacea_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('panacea_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('panacea_teachers', JSON.stringify(teachers));
  }, [teachers]);

  useEffect(() => {
    localStorage.setItem('panacea_attendance', JSON.stringify(attendanceRecords));
  }, [attendanceRecords]);

  useEffect(() => {
    localStorage.setItem('panacea_sms', JSON.stringify(smsLogs));
  }, [smsLogs]);

  useEffect(() => {
    localStorage.setItem('panacea_student_fees', JSON.stringify(studentFees));
  }, [studentFees]);

  useEffect(() => {
    localStorage.setItem('panacea_teacher_salaries', JSON.stringify(teacherSalaries));
  }, [teacherSalaries]);

  // Clock Ticker (classroom precision time tracking)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // CRUD event Handlers
  const handleAddRecord = (record: AttendanceRecord) => {
    setAttendanceRecords(prev => [record, ...prev]);
  };

  const handleAddStudent = (newS: Omit<Student, 'id' | 'createdAt'>) => {
    const student: Student = {
      ...newS,
      id: `std_${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setStudents(prev => [student, ...prev]);
  };

  const handleEditStudent = (updatedS: Student) => {
    setStudents(prev => prev.map(s => s.id === updatedS.id ? updatedS : s));
  };

  const handleDeleteStudent = (id: string) => {
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  const handleAddTeacher = (newT: Omit<Teacher, 'id' | 'createdAt'>) => {
    const teacher: Teacher = {
      ...newT,
      id: `tch_${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setTeachers(prev => [teacher, ...prev]);
  };

  const handleEditTeacher = (updatedT: Teacher) => {
    setTeachers(prev => prev.map(t => t.id === updatedT.id ? updatedT : t));
  };

  const handleDeleteTeacher = (id: string) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
  };

  const handleAddSMSLog = (log: SMSLog) => {
    setSmsLogs(prev => [log, ...prev]);
  };

  const handleAddStudentFee = (record: StudentFeeRecord) => {
    setStudentFees(prev => [record, ...prev]);
  };

  const handleDeleteStudentFee = (id: string) => {
    setStudentFees(prev => prev.filter(item => item.id !== id));
  };

  const handleAddTeacherSalary = (record: TeacherSalaryRecord) => {
    setTeacherSalaries(prev => [record, ...prev]);
  };

  const handleDeleteTeacherSalary = (id: string) => {
    setTeacherSalaries(prev => prev.filter(item => item.id !== id));
  };

  const handleRestoreBackup = (backup: {
    students: Student[];
    teachers: Teacher[];
    attendanceRecords: AttendanceRecord[];
    smsLogs: SMSLog[];
    settings: SchoolSettings;
    studentFees?: StudentFeeRecord[];
    teacherSalaries?: TeacherSalaryRecord[];
  }) => {
    setStudents(backup.students || []);
    setTeachers(backup.teachers || []);
    setAttendanceRecords(backup.attendanceRecords || []);
    setSmsLogs(backup.smsLogs || []);
    setSettings(backup.settings || INITIAL_SETTINGS);
    setStudentFees(backup.studentFees || INITIAL_STUDENT_FEES);
    setTeacherSalaries(backup.teacherSalaries || INITIAL_TEACHER_SALARIES);
  };

  // Navigations Items Helper
  const navItems = [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
    { id: 'qr-scan', label: 'কিউআর হাজিরা', icon: ScanLine },
    { id: 'profiles', label: 'শিক্ষক-শিক্ষার্থী প্রোফাইল', icon: Users2 },
    { id: 'reports', label: 'দৈনিক ও মাসিক রিপোর্ট', icon: FileSpreadsheet },
    { id: 'sms-panel', label: 'বাল্ক এসএমএস প্যানেল', icon: MessageSquareCode },
    { id: 'finance', label: 'অর্থ ও বেতন হিসাব', icon: CreditCard },
    { id: 'settings', label: 'সেটিংস ও ব্যাকআপ', icon: Settings2 },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col md:flex-row font-sans text-gray-900" id="main-application-shell">
      
      {/* 1. SIDEBAR NAVIGATION - DESKTOP VIEW */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-300 border-r border-slate-800 shrink-0 sticky top-0 h-screen justify-between" id="desktop-sidebar">
        <div>
          {/* Logo Brand Header */}
          <div className="p-6 border-b border-slate-800 flex items-center gap-3" id="brand-header">
            {settings.logoUrl ? (
              <img 
                src={settings.logoUrl} 
                alt="School logo" 
                className="w-10 h-10 rounded-xl object-cover logo-badge border-2 border-slate-700 shadow-sm"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold">
                PHS
              </div>
            )}
            <div>
              <h1 className="text-sm font-black text-white tracking-tight leading-4 truncate max-w-[155px]">{settings.schoolName}</h1>
              <span className="text-[9.5px] text-emerald-500 font-bold block uppercase tracking-wide mt-1">অ্যাডমিন প্যানেল</span>
            </div>
          </div>

          {/* Navigation Links list */}
          <nav className="p-4 space-y-1" id="nav-links">
            {navItems.map(item => {
              const IconComp = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`cursor-pointer w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition duration-150 ${
                    activeTab === item.id 
                      ? 'bg-emerald-600 text-white shadow-sm font-bold' 
                      : 'text-slate-450 hover:bg-slate-800/65 hover:text-white'
                  }`}
                  id={`nav-item-${item.id}`}
                >
                  <IconComp size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clock Ticker footer in Sidebar */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-center flex items-center justify-between" id="desktop-sidebar-footer">
          <span className="text-[10px] text-slate-500 block font-semibold">精密時間: UTC+6</span>
          <div className="flex items-center gap-1.5 text-xs text-white bg-slate-800 py-1.5 px-3 rounded-lg font-mono">
            <Clock size={12} className="text-emerald-450" />
            <span className="font-bold">{currentTime}</span>
          </div>
        </div>
      </aside>

      {/* 2. MOBILE NAVIGATION - TOPBAR AND ACCORDION SLIDE */}
      <header className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800 sticky top-0 z-40" id="mobile-topbar-header">
        <div className="flex items-center gap-3">
          {settings.logoUrl && (
            <img 
              src={settings.logoUrl} 
              alt="School Logo" 
              className="w-8 h-8 rounded-lg object-cover" 
              referrerPolicy="no-referrer"
            />
          )}
          <div>
            <h1 className="text-[13px] font-bold leading-none">{settings.schoolName}</h1>
            <span className="text-[9px] text-emerald-400 font-semibold block mt-0.5">অ্যাডমিন ড্যাশবোর্ড</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Mobile Clock */}
          <span className="text-xs font-mono bg-slate-800 px-2.5 py-1 rounded-md">{currentTime}</span>
          
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-slate-300 hover:text-white focus:outline-none p-1 rounded-md hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer wrapper */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-30 pt-16 bg-slate-950/80 backdrop-blur-xs flex flex-col items-end" id="mobile-menu-backdrop">
          <nav className="w-64 bg-slate-900 border-l border-slate-800 h-full p-4 space-y-1 animate-slide-up" id="mobile-dialog">
            {navItems.map(item => {
              const IconComp = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition duration-150 ${
                    activeTab === item.id 
                      ? 'bg-emerald-600 text-white shadow-sm' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <IconComp size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* 3. MAIN WORKSPACE BODY (Responsive density layout) */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8" id="main-content-viewport">
        <div className="max-w-7xl mx-auto" id="width-container">
          
          {activeTab === 'dashboard' && (
            <Dashboard 
              students={students}
              teachers={teachers}
              attendanceRecords={attendanceRecords}
              onNavigate={(tab) => {
                if (tab === 'qr-scan') setActiveTab('qr-scan');
              }}
              todayDateStr={todayDateStr}
            />
          )}

          {activeTab === 'qr-scan' && (
            <QRAttendance 
              students={students}
              teachers={teachers}
              attendanceRecords={attendanceRecords}
              onAddRecord={handleAddRecord}
              todayDateStr={todayDateStr}
              settings={settings}
            />
          )}

          {activeTab === 'profiles' && (
            <Directory 
              students={students}
              teachers={teachers}
              settings={settings}
              onAddStudent={handleAddStudent}
              onEditStudent={handleEditStudent}
              onDeleteStudent={handleDeleteStudent}
              onAddTeacher={handleAddTeacher}
              onEditTeacher={handleEditTeacher}
              onDeleteTeacher={handleDeleteTeacher}
            />
          )}

          {activeTab === 'reports' && (
            <Reports 
              students={students}
              teachers={teachers}
              attendanceRecords={attendanceRecords}
            />
          )}

          {activeTab === 'sms-panel' && (
            <SMSPanel 
              students={students}
              attendanceRecords={attendanceRecords}
              smsLogs={smsLogs}
              onAddSMSLog={handleAddSMSLog}
              todayDateStr={todayDateStr}
              settings={settings}
            />
          )}

          {activeTab === 'finance' && (
            <Finance 
              students={students}
              teachers={teachers}
              studentFees={studentFees}
              teacherSalaries={teacherSalaries}
              onAddStudentFee={handleAddStudentFee}
              onDeleteStudentFee={handleDeleteStudentFee}
              onAddTeacherSalary={handleAddTeacherSalary}
              onDeleteTeacherSalary={handleDeleteTeacherSalary}
            />
          )}

          {activeTab === 'settings' && (
            <Settings 
              settings={settings}
              students={students}
              teachers={teachers}
              attendanceRecords={attendanceRecords}
              smsLogs={smsLogs}
              studentFees={studentFees}
              teacherSalaries={teacherSalaries}
              onSaveSettings={(s) => setSettings(s)}
              onRestoreBackup={handleRestoreBackup}
            />
          )}

        </div>
      </main>

    </div>
  );
}
