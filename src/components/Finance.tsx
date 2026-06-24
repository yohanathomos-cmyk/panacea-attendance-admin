/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  DollarSign, 
  Users, 
  BookOpen, 
  Plus, 
  Search, 
  Filter, 
  FileText, 
  Printer, 
  Trash2, 
  TrendingUp, 
  User, 
  Coins, 
  Wallet,
  CheckCircle2,
  XCircle,
  Clock,
  Briefcase,
  AlertCircle
} from 'lucide-react';
import { Student, Teacher, StudentFeeRecord, TeacherSalaryRecord, AVAILABLE_CLASSES } from '../types';

interface FinanceProps {
  students: Student[];
  teachers: Teacher[];
  studentFees: StudentFeeRecord[];
  teacherSalaries: TeacherSalaryRecord[];
  onAddStudentFee: (record: StudentFeeRecord) => void;
  onDeleteStudentFee: (id: string) => void;
  onAddTeacherSalary: (record: TeacherSalaryRecord) => void;
  onDeleteTeacherSalary: (id: string) => void;
}

export default function Finance({
  students,
  teachers,
  studentFees,
  teacherSalaries,
  onAddStudentFee,
  onDeleteStudentFee,
  onAddTeacherSalary,
  onDeleteTeacherSalary
}: FinanceProps) {

  // Navigation sub-tab state inside Finance Panel
  const [activeFinanceTab, setActiveFinanceTab] = useState<'fees' | 'salaries' | 'analytics'>('fees');

  // Year filter setting
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  // -------------------------------------------------------------
  // STUDENT FEES STATES & LOGIC
  // -------------------------------------------------------------
  const [feeSearch, setFeeSearch] = useState('');
  const [feeClassFilter, setFeeClassFilter] = useState('');
  const [feeMonthFilter, setFeeMonthFilter] = useState('');
  const [feeStatusFilter, setFeeStatusFilter] = useState('');

  // Add Fee modal state
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [feeMonth, setFeeMonth] = useState('জুন');
  const [feeType, setFeeType] = useState('টিউশন ফি');
  const [feeAmount, setFeeAmount] = useState('1500');
  const [feePaidAmount, setFeePaidAmount] = useState('1500');
  const [feePaymentMethod, setFeePaymentMethod] = useState('বিকাশ');
  const [feeNotes, setFeeNotes] = useState('');

  // Receipt Slip modal
  const [selectedReceipt, setSelectedReceipt] = useState<StudentFeeRecord | null>(null);

  // Filtered Student Fees List
  const filteredFees = useMemo(() => {
    return studentFees.filter(record => {
      const matchSearch = 
        record.studentId.toLowerCase().includes(feeSearch.toLowerCase()) ||
        record.studentNameBn.toLowerCase().includes(feeSearch.toLowerCase()) ||
        (record.roll && record.roll.includes(feeSearch));
      const matchClass = feeClassFilter ? record.studentClass === feeClassFilter : true;
      const matchMonth = feeMonthFilter ? record.month === feeMonthFilter : true;
      const matchStatus = feeStatusFilter ? record.status === feeStatusFilter : true;
      
      return matchSearch && matchClass && matchMonth && matchStatus;
    });
  }, [studentFees, feeSearch, feeClassFilter, feeMonthFilter, feeStatusFilter]);

  // Statistics calculations for Student Fees
  const feeStats = useMemo(() => {
    let totalExpected = 0;
    let totalCollected = 0;
    let totalDue = 0;

    studentFees.forEach(record => {
      totalExpected += record.amount;
      totalCollected += record.paidAmount;
      totalDue += record.dueAmount;
    });

    return { totalExpected, totalCollected, totalDue };
  }, [studentFees]);

  // Handle adding custom fee record
  const handleFeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.studentId === selectedStudentId);
    if (!student) {
      alert('অনুগ্রহ করে সঠিক শিক্ষার্থী নির্বাচন করুন!');
      return;
    }

    const amt = parseFloat(feeAmount) || 0;
    const paid = parseFloat(feePaidAmount) || 0;
    const due = Math.max(0, amt - paid);
    
    let statusValue: 'Paid' | 'Unpaid' | 'Partial' = 'Unpaid';
    if (paid >= amt) statusValue = 'Paid';
    else if (paid > 0) statusValue = 'Partial';

    const newRecord: StudentFeeRecord = {
      id: `fee_${Date.now()}`,
      studentId: student.studentId,
      studentNameBn: student.nameBn,
      studentClass: student.studentClass,
      roll: student.roll,
      month: feeMonth,
      year: selectedYear,
      feeType,
      amount: amt,
      paidAmount: paid,
      dueAmount: due,
      status: statusValue,
      paymentDate: paid > 0 ? new Date().toISOString().slice(0, 10) : undefined,
      paymentMethod: paid > 0 ? feePaymentMethod : undefined,
      notes: feeNotes.trim() || undefined
    };

    onAddStudentFee(newRecord);
    setIsFeeModalOpen(false);
    
    // Clear state fields
    setSelectedStudentId('');
    setFeeNotes('');
    alert('শিক্ষার্থীর ফি পেমেন্ট রেকর্ড সফলভাবে তালিকাভুক্ত করা হয়েছে!');
  };

  // -------------------------------------------------------------
  // TEACHER SALARIES STATES & LOGIC
  // -------------------------------------------------------------
  const [salarySearch, setSalarySearch] = useState('');
  const [salaryMonthFilter, setSalaryMonthFilter] = useState('');
  const [salaryStatusFilter, setSalaryStatusFilter] = useState('');

  // Add Salary modal state
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [salaryMonth, setSalaryMonth] = useState('জুন');
  const [salaryBasic, setSalaryBasic] = useState('22000');
  const [salaryAllowance, setSalaryAllowance] = useState('2500');
  const [salaryDeduction, setSalaryDeduction] = useState('0');
  const [salaryPaidAmount, setSalaryPaidAmount] = useState('24500');
  const [salaryPaymentMethod, setSalaryPaymentMethod] = useState('ব্যাংক ট্রান্সফার');
  const [salaryNotes, setSalaryNotes] = useState('');

  // Payslip modal
  const [selectedPayslip, setSelectedPayslip] = useState<TeacherSalaryRecord | null>(null);

  // Auto populate basic salary when teacher is selected
  const handleTeacherChange = (idCode: string) => {
    setSelectedTeacherId(idCode);
    const teacher = teachers.find(t => t.teacherId === idCode);
    if (teacher) {
      // Set reasonable mock salaries based on designation
      if (teacher.designation.includes('প্রধান শিক্ষক')) {
        setSalaryBasic('35000');
        setSalaryAllowance('5000');
        setSalaryPaidAmount('40000');
      } else if (teacher.designation.includes('সহকারী প্রধান')) {
        setSalaryBasic('28000');
        setSalaryAllowance('3500');
        setSalaryPaidAmount('31500');
      } else {
        setSalaryBasic('22000');
        setSalaryAllowance('2500');
        setSalaryPaidAmount('24500');
      }
    }
  };

  // Filtered Teacher Salaries List
  const filteredSalaries = useMemo(() => {
    return teacherSalaries.filter(record => {
      const matchSearch = 
        record.teacherId.toLowerCase().includes(salarySearch.toLowerCase()) ||
        record.teacherNameBn.toLowerCase().includes(salarySearch.toLowerCase()) ||
        record.designation.toLowerCase().includes(salarySearch.toLowerCase());
      const matchMonth = salaryMonthFilter ? record.month === salaryMonthFilter : true;
      const matchStatus = salaryStatusFilter ? record.status === salaryStatusFilter : true;
      
      return matchSearch && matchMonth && matchStatus;
    });
  }, [teacherSalaries, salarySearch, salaryMonthFilter, salaryStatusFilter]);

  // Statistics calculations for Salaries
  const salaryStats = useMemo(() => {
    let totalPayroll = 0;
    let totalPaid = 0;
    let totalDue = 0;

    teacherSalaries.forEach(record => {
      totalPayroll += record.netPayable;
      totalPaid += record.paidAmount;
      totalDue += Math.max(0, record.netPayable - record.paidAmount);
    });

    return { totalPayroll, totalPaid, totalDue };
  }, [teacherSalaries]);

  // Calculate net payable helper in form
  const computedNetPayable = useMemo(() => {
    const basic = parseFloat(salaryBasic) || 0;
    const allowance = parseFloat(salaryAllowance) || 0;
    const deduction = parseFloat(salaryDeduction) || 0;
    return Math.max(0, basic + allowance - deduction);
  }, [salaryBasic, salaryAllowance, salaryDeduction]);

  // Handle adding teacher salary pay-out
  const handleSalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = teachers.find(t => t.teacherId === selectedTeacherId);
    if (!teacher) {
      alert('অনুগ্রহ করে সঠিক শিক্ষক নির্বাচন করুন!');
      return;
    }

    const basic = parseFloat(salaryBasic) || 0;
    const allowance = parseFloat(salaryAllowance) || 0;
    const deduction = parseFloat(salaryDeduction) || 0;
    const netPayable = basic + allowance - deduction;
    const paid = parseFloat(salaryPaidAmount) || 0;
    
    const statusValue: 'Paid' | 'Unpaid' = paid >= netPayable ? 'Paid' : 'Unpaid';

    const newRecord: TeacherSalaryRecord = {
      id: `sal_${Date.now()}`,
      teacherId: teacher.teacherId,
      teacherNameBn: teacher.nameBn,
      designation: teacher.designation,
      month: salaryMonth,
      year: selectedYear,
      basicSalary: basic,
      allowances: allowance,
      deductions: deduction,
      netPayable: netPayable,
      paidAmount: paid,
      status: statusValue,
      paymentDate: paid > 0 ? new Date().toISOString().slice(0, 10) : undefined,
      paymentMethod: paid > 0 ? salaryPaymentMethod : undefined,
      notes: salaryNotes.trim() || undefined
    };

    onAddTeacherSalary(newRecord);
    setIsSalaryModalOpen(false);

    // Clear state fields
    setSelectedTeacherId('');
    setSalaryNotes('');
    alert('শিক্ষকের বেতন প্রদানের হিসেব সফলভাবে আপডেট করা হয়েছে!');
  };

  // Print slip action helper
  const handlePrint = (componentId: string) => {
    const printContent = document.getElementById(componentId);
    if (!printContent) return;
    
    try {
      // Create a temporary hidden iframe for printing
      const iframe = document.createElement('iframe');
      iframe.style.position = 'absolute';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);

      const iframeWindow = iframe.contentWindow;
      if (!iframeWindow) {
        throw new Error('Could not get iframe window contexts');
      }

      const iframeDoc = iframeWindow.document;
      iframeDoc.open();
      iframeDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>রশিদ কপি মুদ্রণ</title>
            <style>
              body {
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                padding: 15px;
                color: #000;
                background: #fff;
              }
              /* Standard high fidelity prints */
              @media print {
                body { padding: 0; }
              }
            </style>
            <!-- Include Tailwind css CDN directly so the styles load cleanly in the print copy -->
            <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
          </head>
          <body>
            <div class="p-6">
              ${printContent.innerHTML}
            </div>
          </body>
        </html>
      `);
      iframeDoc.close();

      // Trigger standard print stream dialogue smoothly after hydration
      setTimeout(() => {
        try {
          iframeWindow.focus();
          iframeWindow.print();
        } catch (e) {
          console.error("Native print print-trigger failed:", e);
        } finally {
          // Garbage collect temporary iframe
          document.body.removeChild(iframe);
        }
      }, 500);

    } catch (err) {
      console.error("Print stream error handling fallback:", err);
      // Fallback fallback if browser blocks iframe print stream
      const originalContent = document.body.innerHTML;
      document.body.innerHTML = printContent.innerHTML;
      window.print();
      window.location.reload();
    }
  };

  const banglaMonths = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসোম্বর'
  ];

  return (
    <div className="space-y-6" id="finance-module-workspace">
      
      {/* 1. Finacial Stats Summary Cards Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6" id="finance-bento-counters">
        
        {/* Metric 1 */}
        <div className="card-vibrant p-5 flex items-center justify-between" id="metric-collected-fees">
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest block font-sans">
              শিক্ষার্থী ফি সংগ্রহ (মোট)
            </span>
            <span className="text-2xl font-black text-emerald-600 block mt-1 font-mono">
              ৳ {feeStats.totalCollected.toLocaleString('bn-BD')}
            </span>
            <span className="text-[10px] text-gray-400 block mt-1.5 font-sans">
              মোট ক্লেইমকৃত ফি: <strong className="text-gray-600">৳ {feeStats.totalExpected.toLocaleString('bn-BD')}</strong>
            </span>
          </div>
          <span className="p-3.5 bg-emerald-50 text-emerald-600 rounded-2xl">
            <TrendingUp size={24} />
          </span>
        </div>

        {/* Metric 2 */}
        <div className="card-vibrant p-5 flex items-center justify-between" id="metric-due-fees">
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest block font-sans">
              শিক্ষার্থী বকেয়া ফি
            </span>
            <span className="text-2xl font-black text-rose-600 block mt-1 font-mono">
              ৳ {feeStats.totalDue.toLocaleString('bn-BD')}
            </span>
            <span className="text-[10px] text-gray-400 block mt-1.5 font-sans">
              বকেয়ার হার: <span className="font-bold text-rose-500 font-mono">
                {feeStats.totalExpected > 0 ? Math.round((feeStats.totalDue / feeStats.totalExpected) * 100) : 0}%
              </span>
            </span>
          </div>
          <span className="p-3.5 bg-rose-50 text-rose-600 rounded-2xl">
            <Coins size={24} />
          </span>
        </div>

        {/* Metric 3 */}
        <div className="card-vibrant p-5 flex items-center justify-between" id="metric-salaries-paid">
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest block font-sans">
              শিক্ষক বেতন পরিশোধ (মোট)
            </span>
            <span className="text-2xl font-black text-indigo-650 block mt-1 font-mono">
              ৳ {salaryStats.totalPaid.toLocaleString('bn-BD')}
            </span>
            <span className="text-[10px] text-gray-400 block mt-1.5 font-sans">
              চলতি মাসের মোট প্যারোল: <span className="text-gray-650 font-bold font-mono">৳ {salaryStats.totalPayroll.toLocaleString('bn-BD')}</span>
            </span>
          </div>
          <span className="p-3.5 bg-indigo-50 text-indigo-650 rounded-2xl">
            <Wallet size={24} />
          </span>
        </div>

        {/* Metric 4 */}
        <div className="card-vibrant p-5 flex items-center justify-between" id="metric-salaries-due">
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest block font-sans">
              বকেয়া শিক্ষক বিল
            </span>
            <span className="text-2xl font-black text-amber-600 block mt-1 font-mono">
              ৳ {salaryStats.totalDue.toLocaleString('bn-BD')}
            </span>
            <span className="text-[10px] text-gray-400 block mt-1.5 font-sans">
              অপরিশোধিত শিক্ষক হিসাব
            </span>
          </div>
          <span className="p-3.5 bg-amber-50 text-amber-600 rounded-2xl">
            <Clock size={24} />
          </span>
        </div>

      </div>

      {/* 2. Top-bar Filter Segment Selection Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-100 p-2 rounded-2xl shadow-xs" id="finance-segment-tabs">
        
        {/* Left tabs selector */}
        <div className="flex gap-1 bg-gray-50 p-1 rounded-xl" id="inner-segment-triggers">
          <button
            onClick={() => setActiveFinanceTab('fees')}
            className={`cursor-pointer px-5 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeFinanceTab === 'fees'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Users size={14} />
            <span>শিক্ষার্থী বেতন ও ফি হিসাব</span>
          </button>
          
          <button
            onClick={() => setActiveFinanceTab('salaries')}
            className={`cursor-pointer px-5 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeFinanceTab === 'salaries'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Briefcase size={14} />
            <span>শিক্ষকদের বেতন ও ভাতা রেজিষ্ট্রি</span>
          </button>

          <button
            onClick={() => setActiveFinanceTab('analytics')}
            className={`cursor-pointer px-5 py-2.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeFinanceTab === 'analytics'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <TrendingUp size={14} />
            <span>আয়-ব্যয় বিশ্লেষণ (Overview Ledger)</span>
          </button>
        </div>

        {/* Right accounting year selection */}
        <div className="flex items-center gap-2 px-3">
          <span className="text-xs text-gray-450 font-bold font-sans">হিসাব বছর:</span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="border border-gray-250/60 text-xs font-bold bg-white text-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="2026">২০২৬ খ্রি.</option>
            <option value="2025">২০২৫ খ্রি.</option>
            <option value="2027">২০২৭ খ্রি.</option>
          </select>
        </div>

      </div>

      {/* 3. Main Switchable Workspace Views */}
      
      {/* SECTION A: Student Fees Hub */}
      {activeFinanceTab === 'fees' && (
        <div className="space-y-6" id="student-fees-workspace-view">
          
          {/* Filters & Actions bar */}
          <div className="card-vibrant p-5 space-y-4" id="fee-controlbox-panel">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-gray-800">শিক্ষার্থী ফি তালিকা ও লেজার</h3>
                <p className="text-[11px] text-gray-450">চলতি শিক্ষাবর্ষের সকল শ্রেণীর ফি আদায়ের রেকর্ড সংশোধন ও রশিদ কপি মুদ্রণ করুন</p>
              </div>

              <button
                onClick={() => setIsFeeModalOpen(true)}
                className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-md transition mx-start"
              >
                <Plus size={14} />
                নতুন পেমেন্ট সংগ্রহ করুন
              </button>
            </div>

            {/* Core filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2" id="student-fees-filters-row">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="শিক্ষার্থীর নাম, আইডি বা রোল দিয়ে খুঁজুন..."
                  value={feeSearch}
                  onChange={(e) => setFeeSearch(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <select
                  value={feeClassFilter}
                  onChange={(e) => setFeeClassFilter(e.target.value)}
                  className="w-full text-xs font-sans border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-700"
                >
                  <option value="">সকল শ্রেণি (All Classes)</option>
                  {AVAILABLE_CLASSES.map(clsObj => (
                    <option key={clsObj.value} value={clsObj.value}>{clsObj.labelBn}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={feeMonthFilter}
                  onChange={(e) => setFeeMonthFilter(e.target.value)}
                  className="w-full text-xs font-sans border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-700"
                >
                  <option value="">সকল মাস (All Months)</option>
                  {banglaMonths.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={feeStatusFilter}
                  onChange={(e) => setFeeStatusFilter(e.target.value)}
                  className="w-full text-xs font-sans border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-700"
                >
                  <option value="">সকল পেমেন্ট স্ট্যাটাস</option>
                  <option value="Paid">পরিশোধিত (Paid)</option>
                  <option value="Unpaid">বকেয়া (Unpaid)</option>
                  <option value="Partial">আংশিক (Partial)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Records Table */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden" id="fees-record-table-panel">
            {filteredFees.length === 0 ? (
              <div className="py-20 text-center text-gray-450 space-y-3">
                <AlertCircle size={40} className="mx-auto text-gray-300 stroke-1 block" />
                <p className="text-xs">কোনো পেমেন্ট বিবরণী খুঁজে পাওয়া যায়নি!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs font-sans">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold">
                      <th className="p-4 text-slate-800">শিক্ষার্থী তথ্য</th>
                      <th className="p-4 text-slate-800">আইডি ও ক্লাস</th>
                      <th className="p-4 text-slate-800">ফি ধরন ও মাস</th>
                      <th className="p-4 text-slate-800 text-right">নির্ধারিত ফি</th>
                      <th className="p-4 text-slate-800 text-right">আদায়কৃত</th>
                      <th className="p-4 text-slate-800 text-right">বকেয়া</th>
                      <th className="p-4 text-slate-800 text-center">স্ট্যাটাস</th>
                      <th className="p-4 text-slate-800 text-center">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredFees.map(record => (
                      <tr key={record.id} className="hover:bg-gray-50/50 transition">
                        <td className="p-4">
                          <div className="font-bold text-gray-800">{record.studentNameBn}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-0.5">রোল নম্বর: {record.roll}</div>
                        </td>
                        <td className="p-4 text-gray-600">
                          <span className="font-mono bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold text-[10px] block w-max">
                            {record.studentId}
                          </span>
                          <span className="text-[11px] block mt-1 font-semibold text-gray-500">{record.studentClass}</span>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold text-gray-700">{record.feeType}</span>
                          <span className="text-[10px] text-gray-400 block mt-0.5">মাস: <strong className="text-gray-600">{record.month} - {record.year}</strong></span>
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-gray-800">
                          ৳{record.amount.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-emerald-600">
                          ৳{record.paidAmount.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-right font-mono font-bold text-rose-500">
                          ৳{record.dueAmount.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold block w-max mx-auto border ${
                            record.status === 'Paid' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                              : record.status === 'Partial'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : 'bg-rose-50 text-rose-700 border-rose-100'
                          }`}>
                            {record.status === 'Paid' ? 'পরিশোধিত' : record.status === 'Partial' ? 'আংশিক' : 'বকেয়া'}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setSelectedReceipt(record)}
                              className="cursor-pointer bg-slate-900 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg hover:bg-slate-800 transition flex items-center gap-1"
                              title="রশিদ কপি দেখুন ও প্রিন্ট করুন"
                            >
                              <FileText size={11} />
                              <span>রশিদ</span>
                            </button>

                            <button
                              onClick={() => {
                                if (confirm('আপনি কি এই পেমেন্ট বিবরণী স্থায়ীভাবে ডিলিট করতে চান?')) {
                                  onDeleteStudentFee(record.id);
                                }
                              }}
                              className="cursor-pointer text-gray-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg transition"
                              title="রেকর্ড ডিলিট"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* SECTION B: Teacher Salaries Hub */}
      {activeFinanceTab === 'salaries' && (
        <div className="space-y-6" id="teacher-salaries-workspace-view">
          
          {/* Action Header & Filters bar */}
          <div className="card-vibrant p-5 space-y-4" id="salary-control-panel-filter">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-gray-800">শিক্ষক মাসিক বেতন ও ভাতা লেজার</h3>
                <p className="text-[11px] text-gray-450">চলতি শিক্ষাবর্ষের সকল শিক্ষকদের বেতন ডিসবার্সমেন্ট ও পে-স্লিপ প্রিন্ট করুন</p>
              </div>

              <button
                onClick={() => setIsSalaryModalOpen(true)}
                className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-md transition mx-start"
              >
                <Plus size={14} />
                নতুন বেতন প্রদান করুন
              </button>
            </div>

            {/* Core filters for salary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2" id="teacher-sal-filters-grid">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="শিক্ষকের নাম বা আইডি নাম্বার..."
                  value={salarySearch}
                  onChange={(e) => setSalarySearch(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <select
                  value={salaryMonthFilter}
                  onChange={(e) => setSalaryMonthFilter(e.target.value)}
                  className="w-full text-xs font-sans border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-700"
                >
                  <option value="">সকল মাস (All Months)</option>
                  {banglaMonths.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={salaryStatusFilter}
                  onChange={(e) => setSalaryStatusFilter(e.target.value)}
                  className="w-full text-xs font-sans border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-gray-700"
                >
                  <option value="">বেতন পেমেন্ট স্ট্যাটাস</option>
                  <option value="Paid">পরিশোধিত (Paid)</option>
                  <option value="Unpaid">বকেয়া (Unpaid)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Teacher Salary Registry table view */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden" id="salaries-table-view">
            {filteredSalaries.length === 0 ? (
              <div className="py-20 text-center text-gray-450 space-y-3">
                <AlertCircle size={40} className="mx-auto text-gray-300 stroke-1 block" />
                <p className="text-xs">কোনো শিক্ষক বেতন বিবরণী খুঁজে পাওয়া যায়নি!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs font-sans">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold">
                      <th className="p-4 text-slate-800">শিক্ষকের নাম ও পদবী</th>
                      <th className="p-4 text-slate-800">শিক্ষক আইডি</th>
                      <th className="p-4 text-slate-800">বেতন মাস</th>
                      <th className="p-4 text-slate-800 text-right">মূল বেতন</th>
                      <th className="p-4 text-slate-800 text-right">ভাতা ও সুবিধা (+)</th>
                      <th className="p-4 text-slate-800 text-right">কর্তন (-)</th>
                      <th className="p-4 text-slate-800 text-right font-extrabold">মোট প্রদেয়</th>
                      <th className="p-4 text-slate-800 text-center">স্ট্যাটাস</th>
                      <th className="p-4 text-slate-800 text-center">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredSalaries.map(record => (
                      <tr key={record.id} className="hover:bg-gray-50/50 transition">
                        <td className="p-4">
                          <div className="font-bold text-gray-800">{record.teacherNameBn}</div>
                          <div className="text-[10px] text-gray-400 font-sans mt-0.5">{record.designation}</div>
                        </td>
                        <td className="p-4">
                          <span className="font-mono bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full font-bold text-[10px] block w-max">
                            {record.teacherId}
                          </span>
                        </td>
                        <td className="p-4 font-semibold text-gray-700">
                          {record.month} - {record.year}
                        </td>
                        <td className="p-4 text-right font-mono text-gray-600">
                          ৳{record.basicSalary.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-right font-mono text-emerald-600">
                          +৳{record.allowances.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-right font-mono text-rose-500">
                          -৳{record.deductions.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-right font-mono font-extrabold text-indigo-750">
                          ৳{record.netPayable.toLocaleString('bn-BD')}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold block w-max mx-auto border ${
                            record.status === 'Paid' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                              : 'bg-rose-50 text-rose-700 border-rose-100 animate-pulse'
                          }`}>
                            {record.status === 'Paid' ? 'পরিশোধিত' : 'বকেয়া'}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => setSelectedPayslip(record)}
                              className="cursor-pointer bg-slate-900 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg hover:bg-slate-800 transition flex items-center gap-1"
                              title="পে-স্লিপ রশীদ মুদ্রণ করুন"
                            >
                              <FileText size={11} />
                              <span>পে-স্লিপ</span>
                            </button>

                            <button
                              onClick={() => {
                                if (confirm('আপনি কি এই বেতন বিবরণী ডিলিট করতে চান?')) {
                                  onDeleteTeacherSalary(record.id);
                                }
                              }}
                              className="cursor-pointer text-gray-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg transition"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* SECTION C: Analytics / Income-Expense Overview */}
      {activeFinanceTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in" id="analytics-overview-dashboard">
          
          {/* Revenue distribution by Month visual progress cards */}
          <div className="card-vibrant p-6 space-y-4 md:col-span-2">
            <div>
              <h3 className="text-base font-extrabold text-gray-800">মোট তহবিল এবং আয়-ব্যয় ট্র্যাকার</h3>
              <p className="text-xs text-gray-400">শিক্ষক বেতন (ব্যয়/Expense) এবং শিক্ষার্থী ফি সংগ্রহ (আয়/Collected Income) তুলনা বিশ্লেষণ</p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="bg-gray-50 p-4 border border-gray-100 rounded-2xl flex justify-between items-center" id="balance-net-sheet animate-pulse-slow">
                <div>
                  <span className="text-xs font-bold text-gray-500">স্কুল নেট ব্যালেন্স হিসেব</span>
                  <p className="text-2xl font-black text-gray-900 font-mono mt-1">
                    ৳{(feeStats.totalCollected - salaryStats.totalPaid).toLocaleString('bn-BD')}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-500 font-sans block">পেমেন্ট সলভেন্সি রেশিও:</span>
                  <span className="font-mono text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded block mt-1">
                    +{Math.round(((feeStats.totalCollected - salaryStats.totalPaid) / (feeStats.totalCollected || 1)) * 100)}% মুনাফা / রিজার্ভ
                  </span>
                </div>
              </div>

              {/* Progress visual comparison lines */}
              <div className="space-y-4" id="visual-compare-registry">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-gray-600">মোট আদায়কৃত ছাত্র-ছাত্রী ফি (আয়)</span>
                    <span className="font-mono font-bold text-emerald-600">৳{feeStats.totalCollected.toLocaleString('bn-BD')}</span>
                  </div>
                  <div className="w-full bg-gray-150 h-3 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: '100%' }}></div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-gray-600">মোট শিক্ষকদের বেতন প্রদান (ব্যয়)</span>
                    <span className="font-mono font-bold text-indigo-700">৳{salaryStats.totalPaid.toLocaleString('bn-BD')}</span>
                  </div>
                  <div className="w-full bg-gray-150 h-3 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all" 
                      style={{ width: `${(salaryStats.totalPaid / (feeStats.totalCollected || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-gray-600">বকেয়া শিক্ষক বিল (পেন্ডিং দায়)</span>
                    <span className="font-mono font-bold text-amber-600">৳{salaryStats.totalDue.toLocaleString('bn-BD')}</span>
                  </div>
                  <div className="w-full bg-gray-150 h-3 rounded-full overflow-hidden">
                    <div 
                      className="bg-amber-400 h-full rounded-full transition-all" 
                      style={{ width: `${(salaryStats.totalDue / (feeStats.totalCollected || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-thin border-indigo-500/10 flex items-start gap-2 text-xs text-indigo-900 font-sans" id="analytics-alert-bento">
              <AlertCircle size={16} className="text-indigo-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                * এখানে প্রদর্শিত সকল আয় ও ব্যয় ক্যাশিয়ার সিস্টেমের রেন্টাল ও ডেবিট-ক্রেডিট রিস্টোরেশন মেকানিজম দ্বারা অফলাইনে ট্র্যাক করা হয়। কোনো প্রকার অসংগতি এড়াতে প্রতি মাসের ১ থেকে ৫ তারিখের ভেতর ব্যাকআপ ফাইল ডাউনলোড করে ক্লাউডে সংরক্ষণ করার পরম পরামর্শ রইলো।
              </p>
            </div>
          </div>

          {/* Quick Ledger breakdown list */}
          <div className="card-vibrant p-6 space-y-4">
            <h4 className="text-sm font-extrabold text-gray-800">সর্বশেষ পেমেন্ট ট্রানজেকশন তালিকা</h4>
            
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1" id="ledger-scroller">
              {/* Combine fees + salaries for quick ledger chronological list */}
              {(() => {
                const chronologicalList = [
                  ...studentFees.map(f => ({
                    id: f.id,
                    title: `${f.studentNameBn} (${f.studentId})`,
                    amount: f.paidAmount,
                    type: 'income',
                    method: f.paymentMethod || 'নগদ',
                    detail: `${f.feeType} - ${f.month}`,
                    date: f.paymentDate || 'বকেয়া'
                  })),
                  ...teacherSalaries.map(s => ({
                    id: s.id,
                    title: `${s.teacherNameBn} (${s.teacherId})`,
                    amount: s.paidAmount,
                    type: 'expense',
                    method: s.paymentMethod || 'ব্যাংক',
                    detail: `বেতন - ${s.month}`,
                    date: s.paymentDate || 'বকেয়া'
                  }))
                ]
                .filter(item => item.amount > 0)
                .sort((a,b) => b.id.localeCompare(a.id));

                if (chronologicalList.length === 0) {
                  return <p className="text-xs text-gray-400 text-center py-20">কোনো ট্রানজেকশন মেলেনি</p>;
                }

                return chronologicalList.map((item, idx) => (
                  <div key={`${item.id}-${idx}`} className="p-3 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-between text-xs">
                    <div className="space-y-1">
                      <div className="font-bold text-gray-800 tracking-wide line-clamp-1">{item.title}</div>
                      <div className="text-[10px] text-gray-400 font-sans">{item.detail} • {item.method}</div>
                    </div>
                    <div className="text-right">
                      <span className={`font-mono font-bold block ${item.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {item.type === 'income' ? '+' : '-'} ৳{item.amount.toLocaleString('bn-BD')}
                      </span>
                      <span className="text-[9px] text-gray-400 font-mono block mt-0.5">{item.date}</span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

        </div>
      )}

      {/* ============================================================= */}
      {/* MODALS AND OVERLAYS SECTION                                  */}
      {/* ============================================================= */}

      {/* 4. A. MODAL: Register Student Payment Fee */}
      {isFeeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4 shadow-xl" id="fee-entry-modal">
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-50">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                <Coins size={18} className="text-indigo-600" />
                <span>ফি সংগ্রহ ইনপুট ফরম</span>
              </h3>
              <button
                onClick={() => setIsFeeModalOpen(false)}
                className="cursor-pointer text-gray-400 hover:text-gray-600 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFeeSubmit} className="space-y-4 font-sans text-xs">
              
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">শিক্ষার্থী নির্বাচন করুন (Searchable ID / Name)</label>
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                >
                  <option value="">নির্বাচন করুন...</option>
                  {students.map(s => (
                    <option key={s.id} value={s.studentId}>
                      {s.nameBn} - {s.studentClass} (ID: {s.studentId}, রোল: {s.roll})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">বেতন মাস</label>
                  <select
                    value={feeMonth}
                    onChange={(e) => setFeeMonth(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-2.5 py-2.5 bg-white"
                  >
                    {banglaMonths.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">ফি ধরন</label>
                  <select
                    value={feeType}
                    onChange={(e) => setFeeType(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-2.5 py-2.5 bg-white"
                  >
                    <option value="টিউশন ফি">টিউশন ফি (Tuition)</option>
                    <option value="পরীক্ষা ফি">পরীক্ষা ফি</option>
                    <option value="ভর্তি ফি">ভর্তি ফি</option>
                    <option value="সেশন চার্জ">সেশন চার্জ</option>
                    <option value="অন্যান্য">অন্যান্য (অতিরিক্ত)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1">মোট টাকা (৳)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 focus:ring-indigo-500 focus:outline-none focus:ring-1 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-indigo-800 block mb-1">গৃহীত টাকা (৳)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={feePaidAmount}
                    onChange={(e) => setFeePaidAmount(e.target.value)}
                    className="w-full border border-gray-200 bg-indigo-50/50 text-indigo-900 font-bold rounded-xl px-3 py-2 focus:ring-indigo-500 focus:outline-none focus:ring-1 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-505 block mb-1">পেমেন্ট মেথড</label>
                <select
                  value={feePaymentMethod}
                  onChange={(e) => setFeePaymentMethod(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 bg-white"
                >
                  <option value="বিকাশ">বিকাশ (bKash)</option>
                  <option value="নগদ">ক্যাশ / নগদ হ্যান্ড ওভার</option>
                  <option value="রকেট">রকেট (Rocket)</option>
                  <option value="ব্যাংক">সরাসরি ব্যাংক ডিপোজিট</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">পেমেন্ট রিমার্কস বা নোট</label>
                <textarea
                  rows={2}
                  value={feeNotes}
                  onChange={(e) => setFeeNotes(e.target.value)}
                  placeholder="যেমন: অভিভাবকের বিকাশ থেকে পেমেন্ট করা হয়েছে"
                  className="w-full border border-gray-200 rounded-xl p-2.5 focus:ring-indigo-500 focus:outline-none focus:ring-1"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="cursor-pointer flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition shadow-xs text-xs"
                >
                  সংরক্ষণ করুন
                </button>
                <button
                  type="button"
                  onClick={() => setIsFeeModalOpen(false)}
                  className="cursor-pointer flex-1 bg-gray-100 text-gray-600 py-2.5 rounded-xl text-xs hover:bg-gray-200 transition"
                >
                  বাতিল করুন
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 4. B. MODAL: Register Teacher Salary Dispatch */}
      {isSalaryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4 shadow-xl" id="sal-entry-modal">
            
            <div className="flex items-center justify-between pb-3 border-b border-gray-50">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                <Wallet size={18} className="text-indigo-600" />
                <span>বেতন প্রদান খতিয়ান ফরম</span>
              </h3>
              <button
                onClick={() => setIsSalaryModalOpen(false)}
                className="cursor-pointer text-gray-400 hover:text-gray-600 text-lg p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalarySubmit} className="space-y-4 font-sans text-xs">
              
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">শিক্ষক নির্বাচন করুন</label>
                <select
                  required
                  value={selectedTeacherId}
                  onChange={(e) => handleTeacherChange(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 bg-white text-gray-700"
                >
                  <option value="">নির্বাচন করুন...</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.teacherId}>
                      {t.nameBn} - {t.designation} (ID: {t.teacherId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">বেতন মাস</label>
                  <select
                    value={salaryMonth}
                    onChange={(e) => setSalaryMonth(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-2.5 py-2.5 bg-white text-gray-700"
                  >
                    {banglaMonths.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-400 block mb-1">মূল বেতন (Base)</label>
                  <input
                    type="number"
                    required
                    value={salaryBasic}
                    onChange={(e) => {
                      setSalaryBasic(e.target.value);
                      const b = parseFloat(e.target.value) || 0;
                      const al = parseFloat(salaryAllowance) || 0;
                      const de = parseFloat(salaryDeduction) || 0;
                      setSalaryPaidAmount((b + al - de).toString());
                    }}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-450 block mb-1">ভাতা ও বোনাস (+)</label>
                  <input
                    type="number"
                    value={salaryAllowance}
                    onChange={(e) => {
                      setSalaryAllowance(e.target.value);
                      const al = parseFloat(e.target.value) || 0;
                      const b = parseFloat(salaryBasic) || 0;
                      const de = parseFloat(salaryDeduction) || 0;
                      setSalaryPaidAmount((b + al - de).toString());
                    }}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-450 block mb-1">কর্তন (-) জরিমানা</label>
                  <input
                    type="number"
                    value={salaryDeduction}
                    onChange={(e) => {
                      setSalaryDeduction(e.target.value);
                      const de = parseFloat(e.target.value) || 0;
                      const b = parseFloat(salaryBasic) || 0;
                      const al = parseFloat(salaryAllowance) || 0;
                      setSalaryPaidAmount((b + al - de).toString());
                    }}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100 flex items-center justify-between my-2 font-sans text-xs">
                <span className="font-bold text-gray-500">মোট প্রদেয় খতিয়ান:</span>
                <span className="font-mono font-extrabold text-indigo-750 text-sm">৳{computedNetPayable.toLocaleString('bn-BD')}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-emerald-800 block mb-1">পরিশোধিত টাকা (৳)</label>
                  <input
                    type="number"
                    required
                    value={salaryPaidAmount}
                    onChange={(e) => setSalaryPaidAmount(e.target.value)}
                    className="w-full border border-gray-200 bg-emerald-50 text-emerald-900 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">পেমেন্ট মেথড</label>
                  <select
                    value={salaryPaymentMethod}
                    onChange={(e) => setSalaryPaymentMethod(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 bg-white text-gray-700"
                  >
                    <option value="ব্যাংক ট্রান্সফার">ব্যাংক ট্রান্সফার</option>
                    <option value="বিকাশ">বিকাশ (bKash)</option>
                    <option value="ক্যাশ">নগদ অব দান</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">বেতন সংশ্লিষ্ট নোটিশ বা বিবরণ</label>
                <textarea
                  rows={2}
                  value={salaryNotes}
                  onChange={(e) => setSalaryNotes(e.target.value)}
                  placeholder="যেমন: ছুটির ক্যাজুয়াল জরিমানা বা বিশেষ বোনাস"
                  className="w-full border border-gray-200 rounded-xl p-2.5 focus:ring-indigo-500 focus:outline-none focus:ring-1"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  className="cursor-pointer flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl transition shadow-xs text-xs"
                >
                  সংরক্ষণ করুন
                </button>
                <button
                  type="button"
                  onClick={() => setIsSalaryModalOpen(false)}
                  className="cursor-pointer flex-1 bg-gray-100 text-gray-600 py-2.5 rounded-xl text-xs hover:bg-gray-200 transition"
                >
                  বাতিল করুন
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 4. C. RECEIPT TEMPLATE PRINT PREVIEW MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl relative flex flex-col justify-between max-h-[92vh]">
            
            {/* Modal actions close & Print */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100" id="receipt-modal-actions">
              <span className="text-xs font-extrabold text-indigo-750">রসিদ কপি প্রিন্ট প্রিভিউ</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePrint('receipt-slip-print-area')}
                  className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-1.5 px-3.5 rounded-xl flex items-center gap-1 shadow-sm transition"
                >
                  <Printer size={13} />
                  <span>প্রিন্ট করুন</span>
                </button>
                <button
                  onClick={() => setSelectedReceipt(null)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs py-1.5 px-3 rounded-xl transition"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>

            {/* Print Slip sheet */}
            <div 
              className="p-8 text-black bg-white overflow-y-auto max-h-[75vh]" 
              id="receipt-slip-print-area"
            >
              <div className="border-[2px] border-double border-slate-350 p-6 rounded-2xl relative space-y-6">
                
                {/* Visual paid stamp inside ticket copy */}
                {selectedReceipt.status === 'Paid' && (
                  <div className="absolute right-6 top-6 border-4 border-dashed border-emerald-500 text-emerald-500 font-black text-xs uppercase px-3 py-1.5 rotate-12 rounded-lg opacity-75">
                    PAID / পরিশোধিত
                  </div>
                )}
                {selectedReceipt.status === 'Partial' && (
                  <div className="absolute right-6 top-6 border-4 border-dashed border-amber-500 text-amber-500 font-black text-xs uppercase px-3 py-1.5 rotate-12 rounded-lg opacity-75">
                    PARTIAL / আংশিক
                  </div>
                )}

                {/* Header brand school and details */}
                <div className="text-center space-y-2 border-b border-gray-100 pb-4">
                  <h2 className="text-lg font-black tracking-tight text-gray-900 uppercase font-sans">প্যানাসিয়া এডুকেয়ার হোম স্কুল</h2>
                  <p className="text-[10px] text-gray-500 font-sans tracking-widest leading-none">Panacea Educare Home School • ঢাকা, বাংলাদেশ</p>
                  <span className="text-[10px] bg-slate-900 text-white px-3 py-0.5 rounded-full inline-block font-bold">
                    শিক্ষার্থী পেমেন্ট রশিদ কপি (STUDENT INVOICE VOUCHER)
                  </span>
                </div>

                {/* Transaction metadata */}
                <div className="grid grid-cols-2 text-[11px] gap-2 border-b border-gray-100 pb-4">
                  <div>
                    <p className="text-gray-500">শিক্ষার্থীর নাম: <strong className="text-black text-xs">{selectedReceipt.studentNameBn}</strong></p>
                    <p className="text-gray-500 mt-1">শ্রেণি: <span className="font-mono text-black font-extrabold">{selectedReceipt.studentClass}</span></p>
                    <p className="text-gray-500">রোল নম্বর: <span className="font-mono text-black font-semibold">{selectedReceipt.roll}</span></p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-gray-500">ভাউচার নম্বর: <span className="font-mono text-black font-bold font-sans uppercase">INV-{selectedReceipt.id.toUpperCase()}</span></p>
                    <p className="text-gray-500">শিক্ষার্থী আইডি: <span className="font-mono text-black font-black">{selectedReceipt.studentId}</span></p>
                    <p className="text-gray-500">তারিখ: <span className="font-mono text-black">{selectedReceipt.paymentDate || 'বকেয়া'}</span></p>
                  </div>
                </div>

                {/* Bill details list summary */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black tracking-wider text-slate-800 uppercase">হিসাব বিবরণী (BILL STATEMENT):</h4>
                  
                  <div className="border border-gray-100 rounded-lg overflow-hidden text-[11px]">
                    <div className="bg-gray-50 font-bold p-2 grid grid-cols-3 border-b border-gray-100 font-sans">
                      <span>আইটেম বিবরণ (Fee Details)</span>
                      <span className="text-right">নির্ধারিত ফি</span>
                      <span className="text-right">আদায়কৃত (Paid)</span>
                    </div>
                    
                    <div className="p-3.5 grid grid-cols-3 border-b border-gray-50">
                      <span>{selectedReceipt.feeType} ({selectedReceipt.month} - {selectedReceipt.year})</span>
                      <span className="text-right font-mono">৳{selectedReceipt.amount.toLocaleString()}</span>
                      <span className="text-right font-mono text-emerald-700">৳{selectedReceipt.paidAmount.toLocaleString()}</span>
                    </div>

                    <div className="p-3 bg-gray-50/50 space-y-1.5 font-sans">
                      <div className="flex justify-between font-bold text-gray-700">
                        <span>মোট চার্জ (Total Amount):</span>
                        <span className="font-mono">৳{selectedReceipt.amount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-bold text-emerald-800">
                        <span>মোট পরিশোধ (Net Received):</span>
                        <span className="font-mono">৳{selectedReceipt.paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-extrabold text-rose-600 border-t border-dashed border-gray-200 pt-1.5">
                        <span>বকেয়া পরিমাণ (Remaining Balance/Due):</span>
                        <span className="font-mono">৳{selectedReceipt.dueAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Signatory and checkout footer */}
                <div className="pt-8 flex justify-between items-center text-[10px] text-gray-500">
                  <div>
                    <p>পেমেন্ট মেথড: <strong className="text-black">{selectedReceipt.paymentMethod || 'ক্যাশ'}</strong></p>
                    {selectedReceipt.notes && <p className="mt-1">নোট: {selectedReceipt.notes}</p>}
                  </div>
                  <div className="text-center w-36 space-y-1.5">
                    <div className="border-b border-slate-400 w-full h-4"></div>
                    <p className="font-bold text-gray-800">ক্যাশিয়ার / প্রধান স্বাক্ষর</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-dashed border-gray-150 text-center text-[9px] text-gray-400 leading-snug">
                  * এটি একটি কম্পিউটার জেনারেটেড স্কুল রিসিট কপি। কোনো প্রকার স্বাক্ষরের প্রয়োজন নেই।
                </div>

              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. D. PAYSLIP TEMPLATE PRINT PREVIEW MODAL */}
      {selectedPayslip && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl relative flex flex-col justify-between max-h-[92vh]">
            
            {/* Modal actions close & Print */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100" id="payslip-modal-actions">
              <span className="text-xs font-extrabold text-indigo-750">শিক্ষক পে-স্লিপ মুদ্রণ প্রিভিউ</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePrint('payslip-slip-print-area')}
                  className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-1.5 px-3.5 rounded-xl flex items-center gap-1 shadow-sm transition"
                >
                  <Printer size={13} />
                  <span>মুদ্রণ করুন</span>
                </button>
                <button
                  onClick={() => setSelectedPayslip(null)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold text-xs py-1.5 px-3 rounded-xl transition"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>

            {/* Print Slip sheet */}
            <div 
              className="p-8 text-black bg-white overflow-y-auto max-h-[75vh]" 
              id="payslip-slip-print-area"
            >
              <div className="border-[2px] border-double border-slate-350 p-6 rounded-2xl relative space-y-6">
                
                {/* Visual paid stamp */}
                {selectedPayslip.status === 'Paid' && (
                  <div className="absolute right-6 top-6 border-4 border-dashed border-emerald-500 text-emerald-500 font-black text-xs uppercase px-3 py-1.5 rotate-12 rounded-lg opacity-75">
                    DISBURSED / পরিশোধিত
                  </div>
                )}

                {/* Header school Details */}
                <div className="text-center space-y-2 border-b border-gray-100 pb-4">
                  <h2 className="text-lg font-black tracking-tight text-gray-900 uppercase font-sans">প্যানাসিয়া এডুকেয়ার হোম স্কুল</h2>
                  <p className="text-[10px] text-gray-500 font-sans tracking-widest leading-none">Panacea Educare Home School • ঢাকা, বাংলাদেশ</p>
                  <span className="text-[10px] bg-slate-900 text-white px-3 py-0.5 rounded-full inline-block font-bold">
                    মাসের অফিশিয়াল পে-স্লিপ (OFFICIAL MONTHLY PAYSLIP)
                  </span>
                </div>

                {/* Employee / Teacher metadata */}
                <div className="grid grid-cols-2 text-[11px] gap-2 border-b border-gray-100 pb-4">
                  <div>
                    <p className="text-gray-500">নাম: <strong className="text-black text-xs">{selectedPayslip.teacherNameBn}</strong></p>
                    <p className="text-gray-500 mt-0.5">পদবী: <span className="font-bold text-gray-700">{selectedPayslip.designation}</span></p>
                    <p className="text-gray-500">মাস ও বছর: <strong className="text-black font-sans">{selectedPayslip.month} - {selectedPayslip.year}</strong></p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-gray-500">পে-স্লিপ নম্বর: <span className="font-mono text-black font-bold uppercase">PAY-{selectedPayslip.id.toUpperCase()}</span></p>
                    <p className="text-gray-500">শিক্ষক কোড: <span className="font-mono text-black font-black">{selectedPayslip.teacherId}</span></p>
                    <p className="text-gray-500">তারিখ: <span className="font-mono text-black">{selectedPayslip.paymentDate || 'বকেয়া'}</span></p>
                  </div>
                </div>

                {/* Breakdown sheet */}
                <div className="space-y-2 text-[11px] font-sans">
                  <h4 className="font-bold tracking-wider text-slate-800 uppercase">বেতন খতিয়ান বিবরণী (PAY COMPONENT DETAILS):</h4>
                  
                  <div className="border border-gray-100 rounded-lg overflow-hidden">
                    <div className="grid grid-cols-2 bg-gray-50 p-2 font-bold border-b border-gray-100">
                      <span>আয় ও ভাতাসমূহ (Earnings)</span>
                      <span className="text-right">কর্তনসমূহ (Deductions)</span>
                    </div>

                    <div className="grid grid-cols-2 p-3 divide-x divide-gray-150">
                      <div className="space-y-1.5 pr-2.5">
                        <div className="flex justify-between text-gray-500">
                          <span>মূল বেতন (Basic):</span>
                          <span className="font-mono font-bold text-black">৳{selectedPayslip.basicSalary.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-gray-500">
                          <span>যাতায়াত ও অন্যান্য ভাতা:</span>
                          <span className="font-mono font-bold text-black">+৳{selectedPayslip.allowances.toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 pl-2.5">
                        <div className="flex justify-between text-gray-500">
                          <span>ছুটি / প্রভিডেন্ট ফান্ড:</span>
                          <span className="font-mono font-bold text-rose-600">-৳{selectedPayslip.deductions.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-gray-50/50 space-y-1.5 border-t border-gray-100">
                      <div className="flex justify-between font-bold text-gray-700">
                        <span>মোট অর্জিত বেতন (+):</span>
                        <span className="font-mono">৳{(selectedPayslip.basicSalary + selectedPayslip.allowances).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-rose-600">
                        <span>মোট কর্তন জরিমানা (-):</span>
                        <span className="font-mono">-৳{selectedPayslip.deductions.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-extrabold text-indigo-750 border-t border-dashed border-gray-205 pt-1.5">
                        <span>সর্বমোট প্রদেয় বেতন (Net Payable Amount):</span>
                        <span className="font-mono">৳{selectedPayslip.netPayable.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-extrabold text-emerald-800 border-t border-double border-gray-205 pt-1.5">
                        <span>মোট ব্যাংক ট্রান্সফার পরিশোধ (Net Paid):</span>
                        <span className="font-mono">৳{selectedPayslip.paidAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Checkouts signature block */}
                <div className="pt-8 flex justify-between items-center text-[10px] text-gray-500">
                  <div>
                    <p>পেমেন্ট মেথড: <strong className="text-black">{selectedPayslip.paymentMethod || 'ব্যাংক'}</strong></p>
                    {selectedPayslip.notes && <p className="mt-1">নোট: {selectedPayslip.notes}</p>}
                  </div>
                  <div className="text-center w-36 space-y-1.5">
                    <div className="border-b border-slate-400 w-full h-4"></div>
                    <p className="font-bold text-gray-800">অধ্যক্ষ / অথরিটি স্বাক্ষর</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-dashed border-gray-150 text-center text-[9px] text-gray-400 leading-snug font-sans">
                  * এটি একটি কম্পিউটার জেনারেটেড বেতন বিবরণী কপি। কোনো প্রকার স্বাক্ষরের প্রয়োজন নেই।
                </div>

              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
