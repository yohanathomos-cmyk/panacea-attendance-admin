/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Clock, 
  Database, 
  Download, 
  Upload, 
  RefreshCw, 
  Copy, 
  Check, 
  FileCode,
  CheckCircle2,
  AlertTriangle,
  Link2,
  LogOut,
  PlusCircle,
  FileSpreadsheet,
  ArrowRightLeft,
  UserCheck,
  CreditCard,
  UserX,
  FileDown
} from 'lucide-react';
import { SchoolSettings, Student, Teacher, AttendanceRecord, SMSLog, StudentFeeRecord, TeacherSalaryRecord } from '../types';
import { 
  initGoogleAuth, 
  googleSignIn, 
  googleSignOut, 
  createSpreadsheet, 
  syncDatasetToGoogleSheet, 
  readSheetValues 
} from '../utils/googleSheets';
import { User } from 'firebase/auth';

interface SettingsProps {
  settings: SchoolSettings;
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  smsLogs: SMSLog[];
  studentFees?: StudentFeeRecord[];
  teacherSalaries?: TeacherSalaryRecord[];
  onSaveSettings: (s: SchoolSettings) => void;
  onRestoreBackup: (backupState: {
    students: Student[];
    teachers: Teacher[];
    attendanceRecords: AttendanceRecord[];
    smsLogs: SMSLog[];
    settings: SchoolSettings;
    studentFees?: StudentFeeRecord[];
    teacherSalaries?: TeacherSalaryRecord[];
  }) => void;
}

export default function Settings({
  settings,
  students,
  teachers,
  attendanceRecords,
  smsLogs,
  studentFees = [],
  teacherSalaries = [],
  onSaveSettings,
  onRestoreBackup,
}: SettingsProps) {

  // Local configurations state
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [schoolNameEn, setSchoolNameEn] = useState(settings.schoolNameEn);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [shiftStartTime, setShiftStartTime] = useState(settings.shiftStartTime);
  const [lateCutoffTime, setLateCutoffTime] = useState(settings.lateCutoffTime);
  const [absenceCutoffTime, setAbsenceCutoffTime] = useState(settings.absenceCutoffTime);
  const [smsTemplate, setSmsTemplate] = useState(settings.smsTemplate);

  // --- Google Sheets Integration States & Handlers ---
  const [gUser, setGUser] = useState<User | null>(null);
  const [gToken, setGToken] = useState<string | null>(null);
  const [gNeedsAuth, setGNeedsAuth] = useState(true);
  const [gIsLoggingIn, setGIsLoggingIn] = useState(false);

  const [spreadsheetId, setSpreadsheetId] = useState(() => {
    return localStorage.getItem('panacea_sheets_spreadsheet_id') || '';
  });
  const [spreadsheetUrl, setSpreadsheetUrl] = useState(() => {
    return localStorage.getItem('panacea_sheets_spreadsheet_url') || '';
  });

  const [sheetSyncStatus, setSheetSyncStatus] = useState<'idle' | 'loading' | 'success' | 'failed'>('idle');
  const [sheetSyncMsg, setSheetSyncMsg] = useState('');

  const [importTabName, setImportTabName] = useState('Students');
  const [importStatus, setImportStatus] = useState<'idle' | 'loading' | 'success' | 'failed'>('idle');
  const [importMsg, setImportMsg] = useState('');

  // --- Google Apps Script Webhook Sync States ---
  const [activeSyncTab, setActiveSyncTab] = useState<'oauth' | 'script'>('script'); // Default to Apps Script
  const [googleScriptUrl, setGoogleScriptUrl] = useState(() => {
    return localStorage.getItem('panacea_google_script_url') || '';
  });
  const [scriptSyncStatus, setScriptSyncStatus] = useState<'idle' | 'loading' | 'success' | 'failed'>('idle');
  const [scriptSyncMsg, setScriptSyncMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [showAppsScriptGuide, setShowAppsScriptGuide] = useState(false);

  // Track Google OAuth Status
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setGUser(user);
        setGToken(token);
        setGNeedsAuth(false);
      },
      () => {
        setGUser(null);
        setGToken(null);
        setGNeedsAuth(true);
      }
    );
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleGoogleLogin = async () => {
    setGIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGUser(result.user);
        setGToken(result.accessToken);
        setGNeedsAuth(false);
        setSheetSyncStatus('success');
        setSheetSyncMsg('গুগল অ্যাকাউন্টে সফলভাবে সাইন-ইন করা হয়েছে!');
      }
    } catch (err: any) {
      alert(`গুগল লগইন ব্যর্থ হয়েছে: ${err.message || err}`);
    } finally {
      setGIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    if (window.confirm('আপনি কি গুগল অ্যাকাউন্ট থেকে সাইন আউট করতে চান?')) {
      await googleSignOut();
      setGUser(null);
      setGToken(null);
      setGNeedsAuth(true);
      setSheetSyncStatus('idle');
      setSheetSyncMsg('');
    }
  };

  const handleCreateSpreadsheet = async () => {
    if (!gToken) return;
    setSheetSyncStatus('loading');
    setSheetSyncMsg('গুগল ড্রাইভে নতুন স্প্রেডশীট তৈরি হচ্ছে...');
    try {
      const title = `${schoolName || 'প্যানাসিয়া হোম স্কুল'} - ডেটাবেজ ব্যাকআপ`;
      const result = await createSpreadsheet(gToken, title);
      setSpreadsheetId(result.spreadsheetId);
      setSpreadsheetUrl(result.spreadsheetUrl);
      localStorage.setItem('panacea_sheets_spreadsheet_id', result.spreadsheetId);
      localStorage.setItem('panacea_sheets_spreadsheet_url', result.spreadsheetUrl);
      setSheetSyncStatus('success');
      setSheetSyncMsg(`নতুন গুগল স্প্রেডশীট সফলভাবে তৈরি হয়েছে! (${title})`);
    } catch (err: any) {
      setSheetSyncStatus('failed');
      setSheetSyncMsg(`স্প্রেডশীট তৈরিতে ব্যর্থতা: ${err.message || err}`);
    }
  };

  const handleSaveSpreadsheetId = (id: string) => {
    const trimmedId = id.trim();
    setSpreadsheetId(trimmedId);
    localStorage.setItem('panacea_sheets_spreadsheet_id', trimmedId);
    if (trimmedId) {
      const url = `https://docs.google.com/spreadsheets/d/${trimmedId}/edit`;
      setSpreadsheetUrl(url);
      localStorage.setItem('panacea_sheets_spreadsheet_url', url);
    } else {
      setSpreadsheetUrl('');
      localStorage.removeItem('panacea_sheets_spreadsheet_url');
    }
  };

  const exportStudentsToSheet = async () => {
    if (!gToken || !spreadsheetId) {
      alert('প্রথমে সাইন-ইন করুন এবং স্প্রেডশীট আইডি প্রদান করুন!');
      return;
    }
    setSheetSyncStatus('loading');
    setSheetSyncMsg('শিক্ষার্থী তালিকা গুগল শীটে আপলোড হচ্ছে...');
    try {
      const headers = [
        'ID (আইডি)',
        'নাম (বাংলা)',
        'Name (English)',
        'শ্রেণি (Class)',
        'রোল (Roll)',
        'মোবাইল (Phone)',
        'ছবি (Photo URL)',
        'নিবন্ধন তারিখ'
      ];
      const rows = students.map(s => [
        s.studentId,
        s.nameBn,
        s.nameEn,
        s.studentClass,
        s.roll,
        s.guardianPhone,
        s.photoUrl || '',
        s.createdAt
      ]);
      await syncDatasetToGoogleSheet(gToken, spreadsheetId, 'Students', headers, rows);
      setSheetSyncStatus('success');
      setSheetSyncMsg('সফলভাবে শিক্ষার্থী তালিকা "Students" ট্যাবে সিঙ্ক করা হয়েছে!');
    } catch (err: any) {
      setSheetSyncStatus('failed');
      setSheetSyncMsg(`শিক্ষার্থী সিঙ্ক ব্যর্থ: ${err.message || err}`);
    }
  };

  const exportTeachersToSheet = async () => {
    if (!gToken || !spreadsheetId) {
      alert('প্রথমে সাইন-ইন করুন এবং স্প্রেডশীট আইডি প্রদান করুন!');
      return;
    }
    setSheetSyncStatus('loading');
    setSheetSyncMsg('শিক্ষক তালিকা গুগল শীটে আপলোড হচ্ছে...');
    try {
      const headers = [
        'Teacher ID',
        'নাম (বাংলা)',
        'Name (English)',
        'পদবী (Designation)',
        'মোবাইল নম্বর',
        'প্রবেশের সময়',
        'ছবি',
        'নিবন্ধন তারিখ'
      ];
      const rows = teachers.map(t => [
        t.teacherId,
        t.nameBn,
        t.nameEn,
        t.designation,
        t.phone,
        t.shiftInTime,
        t.photoUrl || '',
        t.createdAt
      ]);
      await syncDatasetToGoogleSheet(gToken, spreadsheetId, 'Teachers', headers, rows);
      setSheetSyncStatus('success');
      setSheetSyncMsg('সফলভাবে শিক্ষক তালিকা "Teachers" ট্যাবে সিঙ্ক করা হয়েছে!');
    } catch (err: any) {
      setSheetSyncStatus('failed');
      setSheetSyncMsg(`শিক্ষক সিঙ্ক ব্যর্থ: ${err.message || err}`);
    }
  };

  const exportAttendanceToSheet = async () => {
    if (!gToken || !spreadsheetId) {
      alert('প্রথমে সাইন-ইন করুন এবং স্প্রেডশীট আইডি প্রদান করুন!');
      return;
    }
    setSheetSyncStatus('loading');
    setSheetSyncMsg('হাজিরা ডায়েরি গুগল শীটে আপলোড হচ্ছে...');
    try {
      const headers = [
        'তারিখ',
        'আইডি নম্বর',
        'শ্রেণি/দায়িত্ব',
        'রোল',
        'নাম (বাংলা)',
        'Name (English)',
        'ব্যবহারকারী',
        'আগমন সময়',
        'স্ট্যাটাস',
        'পদ্ধতি'
      ];
      const rows = attendanceRecords.map(r => [
        r.date,
        r.userId,
        r.studentClass || 'শিক্ষক',
        r.roll || '--',
        r.nameBn,
        r.nameEn,
        r.userType === 'student' ? 'শিক্ষার্থী' : 'শিক্ষক',
        r.timestamp,
        r.status === 'Present' ? 'উপস্থিত' : r.status === 'Late' ? 'বিলম্ব' : 'অনুপস্থিত',
        r.method
      ]);
      await syncDatasetToGoogleSheet(gToken, spreadsheetId, 'Attendance', headers, rows);
      setSheetSyncStatus('success');
      setSheetSyncMsg('সফলভাবে হাজিরা ডাটা "Attendance" ট্যাবে সিঙ্ক করা হয়েছে!');
    } catch (err: any) {
      setSheetSyncStatus('failed');
      setSheetSyncMsg(`হাজিরা সিঙ্ক ব্যর্থ: ${err.message || err}`);
    }
  };

  const exportFinancesToSheet = async () => {
    if (!gToken || !spreadsheetId) {
      alert('প্রথমে সাইন-ইন করুন এবং স্প্রেডশীট আইডি প্রদান করুন!');
      return;
    }
    setSheetSyncStatus('loading');
    setSheetSyncMsg('আর্থিক বিবরণ গুগল শীটে আপলোড হচ্ছে...');
    try {
      // 1. Student Fees tab
      const feeHeaders = [
        'তারিখ',
        'শিক্ষার্থী আইডি',
        'শিক্ষার্থীর নাম',
        'শ্রেণি',
        'রোল',
        'মাস',
        'বছর',
        'ফি এর ধরণ',
        'টাকা',
        'পরিশোধিত',
        'বকেয়া',
        'স্ট্যাটাস',
        'মন্তব্য'
      ];
      const feeRows = studentFees.map(f => [
        f.paymentDate || '--',
        f.studentId,
        f.studentNameBn,
        f.studentClass,
        f.roll,
        f.month,
        f.year,
        f.feeType,
        f.amount,
        f.paidAmount,
        f.dueAmount,
        f.status === 'Paid' ? 'পরিশোধিত' : f.status === 'Partial' ? 'আংশিক পরিশোধিত' : 'বকেয়া',
        f.notes || ''
      ]);
      await syncDatasetToGoogleSheet(gToken, spreadsheetId, 'Student Fees', feeHeaders, feeRows);

      // 2. Teacher Salaries tab
      const salaryHeaders = [
        'তারিখ',
        'শিক্ষক আইডি',
        'শিক্ষকের নাম',
        'পদবী',
        'মাস',
        'বছর',
        'মূল বেতন',
        'ভাতা',
        'কর্তন',
        'প্রদেয় মোট',
        'পরিশোধিত',
        'স্ট্যাটাস',
        'মন্তব্য'
      ];
      const salaryRows = teacherSalaries.map(s => [
        s.paymentDate || '--',
        s.teacherId,
        s.teacherNameBn,
        s.designation,
        s.month,
        s.year,
        s.basicSalary,
        s.allowances,
        s.deductions,
        s.netPayable,
        s.paidAmount,
        s.status === 'Paid' ? 'পরিশোধিত' : 'বকেয়া',
        s.notes || ''
      ]);
      await syncDatasetToGoogleSheet(gToken, spreadsheetId, 'Teacher Salaries', salaryHeaders, salaryRows);

      setSheetSyncStatus('success');
      setSheetSyncMsg('আর্থিক হিসাব-নিকাশ সফলভাবে "Student Fees" ও "Teacher Salaries" ট্যাবে সিঙ্ক করা হয়েছে!');
    } catch (err: any) {
      setSheetSyncStatus('failed');
      setSheetSyncMsg(`আর্থিক হিসাব সিঙ্ক ব্যর্থ: ${err.message || err}`);
    }
  };

  const handleImportStudents = async () => {
    if (!gToken || !spreadsheetId) {
      alert('প্রথমে সাইন-ইন করুন এবং স্প্রেডশীট আইডি প্রদান করুন!');
      return;
    }
    const confirmed = window.confirm(`আপনি কি গুগল শীটের "${importTabName}" ট্যাব থেকে নতুন শিক্ষার্থী ডাটা ইমপোর্ট করতে চান?`);
    if (!confirmed) return;

    setImportStatus('loading');
    setImportMsg('গুগল শীট থেকে শিক্ষার্থী ডাটা বিশ্লেষণ করা হচ্ছে...');

    try {
      const range = `${importTabName}!A1:H1000`;
      const values = await readSheetValues(gToken, spreadsheetId, range);

      if (values.length <= 1) {
        throw new Error('স্প্রেডশীটে কোনো শিক্ষার্থীর রেকর্ড খুঁজে পাওয়া যায়নি বা ফাইলটি খালি।');
      }

      const rawHeaders = values[0].map(h => String(h || '').trim().toLowerCase());
      const rows = values.slice(1);

      // Map columns
      const idIdx = rawHeaders.findIndex(h => h.includes('id') || h.includes('আইডি'));
      const nameBnIdx = rawHeaders.findIndex(h => h.includes('namebn') || h.includes('নাম (বাংলা)') || h.includes('নাম'));
      const nameEnIdx = rawHeaders.findIndex(h => h.includes('nameen') || h.includes('name (english)') || h.includes('ইংরেজি'));
      const classIdx = rawHeaders.findIndex(h => h.includes('class') || h.includes('শ্রেণি') || h.includes('শ্রেণী'));
      const rollIdx = rawHeaders.findIndex(h => h.includes('roll') || h.includes('রোল'));
      const phoneIdx = rawHeaders.findIndex(h => h.includes('phone') || h.includes('মোবাইল') || h.includes('ফোন') || h.includes('guardianphone'));
      const photoIdx = rawHeaders.findIndex(h => h.includes('photo') || h.includes('ছবি') || h.includes('url'));

      if (nameBnIdx === -1) {
        throw new Error('শিক্ষার্থীর নাম (বাংলা) কলামটি খুঁজে পাওয়া যায়নি। কলাম হেডারে অবশ্যই "নাম" বা "নাম (বাংলা)" থাকতে হবে।');
      }

      const importedStudents: Student[] = [];
      let skippedCount = 0;

      rows.forEach((row, idx) => {
        const rowNameBn = row[nameBnIdx] ? String(row[nameBnIdx]).trim() : '';
        if (!rowNameBn) {
          skippedCount++;
          return;
        }

        const rowId = idIdx !== -1 && row[idIdx] ? String(row[idIdx]).trim() : `PHS-${Math.floor(1000 + Math.random() * 9000)}`;
        const rowNameEn = nameEnIdx !== -1 && row[nameEnIdx] ? String(row[nameEnIdx]).trim() : rowNameBn;
        const rowClass = classIdx !== -1 && row[classIdx] ? String(row[classIdx]).trim() : 'Class 1';
        const rowRoll = rollIdx !== -1 && row[rollIdx] ? String(row[rollIdx]).trim() : String(idx + 1);
        const rowPhone = phoneIdx !== -1 && row[phoneIdx] ? String(row[phoneIdx]).trim() : '01700000000';
        const rowPhoto = photoIdx !== -1 && row[photoIdx] ? String(row[photoIdx]).trim() : '';

        // Avoid adding duplicate students
        const isDuplicate = students.some(s => s.studentId.trim().toUpperCase() === rowId.trim().toUpperCase());
        if (isDuplicate) {
          skippedCount++;
          return;
        }

        importedStudents.push({
          id: `std_imported_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          studentId: rowId,
          nameBn: rowNameBn,
          nameEn: rowNameEn,
          studentClass: rowClass,
          roll: rowRoll,
          guardianPhone: rowPhone,
          photoUrl: rowPhoto,
          createdAt: new Date().toISOString()
        });
      });

      if (importedStudents.length === 0) {
        setImportStatus('failed');
        setImportMsg(`কোনো নতুন শিক্ষার্থী পাওয়া যায়নি। (বাদ পড়েছে: ${skippedCount}টি)। সম্ভবত সব শিক্ষার্থী পূর্বেই নিবন্ধিত।`);
        return;
      }

      // Merge & save using parent state-refresh callback
      onRestoreBackup({
        students: [...students, ...importedStudents],
        teachers,
        attendanceRecords,
        smsLogs,
        settings,
        studentFees,
        teacherSalaries
      });

      setImportStatus('success');
      setImportMsg(`সফলভাবে ${importedStudents.length} জন নতুন শিক্ষার্থী ডাটাবেজে যুক্ত করা হয়েছে! (বাদ পড়েছে: ${skippedCount}টি সারি)`);
    } catch (err: any) {
      setImportStatus('failed');
      setImportMsg(`ইম্পোর্ট ব্যর্থ হয়েছে: ${err.message || err}`);
    }
  };

  // --- Google Apps Script (Webhook) Sync handlers ---
  const googleAppsScriptCode = `/**
 * 🏫 প্যানাসিয়া এডুকেয়ার হোম স্কুল - গুগল শিট স্ক্রিপ্ট (Google Apps Script)
 * এই স্ক্রিপ্টটি আপনার গুগল স্প্রেডশীটে সংযুক্ত করুন এবং "Web App" হিসেবে পাবলিশ করুন।
 */

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var type = payload.type || "attendance";
    var records = payload.records || [];
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = "";
    var headers = [];
    
    if (type === "students") {
      sheetName = "Students";
      headers = ["শিক্ষার্থী আইডি", "নাম (বাংলা)", "নাম (English)", "শ্রেণি", "রোল", "মোবাইল নম্বর", "নিবন্ধন তারিখ"];
    } else if (type === "teachers") {
      sheetName = "Teachers";
      headers = ["শিক্ষক আইডি", "নাম", "পদবী", "মোবাইল", "প্রবেশের সময়", "নিবন্ধন তারিখ"];
    } else if (type === "attendance") {
      sheetName = "Attendance";
      headers = ["তারিখ", "আইডি নম্বর", "শ্রেণি/দায়িত্ব", "রোল", "নাম", "সময়", "স্ট্যাটাস", "নিবন্ধন পদ্ধতি"];
    } else if (type === "finances") {
      sheetName = "Finances";
      headers = ["তারিখ", "আইডি নম্বর", "নাম", "লেনদেনের প্রকার", "বিবরণ", "টাকা", "স্ট্যাটাস"];
    } else {
      sheetName = "GeneralSync";
      headers = ["তারিখ", "বিবরণ"];
    }
    
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    // Create header row if empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    }
    
    // Clear old data for students/teachers to keep it fresh
    if (type === "students" || type === "teachers") {
      sheet.clearContents();
      sheet.appendRow(headers);
    }
    
    // Insert records
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      var row = [];
      if (type === "students") {
        row = [r.id, r.nameBn, r.nameEn, r.studentClass, r.roll, r.mobile, r.createdAt];
      } else if (type === "teachers") {
        row = [r.id, r.name, r.designation, r.mobile, r.shiftInTime, r.createdAt];
      } else if (type === "attendance") {
        row = [r.date, r.userId, r.studentClass || "শিক্ষক", r.roll || "--", r.nameBn, r.timestamp, r.status, r.method];
      } else if (type === "finances") {
        row = [r.date, r.studentId || r.teacherId, r.name, r.type, r.details, r.amount, r.status || "Paid"];
      }
      sheet.appendRow(row);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      "status": "success", 
      "message": records.length + " টি রেকর্ড '" + sheetName + "' ট্যাবে সফলভাবে সংরক্ষিত হয়েছে!" 
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      "status": "error", 
      "message": error.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const syncWithGoogleScript = async (type: 'students' | 'teachers' | 'attendance' | 'finances') => {
    if (!googleScriptUrl) {
      alert('অনুগ্রহ করে প্রথমে আপনার গুগল অ্যাপস স্ক্রিপ্ট (Google Apps Script) ওয়েব অ্যাপ URL টি দিন!');
      return;
    }
    
    setScriptSyncStatus('loading');
    setScriptSyncMsg(`গুগল স্ক্রিপ্ট ওয়েব-হুকে ডেটা প্রেরণ করা হচ্ছে (${type === 'students' ? 'শিক্ষার্থী তালিকা' : type === 'teachers' ? 'শিক্ষক তালিকা' : type === 'attendance' ? 'হাজিরা রেকর্ড' : 'আর্থিক হিসাব'})...`);
    
    try {
      let records: any[] = [];
      if (type === 'students') {
        records = students.map(s => ({
          id: s.studentId,
          nameBn: s.nameBn,
          nameEn: s.nameEn,
          studentClass: s.studentClass,
          roll: s.roll,
          mobile: s.guardianPhone,
          createdAt: s.createdAt
        }));
      } else if (type === 'teachers') {
        records = teachers.map(t => ({
          id: t.teacherId,
          name: t.nameBn,
          designation: t.designation,
          mobile: t.phone,
          shiftInTime: t.shiftInTime,
          createdAt: t.createdAt
        }));
      } else if (type === 'attendance') {
        records = attendanceRecords.map(r => ({
          date: r.date,
          userId: r.userId,
          studentClass: r.studentClass,
          roll: r.roll,
          nameBn: r.nameBn,
          timestamp: r.timestamp,
          status: r.status,
          method: r.method
        }));
      } else if (type === 'finances') {
        const fees = studentFees.map(f => ({
          date: f.paymentDate || '--',
          studentId: f.studentId,
          name: f.studentNameBn,
          type: 'ফি কালেকশন',
          details: `${f.feeType} (${f.month})`,
          amount: f.paidAmount,
          status: f.status
        }));
        const salaries = teacherSalaries.map(s => ({
          date: s.paymentDate || '--',
          teacherId: s.teacherId,
          name: s.teacherNameBn,
          type: 'শিক্ষক বেতন',
          details: `বেতন (${s.month} ${s.year})`,
          amount: s.paidAmount,
          status: s.status
        }));
        records = [...fees, ...salaries];
      }

      await fetch(googleScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          records
        })
      });

      // Under no-cors, request is opaque, so success is presumed if it resolves
      setScriptSyncStatus('success');
      setScriptSyncMsg(`অভিনন্দন! ${type === 'students' ? 'শিক্ষার্থী তালিকা' : type === 'teachers' ? 'শিক্ষক তালিকা' : type === 'attendance' ? 'হাজিরা রেকর্ড' : 'আর্থিক হিসাব'} গুগল শিট স্ক্রিপ্টে প্রেরণ সম্পন্ন হয়েছে! (দ্রষ্টব্য: শিটটি ওপেন করে ডেটা চেক করুন)`);
    } catch (err: any) {
      console.error('Google script sync error:', err);
      setScriptSyncStatus('failed');
      setScriptSyncMsg(`স্ক্রিপ্ট সংযোগ ব্যর্থ: ${err.message || 'নেটওয়ার্ক বা ওরিজিন অনুমতি সমস্যা।'}`);
    }
  };

  const handleSaveScriptUrl = (url: string) => {
    setGoogleScriptUrl(url);
    localStorage.setItem('panacea_google_script_url', url);
  };

  const handleCopyScriptCode = () => {
    navigator.clipboard.writeText(googleAppsScriptCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Forms saving
  const handleSaveSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      schoolName: schoolName.trim(),
      schoolNameEn: schoolNameEn.trim(),
      logoUrl: logoUrl.trim(),
      shiftStartTime,
      lateCutoffTime,
      absenceCutoffTime,
      smsTemplate: smsTemplate.trim(),
    });
    alert('প্রোফাইল সেটিংস সফলভাবে আপডেট করা হয়েছে!');
  };

  // One click backup downloader (Full JSON compilation)
  const downloadJSONBackup = () => {
    try {
      const dataState = {
        meta: {
          exportDate: new Date().toISOString(),
          version: '1.0.0',
          app: 'Panacea Educare Home School Admin Panel'
        },
        settings,
        students,
        teachers,
        attendanceRecords,
        smsLogs,
        studentFees,
        teacherSalaries
      };

      const jsonStr = JSON.stringify(dataState, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Panacea_School_Backup_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Backup trigger failed:", err);
    }
  };

  // Backup restore triggers
  const handleJSONRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.students && json.teachers && json.attendanceRecords && json.settings) {
          onRestoreBackup({
            students: json.students,
            teachers: json.teachers,
            attendanceRecords: json.attendanceRecords,
            smsLogs: json.smsLogs || [],
            settings: json.settings,
            studentFees: json.studentFees || [],
            teacherSalaries: json.teacherSalaries || []
          });

          // Refresh state input indicators
          setSchoolName(json.settings.schoolName);
          setSchoolNameEn(json.settings.schoolNameEn);
          setLogoUrl(json.settings.logoUrl);
          setShiftStartTime(json.settings.shiftStartTime);
          setLateCutoffTime(json.settings.lateCutoffTime);
          setAbsenceCutoffTime(json.settings.absenceCutoffTime);
          setSmsTemplate(json.settings.smsTemplate);

          alert('অভিনন্দন! স্কুল ডেটাবেজ সফলভাবে রিস্টোর বা হালনাগাদ করা হয়েছে।');
        } else {
          alert('অবৈধ ব্যাকআপ ফাইল ফরম্যাট! প্রয়োজনীয় ডেটা ফিল্ড অনুপস্থিত রয়েছে।');
        }
      } catch (err) {
        alert('ফাইল লোড করতে ব্যর্থ হয়েছে বা ফাইলটি ক্র্যাশড রয়েছে!');
      }
    };
    reader.readAsText(file);
  };



  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="settings-tab">
      
      {/* Left panel: School Settings (7 Columns) */}
      <div className="lg:col-span-7 space-y-6" id="settings-main-form-panel">
        
        {/* School profile edit form */}
        <form onSubmit={handleSaveSettingsSubmit} className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs space-y-5" id="settings-profile-card">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-50 mb-3">
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Building2 size={20} />
            </span>
            <div>
              <h3 className="text-lg font-extrabold text-gray-800">স্কুল প্রোফাইল ও সময়সূচী</h3>
              <p className="text-xs text-gray-400 mt-0.5">অ্যাডমিন সিস্টেমের শিরোনাম ও হাজিরা ডায়েরি নিয়ন্ত্রণ প্যারামিটার</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1 font-sans">স্কুলের নাম (বাংলা)</label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-emerald-500 focus:outline-none focus:ring-1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1 font-sans">School Name (English)</label>
              <input
                type="text"
                required
                value={schoolNameEn}
                onChange={(e) => setSchoolNameEn(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1 font-sans">স্কুলের লোগো লিংক (Logo URL)</label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="timing-configs">
            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans flex items-center gap-1">
                <Clock size={12} />
                <span>স্কুল শুরু (Shift Start)</span>
              </label>
              <input
                type="time"
                value={shiftStartTime}
                onChange={(e) => setShiftStartTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-2.5 py-2 text-sm focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans flex items-center gap-1">
                <Clock size={12} />
                <span>লেট কাট-অফ (Late Cutoff)</span>
              </label>
              <input
                type="time"
                value={lateCutoffTime}
                onChange={(e) => setLateCutoffTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-2.5 py-2 text-sm focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans flex items-center gap-1">
                <Clock size={12} />
                <span>এসএমএস কাট-অফ সময়</span>
              </label>
              <input
                type="time"
                value={absenceCutoffTime}
                onChange={(e) => setAbsenceCutoffTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-2.5 py-2 text-sm focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 block mb-1 font-sans">অনুপস্থিতি অটো-এসএমএস ট্যামপ্লেট</label>
            <textarea
              rows={3}
              value={smsTemplate}
              onChange={(e) => setSmsTemplate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3 text-xs tracking-wide leading-relaxed focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
            />
            <span className="text-[10px] text-gray-400 block mt-1 leading-snug">
              * [NAME], [ID], [CLASS], [ROLL] এবং [DATE] ট্যাগগুলো শিক্ষার্থীদের মূল ডেটা দ্বারা অটো-রিপ্লেস হবে।
            </span>
          </div>

          <button
            type="submit"
            className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-6 rounded-xl shadow-xs transition"
          >
            পরিবর্তন সংরক্ষণ করুন
          </button>
        </form>

        {/* Database backup restoration */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs space-y-4" id="backup-card">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-50 mb-1">
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-2xl">
              <Database size={20} />
            </span>
            <h3 className="text-lg font-extrabold text-gray-800">ডাটা ব্যাকআপ ও রিস্টোর সিস্টেম</h3>
          </div>

          <p className="text-xs text-slate-400">
            রোজকার উপস্থিতির রেকর্ড ও শিক্ষকদের ডাটাবেজ হারিয়ে যাওয়া রোধ করতে এক ক্লিকে অফলাইন ব্যাকআপ নিন বা ফিরিয়ে আনুন।
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Backup download action */}
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col justify-between items-start space-y-3" id="backup-download-box">
              <span className="text-[10px] font-bold text-gray-500 bg-gray-200/50 px-2.5 py-0.5 rounded-full inline-block font-sans uppercase">
                অফলাইন ডেটা সংরক্ষণ
              </span>
              <p className="text-[11px] text-gray-500 leading-snug">সকল নিবন্ধিত শিক্ষার্থী, শিক্ষক ও হাজিরা লগের ব্যাকআপ ডাটা ফাইল (.json) ডাউনলোড করুন।</p>
              <button
                type="button"
                onClick={downloadJSONBackup}
                className="cursor-pointer bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-100 font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 transition"
              >
                <Download size={14} />
                ব্যাকআপ ফাইল ডাউনলোড করুন
              </button>
            </div>

            {/* Restore file uploader */}
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex flex-col justify-between items-start space-y-3" id="backup-restore-box">
              <span className="text-[10px] font-bold text-gray-500 bg-gray-200/50 px-2.5 py-0.5 rounded-full inline-block font-sans uppercase">
                ব্যাকআপ রিস্টোর করুন
              </span>
              <p className="text-[11px] text-gray-500 leading-snug">পূর্বে সংরক্ষণ করে রাখা ব্যাকআপ ডট-জেসন (.json) ফাইল আপলোড করে ডেটাবেজ পুনরায় সচল করুন।</p>
              
              <label className="cursor-pointer bg-gray-200/85 hover:bg-gray-300 text-slate-800 font-bold text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 transition">
                <Upload size={14} />
                <span>ব্যাকআপ ইমপোর্ট করুন</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleJSONRestoreUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

      </div>

      {/* Right panel: Google Integrations Dashboard (Dual Options: Webhook or OAuth) */}
      <div className="lg:col-span-5 space-y-5" id="google-integrations-dashboard">
        
        {/* Tab Switcher */}
        <div className="bg-slate-100/85 p-1 rounded-2xl flex gap-1 border border-slate-200/30">
          <button
            type="button"
            onClick={() => setActiveSyncTab('script')}
            className={`flex-1 text-center font-extrabold text-[11px] py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 ${
              activeSyncTab === 'script' 
                ? 'bg-white text-slate-900 shadow-3xs' 
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>🤖 গুগল স্ক্রিপ্ট (ওয়েব-হুক)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSyncTab('oauth')}
            className={`flex-1 text-center font-extrabold text-[11px] py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 ${
              activeSyncTab === 'oauth' 
                ? 'bg-white text-slate-900 shadow-3xs' 
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>🔗 সরাসরি সিঙ্ক (OAuth)</span>
          </button>
        </div>

        {activeSyncTab === 'script' ? (
          /* Google Apps Script Integration Section */
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs space-y-5" id="google-script-webhook-panel">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-50">
              <div className="w-9 h-9 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0">
                <FileCode size={18} />
              </div>
              <div>
                <h3 className="text-xs font-black text-gray-800">গুগল অ্যাপস স্ক্রিপ্ট ওয়েব-হুক সিঙ্ক</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">গুগল শিটের সাথে ফ্লেক্সিবল ডেটা আদান-প্রদান</p>
              </div>
            </div>

            {/* Quick guide toggle */}
            <div className="bg-purple-50/40 border border-purple-100/50 rounded-2xl p-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowAppsScriptGuide(!showAppsScriptGuide)}
                className="cursor-pointer text-xs font-bold text-purple-800 hover:underline flex items-center gap-1 w-full text-left justify-between"
              >
                <span>📖 গুগল অ্যাপস স্ক্রিপ্ট কিভাবে সেটআপ করবেন? (গাইড)</span>
                <span className="text-[10px] bg-purple-100 px-2 py-0.5 rounded">{showAppsScriptGuide ? 'বন্ধ করুন' : 'দেখুন'}</span>
              </button>

              {showAppsScriptGuide && (
                <div className="text-[11px] text-purple-950 space-y-2 pt-1.5 border-t border-purple-100/50 leading-relaxed font-sans">
                  <p>১. আপনার গুগল স্প্রেডশীট (Google Sheet) ফাইলটি খুলুন।</p>
                  <p>২. উপরের মেনুবার থেকে <strong>Extensions &gt; Apps Script</strong> এ ক্লিক করুন।</p>
                  <p>৩. এডিটর উইন্ডোর আগের সব কোড ডিলিট করে নিচের কোডটি কপি করে পেস্ট করুন।</p>
                  <p>৪. কোড সেভ করে ডানদিকের কোণায় <strong>Deploy &gt; New deployment</strong> এ যান।</p>
                  <p>৫. Gear icon (configuration) থেকে <strong>Web app</strong> সিলেক্ট করুন।</p>
                  <p>৬. Description এ 'Panacea Sync' লিখুন, Execute as এ <strong>'Me (আপনার ইমেইল)'</strong> এবং Who has access এ অবশ্যই <strong>'Anyone'</strong> সিলেক্ট করবেন।</p>
                  <p>৭. <strong>Deploy</strong> এ ক্লিক করুন এবং গুগল একাউন্টের অনুমতি দিন (Authorize)।</p>
                  <p>৮. জেনারেট হওয়া <strong>Web app URL</strong> টি কপি করে নিচের বক্সে দিন এবং সিঙ্ক করুন!</p>
                </div>
              )}
            </div>

            {/* Apps Script code box */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold text-slate-500 tracking-wider uppercase">গুগল স্ক্রিপ্ট কোড (Apps Script Code)</span>
                <button
                  type="button"
                  onClick={handleCopyScriptCode}
                  className="cursor-pointer text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg flex items-center gap-1 transition"
                >
                  <Copy size={11} />
                  <span>{copied ? 'কপি হয়েছে!' : 'কোড কপি করুন'}</span>
                </button>
              </div>
              <div className="relative">
                <pre className="text-[9px] bg-slate-900 text-slate-100 rounded-2xl p-3.5 max-h-36 overflow-y-auto font-mono whitespace-pre leading-relaxed scrollbar-thin">
                  {googleAppsScriptCode}
                </pre>
              </div>
            </div>

            {/* Script Web App URL input */}
            <div className="space-y-2 pt-1">
              <label className="text-[11px] font-extrabold text-slate-500 block font-sans">গুগল ওয়েব অ্যাপ URL (Google Web App URL)</label>
              <input
                type="url"
                value={googleScriptUrl}
                onChange={(e) => handleSaveScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-xs focus:ring-purple-500 focus:outline-none focus:ring-1 font-sans placeholder-gray-300"
              />
            </div>

            {/* Webhook export triggers */}
            <div className="space-y-3 pt-1">
              <span className="text-[10px] font-extrabold text-slate-500 block tracking-wider uppercase">অন-ডিমান্ড ওয়েব-হুক সিঙ্ক</span>
              
              {!googleScriptUrl ? (
                <p className="text-[11px] text-amber-600 bg-amber-50 border border-amber-100 p-3 rounded-xl leading-relaxed">
                  * সিঙ্ক কন্ট্রোল সক্রিয় করতে উপরে আপনার গুগল ওয়েব অ্যাপ (Web App) URL টি পেস্ট করুন।
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Sync students */}
                  <button
                    type="button"
                    onClick={() => syncWithGoogleScript('students')}
                    disabled={scriptSyncStatus === 'loading'}
                    className="cursor-pointer bg-slate-50 hover:bg-purple-50/30 hover:border-purple-200/50 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg"><UserCheck size={14} /></span>
                      <span className="text-[9px] font-sans text-gray-400">Students: {students.length}</span>
                    </div>
                    <div>
                      <h5 className="text-[11px] font-black text-slate-700 leading-tight">শিক্ষার্থী তালিকা সিঙ্ক</h5>
                      <p className="text-[9px] text-gray-400 mt-0.5 font-sans">Students Sheet</p>
                    </div>
                  </button>

                  {/* Sync teachers */}
                  <button
                    type="button"
                    onClick={() => syncWithGoogleScript('teachers')}
                    disabled={scriptSyncStatus === 'loading'}
                    className="cursor-pointer bg-slate-50 hover:bg-purple-50/30 hover:border-purple-200/50 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg"><UserX size={14} /></span>
                      <span className="text-[9px] font-sans text-gray-400">Teachers: {teachers.length}</span>
                    </div>
                    <div>
                      <h5 className="text-[11px] font-black text-slate-700 leading-tight">শিক্ষক তালিকা সিঙ্ক</h5>
                      <p className="text-[9px] text-gray-400 mt-0.5 font-sans">Teachers Sheet</p>
                    </div>
                  </button>

                  {/* Sync attendance */}
                  <button
                    type="button"
                    onClick={() => syncWithGoogleScript('attendance')}
                    disabled={scriptSyncStatus === 'loading'}
                    className="cursor-pointer bg-slate-50 hover:bg-purple-50/30 hover:border-purple-200/50 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg"><RefreshCw size={14} /></span>
                      <span className="text-[9px] font-sans text-gray-400">Records: {attendanceRecords.length}</span>
                    </div>
                    <div>
                      <h5 className="text-[11px] font-black text-slate-700 leading-tight">হাজিরা রেকর্ড সিঙ্ক</h5>
                      <p className="text-[9px] text-gray-400 mt-0.5 font-sans">Attendance Sheet</p>
                    </div>
                  </button>

                  {/* Sync finances */}
                  <button
                    type="button"
                    onClick={() => syncWithGoogleScript('finances')}
                    disabled={scriptSyncStatus === 'loading'}
                    className="cursor-pointer bg-slate-50 hover:bg-purple-50/30 hover:border-purple-200/50 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="p-1.5 bg-purple-50 text-purple-600 rounded-lg"><CreditCard size={14} /></span>
                      <span className="text-[9px] font-sans text-gray-400">Fees & Salaries</span>
                    </div>
                    <div>
                      <h5 className="text-[11px] font-black text-slate-700 leading-tight">আর্থিক হিসাব সিঙ্ক</h5>
                      <p className="text-[9px] text-gray-400 mt-0.5 font-sans">Finances Sheet</p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Sync status logging */}
            {scriptSyncStatus !== 'idle' && (
              <div 
                className={`p-3 rounded-2xl border flex items-start gap-2.5 text-xs leading-relaxed font-sans ${
                  scriptSyncStatus === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-900' :
                  scriptSyncStatus === 'loading' ? 'bg-purple-50 border-purple-100 text-purple-900' :
                  'bg-rose-50 border-rose-100 text-rose-900'
                }`}
                id="webhook-sync-status-indicator"
              >
                {scriptSyncStatus === 'success' ? (
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                ) : scriptSyncStatus === 'loading' ? (
                  <RefreshCw size={16} className="text-purple-600 animate-spin shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                )}
                <p className="text-[11px]">{scriptSyncMsg}</p>
              </div>
            )}
          </div>
        ) : (
          /* Google Sheets Direct Integration (OAuth) Section */
          gNeedsAuth ? (
            /* Google Authentication request card */
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs text-center space-y-5" id="google-sheets-auth-card">
              <div className="mx-auto w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                <FileSpreadsheet size={28} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-gray-800">গুগল স্প্রেডশীট (Google Sheet) সরাসরি ইন্টিগ্রেশন</h3>
                <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                  আপনার স্কুলের সমস্ত শিক্ষার্থী, শিক্ষক, আর্থিক লেনদেন এবং হাজিরা ডায়েরি সরাসরি আপনার গুগল ড্রাইভে সিঙ্ক করুন এবং গুগল শিট থেকে সরাসরি শিক্ষার্থী ইমপোর্ট করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={gIsLoggingIn}
                className="cursor-pointer mx-auto flex items-center justify-center gap-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold text-xs py-3 px-6 rounded-xl shadow-xs transition"
                id="google-login-btn"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.61c-.29 1.53-1.15 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.65-5.17 3.65-8.58z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.11 0-5.74-2.11-6.68-4.96H1.21v3.15C3.18 21.88 7.31 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.32 14.24A7.16 7.16 0 0 1 4.9 12c0-.79.13-1.57.42-2.24V6.61H1.21A11.94 11.94 0 0 0 0 12c0 1.92.45 3.74 1.21 5.39l4.11-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.18 2.12 1.21 5.39l4.11 3.15c.94-2.85 3.57-4.96 6.68-4.96z"/>
                </svg>
                <span>{gIsLoggingIn ? 'লগইন হচ্ছে...' : 'গুগল অ্যাকাউন্ট দিয়ে সাইন-ইন করুন'}</span>
              </button>
            </div>
          ) : (
            /* Logged-in controller panel */
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs space-y-5" id="google-sheets-dashboard-card">
              
              {/* User profile header */}
              <div className="flex items-center justify-between pb-3 border-b border-gray-50" id="google-user-profile">
                <div className="flex items-center gap-3">
                  {gUser?.photoURL ? (
                    <img 
                      src={gUser.photoURL} 
                      alt="Profile" 
                      className="w-10 h-10 rounded-full border border-gray-100" 
                      referrerPolicy="no-referrer" 
                    />
                  ) : (
                    <span className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center font-bold text-xs uppercase font-sans">
                      {gUser?.displayName?.slice(0, 2) || 'GU'}
                    </span>
                  )}
                  <div>
                    <h4 className="text-xs font-extrabold text-gray-800 leading-none">{gUser?.displayName || 'গুগল ইউজার'}</h4>
                    <p className="text-[10px] text-gray-400 font-sans mt-1">{gUser?.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  className="cursor-pointer text-[10px] font-bold text-rose-500 hover:text-rose-600 bg-rose-50 hover:bg-rose-100/70 py-1.5 px-3 rounded-lg flex items-center gap-1 transition"
                >
                  <LogOut size={12} />
                  <span>সাইন আউট</span>
                </button>
              </div>

              {/* Spreadsheet config */}
              <div className="space-y-3" id="google-sheets-spreadsheet-config">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold text-slate-500 block">সংযুক্ত গুগল স্প্রেডশীট আইডি (Spreadsheet ID)</label>
                  {spreadsheetUrl && (
                    <a
                      href={spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-0.5"
                    >
                      <Link2 size={10} />
                      <span>স্প্রেডশীট ফাইল খুলুন</span>
                    </a>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={spreadsheetId}
                    onChange={(e) => handleSaveSpreadsheetId(e.target.value)}
                    placeholder="গুগল স্প্রেডশীট আইডি দিন বা নতুন তৈরি করুন..."
                    className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
                  />
                  <button
                    type="button"
                    onClick={handleCreateSpreadsheet}
                    disabled={sheetSyncStatus === 'loading'}
                    className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition shrink-0"
                    title="নতুন স্প্রেডশীট তৈরি করুন"
                  >
                    <PlusCircle size={14} className="text-slate-600" />
                    <span className="hidden sm:inline">নতুন তৈরি</span>
                  </button>
                </div>
              </div>

              {/* Sync control panels */}
              <div className="space-y-3 pt-1" id="google-sheets-export-controls">
                <span className="text-[10px] font-extrabold text-slate-500 block tracking-wider uppercase">রপ্তানি ও রিয়েল-টাইম সিঙ্ক সেন্টার</span>
                
                {!spreadsheetId ? (
                  <p className="text-[11px] text-amber-600 bg-amber-50 border border-amber-100 p-3 rounded-xl leading-relaxed">
                    * রিয়েল-টাইম ব্যাকআপ বা সিঙ্ক চালু করতে গুগল স্প্রেডশীট আইডি যোগ করুন অথবা <strong>"নতুন তৈরি"</strong> বাটনে ক্লিক করুন।
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Sync students */}
                    <button
                      type="button"
                      onClick={exportStudentsToSheet}
                      disabled={sheetSyncStatus === 'loading'}
                      className="cursor-pointer bg-slate-50 hover:bg-slate-100/80 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg"><UserCheck size={14} /></span>
                        <span className="text-[9px] font-sans text-gray-400">Total: {students.length}</span>
                      </div>
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 leading-tight">শিক্ষার্থী তালিকা সিঙ্ক</h5>
                        <p className="text-[9px] text-gray-400 mt-0.5">Students Sheet</p>
                      </div>
                    </button>

                    {/* Sync teachers */}
                    <button
                      type="button"
                      onClick={exportTeachersToSheet}
                      disabled={sheetSyncStatus === 'loading'}
                      className="cursor-pointer bg-slate-50 hover:bg-slate-100/80 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg"><UserX size={14} /></span>
                        <span className="text-[9px] font-sans text-gray-400">Total: {teachers.length}</span>
                      </div>
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 leading-tight">শিক্ষক তালিকা সিঙ্ক</h5>
                        <p className="text-[9px] text-gray-400 mt-0.5">Teachers Sheet</p>
                      </div>
                    </button>

                    {/* Sync attendance */}
                    <button
                      type="button"
                      onClick={exportAttendanceToSheet}
                      disabled={sheetSyncStatus === 'loading'}
                      className="cursor-pointer bg-slate-50 hover:bg-slate-100/80 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg"><RefreshCw size={14} /></span>
                        <span className="text-[9px] font-sans text-gray-400">Total: {attendanceRecords.length}</span>
                      </div>
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 leading-tight">হাজিরা রেকর্ড সিঙ্ক</h5>
                        <p className="text-[9px] text-gray-400 mt-0.5">Attendance Sheet</p>
                      </div>
                    </button>

                    {/* Sync finances */}
                    <button
                      type="button"
                      onClick={exportFinancesToSheet}
                      disabled={sheetSyncStatus === 'loading'}
                      className="cursor-pointer bg-slate-50 hover:bg-slate-100/80 border border-gray-100 rounded-xl p-3 text-left space-y-1.5 transition flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="p-1.5 bg-purple-50 text-purple-600 rounded-lg"><CreditCard size={14} /></span>
                        <span className="text-[9px] font-sans text-gray-400">All Financials</span>
                      </div>
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-700 leading-tight">আর্থিক হিসাব সিঙ্ক</h5>
                        <p className="text-[9px] text-gray-400 mt-0.5">Fees & Salaries</p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Sync status logging */}
              {sheetSyncStatus !== 'idle' && (
                <div 
                  className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs leading-relaxed font-sans ${
                    sheetSyncStatus === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-900' :
                    sheetSyncStatus === 'loading' ? 'bg-blue-50 border-blue-100 text-blue-900' :
                    'bg-rose-50 border-rose-100 text-rose-900'
                  }`}
                  id="google-sync-status-indicator"
                >
                  {sheetSyncStatus === 'success' ? (
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                  ) : sheetSyncStatus === 'loading' ? (
                    <RefreshCw size={16} className="text-blue-600 animate-spin shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <p className="text-[11px]">{sheetSyncMsg}</p>
                </div>
              )}

              {/* Direct Import module */}
              {spreadsheetId && (
                <div className="border-t border-gray-100 pt-4 space-y-3.5" id="google-sheets-import-module">
                  <span className="text-[10px] font-extrabold text-slate-500 block tracking-wider uppercase flex items-center gap-1.5">
                    <ArrowRightLeft size={12} className="text-emerald-600" />
                    <span>গুগল স্প্রেডশীট থেকে ইম্পোর্ট (Import Students)</span>
                  </span>

                  <p className="text-[11px] text-gray-400 leading-normal font-sans">
                    নির্ধারিত ট্যাবের ১ম সারিটিকে কলাম হেডার (ID, নাম (বাংলা), শ্রেণি, রোল, মোবাইল) ধরে নিচে দেওয়া ট্যাব থেকে শিক্ষার্থী ডাটা লোড করুন:
                  </p>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={importTabName}
                      onChange={(e) => setImportTabName(e.target.value)}
                      placeholder="ট্যাবের নাম লিখুন... (যেমন: Students)"
                      className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-emerald-500 focus:outline-none focus:ring-1 font-sans"
                    />
                    <button
                      type="button"
                      onClick={handleImportStudents}
                      disabled={importStatus === 'loading'}
                      className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition shrink-0"
                    >
                      <FileDown size={14} />
                      <span>ইম্পোর্ট করুন</span>
                    </button>
                  </div>

                  {importStatus !== 'idle' && (
                    <div 
                      className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs leading-relaxed font-sans ${
                        importStatus === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-900' :
                        importStatus === 'loading' ? 'bg-blue-50 border-blue-100 text-blue-900' :
                        'bg-rose-50 border-rose-100 text-rose-900'
                      }`}
                      id="google-import-status-indicator"
                    >
                      {importStatus === 'success' ? (
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      ) : importStatus === 'loading' ? (
                        <RefreshCw size={16} className="text-blue-600 animate-spin shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <p className="text-[11px]">{importMsg}</p>
                    </div>
                  )}
                </div>
              )}

            </div>
          )
        )}

      </div>

    </div>
  );
}
