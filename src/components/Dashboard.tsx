/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock, 
  ScanLine, 
  TrendingUp, 
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  PieChart, 
  Cell, 
  Pie 
} from 'recharts';
import { Student, Teacher, AttendanceRecord } from '../types';

interface DashboardProps {
  students: Student[];
  teachers: Teacher[];
  attendanceRecords: AttendanceRecord[];
  onNavigate: (tab: string) => void;
  todayDateStr: string;
}

export default function Dashboard({ 
  students, 
  teachers, 
  attendanceRecords, 
  onNavigate,
  todayDateStr 
}: DashboardProps) {
  
  // Calculate today's stats for students
  const studentStats = useMemo(() => {
    const total = students.length;
    const recordsToday = attendanceRecords.filter(r => r.date === todayDateStr && r.userType === 'student');
    
    const present = recordsToday.filter(r => r.status === 'Present').length;
    const late = recordsToday.filter(r => r.status === 'Late').length;
    const totalPresent = present + late;
    const absent = total - totalPresent;
    
    const rate = total > 0 ? Math.round((totalPresent / total) * 100) : 0;
    
    return {
      total,
      present,
      late,
      totalPresent,
      absent,
      rate
    };
  }, [students, attendanceRecords, todayDateStr]);

  // Calculate teacher status for today
  const teacherStats = useMemo(() => {
    const total = teachers.length;
    const recordsToday = attendanceRecords.filter(r => r.date === todayDateStr && r.userType === 'teacher');
    const presentCount = recordsToday.length; // Any record indicates present/late
    const absentCount = total - presentCount;
    
    const list = teachers.map(t => {
      const record = recordsToday.find(r => r.userId === t.teacherId);
      return {
        ...t,
        isPresent: !!record,
        status: record ? record.status : 'Absent',
        time: record ? record.timestamp : '--:--:--'
      };
    });

    return {
      total,
      presentCount,
      absentCount,
      list
    };
  }, [teachers, attendanceRecords, todayDateStr]);

  // Attendance history analytics chart data (last 4 days)
  const chartData = useMemo(() => {
    const dates = ['2026-06-17', '2026-06-18', '2026-06-19', '2026-06-22'];
    
    return dates.map(d => {
      const dayRecords = attendanceRecords.filter(r => r.date === d && r.userType === 'student');
      const presentCount = dayRecords.filter(r => r.status === 'Present' || r.status === 'Late').length;
      const absentCount = students.length - presentCount;
      
      // Formatting date label in Bengali readable form
      let dateLabel = d;
      if (d === '2026-06-17') dateLabel = '১৭ জুন';
      else if (d === '2026-06-18') dateLabel = '১৮ জুন';
      else if (d === '2026-06-19') dateLabel = '১৯ জুন';
      else if (d === todayDateStr) dateLabel = 'আজ (২২ জুন)';

      return {
        name: dateLabel,
        'উপস্থিত (Present)': presentCount,
        'অনুপস্থিত (Absent)': absentCount > 0 ? absentCount : 0
      };
    });
  }, [attendanceRecords, students.length, todayDateStr]);

  // Today's distribution diagram data
  const pieData = useMemo(() => {
    return [
      { name: 'উপস্থিত', value: studentStats.present, color: '#10B981' }, // emerald 500
      { name: 'দেরি (Late)', value: studentStats.late, color: '#F59E0B' }, // amber 500
      { name: 'অনুপস্থিত', value: studentStats.absent, color: '#EF4444' } // red 500
    ].filter(item => item.value > 0);
  }, [studentStats]);

  const COLORS = ['#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="space-y-6" id="dashboard-tab-view">
      
      {/* Upper Welcome and Cutoff Banner */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6" id="welcome-banner">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">স্বাগতম, অ্যাডমিন প্যানেল</h2>
          <p className="text-emerald-50 text-sm mt-1 font-sans">
            প্যানাসিয়া এডুকেয়ার হোম স্কুল | স্বয়ংক্রিয় কিউআর কোড হাজিরা ও অভিভাবক নোটিফিকেশন সিস্টেম
          </p>
          <div className="flex items-center gap-2 mt-3 bg-emerald-700/40 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-xs w-fit font-mono">
            <Calendar size={14} />
            <span>আজকের তারিখ: {todayDateStr} (২২ জুন, ২০২৬)</span>
          </div>
        </div>
        
        <div>
          <button
            onClick={() => onNavigate('qr-scan')}
            className="cursor-pointer bg-white text-teal-900 hover:bg-emerald-50 px-5 py-3 rounded-2xl font-semibold flex items-center gap-2 shadow-sm transition duration-200 text-sm w-full md:w-auto justify-center"
            id="quick-scan-btn"
          >
            <ScanLine size={18} className="text-teal-700" />
            <span>কুইক স্ক্যান হাজিরা</span>
          </button>
        </div>
      </div>

      {/* Analytics Counter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="live-counters-grid">
        
        {/* Total Students */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex items-center justify-between" id="cnt-total-students">
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider font-sans">মোট শিক্ষার্থী</span>
            <span className="text-3xl font-bold text-gray-800 tracking-tight mt-1 block">
              {students.length} জন
            </span>
            <span className="text-xs text-gray-400 mt-1 block">নিবন্ধিত ছাত্র-ছাত্রী</span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600">
            <Users size={24} />
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex items-center justify-between" id="cnt-present">
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider font-sans">আজকের উপস্থিতি</span>
            <span className="text-3xl font-bold text-emerald-600 tracking-tight mt-1 block">
              {studentStats.totalPresent} জন
            </span>
            <span className="text-xs text-gray-500 mt-1 block flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              {studentStats.present} নিয়মিত • {studentStats.late} দেরি
            </span>
          </div>
          <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600">
            <CheckCircle size={24} />
          </div>
        </div>

        {/* Absent Today */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex items-center justify-between" id="cnt-absent">
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider font-sans">আজকের অনুপস্থিতি</span>
            <span className="text-3xl font-bold text-rose-500 tracking-tight mt-1 block">
              {studentStats.absent} জন
            </span>
            <span className="text-xs text-rose-400 mt-1 block">
              {studentStats.total > 0 ? Math.round((studentStats.absent / studentStats.total) * 100) : 0}% অনুপস্থিতি হার
            </span>
          </div>
          <div className="bg-rose-50 p-3 rounded-2xl text-rose-500">
            <XCircle size={24} />
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex items-center justify-between" id="cnt-rate">
          <div>
            <span className="text-xs font-semibold text-gray-400 block uppercase tracking-wider font-sans">উপস্থিতির শতকরা হার</span>
            <span className="text-3xl font-bold text-teal-600 tracking-tight mt-1 block">
              {studentStats.rate}%
            </span>
            <div className="w-24 bg-gray-100 h-1.5 rounded-full mt-2 overflow-hidden">
              <div 
                className="bg-teal-500 h-full rounded-full" 
                style={{ width: `${studentStats.rate}%` }}
              ></div>
            </div>
          </div>
          <div className="bg-teal-50 p-3 rounded-2xl text-teal-600">
            <TrendingUp size={24} />
          </div>
        </div>

      </div>

      {/* Main Sections: Charts and Teacher Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-charts-and-teachers-section">
        
        {/* Analytics Charts */}
        <div className="lg:col-span-2 bg-white border border-gray-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between" id="attendance-trends-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800">উপস্থিতি বিশ্লেষণ ট্রেন্ড</h3>
              <p className="text-xs text-gray-400">গত কয়েকটি কার্যদিবসের শিক্ষার্থীর তুলনামূলক চিত্র</p>
            </div>
            <div className="bg-gray-50 border border-gray-100 px-3 py-1 rounded-lg text-xs font-mono text-gray-500">
              দৈনিক পরিসংখ্যান
            </div>
          </div>

          <div className="h-64 w-full" id="history-chart-wrapper">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFF', borderRadius: '12px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="উপস্থিত (Present)" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="অনুপস্থিত (Absent)" fill="#FDA4AF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Attendance Distribution (Pie Chart) */}
        <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs flex flex-col justify-between" id="today-breakdown-card">
          <div>
            <h3 className="text-lg font-bold text-gray-800">আজকের উপস্থিতি বিভাজন</h3>
            <p className="text-xs text-gray-400">শিক্ষার্থীদের ৩টি প্রধান অবস্থানের চিত্র</p>
          </div>

          {pieData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <AlertTriangle size={32} className="stroke-1 text-gray-300 mb-2" />
              <p className="text-xs">হাজিরা কার্যক্রম এখনও শুরু হয়নি</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center" id="pie-chart-wrapper">
              <div className="h-40 w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="55%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value} জন`} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text percentage */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pr-4">
                  <span className="text-xl font-extrabold text-gray-800">{studentStats.rate}%</span>
                  <span className="text-[10px] text-gray-400 font-medium">উপস্থিতি</span>
                </div>
              </div>

              {/* Legends with detail lists */}
              <div className="w-full space-y-2 mt-2" id="breakdown-legends">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    <span>নিয়মিত উপস্থিত:</span>
                  </div>
                  <span className="font-bold text-gray-800">{studentStats.present} জন</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                    <span>বিলম্ব (Late):</span>
                  </div>
                  <span className="font-bold text-gray-800">{studentStats.late} জন</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span>
                    <span>অনুপস্থিত:</span>
                  </div>
                  <span className="font-bold text-gray-800">{studentStats.absent} জন</span>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Teacher Attendance & Log Info */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-xs" id="teacher-attendance-panel">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-50 mb-4 gap-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800">শিক্ষক উপস্থিতি তালিকা (Teachers Today)</h3>
            <p className="text-xs text-gray-400">আজ উপস্থিত শিক্ষকদের বর্তমান তালিকা ও আগমন সময়</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-medium">
              উপস্থিত: {teacherStats.presentCount} জন
            </span>
            <span className="text-xs bg-rose-50 text-rose-700 px-3 py-1 rounded-full font-medium">
              অনুপস্থিত: {teacherStats.absentCount} জন
            </span>
          </div>
        </div>

        <div className="overflow-x-auto" id="teacher-stats-table-wrapper">
          <table className="w-full text-left border-collapse" id="teacher-stats-table">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-xs font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">শিক্ষক আইডি</th>
                <th className="py-3 px-4">নাম ও পদবী</th>
                <th className="py-3 px-4">মোবাইল</th>
                <th className="py-3 px-4">প্রবেশের সময়</th>
                <th className="py-3 px-4">আজকের অবস্থা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {teacherStats.list.map(t => (
                <tr key={t.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-gray-500">{t.teacherId}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {t.photoUrl ? (
                        <img 
                          src={t.photoUrl} 
                          alt={t.nameEn} 
                          className="w-8 h-8 rounded-full object-cover border border-gray-100"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold font-sans">
                          {t.nameEn.substring(0, 2)}
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-gray-800">{t.nameBn}</div>
                        <div className="text-xs text-gray-400">{t.designation}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-gray-500">{t.phone}</td>
                  <td className="py-3 px-4 text-xs font-mono">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Clock size={13} className="text-gray-400" />
                      {t.time}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {t.status === 'Present' && (
                      <span className="bg-emerald-100/80 text-emerald-800 px-2.5 py-0.5 rounded-full text-xs font-medium inline-block">
                        উপস্থিত (Present)
                      </span>
                    )}
                    {t.status === 'Late' && (
                      <span className="bg-amber-100/80 text-amber-800 px-2.5 py-0.5 rounded-full text-xs font-medium inline-block">
                        বিলম্বিত (Late)
                      </span>
                    )}
                    {t.status === 'Absent' && (
                      <span className="bg-rose-100/80 text-rose-800 px-2.5 py-0.5 rounded-full text-xs font-medium inline-block">
                        অনুপস্থিত (Absent)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
