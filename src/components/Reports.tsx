/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Layers, 
  FileSpreadsheet, 
  Download, 
  Search, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Clock,
  Printer,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { Student, Teacher, AttendanceRecord, AVAILABLE_CLASSES } from '../types';

interface ReportsProps {
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
}

export default function Reports({ students, teachers, attendanceRecords }: ReportsProps) {
  
  const [reportTab, setReportTab] = useState<'daily' | 'monthly' | 'teacher'>('daily');

  // Daily report filter states
  const [dailyDate, setDailyDate] = useState<string>('2026-06-22');
  const [dailyClass, setDailyClass] = useState<string>('Class 6');

  // Monthly report filter states
  const [monthlyMonth, setMonthlyMonth] = useState<string>('06'); // June
  const [monthlyYear, setMonthlyYear] = useState<string>('2026');
  const [monthlyClass, setMonthlyClass] = useState<string>('Class 6');

  // Calculate day-wise results
  const dailyData = useMemo(() => {
    // Get students in selected class
    const classStudents = students.filter(s => s.studentClass === dailyClass);
    
    // Get attendance of this date
    const dateRecords = attendanceRecords.filter(r => r.date === dailyDate && r.userType === 'student');

    return classStudents.map(s => {
      const record = dateRecords.find(r => r.userId === s.studentId);
      return {
        ...s,
        status: record ? record.status : 'Absent',
        time: record ? record.timestamp : '--:--:--',
        method: record ? record.method : '--'
      };
    }).sort((a,b) => Number(a.roll) - Number(b.roll));
  }, [students, attendanceRecords, dailyDate, dailyClass]);

  // Daily statistics
  const dailyStats = useMemo(() => {
    const total = dailyData.length;
    const present = dailyData.filter(d => d.status === 'Present').length;
    const late = dailyData.filter(d => d.status === 'Late').length;
    const absent = dailyData.filter(d => d.status === 'Absent').length;
    return { total, present, late, absent };
  }, [dailyData]);

  // Helper: Get days in month
  const getDaysInMonth = (monthStr: string, yearStr: string) => {
    const month = parseInt(monthStr, 10);
    const year = parseInt(yearStr, 10);
    return new Date(year, month, 0).getDate();
  };

  const daysInFilteredMonth = useMemo(() => {
    return getDaysInMonth(monthlyMonth, monthlyYear);
  }, [monthlyMonth, monthlyYear]);

  // Generate NCTB Monthly register grid
  const monthlyGridData = useMemo(() => {
    const classStudents = students.filter(s => s.studentClass === monthlyClass);
    const days = daysInFilteredMonth;

    return classStudents.map(s => {
      const rowRecords: { [day: number]: 'P' | 'A' | 'L' | 'W' } = {}; // 'W' is weekend
      let presentCount = 0;
      let lateCount = 0;
      let absentCount = 0;

      for (let day = 1; day <= days; day++) {
        const dayStr = day.toString().padStart(2, '0');
        const loopDate = `${monthlyYear}-${monthlyMonth}-${dayStr}`;
        
        // Find if this date is a Friday or Saturday (assuming Friday is main weekend in Bangladesh)
        const dateObj = new Date(Number(monthlyYear), Number(monthlyMonth) - 1, day);
        const dayOfWeek = dateObj.getDay(); // 0 is Sunday, 5 is Friday, 6 is Saturday
        
        if (dayOfWeek === 5) {
          rowRecords[day] = 'W'; // mark as Weekend (Friday)
          continue;
        }

        const record = attendanceRecords.find(
          r => r.date === loopDate && r.userId === s.studentId && r.userType === 'student'
        );

        if (record) {
          if (record.status === 'Present') {
            rowRecords[day] = 'P';
            presentCount++;
          } else if (record.status === 'Late') {
            rowRecords[day] = 'L';
            lateCount++;
          } else {
            rowRecords[day] = 'A';
            absentCount++;
          }
        } else {
          // If no record is found but the date is prior/on today, it was Absent
          const today = new Date('2026-06-22'); // hardcoded current context
          if (dateObj <= today) {
            rowRecords[day] = 'A';
            absentCount++;
          } else {
            rowRecords[day] = 'A'; // default display placeholder as 'A' or pending
          }
        }
      }

      const totalDaysAttended = presentCount + lateCount;
      const totalWorkingDays = days - (days / 7); // total excluding approximately weekends
      const rate = totalWorkingDays > 0 ? Math.round((totalDaysAttended / totalWorkingDays) * 100) : 0;

      return {
        ...s,
        daysRecord: rowRecords,
        presentCount,
        lateCount,
        absentCount,
        rate
      };
    }).sort((a,b) => Number(a.roll) - Number(b.roll));
  }, [students, attendanceRecords, monthlyClass, monthlyMonth, monthlyYear, daysInFilteredMonth]);

  // Teachers' month-wise records
  const teachersReportData = useMemo(() => {
    return teachers.map(t => {
      // Find all checkins for this teacher in the chosen month
      const monthRecords = attendanceRecords.filter(r => {
        return r.userId === t.teacherId && 
          r.userType === 'teacher' &&
          r.date.startsWith(`${monthlyYear}-${monthlyMonth}`);
      });

      const presents = monthRecords.filter(r => r.status === 'Present').length;
      const lates = monthRecords.filter(r => r.status === 'Late').length;
      const totalPresent = presents + lates;
      
      return {
        ...t,
        presents,
        lates,
        totalPresent,
      };
    });
  }, [teachers, attendanceRecords, monthlyMonth, monthlyYear]);

  // EXPORT DAILY REPORT TO CSV WITH UTF-8 BOM
  const exportDailyCSV = () => {
    try {
      const bom = '\uFEFF';
      let csvContent = `তারিখ:,${dailyDate}\nশ্রেণি:,${dailyClass}\n\n`;
      csvContent += `রোল,আইডি,নাম (বাংলা),নাম (English),কার্যক্রম সময়,অবস্থা,পদ্ধতি\n`;

      dailyData.forEach(d => {
        const translatedStatus = d.status === 'Present' ? 'উপস্থিত' : d.status === 'Late' ? 'বিলম্ব' : 'অনুপস্থিত';
        const translatedMethod = d.method === 'QR' ? 'কিউআর কোড' : d.method === 'Manual' ? 'ম্যানুয়াল' : 'অনুপস্থিত';
        csvContent += `"${d.roll}","${d.studentId}","${d.nameBn}","${d.nameEn}","${d.time}","${translatedStatus}","${translatedMethod}"\n`;
      });

      const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Daily_Attendance_${dailyClass}_${dailyDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export Daily failed", err);
    }
  };

  // EXPORT NCTB MONTHLY REGISTER GRID TO CSV WITH UTF-8 BOM
  const exportMonthlyCSV = () => {
    try {
      const bom = '\uFEFF';
      const days = daysInFilteredMonth;
      
      let csvContent = `প্যানাসিয়া এডুকেয়ার হোম স্কুল - মাসিক হাজিরা রেজিস্টার খাতা\n`;
      csvContent += `শ্রেণি:,${monthlyClass},মাস:,${monthlyYear}-${monthlyMonth}\n\n`;
      
      // Header row
      let headerRow = `রোল,আইডি নম্বর,শিক্ষার্থীর নাম (বাংলা)`;
      for (let day = 1; day <= days; day++) {
        headerRow += `,${day}`;
      }
      headerRow += `,মোট উপস্থিত,মোট বিলম্ব,মোট অনুপস্থিত,শতকরা হার\n`;
      csvContent += headerRow;

      // Rows
      monthlyGridData.forEach(s => {
        let studentRow = `"${s.roll}","${s.studentId}","${s.nameBn}"`;
        for (let day = 1; day <= days; day++) {
          const char = s.daysRecord[day];
          const displayChar = char === 'W' ? 'বন্ধ' : char === 'P' ? 'P' : char === 'L' ? 'L' : 'A';
          studentRow += `,${displayChar}`;
        }
        studentRow += `,${s.presentCount},${s.lateCount},${s.absentCount},"${s.rate}%"\n`;
        csvContent += studentRow;
      });

      const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `NCTB_Register_${monthlyClass}_${monthlyYear}_${monthlyMonth}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export Monthly failed", err);
    }
  };

  return (
    <div className="space-y-6" id="attendance-reports-tab-view">
      
      {/* Top Controller Layout Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-100 gap-4" id="reports-topbar">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-800">হাজিরা রিপোর্র্টিং বুক (Attendance Registers)</h2>
          <p className="text-xs text-gray-400 mt-1">জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) ফরম্যাটে স্কুল হাজিরা ও মাসিক রেজিস্টার প্রিন্ট সার্ভিস</p>
        </div>

        {/* View Switchers */}
        <div className="bg-gray-100/90 p-1 rounded-2xl flex w-fit" id="reports-segment-controller">
          <button
            onClick={() => setReportTab('daily')}
            className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              reportTab === 'daily' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Calendar size={13} />
            <span>দৈনিক হাজিরা শিট</span>
          </button>
          
          <button
            onClick={() => setReportTab('monthly')}
            className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              reportTab === 'monthly' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <FileSpreadsheet size={13} />
            <span>মাসিক NCTB রেজিস্টার</span>
          </button>

          <button
            onClick={() => setReportTab('teacher')}
            className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              reportTab === 'teacher' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Clock size={13} />
            <span>শিক্ষক হাজিরা রিপোর্ট</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: DAILY ATTENDANCE REGISTER */}
      {reportTab === 'daily' && (
        <div className="space-y-6 animate-fade-in" id="daily-attendance-sub-view">
          
          {/* Filters controls */}
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-4 items-end" id="daily-filters-row">
            
            <div className="md:col-span-4" id="daily-class-filter-select">
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans">শ্রেণি সিলেক্ট করুন</label>
              <select
                value={dailyClass}
                onChange={(e) => setDailyClass(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100/80 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-1 text-gray-700 font-sans"
              >
                {AVAILABLE_CLASSES.map(clsObj => (
                  <option key={clsObj.value} value={clsObj.value}>{clsObj.labelBn}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4" id="daily-date-filter">
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans">হাজিরা তারিখ</label>
              <input
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100/80 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-1 text-gray-700 font-sans font-medium"
              />
            </div>

            <div className="md:col-span-4 flex items-center gap-2" id="daily-export-buttons">
              <button
                onClick={exportDailyCSV}
                className="cursor-pointer flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs py-3 px-4 rounded-xl border border-emerald-100 flex items-center justify-center gap-1.5 transition"
              >
                <Download size={14} />
                <span>Excel ডাউনলোড (.csv)</span>
              </button>
              <button
                onClick={() => window.print()}
                className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 px-3.5 rounded-xl transition"
                title="প্রিন্ট করুন"
              >
                <Printer size={15} />
              </button>
            </div>

          </div>

          {/* Quick Counter highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="daily-pills-row">
            <div className="bg-emerald-50/20 border border-emerald-500/10 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 block uppercase font-bold">মোট ছাত্র-ছাত্রী</span>
                <span className="text-xl font-black text-gray-800">{dailyStats.total} জন</span>
              </div>
              <Layers size={18} className="text-teal-600" />
            </div>
            
            <div className="bg-emerald-50/50 border border-emerald-500/20 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-700 block uppercase font-bold">নিয়মিত উপস্থিত</span>
                <span className="text-xl font-black text-emerald-600">{dailyStats.present} জন</span>
              </div>
              <CheckCircle size={18} className="text-emerald-500" />
            </div>

            <div className="bg-amber-50/50 border border-amber-500/20 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-700 block uppercase font-bold">বিলম্বিত এন্ট্রি (Late)</span>
                <span className="text-xl font-black text-amber-600">{dailyStats.late} জন</span>
              </div>
              <Clock size={18} className="text-amber-500" />
            </div>

            <div className="bg-rose-50/50 border border-rose-500/20 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-rose-700 block uppercase font-bold">অনুপস্থিত (Absent)</span>
                <span className="text-xl font-black text-rose-600">{dailyStats.absent} জন</span>
              </div>
              <XCircle size={18} className="text-rose-500" />
            </div>
          </div>

          {/* Table list */}
          <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-2xs" id="daily-table-register">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 text-xs font-bold uppercase tracking-wider font-sans">
                    <th className="py-4 px-5 w-20 text-center">রোল</th>
                    <th className="py-4 px-5">আইডি নম্বর</th>
                    <th className="py-4 px-5">শিক্ষার্থীর নাম</th>
                    <th className="py-4 px-5">অভিভাবক ফোন নম্বর</th>
                    <th className="py-4 px-5">প্রবেশের সময় (Time)</th>
                    <th className="py-4 px-5">রেজিস্ট্রেশন পদ্ধতি</th>
                    <th className="py-4 px-5">আজকের অবস্থা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {dailyData.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-400">
                        এই শ্রেণির অধীনে নিবন্ধিত কোনো শিক্ষার্থী পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : (
                    dailyData.map(d => (
                      <tr key={d.id} className="hover:bg-gray-50/40 transition">
                        <td className="py-3 px-5 text-center font-bold text-gray-700">{d.roll}</td>
                        <td className="py-3 px-5 font-mono text-xs text-gray-400">{d.studentId}</td>
                        <td className="py-3 px-5">
                          <div>
                            <span className="font-extrabold text-gray-800 block text-xs md:text-sm">{d.nameBn}</span>
                            <span className="text-[10px] text-gray-400 font-sans block leading-3 mt-0.5">{d.nameEn}</span>
                          </div>
                        </td>
                        <td className="py-3 px-5 font-mono text-xs text-gray-500">{d.guardianPhone}</td>
                        <td className="py-3 px-5 font-mono text-xs text-gray-500">{d.time}</td>
                        <td className="py-3 px-5">
                          {d.method === 'QR' && (
                            <span className="text-emerald-700 text-[10px] font-semibold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 inline-block">
                              QR স্ক্যানার
                            </span>
                          )}
                          {d.method === 'Manual' && (
                            <span className="text-blue-700 text-[10px] font-semibold bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100 inline-block">
                              ম্যানুয়াল খাতা
                            </span>
                          )}
                          {d.method === '--' && (
                            <span className="text-gray-450 font-mono text-[10px]">--</span>
                          )}
                        </td>
                        <td className="py-3 px-5">
                          {d.status === 'Present' && (
                            <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                              উপস্থিত
                            </span>
                          )}
                          {d.status === 'Late' && (
                            <span className="bg-amber-140/80 text-amber-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                              বিলম্ব (Late)
                            </span>
                          )}
                          {d.status === 'Absent' && (
                            <span className="bg-rose-100 text-rose-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                              অনুপস্থিত
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          
        </div>
      )}

      {/* VIEW 2: MONTHLY REGISTER (NCTB GRID 1-30) */}
      {reportTab === 'monthly' && (
        <div className="space-y-6 animate-fade-in" id="monthly-register-sub-view">
          
          {/* Controllers with month inputs */}
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-4 items-end animate-slide-up" id="monthly-filters">
            
            <div className="md:col-span-3">
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans">শ্রেণি</label>
              <select
                value={monthlyClass}
                onChange={(e) => setMonthlyClass(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100/80 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-1 text-gray-700 font-sans"
              >
                {AVAILABLE_CLASSES.map(clsObj => (
                  <option key={clsObj.value} value={clsObj.value}>{clsObj.labelBn}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans">মাস</label>
              <select
                value={monthlyMonth}
                onChange={(e) => setMonthlyMonth(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100/80 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-1 text-gray-700 font-sans"
              >
                <option value="01">জানুয়ারি (January)</option>
                <option value="02">ফেব্রুয়ারি (February)</option>
                <option value="03">মার্চ (March)</option>
                <option value="04">এপ্রিল (April)</option>
                <option value="05">মে (May)</option>
                <option value="06">জুন (June)</option>
                <option value="07">জুলাই (July)</option>
                <option value="08">আগস্ট (August)</option>
                <option value="09">সেপ্টেম্বর (September)</option>
                <option value="10">অক্টোবর (October)</option>
                <option value="11">নভেম্বর (November)</option>
                <option value="12">ডিসেম্বর (December)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-bold text-gray-500 block mb-1.5 font-sans">বছর (Year)</label>
              <input
                type="number"
                value={monthlyYear}
                onChange={(e) => setMonthlyYear(e.target.value)}
                className="w-full bg-gray-50 border border-gray-100/80 rounded-xl px-3 py-2.5 text-sm ring-emerald-500 focus:outline-none focus:ring-1 text-gray-700 font-sans font-semibold"
              />
            </div>

            <div className="md:col-span-4 flex items-center gap-2">
              <button
                onClick={exportMonthlyCSV}
                className="cursor-pointer flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition"
              >
                <Download size={14} />
                <span>NCTB খাতা ডাউনলোড (Excel)</span>
              </button>
            </div>

          </div>

          {/* Grid manual references block */}
          <div className="bg-emerald-50/30 border border-emerald-500/10 p-4 rounded-2xl flex flex-wrap gap-4 items-center justify-between text-xs" id="register-guide-pills">
            <span className="font-extrabold text-slate-800 block">রেজিস্টার খাতার সংকেত গাইড:</span>
            <div className="flex gap-4 flex-wrap">
              <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-md bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold">P</span> উপস্থিত</span>
              <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-md bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold">L</span> বিলম্ব</span>
              <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-md bg-red-400 text-white flex items-center justify-center text-[10px] font-bold">A</span> অনুপস্থিত</span>
              <span className="flex items-center gap-1"><span className="w-5 h-5 rounded-md bg-slate-200 text-gray-600 flex items-center justify-center text-[9px] font-bold">W</span> সাপ্তাহিক বন্ধ</span>
            </div>
            <span className="text-[10px] text-slate-500 italic">* এক্সেল ফাইলে SutonnyMJ বা Kalpurush ফন্ট সামঞ্জস্যপূর্ণ থাকবে</span>
          </div>

          {/* NCTB Paper Register Grid Table viewport */}
          <div className="bg-white border border-gray-100 rounded-3xl shadow-xs overflow-hidden" id="nctb-paper-grid-viewport">
            <div className="overflow-x-auto max-w-full">
              <table className="w-full text-left border-collapse table-fixed select-none">
                <thead>
                  {/* Floating first row */}
                  <tr className="bg-gray-100 text-slate-700 text-[11px] font-bold uppercase tracking-wider font-sans border-b border-gray-200">
                    <th className="py-3 px-3 w-14 text-center sticky left-0 bg-gray-100 z-10 border-r border-gray-200">রোল</th>
                    <th className="py-3 px-3 w-40 sticky left-14 bg-gray-100 z-10 border-r border-gray-200">শিক্ষার্থীর নাম</th>
                    
                    {/* Days column headers */}
                    {Array.from({ length: daysInFilteredMonth }).map((_, i) => (
                      <th key={i} className="py-3 w-8 text-center border-r border-gray-200 text-[10px] font-semibold font-mono">
                        {(i + 1).toString().padStart(2, '0')}
                      </th>
                    ))}

                    <th className="py-3 px-2 w-16 text-center border-r border-gray-200 bg-emerald-50 text-emerald-800 text-[10px]">মোট উপস্থিত</th>
                    <th className="py-3 px-2 w-16 text-center border-r border-gray-200 bg-red-50 text-red-800 text-[10px]">মোট অনুপস্থিত</th>
                    <th className="py-3 px-2 w-14 text-center bg-teal-50 text-teal-800 text-[10px]">শতকরা হার</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {monthlyGridData.length === 0 ? (
                    <tr>
                      <td colSpan={daysInFilteredMonth + 5} className="py-12 text-center text-gray-400">
                        কোনো শিক্ষার্থীর ডেটা পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : (
                    monthlyGridData.map(s => (
                      <tr key={s.id} className="hover:bg-gray-50/40 transition">
                        {/* Roll */}
                        <td className="py-2.5 px-3 text-center font-bold text-gray-800 text-sm sticky left-0 bg-white z-10 border-r border-gray-100 shadow-2xs">
                          {s.roll}
                        </td>
                        
                        {/* Name */}
                        <td className="py-2.5 px-3 sticky left-14 bg-white z-10 border-r border-gray-100 font-extrabold text-slate-800 shadow-2xs truncate hover:bg-white">
                          <span className="block truncate text-xs">{s.nameBn}</span>
                          <span className="block text-[9px] text-gray-400 font-sans font-medium leading-tight truncate">{s.nameEn}</span>
                        </td>

                        {/* Attendance days grid cells */}
                        {Array.from({ length: daysInFilteredMonth }).map((_, i) => {
                          const dayNum = i + 1;
                          const char = s.daysRecord[dayNum];
                          
                          return (
                            <td 
                              key={i} 
                              className={`py-2 text-center border-r border-gray-100 text-[10px] font-extrabold ${
                                char === 'W' ? 'bg-slate-100 text-slate-400' :
                                char === 'P' ? 'bg-emerald-50 text-emerald-600' :
                                char === 'L' ? 'bg-amber-50 text-amber-600 font-bold' :
                                'bg-rose-50 text-rose-500'
                              }`}
                            >
                              {char === 'W' ? 'W' : char || 'A'}
                            </td>
                          );
                        })}

                        {/* Cumulatives */}
                        <td className="py-2 px-1 text-center font-bold text-emerald-700 bg-emerald-50/30 border-r border-gray-100">
                          {s.presentCount + s.lateCount} দিন
                        </td>
                        <td className="py-2 px-1 text-center font-bold text-rose-700 bg-rose-50/20 border-r border-gray-100">
                          {s.absentCount} দিন
                        </td>
                        <td className="py-2 px-1 text-center font-extrabold text-teal-700 bg-teal-50/20 font-mono">
                          {s.rate}%
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* VIEW 3: TEACHER MONTHLY LEDGER */}
      {reportTab === 'teacher' && (
        <div className="space-y-6 animate-fade-in" id="teachers-monthly-reports">
          
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4 animate-slide-up">
            <div>
              <h3 className="text-lg font-bold text-gray-800">শিক্ষক উপস্থিতি সংক্ষিপ্তাবলি</h3>
              <p className="text-xs text-slate-400">নির্বাচিত মাস অনুযায়ী শিক্ষকদের মোট উপস্থিতি এবং দেরিতে আসার (Late-in) সারাংশ দেখুন</p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={monthlyMonth}
                onChange={(e) => setMonthlyMonth(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
              >
                <option value="01">January</option>
                <option value="02">February</option>
                <option value="03">March</option>
                <option value="04">April</option>
                <option value="05">May</option>
                <option value="06">June</option>
                <option value="07">July</option>
                <option value="08">August</option>
                <option value="09">September</option>
                <option value="10">October</option>
                <option value="11">November</option>
                <option value="12">December</option>
              </select>
              
              <input
                type="number"
                value={monthlyYear}
                onChange={(e) => setMonthlyYear(e.target.value)}
                className="w-20 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans text-center font-bold"
              />
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 text-xs font-bold uppercase tracking-wider font-sans">
                  <th className="py-4 px-5">শিক্ষক আইডি</th>
                  <th className="py-4 px-5">নাম ও পদবী</th>
                  <th className="py-4 px-5">মোবাইল নম্বর</th>
                  <th className="py-4 px-5 text-center">নির্ধারিত শিফট এন্ট্রি</th>
                  <th className="py-4 px-5 text-center">মোট কর্মরত সেশন</th>
                  <th className="py-4 px-5 text-center">দেরিতে আগমন (Late-in)</th>
                  <th className="py-4 px-5 text-center">হাজিরার হার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm">
                {teachersReportData.map(t => {
                  const attendanceRate = Math.min(100, Math.round((t.totalPresent / 22) * 100)); // default standard monthly duty days
                  return (
                    <tr key={t.id} className="hover:bg-gray-50/40 transition">
                      <td className="py-3 px-5 font-mono text-xs text-gray-500 font-bold">{t.teacherId}</td>
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-xs font-sans">
                            {t.nameEn.substring(0, 1)}
                          </div>
                          <div>
                            <span className="font-extrabold text-gray-800 block text-xs md:text-sm">{t.nameBn}</span>
                            <span className="text-[10px] text-gray-400 font-sans block leading-3 mt-0.5">{t.designation}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-5 font-mono text-xs text-gray-500">{t.phone}</td>
                      <td className="py-3 px-5 font-mono text-xs text-center text-gray-650 font-bold">
                        {t.shiftInTime} টা
                      </td>
                      <td className="py-3 px-5 text-center font-bold text-emerald-600 bg-emerald-50/10">
                        {t.totalPresent} দিন
                      </td>
                      <td className="py-3 px-5 text-center font-bold">
                        {t.lates > 0 ? (
                          <span className="text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-100">
                            {t.lates} টি দেরি
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">কোনো বিলম্ব নাই</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-center font-extrabold text-teal-700 font-mono">
                        {attendanceRate}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

        </div>
      )}

    </div>
  );
}
