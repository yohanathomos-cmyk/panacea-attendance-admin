/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  Edit3, 
  Trash2, 
  Printer, 
  Search, 
  X, 
  CreditCard, 
  XSquare, 
  GraduationCap, 
  Briefcase 
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Student, Teacher, SchoolSettings, AVAILABLE_CLASSES } from '../types';

interface DirectoryProps {
  students: Student[];
  teachers: Teacher[];
  settings: SchoolSettings;
  onAddStudent: (s: Omit<Student, 'id' | 'createdAt'>) => void;
  onEditStudent: (s: Student) => void;
  onDeleteStudent: (id: string) => void;
  onAddTeacher: (t: Omit<Teacher, 'id' | 'createdAt'>) => void;
  onEditTeacher: (t: Teacher) => void;
  onDeleteTeacher: (id: string) => void;
}

export default function Directory({
  students,
  teachers,
  settings,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onAddTeacher,
  onEditTeacher,
  onDeleteTeacher,
}: DirectoryProps) {

  const [activeSegment, setActiveSegment] = useState<'student' | 'teacher'>('student');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [editUser, setEditUser] = useState<{ type: 'student' | 'teacher'; data: any } | null>(null);
  const [selectedIDCardUser, setSelectedIDCardUser] = useState<{ type: 'student' | 'teacher'; data: any } | null>(null);

  // Form states for Student (Add/Edit)
  const [studentIdForm, setStudentIdForm] = useState('');
  const [studentNameEn, setStudentNameEn] = useState('');
  const [studentNameBn, setStudentNameBn] = useState('');
  const [studentClass, setStudentClass] = useState('Nursery');
  const [studentRoll, setStudentRoll] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentPhoto, setStudentPhoto] = useState('');

  // Form states for Teacher (Add/Edit)
  const [teacherIdForm, setTeacherIdForm] = useState('');
  const [teacherNameEn, setTeacherNameEn] = useState('');
  const [teacherNameBn, setTeacherNameBn] = useState('');
  const [teacherDesignation, setTeacherDesignation] = useState('');
  const [teacherPhone, setTeacherPhone] = useState('');
  const [teacherInTime, setTeacherInTime] = useState('09:00');
  const [teacherPhoto, setTeacherPhoto] = useState('');

  // Filtering lists
  const filteredStudents = students.filter(s => 
    s.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.nameBn.includes(searchTerm) ||
    s.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.studentClass.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.roll.includes(searchTerm)
  );

  const filteredTeachers = teachers.filter(t => 
    t.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.nameBn.includes(searchTerm) ||
    t.teacherId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.designation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openAddModal = () => {
    // Generate next student/teacher ID suggestions
    if (activeSegment === 'student') {
      const nextNum = students.length + 2601 + 1; // standard suggestion
      setStudentIdForm(`PHS-${nextNum}`);
      setStudentNameEn('');
      setStudentNameBn('');
      setStudentClass('Nursery');
      setStudentRoll((students.filter(s => s.studentClass === 'Nursery').length + 1).toString());
      setStudentPhone('');
      setStudentPhoto('');
    } else {
      const nextNum = teachers.length + 101 + 1;
      setTeacherIdForm(`PHT-${nextNum}`);
      setTeacherNameEn('');
      setTeacherNameBn('');
      setTeacherDesignation('সহকারী শিক্ষক');
      setTeacherPhone('');
      setTeacherInTime('09:00');
      setTeacherPhoto('');
    }
    setShowAddModal(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeSegment === 'student') {
      if (!studentNameBn || !studentRoll || !studentPhone) {
        alert('অনুগ্রহ করে সঠিক তথ্য প্রদান করুন!');
        return;
      }
      onAddStudent({
        studentId: studentIdForm.trim() || `PHS-${Date.now().toString().slice(-4)}`,
        nameEn: studentNameEn.trim() || 'Student Name',
        nameBn: studentNameBn.trim(),
        studentClass,
        roll: studentRoll.trim(),
        guardianPhone: studentPhone.trim(),
        photoUrl: studentPhoto.trim() || undefined,
      });
    } else {
      if (!teacherNameBn || !teacherDesignation || !teacherPhone) {
        alert('অনুগ্রহ করে সঠিক তথ্য প্রদান করুন!');
        return;
      }
      onAddTeacher({
        teacherId: teacherIdForm.trim() || `PHT-${Date.now().toString().slice(-3)}`,
        nameEn: teacherNameEn.trim() || 'Teacher Name',
        nameBn: teacherNameBn.trim(),
        designation: teacherDesignation.trim(),
        phone: teacherPhone.trim(),
        shiftInTime: teacherInTime,
        photoUrl: teacherPhoto.trim() || undefined,
      });
    }
    setShowAddModal(false);
  };

  const openEditModal = (user: any, type: 'student' | 'teacher') => {
    if (type === 'student') {
      const s = user as Student;
      setStudentIdForm(s.studentId);
      setStudentNameEn(s.nameEn);
      setStudentNameBn(s.nameBn);
      setStudentClass(s.studentClass);
      setStudentRoll(s.roll);
      setStudentPhone(s.guardianPhone);
      setStudentPhoto(s.photoUrl || '');
      setEditUser({ type: 'student', data: s });
    } else {
      const t = user as Teacher;
      setTeacherIdForm(t.teacherId);
      setTeacherNameEn(t.nameEn);
      setTeacherNameBn(t.nameBn);
      setTeacherDesignation(t.designation);
      setTeacherPhone(t.phone);
      setTeacherInTime(t.shiftInTime);
      setTeacherPhoto(t.photoUrl || '');
      setEditUser({ type: 'teacher', data: t });
    }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    
    if (editUser.type === 'student') {
      onEditStudent({
        ...editUser.data,
        studentId: studentIdForm,
        nameEn: studentNameEn,
        nameBn: studentNameBn,
        studentClass,
        roll: studentRoll,
        guardianPhone: studentPhone,
        photoUrl: studentPhoto || undefined,
      });
    } else {
      onEditTeacher({
        ...editUser.data,
        teacherId: teacherIdForm,
        nameEn: teacherNameEn,
        nameBn: teacherNameBn,
        designation: teacherDesignation,
        phone: teacherPhone,
        shiftInTime: teacherInTime,
        photoUrl: teacherPhoto || undefined,
      });
    }
    setEditUser(null);
  };

  const handlePrintIDCard = () => {
    window.print();
  };

  return (
    <div className="space-y-6" id="directory-tab-view">
      
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4" id="directory-header-controls">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-800">ব্যবহারকারী প্রোফাইল ডিরেক্টরি</h2>
          <p className="text-xs text-gray-400 mt-1">শিক্ষক ও শিক্ষার্থীদের ডেটাবেজ ম্যানেজ করুন এবং ইউনিক QR কোড আইডি কার্ড প্রিন্ট করুন</p>
        </div>

        <button
          onClick={openAddModal}
          className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-5 py-3 rounded-2xl flex items-center gap-2 shadow-md transition duration-200"
          id="btn-add-profile"
        >
          <UserPlus size={16} />
          <span>{activeSegment === 'student' ? 'নতুন শিক্ষার্থী যুক্ত করুন' : 'নতুন শিক্ষক যুক্ত করুন'}</span>
        </button>
      </div>

      {/* Segment switcher and Search bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center" id="search-segment-row">
        
        {/* Toggle between Student & Teacher list */}
        <div className="md:col-span-5 bg-white border border-gray-100 p-1.5 rounded-2xl flex shadow-sm" id="directory-segment-tabs">
          <button
            onClick={() => { setActiveSegment('student'); setSearchTerm(''); }}
            className={`cursor-pointer flex-1 py-2.5 rounded-xl font-bold text-sm tracking-wide transition flex items-center justify-center gap-2 ${
              activeSegment === 'student' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-850'
            }`}
          >
            <GraduationCap size={16} />
            <span>শিক্ষার্থী প্রোফাইল ({students.length})</span>
          </button>
          
          <button
            onClick={() => { setActiveSegment('teacher'); setSearchTerm(''); }}
            className={`cursor-pointer flex-1 py-2.5 rounded-xl font-bold text-sm tracking-wide transition flex items-center justify-center gap-2 ${
              activeSegment === 'teacher' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-850'
            }`}
          >
            <Briefcase size={16} />
            <span>শিক্ষক ডিরেক্টরি ({teachers.length})</span>
          </button>
        </div>

        {/* Search Input filter */}
        <div className="md:col-span-7 relative" id="directory-search-wrapper">
          <Search className="absolute left-3.5 top-3.5 text-gray-400" size={18} />
          <input
            type="text"
            placeholder={activeSegment === 'student' ? "নাম, শ্রেণি, রোল অথবা আইডি লিখে খুঁজুন..." : "শিক্ষকের নাম, পদবী অথবা আইডি নাম্বার..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-gray-100/80 rounded-2xl pl-10 pr-4 py-3 text-sm ring-indigo-500 focus:outline-none focus:ring-2 shadow-sm focus:border-indigo-550"
          />
        </div>

      </div>

      {/* Main Grid: Data Card Lists */}
      {activeSegment === 'student' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="students-cards-container">
          {filteredStudents.length === 0 ? (
            <div className="col-span-full bg-white py-16 border rounded-3xl text-center text-gray-400" id="empty-students">
              <Users size={40} className="mx-auto text-gray-200 stroke-1 mb-2" />
              <p className="text-sm">কোনো শিক্ষার্থীর রেকর্ড পাওয়া যায়নি</p>
            </div>
          ) : (
            filteredStudents.map(s => (
              <div 
                key={s.id} 
                className="card-vibrant p-5 relative transition duration-150 flex flex-col justify-between"
                id={`student-card-${s.id}`}
              >
                <div>
                  {/* Photo & Badge */}
                  <div className="flex items-start justify-between mb-4">
                    {s.photoUrl ? (
                      <img 
                        src={s.photoUrl} 
                        alt={s.nameEn} 
                        className="w-14 h-14 rounded-2xl object-cover border border-gray-100 shadow-3xs"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-slate-100 text-indigo-800 flex items-center justify-center font-bold text-lg font-sans shadow-inner">
                        {s.nameEn.substring(0, 1)}
                      </div>
                    )}

                    <div className="text-right">
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2.5 py-0.5 rounded-full inline-block font-sans">
                        {s.studentClass}
                      </span>
                      <span className="text-xs text-gray-400 block mt-1 font-semibold font-mono">
                        রোল: {s.roll}
                      </span>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="space-y-1">
                    <h4 className="font-extrabold text-gray-800 text-base">{s.nameBn}</h4>
                    <p className="text-xs text-gray-400 font-medium font-sans">{s.nameEn}</p>
                    <p className="text-xs text-gray-500 font-mono pt-1">আইডি: {s.studentId}</p>
                    <p className="text-xs text-gray-500 font-sans">অভিভাবক: {s.guardianPhone}</p>
                  </div>
                </div>

                {/* Card footer icons / controllers */}
                <div className="flex items-center justify-between border-t border-gray-50 pt-4 mt-5">
                  <button
                    onClick={() => setSelectedIDCardUser({ type: 'student', data: s })}
                    className="cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5"
                  >
                    <CreditCard size={14} />
                    <span>আইডি কার্ড (QR)</span>
                  </button>

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openEditModal(s, 'student')}
                      className="cursor-pointer text-gray-400 hover:text-indigo-600 p-1.5 hover:bg-indigo-50 rounded-lg transition"
                      title="তথ্য সংশোধন"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => { if(confirm('শিক্ষার্থী ডিলিট করতে চান?')) onDeleteStudent(s.id); }}
                      className="cursor-pointer text-gray-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg transition"
                      title="শিক্ষার্থী তথ্য মুছুন"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" id="teachers-cards-container">
          {filteredTeachers.length === 0 ? (
            <div className="col-span-full bg-white py-16 border rounded-3xl text-center text-gray-400" id="empty-teachers">
              <Users size={40} className="mx-auto text-gray-200 stroke-1 mb-2" />
              <p className="text-sm">কোনো শিক্ষকের রেকর্ড পাওয়া যায়নি</p>
            </div>
          ) : (
            filteredTeachers.map(t => (
              <div 
                key={t.id} 
                className="card-vibrant p-5 relative transition duration-150 flex flex-col justify-between"
                id={`teacher-card-${t.id}`}
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    {t.photoUrl ? (
                      <img 
                        src={t.photoUrl} 
                        alt={t.nameEn} 
                        className="w-14 h-14 rounded-2xl object-cover border border-gray-100 shadow-3xs"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-indigo-55 text-indigo-850 flex items-center justify-center font-bold text-lg font-sans shadow-inner">
                        {t.nameEn.substring(0, 1)}
                      </div>
                    )}

                    <div className="text-right">
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2.5 py-0.5 rounded-full inline-block font-sans">
                        {t.designation}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h4 className="font-extrabold text-gray-800 text-base">{t.nameBn}</h4>
                    <p className="text-xs text-gray-400 font-medium font-sans">{t.nameEn}</p>
                    <p className="text-xs text-gray-500 font-mono pt-1">আইডি: {t.teacherId}</p>
                    <p className="text-xs text-gray-500 font-sans">মোবাইল: {t.phone}</p>
                    <p className="text-xs text-gray-500 font-sans">আগমন সময়সীমা: {t.shiftInTime} টা</p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-gray-50 pt-4 mt-5">
                  <button
                    onClick={() => setSelectedIDCardUser({ type: 'teacher', data: t })}
                    className="cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1.5"
                  >
                    <CreditCard size={14} />
                    <span>আইডি কার্ড (QR)</span>
                  </button>

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openEditModal(t, 'teacher')}
                      className="cursor-pointer text-gray-400 hover:text-indigo-600 p-1.5 hover:bg-indigo-50 rounded-lg transition"
                      title="তথ্য সংশোধন"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => { if(confirm('শিক্ষক ডিরেক্টরি থেকে ডিলিট করতে চান?')) onDeleteTeacher(t.id); }}
                      className="cursor-pointer text-gray-400 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg transition"
                      title="শিক্ষক তথ্য মুছুন"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MODAL 1: ADD NEW USER MODAL (Student / Teacher) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto" id="add-modal-backdrop">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl relative my-8 animate-slide-up" id="add-modal-content">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
            >
              <X size={18} />
            </button>

            <h3 className="text-lg font-bold text-gray-800 border-b border-gray-50 pb-3 mb-4">
              {activeSegment === 'student' ? 'নতুন শিক্ষার্থী এন্ট্রি ফর্ম' : 'নতুন শিক্ষক এন্ট্রি ফর্ম'}
            </h3>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {activeSegment === 'student' ? (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থী আইডি কোড</label>
                    <input 
                      type="text" 
                      value={studentIdForm} 
                      onChange={(e) => setStudentIdForm(e.target.value)}
                      placeholder="উদা: PHS-2601"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থীর নাম (বাংলায়) *</label>
                    <input 
                      type="text" 
                      required
                      value={studentNameBn} 
                      onChange={(e) => setStudentNameBn(e.target.value)}
                      placeholder="আরিফ রহমান"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থীর নাম (English)</label>
                    <input 
                      type="text" 
                      value={studentNameEn} 
                      onChange={(e) => setStudentNameEn(e.target.value)}
                      placeholder="Arif Rahman"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">শ্রেণি</label>
                      <select 
                        value={studentClass} 
                        onChange={(e) => {
                          const cls = e.target.value;
                          setStudentClass(cls);
                          setStudentRoll((students.filter(s => s.studentClass === cls).length + 1).toString());
                        }}
                        className="w-full border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                      >
                        {AVAILABLE_CLASSES.map(clsObj => (
                          <option key={clsObj.value} value={clsObj.value}>{clsObj.labelBn}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">রোল নম্বর *</label>
                      <input 
                        type="number" 
                        required
                        value={studentRoll} 
                        onChange={(e) => setStudentRoll(e.target.value)}
                        placeholder="১"
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">অভিভাবকের মোবাইল নম্বর *</label>
                    <input 
                      type="tel" 
                      required
                      value={studentPhone} 
                      onChange={(e) => setStudentPhone(e.target.value)}
                      placeholder="01711223344"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">ছবির লিঙ্ক (ঐচ্ছিক URL)</label>
                    <input 
                      type="url" 
                      value={studentPhoto} 
                      onChange={(e) => setStudentPhoto(e.target.value)}
                      placeholder="https://example.com/photo.jpg"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষক আইডি কোড</label>
                    <input 
                      type="text" 
                      value={teacherIdForm} 
                      onChange={(e) => setTeacherIdForm(e.target.value)}
                      placeholder="PHT-101"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষকের নাম (বাংলায়) *</label>
                    <input 
                      type="text" 
                      required
                      value={teacherNameBn} 
                      onChange={(e) => setTeacherNameBn(e.target.value)}
                      placeholder="মোহাঃ রফিকুল ইসলাম"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষকের নাম (English)</label>
                    <input 
                      type="text" 
                      value={teacherNameEn} 
                      onChange={(e) => setTeacherNameEn(e.target.value)}
                      placeholder="Md. Rofiqul Islam"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">পদবী *</label>
                      <input 
                        type="text" 
                        required
                        value={teacherDesignation} 
                        onChange={(e) => setTeacherDesignation(e.target.value)}
                        placeholder="সহকারী প্রধানশিক্ষক"
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">আগমন সময় (Shift-In)</label>
                      <input 
                        type="time" 
                        value={teacherInTime} 
                        onChange={(e) => setTeacherInTime(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">মোবাইল ফোন নম্বর *</label>
                    <input 
                      type="tel" 
                      required
                      value={teacherPhone} 
                      onChange={(e) => setTeacherPhone(e.target.value)}
                      placeholder="01712345678"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">প্রোফাইল ছবি URL (ঐচ্ছিক)</label>
                    <input 
                      type="url" 
                      value={teacherPhoto} 
                      onChange={(e) => setTeacherPhoto(e.target.value)}
                      placeholder="https://example.com/avatar.jpg"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="cursor-pointer flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-bold text-xs transition"
                >
                  বাতিল
                </button>
                <button 
                  type="submit" 
                  className="cursor-pointer flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-xs transition"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT USER MODAL */}
      {editUser && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto" id="edit-modal-backdrop">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl relative my-8 animate-slide-up" id="edit-modal-content">
            <button 
              onClick={() => setEditUser(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
            >
              <X size={18} />
            </button>

            <h3 className="text-lg font-bold text-gray-800 border-b border-gray-50 pb-3 mb-4">
              {editUser.type === 'student' ? 'শিক্ষার্থী তথ্য সংশোধন করুন' : 'শিক্ষক তথ্য সংশোধন করুন'}
            </h3>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {editUser.type === 'student' ? (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থী আইডি কোড</label>
                    <input 
                      type="text" 
                      value={studentIdForm} 
                      onChange={(e) => setStudentIdForm(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none font-mono"
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থীর নাম (বাংলায়) *</label>
                    <input 
                      type="text" 
                      required
                      value={studentNameBn} 
                      onChange={(e) => setStudentNameBn(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষার্থীর নাম (English)</label>
                    <input 
                      type="text" 
                      value={studentNameEn} 
                      onChange={(e) => setStudentNameEn(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">শ্রেণি</label>
                      <select 
                        value={studentClass} 
                        onChange={(e) => setStudentClass(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                      >
                        {AVAILABLE_CLASSES.map(clsObj => (
                          <option key={clsObj.value} value={clsObj.value}>{clsObj.labelBn}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">রোল নম্বর *</label>
                      <input 
                        type="number" 
                        required
                        value={studentRoll} 
                        onChange={(e) => setStudentRoll(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">অভিভাবকের মোবাইল নম্বর *</label>
                    <input 
                      type="tel" 
                      required
                      value={studentPhone} 
                      onChange={(e) => setStudentPhone(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">ছবির লিঙ্ক (ঐচ্ছিক URL)</label>
                    <input 
                      type="url" 
                      value={studentPhoto} 
                      onChange={(e) => setStudentPhoto(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষক আইডি কোড</label>
                    <input 
                      type="text" 
                      value={teacherIdForm} 
                      onChange={(e) => setTeacherIdForm(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none font-mono"
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষকের নাম (বাংলায়) *</label>
                    <input 
                      type="text" 
                      required
                      value={teacherNameBn} 
                      onChange={(e) => setTeacherNameBn(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">শিক্ষকের নাম (English)</label>
                    <input 
                      type="text" 
                      value={teacherNameEn} 
                      onChange={(e) => setTeacherNameEn(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">পদবী *</label>
                      <input 
                        type="text" 
                        required
                        value={teacherDesignation} 
                        onChange={(e) => setTeacherDesignation(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-600 block mb-1">আগমন সময় (Shift-In)</label>
                      <input 
                        type="time" 
                        value={teacherInTime} 
                        onChange={(e) => setTeacherInTime(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">মোবাইল ফোন নম্বর *</label>
                    <input 
                      type="tel" 
                      required
                      value={teacherPhone} 
                      onChange={(e) => setTeacherPhone(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">প্রোফাইল ছবি URL (ঐচ্ছিক)</label>
                    <input 
                      type="url" 
                      value={teacherPhoto} 
                      onChange={(e) => setTeacherPhoto(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 font-sans"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-3">
                <button 
                  type="button" 
                  onClick={() => setEditUser(null)}
                  className="cursor-pointer flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-bold text-xs transition"
                >
                  বাতিল
                </button>
                <button 
                  type="submit" 
                  className="cursor-pointer flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-xs shadow-xs transition"
                >
                  আপডেট করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: EXCLUSIVE PHYSICAL ID CARD VISUALIZER & DYNAMIC PRINT ENGINE */}
      {selectedIDCardUser && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto" id="id-card-backdrop">
          <div className="bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-800 text-white my-8 animate-slide-up" id="id-card-modal-content">
            <button 
              onClick={() => setSelectedIDCardUser(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-200 p-1 rounded-full hover:bg-slate-800"
            >
              <X size={18} />
            </button>

            <span className="text-[9px] font-bold tracking-widest text-[#10B981] uppercase block mb-1">আইডি কার্ড ও কিউআর কোড জেনারেটর</span>
            <h3 className="text-lg font-extrabold text-white pb-3 border-b border-slate-800 mb-6">
              ডিজিটাল কিউআর আইডি ব্যাজ প্রিন্টার
            </h3>

            {/* Print Friendly Display Badges Layout */}
            <div className="flex flex-col items-center justify-center" id="printable-id-card-stage">
              
              {/* Actual physical ID badge */}
              <div 
                className="w-[280px] h-[430px] rounded-3xl bg-white text-slate-950 p-5 shadow-lg border border-slate-100 flex flex-col justify-between items-center relative overflow-hidden printing-target-badge font-sans"
                id="physical-printable-id-card"
              >
                {/* Visual Accent header inside card background */}
                <div className={`absolute top-0 left-0 right-0 h-28 ${
                  selectedIDCardUser.type === 'student' ? 'bg-gradient-to-br from-emerald-600 to-teal-700' : 'bg-gradient-to-br from-purple-700 to-indigo-800'
                }`}></div>

                {/* Card Brand Header */}
                <div className="z-10 text-center text-white mt-1 w-full px-2" id="id-card-header-brand">
                  <span className="text-[12px] font-extrabold block tracking-tight leading-3 font-mono">{settings.schoolName}</span>
                  <span className="text-[7.5px] tracking-wide block opacity-90 uppercase mt-1">{settings.schoolNameEn}</span>
                </div>

                {/* Card User Identity details */}
                <div className="z-10 flex flex-col items-center mt-7 space-y-1 text-center" id="id-card-body-identity">
                  {/* Avatar */}
                  {selectedIDCardUser.data.photoUrl ? (
                    <img 
                      src={selectedIDCardUser.data.photoUrl} 
                      alt="Student" 
                      className="w-20 h-20 rounded-2xl object-cover border-4 border-white shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-black shadow-sm border-4 border-white ${
                      selectedIDCardUser.type === 'student' ? 'bg-emerald-500' : 'bg-purple-500'
                    }`}>
                      {selectedIDCardUser.data.nameEn.substring(0, 1)}
                    </div>
                  )}

                  {/* Name section */}
                  <div className="pt-2">
                    <span className="text-sm font-black text-slate-800 block leading-tight">{selectedIDCardUser.data.nameBn}</span>
                    <span className="text-[10px] text-slate-400 font-semibold block uppercase tracking-wide mt-0.5">{selectedIDCardUser.data.nameEn}</span>
                  </div>

                  {/* Badge specifications */}
                  <div className="pt-1.5 flex flex-wrap gap-1 items-center justify-center">
                    <span className={`text-[9px] font-extrabold px-3 py-1 rounded-full text-white ${
                      selectedIDCardUser.type === 'student' ? 'bg-teal-600' : 'bg-purple-700'
                    }`}>
                      {selectedIDCardUser.type === 'student' ? `STUDENT • ${selectedIDCardUser.data.studentClass}` : `TEACHER • ${selectedIDCardUser.data.designation}`}
                    </span>
                  </div>
                </div>

                {/* dynamic generated QR Code segment */}
                <div className="flex flex-col items-center justify-center gap-1.5" id="id-card-qr-payload pt-2">
                  <div className="bg-gray-50 p-2 rounded-2xl border border-gray-100 shadow-3xs" id="qr-block-render">
                    <QRCodeSVG 
                      value={selectedIDCardUser.type === 'student' ? selectedIDCardUser.data.studentId : selectedIDCardUser.data.teacherId} 
                      size={90}
                      level="H"
                      includeMargin={false}
                    />
                  </div>
                  <span className="text-[9px] font-bold font-mono tracking-wider text-slate-400">
                    ID: {selectedIDCardUser.type === 'student' ? selectedIDCardUser.data.studentId : selectedIDCardUser.data.teacherId}
                  </span>
                </div>

                {/* Printable card footer standard lines */}
                <div className="w-full text-center border-t border-slate-100 pt-2 pb-0.5" id="id-badge-footer">
                  <p className="text-[8.5px] font-bold text-emerald-800 tracking-tight">প্যানাসিয়া এডুকেয়ার হোম স্কুল এডমিন সেবা</p>
                  <p className="text-[6.5px] text-slate-400 mt-0.5">গোপন কোডটি হাজিরা রেজিস্টারে স্ক্যান করতে ব্যবহার করুন</p>
                </div>

              </div>
              
              {/* Card download triggers info */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full" id="card-trigger-actions">
                <button
                  onClick={handlePrintIDCard}
                  className="cursor-pointer flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 rounded-2xl flex items-center justify-center gap-1.5 transition"
                >
                  <Printer size={15} />
                  <span>সরাসরি প্রিন্ট করুন (Print Badge)</span>
                </button>
                <button
                  onClick={() => setSelectedIDCardUser(null)}
                  className="cursor-pointer flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs py-3 rounded-2xl transition"
                >
                  ফিরে যান
                </button>
              </div>

            </div>

            {/* Print media specific custom stylesheet rules injecting helper styled */}
            <style>{`
              @media print {
                body * {
                  visibility: hidden;
                }
                #physical-printable-id-card, #physical-printable-id-card * {
                  visibility: visible;
                }
                #physical-printable-id-card {
                  position: absolute;
                  left: 50%;
                  top: 40%;
                  transform: translate(-50%, -50%) scale(1.3);
                  border: none;
                  box-shadow: none;
                }
                #id-card-backdrop {
                  background-color: transparent !important;
                }
              }
            `}</style>

          </div>
        </div>
      )}

    </div>
  );
}
